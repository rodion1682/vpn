<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { storeToRefs } from 'pinia'
import {
  catalogOptions,
  trafficPayload,
  trafficLabel,
} from '@/utils/subscriptionCatalog'
import { computed, onWatcherCleanup, ref, toRef, useId, watch } from 'vue'
import { referenceData } from '@/services/referenceData'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import { useCurrencyStore } from '@/stores/currency'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import RenewalCountries from './RenewalCountries.vue'
import AccountUpgrade from './AccountUpgrade.vue'
import { queuedUpgrades } from '../../utils/queuedUpgrades'

const props = defineProps({ openUpgrade: Boolean })
const emit = defineEmits(['change'])

const account = useAccountStore()
const { selectedCode } = storeToRefs(useCurrencyStore())
const { t, money, country } = useDisplay()
const catalog = ref(null)
const status = ref('loading')
const revision = ref(0)
const { data: cart } = useAccountResource('/cart')
const savedCartItems = ref(null)
const tier = ref('')
const devices = ref(0)
const traffic = ref(0)
const selected = ref([])
const openUpgrade = toRef(props, 'openUpgrade')
const upgradeSection = ref('tier')
const upgradeOpen = ref(false)
const upgradeStarted = ref(false)
const upgradeTargets = {
  tier: useId(),
  countries: useId(),
  devices: useId(),
  traffic: useId(),
}

