<script setup>
import { apiFeatures } from '@/config/apiFeatures'
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import SelectionMark from '@/components/base/SelectionMark.vue'
import { clearCheckoutDraft, hasPendingPurchase } from '@/storage/checkout'
import { useOrderQuote } from '../../composables/useOrderQuote'
import { catalogOptions, trafficLabel } from '@/utils/subscriptionCatalog'
import { addOnOptions } from '../../utils/addOnOptions'
import { regionName } from '../../utils/regions'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon, LockIcon } from '@/components/icons'
import RenewalOptions from './RenewalOptions.vue'
import TrafficUpgradeInput from './TrafficUpgradeInput.vue'
import {
  computed,
  ref,
  watch,
  onScopeDispose,
  nextTick,
  onWatcherCleanup,
} from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from '@/stores/currency'
import { useAccountStore } from '@/stores/accountOverview'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'

const props = defineProps({
  kind: { type: String, required: true },
  emptyMessage: String,
})
const emit = defineEmits(['available'])

const submitButton = ref(null)
const renewalChanges = ref({})
const renewalOptions = ref(null)
const selectedLocations = ref([])
const selectedRegion = ref('')

const grouped = computed(() =>
  ['add_locations', 'renewal'].includes(props.kind),
)

const currency = useCurrencyStore()
const account = useAccountStore()
const router = useRouter()
const { t, te, money, country, locale } = useDisplay()
let mounted = true

onScopeDispose(() => {
  mounted = false
})

const data = ref(null)
const status = ref('loading')
const choice = ref(null)
const search = ref('')
const busy = ref(false)
const message = ref('')
const revision = ref(0)

const customMb = ref(null)
const currentTrafficMb = computed(
  () =>
    account.subscription?.traffic_package_mb ??
    Math.round((account.subscription?.traffic_package_gb ?? 0) * 1024),
)
const customRules = computed(() => {
  const rules = data.value?.custom_traffic
  if (props.kind !== 'change_traffic_package' || !rules?.enabled) return null

  const { min_mb, max_mb, step_mb } = rules
  if (
    ![min_mb, max_mb, step_mb].every(Number.isSafeInteger) ||
    min_mb < 1 ||
    step_mb < 1
  )
    return null

  const firstStep =
    Math.ceil(Math.max(min_mb, currentTrafficMb.value + 1) / step_mb) * step_mb
  const lastStep = Math.floor(max_mb / step_mb) * step_mb
  return firstStep <= lastStep ? { ...rules, firstStep, lastStep } : null
})
const customSelected = computed(
  () => customRules.value && choice.value === 'custom',
)
const presetTraffic = computed(() =>
  (data.value?.traffic_packages || []).map(row => row.mb ?? row.gb * 1024),
)

function chooseCustom(mb) {
  choice.value = 'custom'
  customMb.value = mb
  message.value = ''
}

const endpoint = computed(() => {
  if (props.kind === 'add_locations') return 'locations'
  if (props.kind === 'renewal') return 'plans'
  return 'options'
})

watch(catalogRequest, refreshCatalog, { immediate: true })

function catalogRequest() {
  return {
    code: currency.selectedCode,
    currencyStatus: currency.status,
    section: endpoint.value,
    revision: revision.value,
  }
}

function refreshCatalog({ code, currencyStatus, section }) {
  resetSelection()
  status.value = currencyStatus === 'error' ? 'error' : 'loading'
  if (currencyStatus !== 'ready') return
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  return loadCatalog(section, code, controller.signal)
}

function resetSelection() {
  choice.value = null
  customMb.value = null
  selectedLocations.value = []
  selectedRegion.value = ''
  data.value = null
  message.value = ''
}

async function loadCatalog(section, code, signal) {
  try {
    const result = await referenceData('/catalog/' + section, code)
    if (signal.aborted) return
    data.value = section === 'options' ? catalogOptions(result) : result
    status.value = 'ready'
  } catch {
    if (!signal.aborted) status.value = 'error'
  }
}

const usesCustomMark = computed(() =>
  ['add_locations', 'add_devices', 'renewal'].includes(props.kind),
)

const options = computed(() =>
  addOnOptions({
    kind: props.kind,
    catalog: data.value,
    subscription: account.subscription,
    renewalChanges: renewalChanges.value,
    t,
    money,
    country,
  }),
)

