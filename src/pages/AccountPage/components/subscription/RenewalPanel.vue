<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import { referenceData } from '@/services/referenceData'
import { periodLabel } from '@/utils/subscriptionCatalog'
import { isPayableTotal } from '@/utils/formatPrice'
import { computed, ref, watch, onScopeDispose, onWatcherCleanup } from 'vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { useAccountStore } from '@/stores/accountOverview'
import { useCurrencyStore } from '@/stores/currency'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'

defineProps({ overview: Boolean })

const account = useAccountStore()
const currency = useCurrencyStore()
const { t, money, fullDate } = useDisplay()
const controller = new AbortController()

onScopeDispose(() => controller.abort())

const busy = ref(false)
const failed = ref(false)

const sub = computed(() => account.subscription)
const expectsCharge = computed(
  () =>
    sub.value?.auto_renew && ['active', 'limited'].includes(sub.value.status),
)
const upcomingCharge = computed(() => {
  const charge = account.nextCharge
  if (!expectsCharge.value || account.balanceCurrency !== currency.selectedCode)
    return null

  return Number.isFinite(Date.parse(charge?.at)) &&
    isPayableTotal(charge?.amount, currency.selectedCode)
    ? charge
    : null
})

const chargeDate = computed(() =>
  upcomingCharge.value ? fullDate(upcomingCharge.value.at) : '',
)

const plans = ref([])
const draftPeriod = ref('')
const savedPeriod = computed(
  () => sub.value?.auto_renew_period || sub.value?.period,
)
const period = computed(() => draftPeriod.value || savedPeriod.value)

watch(renewalRequest, refreshRenewalPlans, { immediate: true })

function renewalRequest() {
  return { currencyCode: currency.selectedCode, subscriptionId: sub.value?.id }
}

function refreshRenewalPlans({ currencyCode, subscriptionId }) {
  plans.value = []
  draftPeriod.value = ''
  if (!subscriptionId || !currencyCode) return
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  return loadRenewalPlans(currencyCode, controller.signal)
}

async function loadRenewalPlans(code, signal) {
  try {
    const rows = await referenceData('/catalog/plans', code)
    if (signal.aborted) return
    plans.value = rows.map(row => {
      const label = periodLabel(row) || row.name || row.period
      return {
        value: row.period,
        label,
        shortLabel: periodLabel(row, 'short') || label,
      }
    })
  } catch {
    if (!signal.aborted) failed.value = true
  }
}

async function selectPeriod(value) {
  draftPeriod.value = value
  if (sub.value.auto_renew) {
    await toggle(true, value)
    draftPeriod.value = ''
  }
}

