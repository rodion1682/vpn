<script setup>
import { computed, onWatcherCleanup, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from '@/stores/currency'
import { useDisplay } from '@/composables/useDisplay'
import {
  catalogOptions,
  trafficLabel,
  trafficPayload,
} from '@/utils/subscriptionCatalog'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import CabinetSkeleton from '../CabinetSkeleton.vue'
import UpgradeCountryPicker from './UpgradeCountryPicker.vue'
import { addOnOptions } from '../../utils/addOnOptions'
import { queuedUpgrades } from '../../utils/queuedUpgrades'

const props = defineProps({
  subscription: { type: Object, required: true },
  disabled: Boolean,
  cartItems: { type: Array, required: true },
  resetVersion: { type: Number, required: true },
  section: { type: String, required: true },
})
const emit = defineEmits(['selection'])

const { t, money, country } = useDisplay()
const currency = useCurrencyStore()
const { selectedCode, status: currencyStatus } = storeToRefs(currency)
const catalog = ref(null)
const status = ref('loading')
const revision = ref(0)
const tier = ref(null)
const devices = ref(null)
const traffic = ref(null)
const countries = ref([])
const countryCatalog = ref([])
const countryStatus = ref('loading')
const countryRevision = ref(0)
const countriesRequested = ref(false)

const currentTier = computed(() => props.subscription.tier)
const currentDevices = computed(() => props.subscription.device_limit)
const currentTraffic = computed(() =>
  props.subscription.traffic_package_mb != null
    ? props.subscription.traffic_package_mb / 1024
    : props.subscription.traffic_package_gb,
)
const queued = computed(() => queuedUpgrades(props.cartItems))
const tiers = computed(() =>
  (catalog.value?.tiers || []).map(row => ({
    value: row.tier,
    label: row.name,
    price: row.price_per_month,
    queued: queued.value.tier === row.tier && row.tier !== currentTier.value,
    enabled:
      row.tier === currentTier.value ||
      (row.tier === 'premium' && currentTier.value === 'simple'),
  })),
)
const deviceLimits = computed(() => {
  const limits = (catalog.value?.device_limits || [])
    .filter(row => row.limit >= currentDevices.value)
    .map(row => ({
      value: row.limit,
      price: row.price_per_month,
      queued:
        queued.value.deviceLimit === row.limit &&
        row.limit !== currentDevices.value,
    }))
  if (!limits.some(row => row.value === currentDevices.value))
    limits.unshift({ value: currentDevices.value })
  return limits
})
const trafficPackages = computed(() => {
  const packages = (catalog.value?.traffic_packages || [])
    .filter(
      row =>
        row.gb >= currentTraffic.value &&
        (row.gb === currentTraffic.value ||
          row.gb * 1024 !== queued.value.trafficMb),
    )
    .map(row => ({
      value: row.gb,
      label: row.price_per_month?.amount
        ? trafficLabel(row.gb) +
          ' · +' +
          money(row.price_per_month) +
          t('prices_per_month')
        : trafficLabel(row.gb),
    }))
  if (
    Number.isFinite(currentTraffic.value) &&
    !packages.some(row => row.value === currentTraffic.value)
  )
    packages.unshift({
      value: currentTraffic.value,
      label: trafficLabel(currentTraffic.value),
    })
  return packages
})

const hasPremium = computed(
  () =>
    currentTier.value === 'premium' ||
    tier.value === 'premium' ||
    queued.value.tier === 'premium',
)
const countryOptions = computed(() => {
  const queuedIds = new Set(queued.value.locations.map(row => row.id))
  return addOnOptions({
    kind: 'add_locations',
    catalog: countryCatalog.value,
    subscription: {
      ...props.subscription,
      tier: hasPremium.value ? 'premium' : currentTier.value,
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
const items = computed(resolveSelection)
const quoteIncludesQueuedPremium = computed(
  () =>
    currentTier.value === 'simple' &&
    queued.value.tier === 'premium' &&
    countryStatus.value === 'ready' &&
    countryOptions.value.some(
      row => row.premium && selectedCountries.value.includes(row.key),
    ),
)
const selectionKey = computed(() =>
  JSON.stringify([items.value, quoteIncludesQueuedPremium.value]),
)

watch(
  [currentTier, currentDevices, currentTraffic, () => props.resetVersion],
  resetSelection,
  {
    immediate: true,
  },
)
watch([selectedCode, currencyStatus, revision], loadOptions, {
  immediate: true,
})
watch(() => props.section, requestCountryCatalog, { immediate: true })
watch(
  [countriesRequested, selectedCode, currencyStatus, countryRevision],
  loadCountries,
  { immediate: true },
)
watch(countryOptions, updateAvailableCountries)
watch(selectionKey, publishSelection, { immediate: true })

function resetSelection() {
  tier.value = currentTier.value
  devices.value = currentDevices.value
  traffic.value = currentTraffic.value
  countries.value = []
}

async function loadOptions() {
  status.value = currencyStatus.value === 'error' ? 'error' : 'loading'
  if (currencyStatus.value !== 'ready') return

  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  try {
    const data = await referenceData('/catalog/options', selectedCode.value)
    if (controller.signal.aborted) return
    catalog.value = catalogOptions(data)
    if (!tiers.value.some(row => row.value === tier.value && row.enabled))
      tier.value = currentTier.value
    if (!deviceLimits.value.some(row => row.value === devices.value))
      devices.value = currentDevices.value
    if (!trafficPackages.value.some(row => row.value === traffic.value))
      traffic.value = currentTraffic.value
    status.value = 'ready'
  } catch {
    if (!controller.signal.aborted) status.value = 'error'
  }
}

function requestCountryCatalog(section) {
  if (section === 'countries') countriesRequested.value = true
}

async function loadCountries() {
  if (!countriesRequested.value) return
  countryStatus.value = currencyStatus.value === 'error' ? 'error' : 'loading'
  if (currencyStatus.value !== 'ready') return

  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  try {
    const rows = await referenceData('/catalog/locations', selectedCode.value)
    if (controller.signal.aborted) return
    countryCatalog.value = rows
    countryStatus.value = 'ready'
  } catch {
    if (!controller.signal.aborted) countryStatus.value = 'error'
  }
}

function updateAvailableCountries() {
  if (selectedCountries.value.length !== countries.value.length)
    countries.value = selectedCountries.value
}

function publishSelection() {
  emit('selection', items.value, quoteIncludesQueuedPremium.value)
}

function resolveSelection() {
  const result = []
  if (status.value === 'ready') {
    if (
      currentTier.value === 'simple' &&
      tier.value === 'premium' &&
      queued.value.tier !== 'premium'
    )
      result.push({ type: 'upgrade_tier', tier: 'premium' })
    if (
      devices.value > currentDevices.value &&
      devices.value !== queued.value.deviceLimit
    )
      result.push({ type: 'add_devices', device_limit: devices.value })
    if (
      traffic.value > currentTraffic.value &&
      traffic.value * 1024 !== queued.value.trafficMb
    )
      result.push({
        type: 'change_traffic_package',
        ...trafficPayload(traffic.value),
      })
  }
  if (countryStatus.value === 'ready' && selectedCountries.value.length)
    result.push({
      type: 'add_locations',
      location_ids: selectedCountries.value,
    })
  return result
}

function retry() {
  if (currencyStatus.value === 'error') currency.loadCurrencies()
  else revision.value++
}

function retryCountries() {
  if (currencyStatus.value === 'error') currency.loadCurrencies()
  else countryRevision.value++
}
</script>

<template>
  <section v-enter-view class="glass account-panel upgrade-options">
    <h2>{{ t('account_upgrade') }}</h2>
    <template v-if="section === 'countries'">
      <BaseAsyncNotice
        v-if="countryStatus !== 'ready'"
        :state="countryStatus"
        @retry="retryCountries"
      >
        <template #loading
          ><CabinetSkeleton layout="rows" :count="3"
        /></template>
      </BaseAsyncNotice>
      <UpgradeCountryPicker
        v-else
        v-model="countries"
        :options="countryOptions"
        :disabled="disabled"
      />
    </template>
    <BaseAsyncNotice
      v-else-if="status !== 'ready'"
      :state="status"
      @retry="retry"
    >
      <template #loading
        ><CabinetSkeleton layout="fields" :count="4"
      /></template>
    </BaseAsyncNotice>
    <template v-else>
      <div v-if="section === 'tier'" class="upgrade-row">
        <b>{{ t('common_tier') }}</b>
        <fieldset class="upgrade-segments" :aria-label="t('common_tier')">
          <BaseRadio
            v-for="row in tiers"
            :key="row.value"
            v-model="tier"
            name="upgrade-tier"
            :value="row.value"
            :show-selection="false"
            :disabled="disabled || !row.enabled || row.queued"
            :class="{ queued: row.queued }"
          >
            <b>{{ row.label }}</b>
            <small v-if="row.queued" class="queued-note">{{
              t('account_upgrade_in_cart')
            }}</small>
            <small v-else-if="row.price">{{
              row.price.amount
                ? '+' + money(row.price) + t('prices_per_month')
                : t('prices_included')
            }}</small>
          </BaseRadio>
        </fieldset>
      </div>
      <div v-if="section === 'devices'" class="upgrade-row">
        <div>
          <b>{{ t('common_devices') }}</b>
          <small>{{ t('renewal_options_connections') }}</small>
        </div>
        <fieldset class="upgrade-segments" :aria-label="t('common_devices')">
          <BaseRadio
            v-for="row in deviceLimits"
            :key="row.value"
            v-model="devices"
            name="upgrade-devices"
            :value="row.value"
            :show-selection="false"
            :disabled="disabled || row.queued"
            :class="{ queued: row.queued }"
          >
            <b>{{ row.value }}</b>
            <small v-if="row.queued" class="queued-note">{{
              t('account_upgrade_in_cart')
            }}</small>
            <small v-else-if="row.price">{{
              row.price.amount
                ? '+' + money(row.price) + t('prices_per_month')
                : t('prices_included')
            }}</small>
          </BaseRadio>
        </fieldset>
      </div>
      <div
        v-if="section === 'traffic' && trafficPackages.length"
        class="upgrade-row"
      >
        <div>
          <b>{{ t('common_traffic') }}</b>
          <small>{{ t('renewal_options_monthly_volume') }}</small>
        </div>
        <BaseSelect
          v-model="traffic"
          :label="t('common_traffic')"
          :options="trafficPackages"
          :disabled="disabled"
          :show-selection="false"
        />
      </div>
    </template>
  </section>
</template>

<style scoped>
.upgrade-options h2 {
  margin-bottom: 16px;
}
.upgrade-row {
  display: grid;
  grid-template-columns: minmax(94px, 0.41fr) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid var(--line);
}
.upgrade-row small {
  display: block;
  color: var(--muted);
  font-size: 0.76rem;
}
.upgrade-row:last-child {
  padding-bottom: 0;
}
.upgrade-segments {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(90px, 100%), 1fr));
  min-width: 0;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 15px;
  background: #ffffff0b;
}
.upgrade-segments label {
  display: grid;
  align-content: center;
  justify-items: center;
  min-height: 44px;
  padding: 3px 4px;
  border: 1px solid transparent;
  border-radius: 10px;
  text-align: center;
  overflow-wrap: anywhere;
}
.upgrade-segments label:has(input:enabled) {
  cursor: pointer;
}
.upgrade-segments label.chosen {
  border-color: #759aff;
  background: #20386b;
  box-shadow: none;
}
.upgrade-segments label.queued {
  border-color: #427c7b;
  opacity: 1;
}
.upgrade-segments .queued-note {
  color: #58dfd0;
}
.upgrade-segments label:has(:focus-visible) {
  outline: 2px solid #a6c4ff;
  outline-offset: 1px;
}
.upgrade-row :deep(.base-select) {
  width: min(100%, 320px);
}
.upgrade-row :deep(.base-select > button) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  margin: 0;
  padding: 8px 14px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: #ffffff0b;
  text-align: start;
  white-space: normal;
}
.upgrade-row :deep(.base-select > ul) {
  width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
}
@media (max-width: 700px) {
  .upgrade-row {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}
</style>