watch(options, reportAvailability, { immediate: true })

function reportAvailability(rows) {
  emit(
    'available',
    rows.some(row => !row.locked && row.body),
  )
}

const visible = computed(() =>
  options.value.filter(
    o =>
      (!selectedRegion.value || selectedRegion.value === o.region) &&
      [o.label, o.note]
        .join(' ')
        .toLocaleLowerCase()
        .includes(search.value.trim().toLocaleLowerCase()),
  ),
)
const regions = computed(() => [
  ...new Set(options.value.map(o => o.region).filter(Boolean)),
])
const groups = computed(() =>
  props.kind === 'add_locations'
    ? regions.value
        .map(code => ({
          code,
          rows: visible.value.filter(o => o.region === code),
        }))
        .filter(group => group.rows.length)
    : [{ code: '', rows: visible.value }],
)
const chosenLocations = computed(() =>
  options.value.filter(
    o => !o.locked && selectedLocations.value.includes(o.key),
  ),
)
const selected = computed(() =>
  options.value.find(o => o.key === choice.value && !o.locked),
)
const tierChoices = computed(() =>
  options.value.map(row => ({
    value: row.key,
    label: row.label,
    disabled: row.locked,
  })),
)
const item = computed(() => {
  if (props.kind === 'add_locations') {
    const ids = chosenLocations.value.map(o => o.key)
    return ids.length ? { type: props.kind, location_ids: ids } : null
  }
  if (customSelected.value) {
    return customMb.value > currentTrafficMb.value
      ? { type: props.kind, traffic_mb: customMb.value }
      : null
  }
  return selected.value?.body
    ? { type: props.kind, ...selected.value.body }
    : null
})

watch(options, selectDefaultOption, { immediate: true })

function selectDefaultOption(rows) {
  if (
    customSelected.value ||
    rows.some(row => row.key === choice.value && !row.locked)
  )
    return
  let preferred
  if (props.kind === 'renewal') {
    preferred = rows.find(row => row.key === account.subscription?.period)
  } else if (props.kind === 'upgrade_tier') {
    preferred = rows.find(row => row.key === account.subscription?.tier)
  } else if (rows.length === 1) {
    preferred = rows[0]
  }
  choice.value = preferred && !preferred.locked ? preferred.key : null
}

const {
  quote: preview,
  state: previewState,
  retry: retryPreview,
} = useOrderQuote(item, () => currency.selectedCode)

function renewalLineLabel(kind) {
  const fallback = te('quote_line_' + kind)
    ? t('quote_line_' + kind)
    : t('quote_line_other')
  if (
    previewState.value !== 'ready' ||
    preview.value?.lines?.filter(line => line.kind === kind).length !== 1
  )
    return fallback
  if (kind === 'plan') return selected.value?.label || fallback
  if (kind === 'tier' || kind === 'devices' || kind === 'traffic') {
    return renewalOptions.value?.selectedLabels[kind] || fallback
  }
  return fallback
}

function countryPrice(row) {
  if (chosenLocations.value.length === 1 && preview.value)
    return money(preview.value.total)
  return row.monthly ? money(row.monthly) + t('prices_per_month') : ''
}

function needsCartReplacement(items) {
  if (props.kind === 'renewal') return items.length > 0
  return items.some(
    item => item.type === 'new_subscription' || item.type === 'renewal',
  )
}

async function add(confirmed = false) {
  if (!preview.value || !item.value || busy.value) return
  if (hasPendingPurchase()) {
    await router.push('/checkout')
    return
  }
  busy.value = true
  message.value = ''

  const token = sessionToken()
  const code = currency.selectedCode
  const body = item.value

  const isCurrentSelection = () =>
    mounted && token === sessionToken() && code === currency.selectedCode
  try {
    const cart = await api('/cart', { privateRequest: true, currency: code })
    if (!isCurrentSelection()) return
    if (!confirmed && needsCartReplacement(cart.items)) {
      message.value = 'account_replace_cart'
      return
    }
    await api('/cart/items', {
      method: 'POST',
      privateRequest: true,
      currency: code,
      body,
    })
    if (token !== sessionToken()) return
    clearCheckoutDraft()
    if (!mounted) return
    await router.push('/checkout')
  } catch {
    message.value = 'common_error'
  } finally {
    busy.value = false
    if (mounted && message.value === 'account_replace_cart') {
      await nextTick()
      submitButton.value?.$el?.focus()
    }
  }
}

