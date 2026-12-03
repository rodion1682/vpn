<script setup>
import { useOrderQuote } from '@/features/subscription/useOrderQuote'
import {
  periodLabel,
  catalogOptions,
  trafficPayload,
  trafficLabel,
} from '@/features/subscription/catalog'
import { regionName, locationRegion } from '@/features/subscription/regions'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CheckIcon, LockIcon } from '@/components/icons'
import RenewalOptions from './RenewalOptions.vue'
import { computed, ref, watch, onScopeDispose, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { api, sessionToken } from '@/api/client'
import { referenceData } from '@/api/referenceData'
import { useCurrencyStore } from '@/stores/preferences/currency'
import { useAccountStore } from '@/stores/account/overview'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
const props = defineProps({ kind: { type: String, required: true } })
const emit = defineEmits(['available'])
const customMb = ref(null)
const customText = ref('')
const customRules = computed(() =>
  props.kind === 'change_traffic_package' && data.value?.custom_traffic?.enabled
    ? data.value.custom_traffic
    : null,
)
const customSelected = computed(
  () => customRules.value && choice.value === 'custom',
)
function chooseCustom(event) {
  choice.value = 'custom'
  const field = event.target
  customText.value = field.value
  customMb.value =
    field.value && field.validity.valid ? field.valueAsNumber : null
  message.value = ''
}
const submitButton = ref(null)
const renewalChanges = ref({})
const selectedLocations = ref([])
const selectedRegion = ref('')
const grouped = computed(() =>
  ['add_locations', 'renewal'].includes(props.kind),
)
const currency = useCurrencyStore(),
  account = useAccountStore(),
  router = useRouter()
const { t, money, country } = useDisplay()
let mounted = true
onScopeDispose(() => {
  mounted = false
})
const data = ref(null),
  status = ref('loading'),
  choice = ref(null),
  search = ref(''),
  busy = ref(false),
  message = ref(''),
  revision = ref(0)
const endpoint = computed(() =>
  props.kind === 'add_locations'
    ? 'locations'
    : props.kind === 'renewal'
      ? 'plans'
      : 'options',
)
watch(
  () => [
    currency.selectedCode,
    currency.status,
    endpoint.value,
    revision.value,
  ],
  async ([code, state], _, cleanup) => {
    let current = true
    cleanup(() => {
      current = false
    })
    choice.value = null
    customMb.value = null
    customText.value = ''
    selectedLocations.value = []
    selectedRegion.value = ''
    data.value = null
    status.value = 'loading'
    message.value = ''
    if (state !== 'ready') {
      status.value = state === 'error' ? 'error' : 'loading'
      return
    }
    try {
      const result = await referenceData('/catalog/' + endpoint.value, code)
      if (current) {
        data.value =
          endpoint.value === 'options' ? catalogOptions(result) : result
        status.value = 'ready'
      }
    } catch {
      if (current) status.value = 'error'
    }
  },
  { immediate: true },
)
const options = computed(() => {
  const value = data.value,
    sub = account.subscription
  if (!value || !sub) return []
  if (props.kind === 'add_locations') {
    const active = new Set(sub.locations?.map(l => l.id))
    return value
      .filter(l => !active.has(l.id))
      .map(row => ({
        key: row.id,
        label: country(row),
        note: row.city,
        flag: row.country_code,
        region: locationRegion(row),
        premium:
          row.available_tiers.length === 1 &&
          row.available_tiers[0] === 'premium',
        monthly: row.price_per_month,
        locked: !row.available_tiers.includes(sub.tier),
        body: { location_ids: [row.id] },
      }))
  }
  if (props.kind === 'add_devices')
    return value.device_limits
      .filter(row => row.limit > sub.device_limit)
      .map(row => ({
        key: row.limit,
        label: t('ticketDevices', row.limit),
        monthly: row.price_per_month,
        body: { device_limit: row.limit },
      }))
  if (props.kind === 'renewal')
    return value.map(row => ({
      key: row.period,
      label: periodLabel(row),
      note: row.price ? money(row.price) : '',
      perMonth: row.price_per_month,
      popular: row.is_popular,
      body: { period: row.period, ...renewalChanges.value },
    }))
  if (props.kind === 'upgrade_tier')
    return value.tiers
      .filter(row => row.tier === 'premium' && sub.tier === 'simple')
      .map(row => ({
        key: row.tier,
        label: row.name,
        body: { tier: row.tier },
      }))
  const catalogPackages = value.traffic_packages
  return catalogPackages
    .filter(row =>
      props.kind === 'add_traffic'
        ? !catalogPackages.some(candidate => candidate.top_up_price) ||
          row.top_up_price
        : row.gb > sub.traffic_package_gb,
    )
    .map(row => ({
      key: row.gb,
      label: trafficLabel(row.gb),
      monthly:
        props.kind === 'change_traffic_package' ? row.price_per_month : null,
      note:
        props.kind === 'add_traffic' && row.top_up_price
          ? money(row.top_up_price)
          : '',
      body: trafficPayload(row.gb, value),
    }))
})
watch(
  options,
  rows =>
    emit(
      'available',
      rows.some(o => !o.locked),
    ),
  { immediate: true },
)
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
const item = computed(() => {
  if (props.kind === 'add_locations') {
    const ids = chosenLocations.value.map(o => o.key)
    return ids.length ? { type: props.kind, location_ids: ids } : null
  }
  if (customSelected.value) {
    return customMb.value >
      (account.subscription?.traffic_package_gb ?? 0) * 1024
      ? { type: props.kind, traffic_mb: customMb.value }
      : null
  }
  return selected.value ? { type: props.kind, ...selected.value.body } : null
})
watch(
  options,
  rows => {
    if (
      customSelected.value ||
      rows.some(o => o.key === choice.value && !o.locked)
    )
      return
    const preferred =
      props.kind === 'renewal'
        ? rows.find(o => o.key === account.subscription?.period)
        : rows.length === 1
          ? rows[0]
          : null
    choice.value = preferred && !preferred.locked ? preferred.key : null
  },
  { immediate: true },
)
const {
  quote: preview,
  state: previewState,
  retry: retryPreview,
} = useOrderQuote(item, () => currency.selectedCode)
async function add(confirmed = false) {
  if (!preview.value || !item.value || busy.value) return
  if (sessionStorage.getItem('tunnel.purchase')) {
    await router.push('/checkout')
    return
  }
  busy.value = true
  message.value = ''
  const token = sessionToken(),
    code = currency.selectedCode,
    body = item.value
  try {
    const cart = await api('/cart', { privateRequest: true, currency: code })
    if (!mounted || token !== sessionToken() || code !== currency.selectedCode)
      return
    if (
      !confirmed &&
      cart.items.some(
        i =>
          i.type === 'new_subscription' ||
          i.type === 'renewal' ||
          props.kind === 'renewal',
      )
    ) {
      message.value = 'cab.replaceCart'
      return
    }
    await api('/cart/items', {
      method: 'POST',
      privateRequest: true,
      currency: code,
      body,
    })
    if (token !== sessionToken()) return
    sessionStorage.removeItem('tunnel.checkout')
    if (!mounted) return
    await router.push('/checkout')
  } catch {
    message.value = 'error'
  } finally {
    busy.value = false
    if (mounted && message.value === 'cab.replaceCart') {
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
    v-if="grouped || status !== 'ready' || options.length || customRules"
    :class="
      grouped ? 'account-grid addon-layout' : 'glass account-panel addon-panel'
    "
    :data-kind="kind"
  >
    <section v-enter-view :class="{ 'glass account-panel': grouped }">
      <h2>
        {{
          {
            add_locations: $t('addOns.countries'),
            add_devices: $t('deviceList.increaseLimit'),
            add_traffic: $t('addOns.singlePurchase'),
            change_traffic_package: $t('addOns.largerPackage'),
            renewal: $t('actions.renewal'),
          }[kind] || t('actions.' + kind)
        }}
      </h2>
      <p
        v-if="
          kind === 'add_locations' && account.subscription?.days_left != null
        "
      >
        {{ $t('addOns.prorated') }}
        {{ t('cab.days', account.subscription.days_left) }}.
      </p>
      <BaseAsyncNotice
        v-if="status !== 'ready'"
        :state="status"
        @retry="retry"
      />
      <template v-else>
        <BaseInput
          v-if="kind === 'add_locations' && options.length"
          v-model="search"
          type="search"
          :aria-label="$t('addOns.search')"
          :placeholder="$t('addOns.search')"
        />
        <div
          v-if="kind === 'add_locations' && regions.length"
          class="country-filters"
        >
          <BaseButton
            variant="pill"
            :aria-pressed="!selectedRegion"
            @click="selectedRegion = ''"
            >{{ $t('v2.filters.all') }}
            <small>{{ options.length }}</small></BaseButton
          ><BaseButton
            v-for="code in regions"
            :key="code"
            variant="pill"
            :aria-pressed="selectedRegion === code"
            @click="selectedRegion = code"
            >{{ regionName(code, t) }}
            <small>{{
              options.filter(o => o.region === code).length
            }}</small></BaseButton
          >
        </div>
        <div
          v-if="
            kind === 'change_traffic_package' &&
            account.subscription?.traffic_package_gb
          "
          class="current-package"
        >
          <strong>{{
            trafficLabel(account.subscription.traffic_package_gb)
          }}</strong><small>{{ $t('addOns.currentPackage') }}</small>
        </div>
        <template v-for="group in groups" :key="group.code"
          ><h3 v-if="group.code" class="region-heading">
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
              @click="selectOption(o.key)"
            >
              <span
                v-if="kind === 'add_locations' || kind === 'add_devices'"
                class="option-check"
                aria-hidden="true"
                ><SvgIcon v-if="o.locked" :icon="LockIcon" /><SvgIcon
                  v-else-if="
                    selectedLocations.includes(o.key) || choice === o.key
                  "
                  :icon="CheckIcon"
              /></span>
              <span v-if="o.popular" class="term-tag">{{ $t('popular') }}</span>
              <BaseCountryFlag v-if="o.flag" :code="o.flag" /><span
                >{{ o.label }}
                <b v-if="o.premium && !o.locked" class="premium-tag">Premium</b
                ><small v-if="o.note">{{ o.note }}</small
                ><small v-if="o.perMonth"
                  >{{ money(o.perMonth) }}{{ $t('prices.perMonth') }}</small
                ><small v-if="o.locked">{{ t('locationUnavailable') }}</small>
              </span>
              <small class="option-rate" v-if="o.monthly"
                >{{ money(o.monthly) }}{{ $t('prices.perMonth') }}</small
              >
            </BaseButton>
          </div></template
        >
        <BaseInput
          v-if="customRules"
          type="number"
          :label="$t('trafficUnits.customMegabytes')"
          :min="customRules.min_mb"
          :max="customRules.max_mb"
          :step="customRules.step_mb"
          :model-value="customSelected ? customText : ''"
          @input="chooseCustom"
        />
        <RenewalOptions
          v-if="kind === 'renewal'"
          @change="renewalChanges = $event"
        />
        <p v-if="!visible.length && !customRules">
          {{
            kind === 'add_locations' && !options.length
              ? $t('addOns.noCountries')
              : t('none')
          }}
        </p>
      </template>
    </section>
    <div v-if="status === 'ready' || grouped" class="addon-aside">
      <slot name="before-review"></slot>
      <section
        v-enter-view
        :class="{ 'glass account-panel addon-review': grouped }"
      >
        <h2 v-if="grouped">
          {{
            kind === 'renewal'
              ? $t('addOns.renewalTotal')
              : $t('addOns.selected')
          }}
        </h2>
        <template v-if="kind === 'add_locations'">
          <p v-if="!chosenLocations.length">
            {{ $t('addOns.selectCountries') }}
          </p>
          <div
            v-for="row in chosenLocations"
            :key="row.key"
            class="chosen-country"
          >
            <BaseCountryFlag :code="row.flag" /><span>{{ row.label }}</span>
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
            <span>{{
              $te('line_' + line.kind)
                ? t('line_' + line.kind)
                : t('line_other')
            }}</span><b>{{ money(line.amount) }}</b>
          </div>
        </div>
        <BaseAsyncNotice
          v-if="previewState === 'loading' || previewState === 'error'"
          :state="previewState"
          @retry="retryPreview"
        />
        <div v-if="preview" class="key-row">
          <span>{{ $t('total') }}</span><strong>{{
            money(preview.total)
          }}</strong>
        </div>
        <p
          v-if="
            kind === 'add_traffic' && account.subscription?.traffic?.resets_at
          "
          class="addon-hint"
        >
          {{ $t('addOns.singleUntil') }}
          {{
            new Date(account.subscription.traffic.resets_at).toLocaleDateString(
              'ru',
              { day: 'numeric', month: 'long' },
            )
          }}.
        </p>
        <p
          v-if="
            kind === 'add_devices' && account.subscription?.days_left != null
          "
          class="addon-hint"
        >
          {{ $t('addOns.surcharge') }}
          {{ t('cab.days', account.subscription.days_left) }}
          {{ $t('addOns.remainingTermHelp') }}
        </p>
        <p v-if="message" role="status">{{ t(message) }}</p>
        <BaseButton
          ref="submitButton"
          :disabled="!item || !preview || busy"
          variant="primary"
          @click="add(message === 'cab.replaceCart')"
          >{{
            t(message === 'cab.replaceCart' ? 'cab.replace' : 'cab.addToCart')
          }}</BaseButton
        >
      </section>
      <slot></slot>
    </div>
  </div>
</template>
<style scoped>
.addon-panel {
  margin-top: 20px;
}
.addon-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(126px, 100%), 1fr));
  gap: 8px;
  margin: 12px 0;
}
.addon-grid button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 50px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: #ffffff09;
  padding: 10px;
  text-align: start;
}
.addon-grid button[aria-pressed='true'] {
  border-color: #85b2ff;
  background: #21467b;
}
.addon-grid small {
  display: block;
  color: var(--muted);
  font-size: 0.77rem;
}
.addon-layout {
  align-items: start;
}
.addon-aside {
  min-width: 0;
}
.addon-layout .addon-aside {
  display: grid;
  gap: 24px;
}
.addon-layout .addon-review .primary {
  width: 100%;
  justify-content: center;
}
.addon-layout[data-kind='add_locations'] .addon-grid {
  grid-template-columns: 1fr;
}
.addon-layout[data-kind='add_locations'] .addon-grid button {
  min-height: 60px;
  padding: 10px 14px;
}
.option-rate {
  margin-inline-start: auto;
}
.chosen-country {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 9px 0;
}
.addon-panel[data-kind='add_traffic'] .addon-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(60px, 100%), 1fr));
}
.addon-panel[data-kind='add_traffic'] .addon-grid button {
  justify-content: center;
  text-align: center;
}
@media (min-width: 1101px) {
  .addon-layout[data-kind='renewal'] .addon-grid {
    grid-template-columns: repeat(auto-fit, minmax(min(90px, 100%), 1fr));
  }
}
.country-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 22px;
}
.country-filters button {
  border: 0;
  border-radius: 20px;
  min-height: 36px;
  background: #ffffff0c;
  color: #b9c5df;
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
  margin-top: 22px;
}
.addon-grid button {
  position: relative;
  margin: 0;
  min-width: 0;
  border-radius: 16px;
  overflow-wrap: anywhere;
}
.addon-grid button[aria-pressed='true'] {
  background: linear-gradient(110deg, #152b55, #0a1c29);
  border-color: #5f83c3;
}
.addon-layout[data-kind='add_locations'] .addon-grid button {
  min-height: 66px;
  gap: 12px;
  padding: 12px 18px;
  font-size: 0.94rem;
}
.option-check {
  display: grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  border: 1px solid #536078;
  border-radius: 8px;
}
[aria-pressed='true'] .option-check {
  background: linear-gradient(125deg, #477efa, #1ecaca);
  border: 0;
  box-shadow: 0 4px 12px #3673fa55;
  color: white;
}
.option-check svg {
  width: 15px;
  height: 15px;
}
.premium-tag,
.term-tag {
  font-size: 0.68rem;
  line-height: 1.3;
  border-radius: 20px;
  padding: 2px 8px;
  white-space: nowrap;
}
.premium-tag {
  border: 1px solid #516fa7;
  background: #1a2e57;
}
.term-tag {
  position: absolute;
  top: -11px;
  left: 8px;
  background: #48dfcc;
  color: #061a2b;
}
.addon-panel .addon-aside .primary {
  width: 100%;
  justify-content: center;
  min-height: 50px;
}
.addon-layout[data-kind='renewal'] .addon-grid {
  gap: 10px;
  margin: 26px 0;
}
.addon-layout[data-kind='renewal'] .addon-grid button {
  min-height: 108px;
  padding: 14px;
  align-items: flex-start;
}
.addon-layout[data-kind='renewal'] .addon-grid small:first-of-type {
  font-size: 1.2rem;
  color: #f2f5ff;
  font-weight: 700;
  margin-top: 10px;
}
.addon-panel .addon-hint {
  font-size: 0.81rem;
  color: var(--muted);
}
@media (max-width: 820px) {
  .addon-layout[data-kind='renewal'] .addon-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.addon-panel[data-kind='change_traffic_package'] .current-package {
  display: inline-grid;
  gap: 4px;
  background: #0b2836;
  border: 1px solid #18525a;
  border-radius: 16px;
  padding: 14px 20px;
  margin: 4px 10px 6px 0;
}
.current-package small {
  color: #49ddce;
}
.addon-panel[data-kind='change_traffic_package'] .addon-grid {
  display: inline-grid;
  vertical-align: middle;
}
.addon-panel[data-kind='change_traffic_package'] .addon-grid button {
  display: grid;
  min-width: 110px;
}
.addon-panel[data-kind='add_traffic'] .addon-grid button {
  min-height: 68px;
  padding: 5px;
}
@media (min-width: 1101px) {
  .addon-panel[data-kind='change_traffic_package'] {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(200px, 28%);
    align-items: center;
    gap: 24px;
  }
}
</style>
