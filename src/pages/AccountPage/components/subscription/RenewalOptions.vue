<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { storeToRefs } from 'pinia'
import {
  catalogOptions,
  trafficPayload,
  trafficLabel,
} from '@/utils/subscriptionCatalog'
import { computed, ref, watch, onWatcherCleanup } from 'vue'
import { referenceData } from '@/services/referenceData'
import { useDisplay } from '@/composables/useDisplay'
import { useCurrencyStore } from '@/stores/currency'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import RenewalCountries from './RenewalCountries.vue'

const emit = defineEmits(['change'])

const account = useAccountStore()
const { selectedCode } = storeToRefs(useCurrencyStore())
const { t, money } = useDisplay()
const catalog = ref(null)
const status = ref('loading')
const revision = ref(0)
const tier = ref('')
const devices = ref(0)
const traffic = ref(0)
const selected = ref([])

const subscriptionId = computed(() => account.subscription?.id)
const currentTier = computed(() => account.subscription?.tier)
const currentDeviceLimit = computed(() => account.subscription?.device_limit)
const currentTraffic = computed(() => account.subscription?.traffic_package_gb)
const locations = computed(() => account.subscription?.locations)
const included = computed(() =>
  (locations.value || []).filter(row => row.is_included),
)
const extras = computed(() =>
  (locations.value || []).filter(row => !row.is_included),
)
const allowed = computed(() =>
  extras.value.filter(
    row =>
      row.available_tiers?.includes(tier.value) ||
      tier.value === currentTier.value,
  ),
)
const tiers = computed(() =>
  (catalog.value?.tiers || []).map(row => ({
    value: row.tier,
    disabled: row.tier !== currentTier.value && row.tier !== 'simple',
    label: row.name,
    price: row.price_per_month,
  })),
)
const limits = computed(() =>
  (catalog.value?.device_limits || []).map(row => ({
    value: row.limit,
    disabled: row.limit > currentDeviceLimit.value,
    label: String(row.limit),
    price: row.price_per_month,
  })),
)
const packages = computed(() => {
  const current = currentTraffic.value
  const choices = (catalog.value?.traffic_packages || []).map(row => ({
    value: row.gb,
    disabled: row.gb > current,
    label:
      trafficLabel(row.gb) +
      (row.price_per_month?.amount
        ? ' · +' + money(row.price_per_month) + t('prices_per_month')
        : ''),
  }))
  if (Number.isFinite(current) && !choices.some(row => row.value === current))
    choices.push({ value: current, label: trafficLabel(current) })
  return choices
})

const selectedLabels = computed(() => {
  if (status.value !== 'ready') return {}
  return {
    tier: tiers.value.find(row => row.value === tier.value)?.label,
    devices: limits.value.some(row => row.value === devices.value)
      ? t('cart_lines_device_limit', { value: devices.value })
      : '',
    traffic: packages.value.some(row => row.value === traffic.value)
      ? t('cart_lines_traffic', { value: trafficLabel(traffic.value) })
      : '',
  }
})

defineExpose({ selectedLabels })

watch(
  [subscriptionId, currentTier, currentDeviceLimit, currentTraffic, locations],
  restoreSubscriptionOptions,
  { immediate: true },
)
watch([selectedCode, revision], loadRenewalOptions, { immediate: true })
watch([tier, devices, traffic, selected, allowed], reportRenewalChanges, {
  immediate: true,
})

function restoreSubscriptionOptions() {
  if (!account.subscription) return
  tier.value = currentTier.value
  devices.value = currentDeviceLimit.value
  traffic.value = currentTraffic.value
  selected.value = extras.value.map(row => row.id)
}

async function loadRenewalOptions() {
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  const { signal } = controller
  status.value = 'loading'
  try {
    const result = await referenceData('/catalog/options', selectedCode.value)
    if (signal.aborted) return
    catalog.value = catalogOptions(result)
    status.value = 'ready'
  } catch {
    if (!signal.aborted) status.value = 'error'
  }
}

function reportRenewalChanges() {
  if (account.subscription) emit('change', renewalChanges())
}

