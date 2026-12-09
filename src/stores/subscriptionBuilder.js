import { catalogOptions, trafficPayload } from '@/utils/subscriptionCatalog'
import { useBuilderQuote } from '@/composables/useBuilderQuote'
import { useBuilderTraffic } from '@/composables/useBuilderTraffic'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from './currency'
import { defineStore, storeToRefs } from 'pinia'
import { computed, reactive, ref, toRef, watch, onWatcherCleanup } from 'vue'

function savedSelection() {
  try {
    return JSON.parse(sessionStorage.getItem('tunnel.selection')) || {}
  } catch {
    return {}
  }
}

function catalogChoice(rows, key, previous) {
  const row =
    rows.find(row => row[key] === previous) ||
    rows.find(row => row.is_default) ||
    rows[0]

  return row?.[key] ?? null
}

export const useBuilder = defineStore('builder', () => {
  const currencyStore = useCurrencyStore()
  const { selectedCode, status: currencyStatus } = storeToRefs(currencyStore)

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
  const removed = ref([])
  const revision = ref(0)

  const {
    customTrafficDraft,
    customTrafficIssue,
    editCustomTraffic,
    selectTrafficPackage,
    restoreTrafficSelection,
  } = useBuilderTraffic(toRef(choice, 'traffic_gb'), options)

  const config = computed(() => {
    const { traffic_gb, ...rest } = choice
    return { ...rest, ...trafficPayload(traffic_gb) }
  })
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

  function canAddLocation(location) {
    return (
      !location.is_included && location.available_tiers.includes(choice.tier)
    )
  }

  function reconcileLocations() {
    const eligibleIds = new Set(
      locations.value.filter(canAddLocation).map(row => row.id),
    )
    choice.location_ids = choice.location_ids.filter(id => eligibleIds.has(id))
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
    if (!canAddLocation(row)) return
    removed.value = []
    choice.location_ids = choice.location_ids.includes(row.id)
      ? choice.location_ids.filter(id => id !== row.id)
      : [...choice.location_ids, row.id]
  }

  const catalogUpdates = {
    plans(data) {
      plans.value = data
      choice.period = catalogChoice(data, 'period', choice.period)
    },
    locations(data) {
      locations.value = data
    },
    options: applyCatalogOptions,
  }

  function refreshCatalog() {
    const currency = selectedCode.value
    const status = currencyStatus.value
    const sectionNames = Object.keys(sections)
    for (const section of sectionNames) {
      sections[section] = status === 'error' ? 'error' : 'loading'
    }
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
      catalogUpdates[section](data)
      sections[section] = 'ready'
      if (ready.value) reconcileLocations()
    } catch {
      if (!signal.aborted) sections[section] = 'error'
    }
  }

  function applyCatalogOptions(data) {
    options.value = catalogOptions(data)
    choice.tier = catalogChoice(data.tiers, 'tier', choice.tier)
    choice.device_limit = catalogChoice(
      data.device_limits,
      'limit',
      choice.device_limit,
    )
    const catalogPackageGb = catalogChoice(
      options.value.traffic_packages,
      'gb',
      choice.traffic_gb,
    )
    restoreTrafficSelection(catalogPackageGb)
  }

  function saveValidSelection() {
    if (valid.value) sessionStorage.setItem('tunnel.selection', selection.value)
  }

  function reload() {
    if (currencyStatus.value === 'error') {
      currencyStore.loadCurrencies()
      return
    }
    if (Object.values(sections).includes('error')) revision.value++
  }

  watch([selectedCode, currencyStatus, revision], refreshCatalog, {
    immediate: true,
    flush: 'sync',
  })
  watch([selection, valid], saveValidSelection, {
    immediate: true,
    flush: 'sync',
  })

  const { promoCode, quote, quoteState, invalidPromo, retryQuote } =
    useBuilderQuote({ selection, config, availability: quoteAvailability })

  return {
    promoCode,
    customTrafficDraft,
    customTrafficIssue,
    editCustomTraffic,
    selectTrafficPackage,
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
    reload,
    retryQuote,
  }
})
