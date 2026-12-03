import { catalogOptions, trafficPayload } from './catalog'
import { api } from '@/api/client'
import { referenceData } from '@/api/referenceData'
import { useCurrencyStore } from '@/stores/preferences/currency'
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'

function savedSelection() {
  try {
    return JSON.parse(sessionStorage.getItem('tunnel.selection')) || {}
  } catch {
    return {}
  }
}

function choose(rows, key, previous) {
  const row =
    rows.find(row => row[key] === previous) ||
    rows.find(row => row.is_default) ||
    rows[0]

  return row?.[key] ?? null
}

export const useBuilder = defineStore('builder', () => {
  const currencyStore = useCurrencyStore()
  const plans = ref([])
  const locations = ref([])
  const options = ref({ tiers: [], device_limits: [], traffic_packages: [] })
  const sections = reactive({
    plans: 'loading',
    locations: 'loading',
    options: 'loading',
  })
  const draft = savedSelection()
  const choice = reactive({
    period: draft.period ?? null,
    tier: draft.tier ?? null,
    device_limit: draft.device_limit ?? null,
    traffic_gb: draft.traffic_gb ?? null,
    location_ids: Array.isArray(draft.location_ids) ? draft.location_ids : [],
  })
  const promoCode = ref('')
  const config = computed(() => {
    const { traffic_gb, ...rest } = choice
    return { ...rest, ...trafficPayload(traffic_gb, options.value) }
  })
  const removed = ref([])
  const quote = ref(null)
  const quoteState = ref('loading')
  const invalidPromo = ref(false)
  const revision = ref(0)
  const quoteRevision = ref(0)
  const ready = computed(() =>
    Object.values(sections).every(value => value === 'ready'),
  )
  const plan = computed(() =>
    plans.value.find(item => item.period === choice.period),
  )
  const selectedTier = computed(() =>
    options.value.tiers.find(row => row.tier === choice.tier),
  )
  const selectedCountries = computed(() => {
    const countries = new Map()
    for (const row of locations.value) {
      if (row.is_included || choice.location_ids.includes(row.id))
        countries.set(row.country_code, row)
    }
    return [...countries.values()]
  })
  const valid = computed(
    () =>
      ready.value &&
      plan.value &&
      choice.tier &&
      choice.device_limit &&
      choice.traffic_gb,
  )

  function reconcileLocations() {
    const allowed = locations.value.filter(
      row => !row.is_included && row.available_tiers.includes(choice.tier),
    )

    choice.location_ids = choice.location_ids.filter(id =>
      allowed.some(row => row.id === id),
    )
  }

  function selectTier(tier) {
    const previous = choice.location_ids

    choice.tier = tier
    reconcileLocations()
    removed.value = locations.value.filter(
      row => previous.includes(row.id) && !choice.location_ids.includes(row.id),
    )
  }

  function toggleLocation(row) {
    if (row.is_included || !row.available_tiers.includes(choice.tier)) return
    removed.value = []
    choice.location_ids = choice.location_ids.includes(row.id)
      ? choice.location_ids.filter(id => id !== row.id)
      : [...choice.location_ids, row.id]
  }

  watch(
    () => [currencyStore.selectedCode, currencyStore.status, revision.value],
    ([currency, currencyStatus], _, onCleanup) => {
      const sectionNames = Object.keys(sections)
      for (const section of sectionNames)
        sections[section] = currencyStatus === 'error' ? 'error' : 'loading'
      if (currencyStatus !== 'ready') return
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return Promise.all(
        sectionNames.map(section =>
          loadCatalogSection(section, currency, controller.signal),
        ),
      )
    },
    { immediate: true, flush: 'sync' },
  )

  async function loadCatalogSection(section, currency, signal) {
    try {
      const data = await referenceData('/catalog/' + section, currency)
      if (signal.aborted) return
      if (section === 'plans') {
        plans.value = data
        choice.period = choose(data, 'period', choice.period)
      } else if (section === 'locations') {
        locations.value = data
      } else {
        applyCatalogOptions(data)
      }
      sections[section] = 'ready'
      if (ready.value) reconcileLocations()
    } catch {
      if (!signal.aborted) sections[section] = 'error'
    }
  }

  function applyCatalogOptions(data) {
    options.value = catalogOptions(data)
    choice.tier = choose(data.tiers, 'tier', choice.tier)
    choice.device_limit = choose(
      data.device_limits,
      'limit',
      choice.device_limit,
    )
    if (!isCustomTrafficAllowed(choice.traffic_gb * 1024, data.custom_traffic))
      choice.traffic_gb = choose(
        options.value.traffic_packages,
        'gb',
        choice.traffic_gb,
      )
  }

  function isCustomTrafficAllowed(mb, limits) {
    return (
      limits?.enabled &&
      Number.isInteger(mb) &&
      mb >= limits.min_mb &&
      mb <= limits.max_mb &&
      (mb - limits.min_mb) % limits.step_mb === 0
    )
  }

  watch(
    () => [
      JSON.stringify(choice),
      currencyStore.selectedCode,
      valid.value,
      Object.values(sections).includes('loading'),
      quoteRevision.value,
      promoCode.value,
    ],
    ([selection, currency, enabled, loadingCatalog], _, onCleanup) => {
      quote.value = null
      invalidPromo.value = false
      quoteState.value = enabled || loadingCatalog ? 'loading' : 'unavailable'
      if (!enabled) return
      sessionStorage.setItem('tunnel.selection', selection)
      const controller = new AbortController()
      const timer = setTimeout(
        () => loadSubscriptionQuote(currency, controller.signal),
        240,
      )
      onCleanup(() => {
        clearTimeout(timer)
        controller.abort()
      })
    },
    { immediate: true, flush: 'sync' },
  )

  async function loadSubscriptionQuote(currency, signal) {
    try {
      const result = await api('/catalog/quote', {
        method: 'POST',
        body: {
          ...config.value,
          ...(promoCode.value ? { promo_code: promoCode.value } : {}),
        },
        currency,
        signal,
      })
      if (signal.aborted) return
      quote.value = result
      quoteState.value = 'ready'
    } catch (error) {
      if (signal.aborted) return
      quoteState.value = 'error'
      invalidPromo.value = error.fields?.includes('promo_code') ?? false
    }
  }

  return {
    promoCode,
    config,
    plans,
    locations,
    options,
    choice,
    sections,
    removed,
    quote,
    quoteState,
    invalidPromo,
    plan,
    selectedTier,
    selectedCountries,
    valid,
    selectTier,
    toggleLocation,
    reload() {
      if (currencyStore.status === 'error') currencyStore.loadCurrencies()
      else if (Object.values(sections).includes('error')) revision.value++
    },
    retryQuote: () => quoteRevision.value++,
  }
})