function renewalChanges() {
  const changes = {}
  if (tier.value !== currentTier.value) changes.tier = tier.value
  if (devices.value !== currentDeviceLimit.value)
    changes.device_limit = devices.value
  if (traffic.value !== currentTraffic.value)
    Object.assign(changes, trafficPayload(traffic.value))
  const ids = allowed.value
    .filter(row => selected.value.includes(row.id))
    .map(row => row.id)
  if (ids.length !== extras.value.length) changes.location_ids = ids
  return changes
}
</script>
<template>
  <div class="renew-options">
    <header class="limits-heading">
      <h3>{{ t('account_renew_options') }}</h3>
      <p>{{ t('account_renew_hint') }}</p>
    </header>
    <BaseAsyncNotice
      v-if="status !== 'ready'"
      :state="status"
      @retry="revision++"
    >
      <template #loading>
        <CabinetSkeleton layout="fields" :count="3" />
      </template>
    </BaseAsyncNotice>
    <div v-else class="renew-limits">
      <div v-if="tiers.length" class="renew-row">
        <div>
          <b>{{ t('common_tier') }}</b>
        </div>
        <div class="renew-choices">
          <fieldset class="renew-segments" :aria-label="t('common_tier')">
            <BaseRadio
              v-for="row in tiers"
              :key="row.value"
              v-model="tier"
              :value="row.value"
              name="renew-tier"
              :disabled="row.disabled"
              :show-selection="false"
            >
              <b>{{ row.label }}</b>
              <small v-if="row.price">{{
                row.price.amount
                  ? '+' + money(row.price) + t('prices_per_month')
                  : t('prices_included')
              }}</small>
            </BaseRadio>
          </fieldset>
          <BaseButton
            v-if="
              currentTier === 'simple' &&
              tiers.some(row => row.value === 'premium')
            "
            to="/account/subscription#subscription-tier-upgrade"
            variant="plain"
            class="renew-upgrade"
            >{{ t('cart_action_upgrade_tier') }}</BaseButton
          >
        </div>
      </div>
      <div class="renew-row renew-country-row">
        <div>
          <b>{{ t('account_countries') }}</b>
          <small>{{ t('renewal_options_base_included') }}</small>
        </div>
        <RenewalCountries
          v-model="selected"
          :included="included"
          :extras="extras"
          :allowed="allowed"
        />
      </div>
      <div v-if="limits.length" class="renew-row">
        <div>
          <b>{{ t('common_devices') }}</b>
          <small>{{ t('renewal_options_connections') }}</small>
        </div>
        <div class="renew-choices">
          <fieldset class="renew-segments" :aria-label="t('common_devices')">
            <BaseRadio
              v-for="row in limits"
              :key="row.value"
              v-model="devices"
              :value="row.value"
              name="renew-devices"
              :disabled="row.disabled"
              :show-selection="false"
            >
              <b>{{ row.label }}</b>
              <small v-if="row.price">{{
                row.price.amount ? '+' + money(row.price) : t('prices_included')
              }}</small>
            </BaseRadio>
          </fieldset>
          <BaseButton
            v-if="limits.some(row => row.disabled)"
            to="/account/devices"
            variant="plain"
            class="renew-upgrade"
            >{{ t('renewal_upgrade_devices') }}</BaseButton
          >
        </div>
      </div>
      <div v-if="packages.length" class="renew-row">
        <div>
          <b>{{ t('common_traffic') }}</b>
          <small>{{ t('renewal_options_monthly_volume') }}</small>
        </div>
        <div class="renew-choices">
          <BaseSelect
            v-model="traffic"
            :show-selection="false"
            :label="t('common_traffic')"
            :options="packages"
          />
          <BaseButton
            v-if="packages.some(row => row.disabled)"
            to="/account/traffic"
            variant="plain"
            class="renew-upgrade"
            >{{ t('renewal_upgrade_traffic') }}</BaseButton
          >
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.renew-options {
  min-width: 0;
}
.limits-heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  margin: 0 0 14px;
}
.limits-heading h3 {
  font-size: 1.1rem;
}
.limits-heading p {
  max-width: 53%;
  margin: 0;
  text-align: end;
  color: var(--muted);
  font-size: 0.78rem;
  line-height: 1.45;
}
.renew-limits {
  display: grid;
  min-width: 0;
}
.renew-row {
  display: grid;
  grid-template-columns: minmax(96px, 0.4fr) minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid var(--line);
}
.renew-country-row {
  align-items: start;
}
.renew-country-row > div:first-child {
  padding-top: 4px;
}
.renew-row:last-child {
  padding-bottom: 0;
}
.renew-row small {
  display: block;
  font-size: 0.76rem;
  line-height: 1.4;
  color: var(--muted);
}
.renew-choices {
  min-width: 0;
}
.renew-upgrade {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  color: #9db8ff;
  font-size: 0.81rem;
  text-decoration: none;
}
.renew-upgrade:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.renew-segments {
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(58px, 100%), 1fr));
  padding: 4px;
  background: #ffffff0b;
  border: 1px solid var(--line);
  border-radius: 15px;
}
.renew-segments label {
  display: grid;
  align-content: center;
  justify-items: center;
  min-height: 40px;
  padding: 4px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 0.875rem;
  text-align: center;
  overflow-wrap: anywhere;
}
.renew-segments label:has(input:enabled):hover {
  background: #202b44;
}
.renew-segments label.chosen {
  background: #20386b;
  border-color: #759aff;
  box-shadow: none;
}
.renew-segments label:has(:focus-visible) {
  outline: 2px solid #a6c4ff;
  outline-offset: 1px;
}
.renew-row :deep(.base-select) {
  width: min(100%, 320px);
}
.renew-row :deep(.base-select > button) {
  display: flex;
  justify-content: space-between;
  width: 100%;
  gap: 10px;
  min-height: 44px;
  margin: 0;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: #ffffff0b;
  text-align: start;
  white-space: normal;
}
.renew-row :deep(.base-select > button > svg) {
  flex: none;
}
.renew-row :deep(.base-select > ul) {
  width: 100%;
  min-width: 0;
  overflow-wrap: anywhere;
}
@media (pointer: coarse) {
  .renew-segments label {
    min-height: 44px;
  }
}
@media (max-width: 700px) {
  .limits-heading {
    display: grid;
    gap: 4px;
  }
  .limits-heading p {
    max-width: none;
    text-align: start;
  }
  .renew-row {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  .renew-segments {
    grid-template-columns: repeat(auto-fit, minmax(min(48px, 100%), 1fr));
  }
}
</style>