async function toggle(
  enabled = !sub.value?.auto_renew,
  selectedPeriod = period.value,
) {
  if (!sub.value || busy.value) return

  const token = sessionToken()
  const code = currency.selectedCode
  const id = sub.value.id

  busy.value = true
  failed.value = false
  try {
    const result = await api('/subscription/auto-renew', {
      method: 'PATCH',
      currency: code,
      privateRequest: true,
      body: { enabled, ...(selectedPeriod ? { period: selectedPeriod } : {}) },
    })
    if (token !== sessionToken() || account.subscription?.id !== id) return
    if (currency.selectedCode !== code) {
      account.subscription = {
        ...account.subscription,
        auto_renew: result.auto_renew,
        auto_renew_period: result.auto_renew_period,
        period: result.period ?? account.subscription.period,
      }
      return
    }

    account.subscription = { ...account.subscription, ...result }
    draftPeriod.value = ''
    await account.loadBalance(code, controller.signal)
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section
    v-enter-view
    class="glass account-panel renewal-panel"
    :class="{ 'renewal-settings': !overview }"
  >
    <div class="renewal-head">
      <img src="/art/v2/renew-icon.webp" width="54" height="54" alt="" />
      <h2>{{ t(sub ? 'account_auto_renew' : 'common_balance') }}</h2>
      <BaseButton
        v-if="sub"
        variant="plain"
        class="renew-switch"
        role="switch"
        :aria-checked="sub.auto_renew"
        :aria-label="
          t(sub.auto_renew ? 'account_disable_renew' : 'account_enable_renew')
        "
        :disabled="busy"
        @click="toggle()"
      >
        <i></i>
      </BaseButton>
    </div>
    <p v-if="!overview && upcomingCharge" class="renew-explanation">
      {{ t('renewal_explanation') }}
    </p>
    <p v-if="sub && !sub.auto_renew">{{ t('account_disabled') }}</p>
    <p
      v-if="!upcomingCharge && isPayableTotal(sub?.renewal_price)"
      class="renew-estimate"
    >
      {{ t('renewal_estimate', { sum: money(sub.renewal_price) }) }}
    </p>
    <fieldset
      v-if="!overview && sub && plans.length"
      class="renew-period-selector"
    >
      <legend>{{ t('renewal_renewal_period') }}</legend>
      <div>
        <BaseRadio
          v-for="plan in plans"
          :key="plan.value"
          name="auto-renew-period"
          :model-value="period"
          :value="plan.value"
          :disabled="busy"
          :show-selection="false"
          @update:model-value="selectPeriod"
          ><span aria-hidden="true">{{ plan.shortLabel }}</span
          ><span class="sr-only">{{ plan.label }}</span></BaseRadio
        >
      </div>
    </fieldset>
    <p v-if="overview && upcomingCharge">
      {{ t('renewal_next_charge') }}
      {{ chargeDate }}
      · {{ money(upcomingCharge.amount) }}.
    </p>
    <div v-if="!overview && upcomingCharge" class="funds-row next-debit">
      <span>{{ t('renewal_debit_on', { date: chargeDate }) }}</span>
      <b class="amount">{{ money(upcomingCharge.amount) }}</b>
      <small :class="{ covered: upcomingCharge.covered }">{{
        upcomingCharge.covered
          ? t('renewal_sufficient')
          : upcomingCharge.shortfall
            ? t('funds_shortfall') + ' ' + money(upcomingCharge.shortfall)
            : ''
      }}</small>
    </div>
    <div v-else-if="!overview && expectsCharge" class="funds-row next-debit">
      <span>{{ t('renewal_next_charge') }}</span>
      <BaseAsyncValue :state="account.balanceState" />
    </div>
    <div v-if="overview || !upcomingCharge" class="funds-row">
      <span>{{ t('common_balance') }}</span>
      <b v-if="account.balance" class="amount">{{ money(account.balance) }}</b>
      <BaseAsyncValue v-else :state="account.balanceState" />
      <small
        v-if="overview && upcomingCharge"
        :class="{ covered: upcomingCharge.covered }"
        >{{
          upcomingCharge.covered
            ? t('funds_sufficient')
            : upcomingCharge.shortfall
              ? t('funds_shortfall') + ' ' + money(upcomingCharge.shortfall)
              : ''
        }}</small
      >
    </div>
    <BaseNotice v-if="failed" tone="error" :title="t('common_error')" />
    <BaseButton
      v-if="overview"
      variant="link"
      class="renew-link"
      to="/account/subscription"
      >{{ t('renewal_change_period') }}</BaseButton
    >
    <div v-else class="renew-settings-footer">
      <small v-if="upcomingCharge && account.balance"
        >{{ t('common_balance') }} · {{ money(account.balance) }}</small
      >
      <BaseButton variant="link" to="/account/top-ups"
        >{{ t('account_add_funds') }} →</BaseButton
      >
    </div>
  </section>
</template>
<style scoped>
.cabinet-main .renewal-panel {
  background: #0b1530 url('/art/v2/balance-card.webp') center/100% 100%;
}
.renewal-head,
.funds-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.renewal-head h2 {
  min-width: 0;
  overflow-wrap: anywhere;
  margin: 0;
  font-size: clamp(1.06rem, 1.4vw, 1.35rem);
}
.renewal-head img {
  width: clamp(36px, 3vw, 54px);
}
.renewal-panel > p {
  margin-top: 16px;
}
.renewal-head .renew-switch {
  --switch-width: 50px;
  --switch-thumb: 24px;
  --switch-inset: 3px;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-start;
  width: var(--switch-width);
  height: calc(var(--switch-thumb) + 2 * var(--switch-inset));
  margin-inline-start: auto;
  padding: var(--switch-inset);
  border: 0;
  border-radius: 20px;
  background: #48536b;
}
.renewal-head .renew-switch[aria-checked='true'] {
  background: linear-gradient(100deg, #43c2d7, #4279fa);
}
.renew-switch i {
  flex: none;
  width: var(--switch-thumb);
  height: var(--switch-thumb);
  border-radius: 50%;
  background: white;
}
.renew-switch[aria-checked='true'] i {
  transform: translateX(
    calc(var(--switch-width) - var(--switch-thumb) - 2 * var(--switch-inset))
  );
}
@media (prefers-reduced-motion: no-preference) {
  .renew-switch i {
    transition: transform 0.2s;
  }
}
.funds-row {
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 14px;
  margin: 18px 0 6px;
  justify-content: space-between;
  font-size: 0.86rem;
}
.renewal-panel .amount {
  font-size: clamp(1.04rem, 1.4vw, 1.3rem);
}
@media (max-width: 820px) {
  .cabinet-main .renewal-panel {
    background-image: url('/art/v2/balance-mobile.webp');
  }
}
.renewal-panel {
  display: flex;
  flex-direction: column;
}
.renewal-panel .renew-link {
  align-self: flex-start;
  margin-top: auto;
  padding: 16px 0 0;
}
.funds-row {
  flex-wrap: wrap;
  background: #ffffff0b;
  border: 0;
}
.funds-row small {
  flex-basis: 100%;
}
.covered {
  color: #51e6d3;
}
@media (max-width: 820px) {
  .renewal-panel .renew-link {
    padding-top: 12px;
  }
}
.renew-period-selector {
  min-width: 0;
  border: 0;
  padding: 0;
  margin: 16px 0 0;
}
.renew-period-selector legend {
  font-size: 0.86rem;
  padding: 0 0 8px;
}
.renew-period-selector > div {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(55px, 100%), 1fr));
  gap: 3px;
  border: 1px solid var(--line);
  background: #ffffff09;
  border-radius: 14px;
  padding: 4px;
}
.renew-period-selector label {
  --selection-mark-size: 14px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  min-height: 40px;
  padding: 4px;
  text-align: center;
  font-size: 0.77rem;
  line-height: 1.2;
  cursor: pointer;
}
.renew-period-selector .chosen {
  background: #203769;
  box-shadow: var(--selected-shadow);
}
.renew-period-selector label:focus-within {
  outline: 2px solid #90b4ff;
}
.cabinet-main .renewal-settings.account-panel {
  background: #0b1124;
  padding: clamp(18px, 2vw, 26px);
}
.renewal-settings .renewal-head img {
  width: 44px;
  height: 44px;
  object-fit: contain;
}
.renewal-settings .renew-explanation {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 0.875rem;
  line-height: 1.55;
}
.renewal-settings .next-debit {
  margin: 14px 0 0;
  gap: 4px 8px;
  padding: 12px 15px;
}
.next-debit > span:first-child {
  flex: 1 1 9rem;
  min-width: 0;
}
.next-debit .amount {
  margin-inline-start: auto;
  white-space: nowrap;
}
.renewal-settings .next-debit small {
  font-size: 0.78rem;
}
.renewal-settings .renew-period-selector legend {
  font-size: 0.875rem;
  padding-bottom: 10px;
}
.renew-period-selector label {
  min-width: 0;
  padding-inline: 1px;
  min-height: 44px;
  overflow-wrap: normal;
  color: #b8c6e0;
}
.renew-period-selector .chosen {
  color: var(--ink);
}
.renew-period-selector label:not(:has(:disabled)):hover {
  background: #263650;
}
.renew-period-selector .chosen:not(:has(:disabled)):hover {
  background: #2b4882;
}
.renew-period-selector label:has(:focus-visible) {
  outline: 3px solid #a6c4ff;
  outline-offset: 1px;
}
.renew-period-selector label:has(:disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}
.renew-switch:focus-visible {
  outline: 3px solid #a6c4ff;
  outline-offset: 3px;
}
@media (max-width: 440px) {
  .renew-period-selector > div {
    grid-template-columns: repeat(auto-fit, minmax(min(44px, 100%), 1fr));
  }
}
.renew-settings-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 4px 10px;
  margin-top: 12px;
}
.renew-settings-footer small {
  color: var(--muted);
}
</style>