function retry() {
  if (currency.status === 'error') currency.loadCurrencies()
  else revision.value++
}

function selectOption(key) {
  if (props.kind === 'add_locations') {
    selectedLocations.value = selectedLocations.value.includes(key)
      ? selectedLocations.value.filter(id => id !== key)
      : [...selectedLocations.value, key]
  } else choice.value = key
  message.value = ''
}
</script>
<template>
  <div
    v-if="
      grouped ||
      kind === 'upgrade_tier' ||
      emptyMessage ||
      status !== 'ready' ||
      options.length ||
      customRules
    "
    :class="
      grouped ? 'account-grid addon-layout' : 'glass account-panel addon-panel'
    "
    :data-kind="kind"
  >
    <section v-enter-view :class="{ 'glass account-panel': grouped }">
      <header class="addon-heading">
        <h2>
          <img
            v-if="kind === 'add_traffic'"
            src="/art/v2/traffic-icon.webp"
            width="44"
            height="44"
            alt=""
          />
          {{
            {
              add_locations: t('add_ons_countries'),
              add_devices: t('device_list_increase_limit'),
              add_traffic: t('add_ons_single_purchase'),
              change_traffic_package: t('add_ons_larger_package'),
              renewal: t('cart_action_renewal'),
              upgrade_tier: t('common_tier'),
            }[kind] || t('cart_action_' + kind)
          }}
        </h2>
        <p
          v-if="
            kind === 'add_locations' && account.subscription?.days_left != null
          "
        >
          {{ t('add_ons_prorated') }}
          {{ t('account_days', account.subscription.days_left) }}.
        </p>
        <small v-if="kind === 'renewal' && account.subscription?.expires_at"
          >{{ t('common_until') }}
          {{
            new Date(account.subscription.expires_at).toLocaleDateString(
              locale,
              {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              },
            )
          }}</small
        >
        <small
          v-if="
            kind === 'add_devices' && account.subscription?.device_limit != null
          "
          >{{ t('account_limit') }} ·
          {{ account.subscription.device_limit }}</small
        >
      </header>
      <BaseAsyncNotice v-if="status !== 'ready'" :state="status" @retry="retry">
        <template #loading>
          <CabinetSkeleton
            :layout="kind === 'add_locations' ? 'rows' : 'options'"
            :count="kind === 'renewal' ? 5 : 4"
            :columns="kind === 'renewal' ? 5 : kind === 'add_devices' ? 1 : 4"
          />
        </template>
      </BaseAsyncNotice>
      <template v-else>
        <BaseInput
          v-if="kind === 'add_locations' && options.length"
          v-model="search"
          type="search"
          :aria-label="t('add_ons_search')"
          :placeholder="t('add_ons_search')"
        />
        <div
          v-if="kind === 'add_locations' && regions.length"
          class="country-filters"
        >
          <BaseButton
            variant="pill"
            :show-selection="false"
            :aria-pressed="!selectedRegion"
            @click="selectedRegion = ''"
            >{{ t('site_filters_all') }}
            <small>{{ options.length }}</small></BaseButton
          >
          <BaseButton
            v-for="code in regions"
            :key="code"
            variant="pill"
            :show-selection="false"
            :aria-pressed="selectedRegion === code"
            @click="selectedRegion = code"
            >{{ regionName(code, t) }}
            <small>{{
              options.filter(o => o.region === code).length
            }}</small></BaseButton
          >
        </div>
        <div
          v-if="kind === 'upgrade_tier' && tierChoices.length"
          class="upgrade-tier-options"
        >
          <BaseSelect
            :model-value="choice"
            :label="t('common_tier')"
            :options="tierChoices"
            :disabled="busy"
            :show-selection="false"
            @update:model-value="selectOption"
          />
          <p v-if="account.subscription?.tier === 'premium'" class="addon-hint">
            {{ t('account_upgrade_already_premium') }}
          </p>
        </div>
        <div v-else class="catalog-choices">
          <div
            v-if="
              kind === 'change_traffic_package' &&
              account.subscription?.traffic_package_gb
            "
            class="current-package"
          >
            <strong>{{
              trafficLabel(account.subscription.traffic_package_gb)
            }}</strong>
            <small>{{ t('add_ons_current_package') }}</small>
          </div>
          <template v-for="group in groups" :key="group.code">
            <h3 v-if="group.code" class="region-heading">
              {{ regionName(group.code, t) }}
            </h3>
            <div class="addon-grid">
              <BaseButton
                v-for="o in group.rows"
                :key="o.key"
                variant="plain"
                :disabled="o.locked || busy"
                :aria-pressed="
                  kind === 'add_locations'
                    ? selectedLocations.includes(o.key)
                    : choice === o.key
                "
                :show-selection="
                  !usesCustomMark && kind !== 'change_traffic_package'
                "
                @click="selectOption(o.key)"
              >
                <span
                  v-if="kind === 'add_locations' || kind === 'add_devices'"
                  class="option-check"
                  :class="{
                    'location-check': kind === 'add_locations' && !o.locked,
                  }"
                  aria-hidden="true"
                >
                  <SvgIcon v-if="o.locked" :icon="LockIcon" />
                  <SelectionMark
                    v-else
                    :checkbox="kind === 'add_locations'"
                    :selected="
                      kind === 'add_locations'
                        ? selectedLocations.includes(o.key)
                        : choice === o.key
                    "
                  />
                </span>
                <SelectionMark
                  v-if="kind === 'renewal' && choice === o.key"
                  class="term-check"
                />
                <span
                  v-if="
                    kind === 'renewal' &&
                    !o.popular &&
                    data.find(plan => plan.period === o.key)?.is_new
                  "
                  class="term-tag term-new"
                  >{{ t('periods_new_badge') }}</span
                >
                <span v-if="o.popular" class="term-tag">{{
                  t('common_popular')
                }}</span>
                <BaseCountryFlag v-if="o.flag" :code="o.flag" />
                <span class="option-copy">
                  <span
                    v-if="kind === 'add_locations'"
                    class="block truncate"
                    :title="o.label"
                  >
                    {{ o.label }}
                  </span>
                  <template v-else>{{ o.label }}</template>
                  <b v-if="o.premium && !o.locked" class="premium-tag"
                    >Premium</b
                  ><small v-if="o.note" class="option-note">{{ o.note }}</small
                  ><small v-if="o.perMonth"
                    >{{ money(o.perMonth) }}{{ t('prices_per_month') }}</small
                  ><small v-if="o.locked">{{
                    t('common_location_unavailable')
                  }}</small>
                </span>
                <span
                  class="option-amounts"
                  v-if="
                    o.monthly ||
                    (kind === 'add_devices' && o.key === choice && preview)
                  "
                  ><strong
                    v-if="kind === 'add_devices' && o.key === choice && preview"
                    >{{ money(preview.total) }}</strong
                  ><small v-if="o.monthly" class="option-rate"
                    >{{ money(o.monthly) }}{{ t('prices_per_month') }}</small
                  ></span
                >
              </BaseButton>
            </div>
          </template>
          <TrafficUpgradeInput
            v-if="customRules"
            :limits="customRules"
            :current="currentTrafficMb"
            :packages="presetTraffic"
            :selected="!!customSelected"
            :disabled="busy"
            @choose="chooseCustom"
          />
        </div>
        <RenewalOptions
          ref="renewalOptions"
          v-if="kind === 'renewal'"
          @change="renewalChanges = $event"
        />
        <p v-if="!visible.length && !customRules">
          {{
            kind === 'add_locations' && !options.length
              ? t('add_ons_no_countries')
              : emptyMessage || t('common_none')
          }}
        </p>
      </template>
    </section>
    <div
      v-if="
        (status === 'ready' || grouped) &&
        (!emptyMessage || options.length) &&
        (kind !== 'upgrade_tier' || options.some(row => row.body))
      "
      class="addon-aside"
    >
      <slot name="before-review"></slot>
      <section
        v-enter-view
        :class="{ 'glass account-panel addon-review': grouped }"
      >
        <header v-if="grouped" class="addon-heading">
          <h2>
            {{
              kind === 'renewal'
                ? t('add_ons_renewal_total')
                : t('add_ons_selected')
            }}
          </h2>
          <small v-if="kind === 'add_locations' && chosenLocations.length">{{
            t('site_country_count', chosenLocations.length)
          }}</small>
        </header>
        <template v-if="kind === 'add_locations'">
          <p v-if="!chosenLocations.length">
            {{ t('add_ons_select_countries') }}
          </p>
          <div
            v-for="row in chosenLocations"
            :key="row.key"
            class="chosen-country"
          >
            <BaseCountryFlag :code="row.flag" />
            <span>{{ row.label }}</span>
            <small class="option-amounts">{{ countryPrice(row) }}</small>
          </div>
        </template>
        <div
          v-if="kind === 'renewal' && preview?.lines?.length"
          class="renew-breakdown"
        >
          <div
            class="key-row"
            v-for="(line, index) in preview.lines"
            :key="index"
          >
            <span
              >{{ renewalLineLabel(line.kind)
              }}<small v-if="line.unit_price && line.quantity != null"
                >{{ money(line.unit_price) }} × {{ line.quantity }}</small
              ></span
            >
            <b>{{ money(line.amount) }}</b>
          </div>
        </div>
        <BaseAsyncNotice
          v-if="previewState === 'loading' || previewState === 'error'"
          :state="previewState"
          @retry="retryPreview"
        />
        <div
          v-if="preview && kind !== 'add_devices' && kind !== 'add_traffic'"
          class="key-row quote-total"
        >
          <span>{{
            kind === 'change_traffic_package' && preview.period_days
              ? t('add_ons_surcharge') +
                ' ' +
                t('account_days', preview.period_days)
              : t('common_total')
          }}</span>
          <strong>{{ money(preview.total) }}</strong>
        </div>
        <p
          v-if="
            kind === 'add_traffic' && account.subscription?.traffic?.resets_at
          "
          class="addon-hint traffic-expiry"
        >
          <SvgIcon :icon="InfoIcon" /><span>
            {{ t('add_ons_single_until') }}
            {{
              new Date(
                account.subscription.traffic.resets_at,
              ).toLocaleDateString(locale, { day: 'numeric', month: 'long' })
            }}.</span
          >
        </p>
        <p
          v-if="
            kind === 'add_devices' && account.subscription?.days_left != null
          "
          class="addon-hint"
        >
          {{ t('add_ons_surcharge') }}
          {{ t('account_days', account.subscription.days_left) }}
          {{ t('add_ons_remaining_term_help') }}
        </p>
        <p
          v-if="kind === 'add_locations' && preview?.period_days"
          class="quote-period"
        >
          {{ t('add_ons_surcharge') }}
          {{ t('account_days', preview.period_days) }}
        </p>
        <p v-if="message" role="status">{{ t(message) }}</p>
        <BaseButton
          ref="submitButton"
          :disabled="!item || !preview || busy"
          variant="primary"
          @click="add(message === 'account_replace_cart')"
          >{{
            t(
              message === 'account_replace_cart'
                ? 'account_replace'
                : 'account_add_to_cart',
            )
          }}<template
            v-if="
              ['add_traffic', 'renewal'].includes(kind) &&
              preview &&
              message !== 'account_replace_cart'
            "
          >
            · {{ money(preview.total) }}</template
          ></BaseButton
        >
        <small v-if="grouped && preview" class="review-footnote">
          {{ t('common_balance_note') }}
          <span v-if="kind === 'renewal' && apiFeatures.promoCodes">{{
            t('renewal_promo_in_checkout')
          }}</span>
        </small>
      </section>
      <slot></slot>
    </div>
  </div>
