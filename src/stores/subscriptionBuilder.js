import { catalogOptions, trafficPayload } from '@/features/subscription/catalog'
import { useBuilderQuote } from '@/composables/useBuilderQuote'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from './currency'
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch, onWatcherCleanup } from 'vue'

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
  const config = computed(() => {
    const { traffic_gb, ...rest } = choice
    return { ...rest, ...trafficPayload(traffic_gb, options.value) }
  })
  const removed = ref([])
  const revision = ref(0)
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

  const selection = computed(() => JSON.stringify(choice))
  const quoteAvailability = computed(() => {
    if (valid.value) return 'ready'
    return Object.values(sections).includes('loading')
      ? 'loading'
      : 'unavailable'
  })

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

  watch(catalogRequest, refreshCatalog, { immediate: true, flush: 'sync' })

  function catalogRequest() {
    return {
      currency: currencyStore.selectedCode,
      status: currencyStore.status,
      revision: revision.value,
    }
  }

  function refreshCatalog({ currency, status }) {
    const sectionNames = Object.keys(sections)
    for (const section of sectionNames)
      sections[section] = status === 'error' ? 'error' : 'loading'
    if (status !== 'ready') return
    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    return Promise.all(
      sectionNames.map(section =>
        loadCatalogSection(section, currency, controller.signal),
      ),
    )
  }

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

  watch([selection, valid], saveValidSelection, {
    immediate: true,
    flush: 'sync',
  })

  function saveValidSelection() {
    if (valid.value) sessionStorage.setItem('tunnel.selection', selection.value)
  }

  const { promoCode, quote, quoteState, invalidPromo, retryQuote } =
    useBuilderQuote({ selection, config, availability: quoteAvailability })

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
    retryQuote,
  }
})
