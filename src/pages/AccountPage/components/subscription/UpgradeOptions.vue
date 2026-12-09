<script setup>
import { storeToRefs } from 'pinia'
import { computed, onWatcherCleanup, ref, toRef, watch } from 'vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useDisplay } from '@/composables/useDisplay'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from '@/stores/currency'
import { addOnOptions } from '../../utils/addOnOptions'
import { queuedUpgrades } from '../../utils/queuedUpgrades'
import CabinetSkeleton from '../CabinetSkeleton.vue'
import UpgradeCountryPicker from './UpgradeCountryPicker.vue'

const props = defineProps({
  subscription: { type: Object, required: true },
  disabled: Boolean,
  cartItems: { type: Array, required: true },
  resetVersion: { type: Number, required: true },
})
const emit = defineEmits(['selection'])

const { t, country } = useDisplay()
const currency = useCurrencyStore()
const { selectedCode, status: currencyStatus } = storeToRefs(currency)
const resetVersion = toRef(props, 'resetVersion')

const countries = ref([])
const catalog = ref([])
const status = ref('loading')
const revision = ref(0)

const currentTier = computed(() => props.subscription.tier)
const subscriptionId = computed(() => props.subscription.id)
const currentDevices = computed(() => props.subscription.device_limit)
const currentTraffic = computed(
  () =>
    props.subscription.traffic_package_mb ??
    props.subscription.traffic_package_gb,
)
const queued = computed(() => queuedUpgrades(props.cartItems))
const countryOptions = computed(() => {
  const queuedIds = new Set(queued.value.locations.map(row => row.id))
  return addOnOptions({
    kind: 'add_locations',
    catalog: catalog.value,
    subscription: {
      ...props.subscription,
      tier: queued.value.tier === 'premium' ? 'premium' : currentTier.value,
    },
    country,
  }).map(row => ({ ...row, queued: queuedIds.has(row.key) }))
})
const selectedCountries = computed(() => {
  const available = new Set(
    countryOptions.value
      .filter(row => !row.locked && !row.queued)
      .map(row => row.key),
  )
  return countries.value.filter(id => available.has(id))
})
const items = computed(() =>
  status.value === 'ready' && selectedCountries.value.length
    ? [{ type: 'add_locations', location_ids: selectedCountries.value }]
    : [],
)
const quoteIncludesQueuedPremium = computed(
  () =>
    items.value.length > 0 &&
    currentTier.value === 'simple' &&
    queued.value.tier === 'premium' &&
    countryOptions.value.some(
      row => row.premium && selectedCountries.value.includes(row.key),
    ),
)
const selectionKey = computed(() =>
  JSON.stringify([items.value, quoteIncludesQueuedPremium.value]),
)

function resetSelection() {
  countries.value = []
}

async function loadCountries() {
  status.value = currencyStatus.value === 'error' ? 'error' : 'loading'
  if (currencyStatus.value !== 'ready') return

  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  try {
    const rows = await referenceData('/catalog/locations', selectedCode.value)
    if (controller.signal.aborted) return
    catalog.value = rows
    status.value = 'ready'
  } catch {
    if (!controller.signal.aborted) status.value = 'error'
  }
}

function updateAvailableCountries() {
  if (selectedCountries.value.length !== countries.value.length)
    countries.value = selectedCountries.value
}

function publishSelection() {
  emit('selection', items.value, quoteIncludesQueuedPremium.value)
}

function retryCountries() {
  if (currencyStatus.value === 'error') currency.loadCurrencies()
  else revision.value++
}

watch(
  [subscriptionId, currentTier, currentDevices, currentTraffic, resetVersion],
  resetSelection,
)
watch([selectedCode, currencyStatus, revision], loadCountries, {
  immediate: true,
})
watch(countryOptions, updateAvailableCountries)
watch(selectionKey, publishSelection, { immediate: true })
</script>

<template>
  <section v-enter-view class="glass account-panel upgrade-options">
    <h2>{{ t('account_upgrade') }}</h2>
    <BaseAsyncNotice
      v-if="status !== 'ready'"
      :state="status"
      @retry="retryCountries"
    >
      <template #loading><CabinetSkeleton layout="rows" :count="3" /></template>
    </BaseAsyncNotice>
    <UpgradeCountryPicker
      v-else
      v-model="countries"
      :options="countryOptions"
      :disabled="disabled"
    />
  </section>
</template>

<style scoped>
.upgrade-options h2 {
  margin-bottom: 16px;
}
</style>
