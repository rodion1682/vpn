<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { storeToRefs } from 'pinia'
import {
  catalogOptions,
  trafficPayload,
  trafficLabel,
} from '@/utils/subscriptionCatalog'
import {
  computed,
  nextTick,
  onWatcherCleanup,
  ref,
  toRef,
  useId,
  useTemplateRef,
  watch,
} from 'vue'
import { referenceData } from '@/services/referenceData'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import { useCurrencyStore } from '@/stores/currency'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseDisclosurePanel from '@/components/base/BaseDisclosurePanel.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import RenewalCountries from './RenewalCountries.vue'
import AccountUpgrade from './AccountUpgrade.vue'
import DirectUpgradeChoices from './DirectUpgradeChoices.vue'
import { useDirectUpgrades } from '../../composables/useDirectUpgrades'
import { queuedUpgrades } from '../../utils/queuedUpgrades'

const props = defineProps({ openUpgrade: Boolean })
const emit = defineEmits(['change'])

const account = useAccountStore()
const currency = useCurrencyStore()
const { selectedCode } = storeToRefs(currency)
const { t, money, country, monthlyOptionPrice } = useDisplay()
const catalog = ref(null)
const status = ref('loading')
const revision = ref(0)
const {
  data: cart,
  state: cartState,
  retry: retryCart,
} = useAccountResource('/cart')
const savedCart = ref(null)
const direct = useDirectUpgrades(currency)
const countryEditor = useTemplateRef('countryEditor')
const countryTrigger = useTemplateRef('countryTrigger')
const optionsHeading = useTemplateRef('optionsHeading')
const tier = ref('')
const devices = ref(0)
const traffic = ref(0)
const showRenewalTraffic = ref(false)
const selected = ref([])
const openUpgrade = toRef(props, 'openUpgrade')
const countriesOpen = ref(false)
const countriesStarted = ref(false)
const countriesId = useId()
const { message, messageTone, replacing, running, selection, waiting } = direct
const directBusy = computed(
  () => countryEditor.value?.busy === true || cartState.value !== 'ready',
)
const canUpgrade = computed(() =>
  ['active', 'limited'].includes(account.subscription?.status),
)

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
const currentCart = computed(() => savedCart.value ?? cart.value)
const cartItems = computed(() => currentCart.value?.items ?? [])
const cartTotal = computed(() => currentCart.value?.price?.total)
const hasQueuedUpgrades = computed(() =>
  Object.values(queued.value).some(value =>
    Array.isArray(value) ? value.length : value != null,
  ),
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
const currentTraffic = computed(() => {
  const subscription = account.subscription
  return subscription?.traffic_package_mb != null
    ? subscription.traffic_package_mb / 1024
    : subscription?.traffic_package_gb
})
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

const tierUpgrades = computed(() => {
  if (!canUpgrade.value || currentTier.value !== 'simple') return []
  return (catalog.value?.tiers ?? [])
    .filter(row => row.tier === 'premium')
    .map(row => ({
      value: row.tier,
      label: row.name,
      price: row.price_per_month,
      item: { type: 'upgrade_tier', tier: row.tier },
    }))
})
const deviceUpgrades = computed(() => {
  if (!canUpgrade.value) return []
  return (catalog.value?.device_limits ?? [])
    .filter(row => row.limit > currentDeviceLimit.value)
    .map(row => ({
      value: row.limit,
      label: String(row.limit),
      price: row.price_per_month,
      item: { type: 'add_devices', device_limit: row.limit },
    }))
})
const trafficUpgrades = computed(() => {
  if (!canUpgrade.value) return []
  return (catalog.value?.traffic_packages ?? [])
    .filter(row => row.gb > currentTraffic.value)
    .map(row => ({
      value: trafficPayload(row.gb).traffic_mb,
      label: trafficLabel(row.gb),
      price: row.price_per_month,
      item: { type: 'change_traffic_package', ...trafficPayload(row.gb) },
    }))
})

const trafficOptions = computed(() => {
  const renewalOptions = packages.value.map(row => ({
    ...row,
    value: trafficPayload(row.value).traffic_mb,
    renewalGb: row.value,
  }))

  return [...renewalOptions, ...trafficUpgrades.value]
    .sort((left, right) => left.value - right.value)
    .map(row => {
      const volume = row.label + ' ' + t('common_per_month')
      return {
        ...row,
        disabled: !!row.item && directBusy.value,
        label:
          row.price?.amount > 0
            ? volume + ' · ' + monthlyOptionPrice(row.price)
            : volume,
      }
    })
})
const selectedTrafficMb = computed(() => {
  const renewalMb = trafficPayload(traffic.value).traffic_mb
  if (showRenewalTraffic.value) return renewalMb

  const queuedMb = displayedUpgrade(
    'change_traffic_package',
    'traffic_mb',
    queued.value.trafficMb,
  )
  return trafficOptions.value.some(option => option.value === queuedMb)
    ? queuedMb
    : renewalMb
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

watch(openUpgrade, focusRequestedOptions, { immediate: true, flush: 'post' })
watch(direct.cart, updateCart)
watch([selectedCode, subscriptionId], resetSavedCart, { flush: 'sync' })

function updateCart(updated) {
  savedCart.value = updated
}

function resetSavedCart() {
  savedCart.value = null
  showRenewalTraffic.value = false
  direct.cancelUpgrade()
}

function focusRequestedOptions(open) {
  if (open) nextTick(() => optionsHeading.value?.focus())
}

function pendingValues(type, field) {
  if (!running.value) return []
  return [...selection.value, ...waiting.value]
    .filter(item => item.type === type)
    .map(item => item[field])
}

function displayedUpgrade(type, field, value) {
  return pendingValues(type, field).length ? undefined : value
}

function chooseUpgrade(item) {
  if (!directBusy.value) direct.chooseUpgrade(item)
}

function chooseTraffic(value) {
  const option = trafficOptions.value.find(row => row.value === value)
  if (!option) return

  if (!option.item) {
    traffic.value = option.renewalGb
    showRenewalTraffic.value = true
    return
  }

  if (directBusy.value) return
  showRenewalTraffic.value = false
  if (
    value !==
    displayedUpgrade(option.item.type, 'traffic_mb', queued.value.trafficMb)
  )
    chooseUpgrade(option.item)
}

function toggleCountries() {
  countriesStarted.value = true
  countriesOpen.value = !countriesOpen.value
}

function closeCountries(event) {
  if (!countriesOpen.value) return
  event.preventDefault()
  event.stopPropagation()
  countriesOpen.value = false
  countryTrigger.value?.$el.focus()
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
      <h3 ref="optionsHeading" tabindex="-1">
        {{ t('account_renew_options') }}
      </h3>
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
      <div v-if="tiers.length || tierUpgrades.length" class="renew-row">
        <div>
          <b>{{ t('common_tier') }}</b>
          <small v-if="queuedTierLabel" class="queued-note">{{
            t('account_upgrade_queued_value', { value: queuedTierLabel })
          }}</small>
        </div>
        <div class="renew-choices">
          <fieldset
            class="renew-segments"
            :class="{ 'current-renewal-option': tier === currentTier }"
            :aria-label="t('common_tier')"
          >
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
                monthlyOptionPrice(row.price)
              }}</small>
            </BaseRadio>
            <DirectUpgradeChoices
              :options="tierUpgrades"
              :queued="displayedUpgrade('upgrade_tier', 'tier', queued.tier)"
              :pending="pendingValues('upgrade_tier', 'tier')"
              :blocked="directBusy"
              @choose="chooseUpgrade"
            />
          </fieldset>
        </div>
      </div>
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
            ref="countryTrigger"
            :aria-expanded="countriesOpen"
            :aria-controls="countriesId"
            :aria-label="t('renewal_countries_edit')"
            @click="toggleCountries"
            @keydown.esc="closeCountries"
            >{{ t('common_edit') }}</BaseButton
          >
        </div>
      </div>
      <BaseDisclosurePanel
        :id="countriesId"
        :open="countriesOpen"
        @keydown.esc="closeCountries"
      >
        <AccountUpgrade
          v-if="countriesStarted"
          ref="countryEditor"
          :cart-items="cartItems"
          :blocked="running || replacing || cartState !== 'ready'"
          @cart-updated="updateCart"
        />
      </BaseDisclosurePanel>
      <div v-if="limits.length || deviceUpgrades.length" class="renew-row">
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
          <fieldset
            class="renew-segments"
            :class="{
              'current-renewal-option': devices === currentDeviceLimit,
            }"
            :aria-label="t('common_devices')"
          >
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
            <DirectUpgradeChoices
              :options="deviceUpgrades"
              :queued="
                displayedUpgrade(
                  'add_devices',
                  'device_limit',
                  queued.deviceLimit,
                )
              "
              :pending="pendingValues('add_devices', 'device_limit')"
              :blocked="directBusy"
              @choose="chooseUpgrade"
            />
          </fieldset>
        </div>
      </div>
      <div v-if="trafficOptions.length" class="renew-row">
        <div>
          <b>{{ t('common_traffic') }}</b>
          <small>{{ t('renewal_options_monthly_volume') }}</small>
          <small v-if="queued.trafficMb" class="queued-note">{{
            t('account_upgrade_queued_value', {
              value: trafficLabel(queued.trafficMb / 1024),
            })
          }}</small>
        </div>
        <BaseSelect
          class="renew-traffic-select"
          :model-value="selectedTrafficMb"
          :options="trafficOptions"
          :label="t('common_traffic')"
          :show-selection="false"
          @update:model-value="chooseTraffic"
        />
      </div>
      <div v-if="canUpgrade" class="renew-add-on-summary">
        <small>{{ t('account_upgrade_hint') }}</small>
        <BaseAsyncNotice
          v-if="cartState === 'error'"
          state="error"
          @retry="retryCart"
        />
        <div
          v-if="cartState === 'ready' && hasQueuedUpgrades && cartTotal"
          class="key-row"
        >
          <span>{{ t('account_upgrade_total') }}</span>
          <strong>{{ money(cartTotal) }}</strong>
        </div>
        <BaseButton
          v-if="message === 'account_upgrade_finish_purchase'"
          variant="link"
          to="/checkout"
          >{{ t('account_cart') }}</BaseButton
        >
        <BaseNotice
          v-if="replacing"
          :title="t('account_upgrade_replace_exclusive')"
        />
        <BaseNotice
          v-else-if="message"
          :tone="messageTone"
          :title="t(message)"
        />
        <div
          v-if="replacing || (message && selection.length && !running)"
          class="renew-cart-actions"
        >
          <BaseButton
            v-if="replacing || message !== 'account_upgrade_finish_purchase'"
            :disabled="directBusy"
            @click="direct.retryUpgrade"
          >
            {{ t(replacing ? 'account_replace' : 'common_retry') }}
          </BaseButton>
          <BaseButton variant="link" @click="direct.cancelUpgrade">{{
            t('account_cancel')
          }}</BaseButton>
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
.renew-add-on-summary {
  display: grid;
  gap: 8px;
  padding-top: 12px;
}
.renew-add-on-summary small {
  color: var(--muted);
}
.renew-cart-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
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
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  min-width: 0;
}
.renew-country-row .renew-choices {
  grid-template-columns: minmax(0, 1fr) auto;
}
.renew-choices > .text-link {
  align-self: start;
  margin-top: 10px;
}
.renew-traffic-select {
  width: min(100%, 320px);
}
.renew-traffic-select :deep(.pill) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 8px 16px;
  border-radius: 14px;
  text-align: start;
  white-space: normal;
}
.renew-traffic-select :deep(.pill svg) {
  flex: none;
}
.renew-traffic-select :deep(ul) {
  width: 100%;
  min-width: 0;
}
.renew-segments {
  width: 100%;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(76px, 100%), 1fr));
  gap: 2px;
  padding: 4px;
  background: #ffffff0b;
  border: 1px solid var(--line);
  border-radius: 15px;
}
.renew-segments:has(.direct-option[aria-pressed='true'])
  label.chosen:only-of-type {
  border-color: transparent;
  background: transparent;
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
