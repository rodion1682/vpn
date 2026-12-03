<script setup>
import { storeToRefs } from 'pinia'
import {
  catalogOptions,
  trafficPayload,
  trafficLabel,
} from '@/features/subscription/catalog'
import { computed, ref, watch, onWatcherCleanup } from 'vue'
import { referenceData } from '@/api/referenceData'
import { useDisplay } from '@/composables/useDisplay'
import { useCurrencyStore } from '@/stores/preferences/currency'
import { useAccountStore } from '@/stores/account/overview'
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
const packages = computed(() =>
  (catalog.value?.traffic_packages || [])
    .filter(row => row.gb <= sub.value.traffic_package_gb)
    .map(row => ({
      value: row.gb,
      label:
        trafficLabel(row.gb) +
        (row.price_per_month?.amount
          ? ' · +' + money(row.price_per_month) + t('prices.perMonth')
          : ''),
    })),
)

watch(sub, restoreSubscriptionOptions, { immediate: true })
watch([selectedCode, revision], loadRenewalOptions, { immediate: true })
watch([tier, devices, traffic, selected, allowed], reportRenewalChanges, {
  immediate: true,
})

function restoreSubscriptionOptions(subscription) {
  if (!subscription) return
  tier.value = subscription.tier
  devices.value = subscription.device_limit
  traffic.value = subscription.traffic_package_gb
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
  if (traffic.value !== subscription.traffic_package_gb)
    Object.assign(changes, trafficPayload(traffic.value, catalog.value))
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
    <h3>{{ t('cab.renewOptions') }}</h3>
    <p>{{ t('cab.renewHint') }}</p>
    <BaseAsyncNotice
      v-if="status !== 'ready'"
      :state="status"
      @retry="revision++"
    />
    <div v-else class="renew-limits">
      <div v-if="tiers.length" class="renew-row">
        <div>
          <b>{{ t('tier') }}</b>
        </div>
        <fieldset class="renew-segments" :aria-label="t('tier')">
          <BaseRadio
            v-for="row in tiers"
            :key="row.value"
            v-model="tier"
            :value="row.value"
            name="renew-tier"
          >
            <b>{{ row.label }}</b>
            <small v-if="row.price">{{
              row.price.amount
                ? '+' + money(row.price) + t('prices.perMonth')
                : t('prices.included')
            }}</small>
          </BaseRadio>
        </fieldset>
      </div>
      <div v-if="extras.length" class="renew-row">
        <div>
          <b>{{ t('cab.countries') }}</b>
          <small>{{ t('renewalOptions.baseIncluded') }}</small>
        </div>
        <div class="renew-countries">
          <BaseButton
            v-for="row in extras"
            :key="row.id"
            variant="pill"
            :disabled="!allowed.includes(row)"
            :aria-pressed="allowed.includes(row) && selected.includes(row.id)"
            @click="toggle(row.id)"
            ><BaseCountryFlag :code="row.country_code" />{{
              country(row)
            }}</BaseButton
          >
        </div>
      </div>
      <div v-if="limits.length" class="renew-row">
        <div>
          <b>{{ t('devices') }}</b>
          <small>{{ t('renewalOptions.connections') }}</small>
        </div>
        <fieldset class="renew-segments" :aria-label="t('devices')">
          <BaseRadio
            v-for="row in limits"
            :key="row.value"
            v-model="devices"
            :value="row.value"
            name="renew-devices"
          >
            <b>{{ row.label }}</b>
            <small v-if="row.price">{{
              row.price.amount ? '+' + money(row.price) : t('prices.included')
            }}</small>
          </BaseRadio>
        </fieldset>
      </div>
      <div v-if="packages.length" class="renew-row">
        <div>
          <b>{{ t('traffic') }}</b>
          <small>{{ t('renewalOptions.monthlyVolume') }}</small>
        </div>
        <BaseSelect
          v-model="traffic"
          :label="t('traffic')"
          :options="packages"
        />
      </div>
    </div>
  </div>
</template>
<style scoped>
.renew-options {
  display: grid;
  gap: 12px;
  border-top: 1px solid var(--line);
  margin-block: 20px;
  padding-top: 20px;
}
.renew-limits {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  gap: 12px;
}
.renew-countries {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.renew-countries [aria-pressed='true'] {
  border-color: #679cf7;
  background: #1f3d71;
}
.renew-options h3 {
  font-size: 1rem;
}
.renew-options p {
  font-size: 0.8rem;
  margin: 0;
  color: var(--muted);
}
.renew-limits {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0;
  min-width: 0;
}
.renew-row {
  display: grid;
  grid-template-columns: minmax(100px, 0.42fr) minmax(0, 1fr);
  align-items: center;
  gap: 16px;
  padding: 18px 0;
  border-top: 1px solid var(--line);
}
.renew-row small {
  display: block;
  font-size: 0.76rem;
  color: var(--muted);
}
.renew-segments {
  min-width: 0;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  padding: 4px;
  background: #ffffff0b;
  border: 1px solid var(--line);
  border-radius: 14px;
}
.renew-segments label {
  display: grid;
  align-content: center;
  justify-items: center;
  min-height: 44px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 10px;
  font-size: 0.875rem;
}
.renew-segments .chosen {
  background: #20386b;
  border-color: #587abe;
}
.renew-segments label:focus-within {
  outline: 2px solid #96bcff;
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
@media (max-width: 700px) {
  .renew-row {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}
</style>