const subscriptionId = computed(() => account.subscription?.id)
const currentTier = computed(() => account.subscription?.tier)
const currentDeviceLimit = computed(() => account.subscription?.device_limit)
const connectedDevices = computed(() => account.subscription?.devices_count)
const deviceUsage = computed(() =>
  Number.isInteger(connectedDevices.value) &&
  Number.isInteger(currentDeviceLimit.value)
    ? t('account_upgrade_device_usage', {
        used: connectedDevices.value,
        limit: currentDeviceLimit.value,
      })
    : t('renewal_options_connections'),
)
const cartItems = computed(
  () => savedCartItems.value ?? cart.value?.items ?? [],
)
const queued = computed(() => queuedUpgrades(cartItems.value))
const queuedTierLabel = computed(
  () =>
    (catalog.value?.tiers || []).find(row => row.tier === queued.value.tier)
      ?.name || queued.value.tier,
)
const queuedCountries = computed(() =>
  queued.value.locations.map(country).join(', '),
)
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
  (catalog.value?.tiers || [])
    .filter(row => row.tier === currentTier.value || row.tier === 'simple')
    .map(row => ({
      value: row.tier,
      label: row.name,
      price: row.price_per_month,
    })),
)
const limits = computed(() =>
  (catalog.value?.device_limits || [])
    .filter(row => row.limit <= currentDeviceLimit.value)
    .map(row => ({
      value: row.limit,
      label: String(row.limit),
      price: row.price_per_month,
    })),
)
const packages = computed(() => {
  const current = currentTraffic.value
  const choices = (catalog.value?.traffic_packages || [])
    .filter(row => row.gb <= current)
    .map(row => ({
      value: row.gb,
      label: trafficLabel(row.gb),
      price: row.price_per_month,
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

watch([openUpgrade, status], openRequestedUpgrade, {
  immediate: true,
})

function updateCartItems(items) {
  savedCartItems.value = items
}

function openRequestedUpgrade() {
  if (
    openUpgrade.value &&
    status.value === 'ready' &&
    tiers.value.length &&
    !upgradeStarted.value
  )
    toggleUpgrade('tier')
}

function toggleUpgrade(section) {
  upgradeOpen.value = upgradeSection.value !== section || !upgradeOpen.value
  upgradeSection.value = section
  upgradeStarted.value = true
}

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
          <small v-if="queuedTierLabel" class="queued-note">{{
            t('account_upgrade_queued_value', { value: queuedTierLabel })
          }}</small>
        </div>
        <div class="renew-choices">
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
          <BaseButton
            variant="link"
            :aria-expanded="upgradeOpen && upgradeSection === 'tier'"
            :aria-controls="upgradeTargets.tier"
            @click="toggleUpgrade('tier')"
            :aria-label="t('renewal_tier_edit')"
            >{{ t('common_edit') }}</BaseButton
          >
        </div>
      </div>
      <div
        v-if="tiers.length"
        v-show="upgradeOpen && upgradeSection === 'tier'"
        :id="upgradeTargets.tier"
        class="renew-upgrade-slot"
      ></div>
      <div class="renew-row renew-country-row">
        <div>
          <b>{{ t('account_countries') }}</b>
          <small>{{ t('renewal_options_base_included') }}</small>
          <small v-if="queuedCountries" class="queued-note">{{
            t('account_upgrade_queued_value', { value: queuedCountries })
          }}</small>
        </div>
        <div class="renew-choices">
          <RenewalCountries
            v-model="selected"
            :included="included"
            :allowed="allowed"
          />
          <BaseButton
            variant="link"
            :aria-expanded="upgradeOpen && upgradeSection === 'countries'"
            :aria-controls="upgradeTargets.countries"
            :aria-label="t('renewal_countries_edit')"
            @click="toggleUpgrade('countries')"
            >{{ t('common_edit') }}</BaseButton
          >
        </div>
      </div>
      <div
        v-show="upgradeOpen && upgradeSection === 'countries'"
        :id="upgradeTargets.countries"
        class="renew-upgrade-slot"
      ></div>
      <div v-if="limits.length" class="renew-row">
        <div>
          <b>{{ t('common_devices') }}</b>
          <small>{{ deviceUsage }}</small>
          <small v-if="queued.deviceLimit" class="queued-note">{{
            t('account_upgrade_queued_value', {
              value: t('common_ticket_devices', queued.deviceLimit),
            })
          }}</small>
        </div>
        <div class="renew-choices">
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
          <BaseButton
            variant="link"
            :aria-expanded="upgradeOpen && upgradeSection === 'devices'"
            :aria-controls="upgradeTargets.devices"
            @click="toggleUpgrade('devices')"
            :aria-label="t('renewal_devices_edit')"
            >{{ t('common_edit') }}</BaseButton
          >
        </div>
      </div>
      <div
        v-if="limits.length"
        v-show="upgradeOpen && upgradeSection === 'devices'"
        :id="upgradeTargets.devices"
        class="renew-upgrade-slot"
      ></div>
      <div v-if="packages.length" class="renew-row">
        <div>
          <b>{{ t('common_traffic') }}</b>
          <small>{{ t('renewal_options_monthly_volume') }}</small>
          <small v-if="queued.trafficMb" class="queued-note">{{
            t('account_upgrade_queued_value', {
              value: trafficLabel(queued.trafficMb / 1024),
            })
          }}</small>
        </div>
        <div class="renew-choices">
          <fieldset class="renew-segments" :aria-label="t('common_traffic')">
            <BaseRadio
              v-for="row in packages"
              :key="row.value"
              v-model="traffic"
              :value="row.value"
              name="renew-traffic"
              :show-selection="false"
            >
              <b>{{ row.label }}</b>
              <small v-if="row.price?.amount">{{
                '+' + money(row.price) + t('prices_per_month')
              }}</small>
            </BaseRadio>
          </fieldset>
          <BaseButton
            variant="link"
            :aria-expanded="upgradeOpen && upgradeSection === 'traffic'"
            :aria-controls="upgradeTargets.traffic"
            @click="toggleUpgrade('traffic')"
            :aria-label="t('renewal_traffic_edit')"
            >{{ t('common_edit') }}</BaseButton
          >
        </div>
      </div>
      <div
        v-if="packages.length"
        v-show="upgradeOpen && upgradeSection === 'traffic'"
        :id="upgradeTargets.traffic"
        class="renew-upgrade-slot"
      ></div>
      <Teleport
        v-if="upgradeStarted"
        defer
        :to="'#' + upgradeTargets[upgradeSection]"
      >
        <AccountUpgrade
          :section="upgradeSection"
          :cart-items="cartItems"
          @cart-updated="updateCartItems"
        />
      </Teleport>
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
.renew-upgrade-slot {
  padding: 0 0 14px;
}
.renew-row small {
  display: block;
  font-size: 0.76rem;
  line-height: 1.4;
  color: var(--muted);
}
.renew-row .queued-note {
  margin-top: 3px;
  color: #58dfd0;
  overflow-wrap: anywhere;
}
.renew-choices {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 8px;
  min-width: 0;
}
.renew-choices > .text-link {
  align-self: start;
  margin-top: 10px;
}
.renew-segments {
  width: min(100%, 12rem);
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(76px, 100%), 1fr));
  gap: 2px;
  padding: 4px;
  background: #ffffff0b;
  border: 1px solid var(--line);
  border-radius: 15px;
}
.renew-segments:has(label:nth-of-type(3)) {
  width: min(100%, 18rem);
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
}
</style>
