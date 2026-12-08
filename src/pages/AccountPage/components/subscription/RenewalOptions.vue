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
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'

const emit = defineEmits(['change'])

const account = useAccountStore()
const { selectedCode } = storeToRefs(useCurrencyStore())
const { t, country, money } = useDisplay()
const catalog = ref(null)
const status = ref('loading')
const revision = ref(0)
const tier = ref('')
const devices = ref(0)
const traffic = ref(0)
const selected = ref([])

const sub = computed(() => account.subscription)
const extras = computed(() =>
  (sub.value?.locations || []).filter(row => !row.is_included),
)
const allowed = computed(() =>
  extras.value.filter(
    row =>
      row.available_tiers?.includes(tier.value) ||
      tier.value === sub.value.tier,
  ),
)
const tiers = computed(() =>
  (catalog.value?.tiers || [])
    .filter(row => row.tier === sub.value.tier || row.tier === 'simple')
    .map(row => ({
      value: row.tier,
      label: row.name,
      price: row.price_per_month,
    })),
)
const limits = computed(() =>
  (catalog.value?.device_limits || [])
    .filter(row => row.limit <= sub.value.device_limit)
    .map(row => ({
      value: row.limit,
      label: String(row.limit),
      price: row.price_per_month,
    })),
)
const currentTraffic = computed(() => sub.value?.traffic_package_gb)
const packages = computed(() => {
  const current = currentTraffic.value
  const choices = (catalog.value?.traffic_packages || [])
    .filter(row => row.gb <= current)
    .map(row => ({
      value: row.gb,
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

watch(sub, restoreSubscriptionOptions, { immediate: true })
watch([selectedCode, revision], loadRenewalOptions, { immediate: true })
watch([tier, devices, traffic, selected, allowed], reportRenewalChanges, {
  immediate: true,
})

function restoreSubscriptionOptions(subscription) {
  if (!subscription) return
  tier.value = subscription.tier
  devices.value = subscription.device_limit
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
  if (sub.value) emit('change', renewalChanges(sub.value))
}

function renewalChanges(subscription) {
  const changes = {}
  if (tier.value !== subscription.tier) changes.tier = tier.value
  if (devices.value !== subscription.device_limit)
    changes.device_limit = devices.value
  if (traffic.value !== currentTraffic.value)
    Object.assign(changes, trafficPayload(traffic.value))
  const ids = allowed.value
    .filter(row => selected.value.includes(row.id))
    .map(row => row.id)
  if (ids.length !== extras.value.length) changes.location_ids = ids
  return changes
}

function toggle(id) {
  selected.value = selected.value.includes(id)
    ? selected.value.filter(x => x !== id)
    : [...selected.value, id]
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
        <fieldset class="renew-segments" :aria-label="t('common_tier')">
          <BaseRadio
            v-for="row in tiers"
            :key="row.value"
            v-model="tier"
            :value="row.value"
            name="renew-tier"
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
      </div>
      <div v-if="extras.length" class="renew-row">
        <div>
          <b>{{ t('account_countries') }}</b>
          <small>{{ t('renewal_options_base_included') }}</small>
        </div>
        <div class="renew-countries">
          <BaseButton
            v-for="row in extras"
            :key="row.id"
            variant="pill"
            :disabled="!allowed.includes(row)"
            :aria-pressed="allowed.includes(row) && selected.includes(row.id)"
            :show-selection="false"
            @click="toggle(row.id)"
            ><BaseCountryFlag :code="row.country_code" />{{
              country(row)
            }}</BaseButton
          >
        </div>
      </div>
      <div v-if="limits.length" class="renew-row">
        <div>
          <b>{{ t('common_devices') }}</b>
          <small>{{ t('renewal_options_connections') }}</small>
        </div>
        <fieldset class="renew-segments" :aria-label="t('common_devices')">
          <BaseRadio
            v-for="row in limits"
            :key="row.value"
            v-model="devices"
            :value="row.value"
            name="renew-devices"
            :show-selection="false"
          >
            <b>{{ row.label }}</b>
            <small v-if="row.price">{{
              row.price.amount ? '+' + money(row.price) : t('prices_included')
            }}</small>
          </BaseRadio>
        </fieldset>
      </div>
      <div v-if="packages.length" class="renew-row">
        <div>
          <b>{{ t('common_traffic') }}</b>
          <small>{{ t('renewal_options_monthly_volume') }}</small>
        </div>
        <BaseSelect
          v-model="traffic"
          :show-selection="false"
          :label="t('common_traffic')"
          :options="packages"
        />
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
  align-items: center;
  gap: 16px;
  margin: 0 0 14px;
}
.limits-heading h3 {
  font-size: 1.1rem;
}
.limits-heading p {
  max-width: 48%;
  margin: 0;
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
  gap: 16px;
  padding: 18px 0;
  border-top: 1px solid var(--line);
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
.renew-segments {
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(58px, 100%), 1fr));
  padding: 4px;
  background: #ffffff0b;
  border: 1px solid var(--line);
  border-radius: 14px;
}
.renew-segments label {
  --selection-mark-size: 14px;
  display: grid;
  align-content: center;
  justify-items: center;
  min-height: 44px;
  padding: 3px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 0.875rem;
  text-align: center;
  overflow-wrap: anywhere;
}
.renew-segments label:hover {
  background: #202b44;
}
.renew-segments label.chosen {
  background: #20386b;
  border-color: #759aff;
}
.renew-segments label:has(:focus-visible),
.renew-countries .pill:focus-visible {
  outline: 3px solid #a6c4ff;
  outline-offset: 1px;
}
.renew-countries {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.renew-countries .pill {
  --flag-size: 22px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border-radius: 20px;
  white-space: normal;
  overflow-wrap: anywhere;
  max-width: 100%;
  margin: 0;
  font-size: 0.8rem;
}
.renew-countries [aria-pressed='true'] {
  border-color: #7292bf;
  background: #172945;
}
.renew-countries .pill:disabled {
  opacity: 0.5;
  border-style: dashed;
}
.renew-row :deep(.base-select) {
  width: min(100%, 320px);
}
.renew-row :deep(.base-select > button) {
  display: flex;
  justify-content: space-between;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
}
@media (max-width: 700px) {
  .limits-heading {
    display: grid;
    gap: 4px;
  }
  .limits-heading p {
    max-width: none;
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