</template>
<style scoped>
.upgrade-tier-options {
  margin-bottom: 16px;
}
.upgrade-tier-options :deep(.base-select > button) {
  width: min(100%, 240px);
  display: flex;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
  margin: 0;
  padding: 8px 14px;
}
.upgrade-tier-options :deep(.base-select > ul) {
  inset-inline: 0 auto;
  width: min(100%, 240px);
}
.upgrade-tier-options .addon-hint {
  margin: 12px 0 0;
}

.addon-layout {
  align-items: start;
}
.addon-panel {
  margin-top: 24px;
}
.addon-layout .account-panel,
.cabinet-main .addon-panel {
  padding: clamp(18px, 2vw, 26px);
}
.addon-layout > section.account-panel {
  padding: clamp(18px, 2vw, 28px);
}
.addon-aside,
.addon-grid,
.catalog-choices,
.option-copy {
  min-width: 0;
}
.addon-layout > .addon-aside {
  display: grid;
  gap: 24px;
}
.addon-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.addon-heading h2,
.addon-heading p {
  margin: 0;
}
.addon-heading h2 {
  display: flex;
  align-items: center;
  gap: 12px;
}
.addon-heading :is(p, small),
.addon-hint,
.review-footnote,
.quote-period {
  color: var(--muted);
  font-size: 0.82rem;
  line-height: 1.55;
}
.addon-heading p {
  max-width: 100%;
}
.addon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(126px, 100%), 1fr));
  gap: 8px;
}
.addon-grid button,
.current-package {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  min-height: 60px;
  margin: 0;
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #ffffff0b;
  text-align: start;
  overflow-wrap: anywhere;
}
.addon-grid button:not(:disabled):hover {
  background: #17223c;
  border-color: #7894c9;
}
.addon-grid button[aria-pressed='true'] {
  background: linear-gradient(115deg, #162d60, #0b2433);
  border-color: #759aff;
}
.addon-grid button[aria-pressed='true']:not(:disabled):hover {
  background: linear-gradient(115deg, #203d77, #103547);
  border-color: #aac3ff;
}
.addon-grid button:focus-visible,
.country-filters button:focus-visible {
  outline: 3px solid #a6c4ff;
  outline-offset: 3px;
  z-index: 1;
}
.addon-grid button:disabled {
  opacity: 0.55;
  border-style: dashed;
  cursor: not-allowed;
}
.addon-grid .option-copy {
  min-width: 0;
  font-weight: 600;
}
.addon-grid small {
  display: block;
  font-weight: 400;
  color: var(--muted);
  font-size: 0.78rem;
  line-height: 1.4;
}
.addon-layout .addon-review .primary,
.addon-panel .addon-aside .primary {
  width: 100%;
  justify-content: center;
  min-height: 50px;
}
.country-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 22px;
}
.country-filters button {
  margin: 0;
  border: 0;
  border-radius: 20px;
  min-height: 36px;
  background: #ffffff0c;
  color: #c1cde0;
  font-size: 0.81rem;
  font-weight: 600;
}
.country-filters button[aria-pressed='true'] {
  background: white;
  color: #101933;
}
.country-filters small {
  color: inherit;
  opacity: 0.85;
}
.region-heading {
  font-size: 0.77rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #92a4bf;
  margin: 22px 0 8px;
}
[data-kind='add_locations'] .addon-grid,
[data-kind='add_devices'] .addon-grid {
  grid-template-columns: 1fr;
}
[data-kind='add_locations'] .addon-grid button {
  min-height: 66px;
}
.option-rate {
  margin-inline-start: auto;
  text-align: end;
  flex: none;
}
.option-check {
  display: grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  border: 1px solid #536078;
  border-radius: 8px;
  --selection-mark-size: 22px;
}
[aria-pressed='true'] .option-check {
  border-color: transparent;
}
.option-check.location-check {
  border: 0;
  --selection-mark-size: 26px;
}
.option-check > .svg-icon {
  width: 15px;
  height: 15px;
}
.premium-tag,
.term-tag {
  font-size: 0.68rem;
  line-height: 1.35;
  border-radius: 20px;
  padding: 2px 8px;
  white-space: nowrap;
}
.premium-tag {
  display: inline-block;
  border: 1px solid #516fa7;
  background: #1a2e57;
}
.term-tag {
  position: absolute;
  top: -11px;
  left: 8px;
  background: #48dfcc;
  color: #061a2b;
  font-weight: 650;
}
.term-new {
  background: #fff;
}
.term-check {
  --selection-mark-size: 22px;
  position: absolute;
  top: 10px;
  right: 9px;
}
.chosen-country {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 5px 0;
  overflow-wrap: anywhere;
}
.review-footnote {
  display: block;
  text-align: center;
  margin-top: 12px;
}
.quote-total {
  margin-top: 12px;
}
.quote-total strong {
  font-size: clamp(1.25rem, 2vw, 1.9rem);
  line-height: 1.2;
}
.addon-review .renew-breakdown .key-row {
  margin: 0;
  border: 0;
  padding: 8px 0;
  align-items: start;
  gap: 14px;
  font-size: 0.95rem;
}
.renew-breakdown b,
.quote-total strong {
  white-space: nowrap;
}
.addon-layout[data-kind='renewal'] .addon-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(105px, 100%), 1fr));
  gap: 10px;
  margin: 23px 0 28px;
}
[data-kind='renewal'] .addon-grid button {
  min-height: 108px;
  padding: 16px 12px;
  align-items: flex-start;
}
[data-kind='renewal'] .addon-grid button[aria-pressed='true'] .option-copy {
  padding-inline-end: 15px;
}
[data-kind='renewal'] .option-copy {
  font-size: 0.88rem;
}
[data-kind='renewal'] .option-note {
  font-size: 1.25rem;
  color: var(--ink);
  font-weight: 700;
  margin: 10px 0 2px;
}
[data-kind='add_traffic'] .addon-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(60px, 100%), 1fr));
}
[data-kind='add_traffic'] .addon-grid button {
  flex-direction: column;
  gap: 4px;
  justify-content: center;
  min-height: 68px;
  padding: 6px;
  text-align: center;
}
[data-kind='add_devices'],
[data-kind='add_traffic'] {
  display: flex;
  flex-direction: column;
}
[data-kind='add_devices'] .addon-aside,
[data-kind='add_traffic'] .addon-aside {
  display: flex;
  flex-direction: column;
  flex: 1;
}
[data-kind='add_devices'] .addon-aside section,
[data-kind='add_traffic'] .addon-aside section {
  display: flex;
  flex-direction: column;
  flex: 1;
}
[data-kind='add_devices'] .addon-aside .primary,
[data-kind='add_traffic'] .addon-aside .primary {
  margin-top: auto;
}
.addon-panel .addon-hint {
  margin: 10px 0 18px;
}
.addon-panel .traffic-expiry {
  display: flex;
  align-items: baseline;
  gap: 8px;
  color: #efd399;
}
.traffic-expiry svg {
  flex: none;
  align-self: flex-start;
  width: 15px;
  height: 15px;
  margin-top: 3px;
  color: #ffbd55;
}
[data-kind='change_traffic_package'] .catalog-choices {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  flex-wrap: wrap;
}
[data-kind='change_traffic_package'] .addon-grid {
  display: contents;
}
[data-kind='change_traffic_package'] .traffic-upgrade-input {
  flex: 1 1 230px;
  max-width: 340px;
}
[data-kind='change_traffic_package'] .catalog-choices .current-package,
[data-kind='change_traffic_package'] .addon-grid button {
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 4px;
  flex: 1 1 124px;
  min-width: 0;
  max-width: 200px;
  min-height: 76px;
}
.current-package {
  background: #0b2432;
  border-color: #18525a;
}
.current-package small {
  color: #58d9ca;
}
[data-kind='change_traffic_package'] .option-rate {
  margin: 0;
}
@media (min-width: 1101px) {
  [data-kind='change_traffic_package'] {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(185px, 24%);
    align-items: center;
    gap: 24px;
  }
}
@media (max-width: 820px) {
  .addon-layout > .addon-aside {
    gap: 16px;
  }
  .addon-layout[data-kind='renewal'] .addon-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 16px;
  }
  .addon-heading {
    align-items: start;
    gap: 6px;
  }
  .addon-heading p {
    width: 100%;
  }
  [data-kind='change_traffic_package'] .catalog-choices .current-package,
  [data-kind='change_traffic_package'] .addon-grid button {
    min-width: 0;
    flex: 1 1 100px;
  }
  .addon-grid button {
    gap: 8px;
    padding: 10px;
  }
  .option-rate {
    max-width: 40%;
    overflow-wrap: anywhere;
  }
}
.option-amounts {
  display: grid;
  justify-items: end;
  gap: 2px;
  margin-inline-start: auto;
  text-align: end;
  flex: none;
}
.option-amounts strong {
  font-size: 1.04rem;
}
.chosen-country .option-amounts {
  color: var(--muted);
  font-size: 0.77rem;
}
.option-amounts .option-rate {
  max-width: none;
}
[data-kind='change_traffic_package'] .option-amounts {
  margin: 0;
  justify-items: start;
}
.renew-breakdown small {
  display: block;
  color: var(--muted);
  font-size: 0.77rem;
  line-height: 1.4;
  margin-top: 3px;
}
.review-footnote span {
  display: block;
  margin-top: 5px;
}
[data-kind='renewal'] .addon-review .quote-total {
  align-items: baseline;
  padding-top: 14px;
  margin-bottom: 12px;
}
</style>
