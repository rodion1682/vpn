<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { useRoute, useRouter } from 'vue-router'
import { computed, ref, shallowRef, watch } from 'vue'
import OrderHistory from './OrderHistory.vue'
import { useSiteSettings } from '@/stores/siteSettings'
import { useAccountStore } from '@/stores/accountOverview'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BalanceHistory from './BalanceHistory.vue'
import DepositHistory from './DepositHistory.vue'
import TopUpDialog from '@/components/billing/TopUpDialog.vue'

const route = useRoute()
const router = useRouter()

function clearFundingQuery() {
  if (!('fund' in route.query || 'amount' in route.query)) return

  const { fund, amount, currency, ...query } = route.query

  router.replace({ path: route.path, query, hash: route.hash })
}

const { t, money, fullDate } = useDisplay()
const site = useSiteSettings()
const account = useAccountStore()
const dialog = ref(null)

function openTopUp(event, preset) {
  event.currentTarget.focus({ preventScroll: true })
  dialog.value.showModal(preset)
}

const histories = [
  { id: 'statement', title: 'funds_statement', component: BalanceHistory },
  { id: 'deposits', title: 'funds_deposits', component: DepositHistory },
  { id: 'orders', title: 'funds_orders', component: OrderHistory },
]
const historyView = computed(() => route.query.view)
const activeHistory = shallowRef(historyForView(historyView.value))
const historyTabs = ref(null)
const historyTotals = ref({})

function rememberHistoryTotal(tab, total) {
  historyTotals.value[tab] = total
}

watch(historyView, showHistoryView)

function historyForView(view) {
  return histories.find(tab => tab.id === view) || histories[1]
}

function showHistoryView(view) {
  activeHistory.value = historyForView(view)
}

function navigateHistory(event, index) {
  const last = histories.length - 1
  const destination = {
    ArrowLeft: (index + last) % histories.length,
    ArrowRight: (index + 1) % histories.length,
    Home: 0,
    End: last,
  }[event.key]

  if (destination == null) return
  event.preventDefault()
  activeHistory.value = histories[destination]
  historyTabs.value.querySelectorAll('[role=tab]')[destination].focus()
}

const methods = computed(() =>
  (site.settings?.payment_methods || []).filter(m => m.available !== false),
)
const unavailable = computed(() =>
  (site.settings?.all_payment_methods || []).filter(
    row => row.available === false,
  ),
)

watch(fundingRequest, openRequestedTopUp, { flush: 'post' })

function fundingRequest() {
  const { amount, currency, fund } = route.query
  return { modal: dialog.value, amount, currency, fund }
}

function openRequestedTopUp({ modal, amount, currency, fund }) {
  if (!modal) return
  if (amount && currency)
    modal.showModal({ amount: Number(amount), currency }, true)
  else if (fund === '1') modal.showModal()
}
</script>
<template>
  <div class="account-grid">
    <section v-enter-view class="glass account-panel wallet-panel">
      <img src="/art/v2/wallet.webp" alt="" width="230" height="230" />
      <p class="funds-label">{{ t('funds_available') }}</p>
      <p class="amount" v-if="account.balance">{{ money(account.balance) }}</p>
      <div v-else class="amount">
        <BaseAsyncValue :state="account.balanceState" width="7ch" />
      </div>
      <small v-if="account.balance && account.balanceState !== 'ready'">{{
        t('common_last_known_balance')
      }}</small>
      <p class="wallet-description">{{ t('funds_description') }}</p>
      <div class="topup-actions">
        <BaseAsyncNotice
          v-if="site.status === 'loading' && !methods.length"
          state="loading"
          class="topup-skeleton"
        >
          <template #loading>
            <CabinetSkeleton layout="options" :count="3" :columns="3" />
          </template>
        </BaseAsyncNotice>
        <BaseButton
          v-if="methods.length && site.settings?.custom_top_up"
          variant="primary"
          @click="openTopUp"
          >{{ t('account_add_funds') }}</BaseButton
        >
        <template v-if="methods.length">
          <BaseButton
            v-for="preset in site.settings?.custom_top_up?.presets || []"
            :key="preset.amount"
            @click="openTopUp($event, preset)"
            >{{ money(preset) }}</BaseButton
          >
        </template>
      </div>
      <p v-if="site.status === 'ready' && !methods.length">
        {{ t('account_no_methods') }}
      </p>
      <p v-for="row in unavailable" :key="row.code" class="muted">
        {{ row.title }} {{ t('funds_currency_unavailable') }}
      </p>
    </section>
    <section
      v-if="account.nextCharge || account.subscription"
      v-enter-view
      class="glass account-panel next-charge"
    >
      <h2 class="charge-heading">
        <img src="/art/period.webp" alt="" width="50" height="50" />{{
          t('funds_next_charge')
        }}
      </h2>
      <template v-if="account.nextCharge">
        <p>
          {{ fullDate(account.nextCharge.at) }}
        </p>
        <strong class="amount">{{ money(account.nextCharge.amount) }}</strong>
        <p v-if="account.nextCharge.covered" class="covered">
          {{
            account.balance?.currency === account.nextCharge.amount.currency &&
            account.balance.amount >= account.nextCharge.amount.amount
              ? t('funds_sufficient_with_remainder', {
                  remainder: money({
                    ...account.balance,
                    amount:
                      account.balance.amount - account.nextCharge.amount.amount,
                  }),
                })
              : t('funds_sufficient')
          }}
        </p>
        <BaseNotice
          v-else-if="account.nextCharge.shortfall"
          tone="error"
          :title="
            t('funds_shortfall') + ' ' + money(account.nextCharge.shortfall)
          "
        />
      </template>
      <p v-else>
        {{
          account.subscription.auto_renew
            ? t('funds_renewal_enabled')
            : t('funds_renewal_disabled')
        }}
      </p>
      <BaseButton variant="link" to="/account/subscription">{{
        t('funds_configure_renewal')
      }}</BaseButton>
    </section>
  </div>
  <section v-enter-view class="glass account-panel funds-history">
    <div class="history-heading">
      <h2>{{ t('funds_history') }}</h2>
      <div
        ref="historyTabs"
        role="tablist"
        :aria-label="t('funds_activity')"
        class="history-tabs"
      >
        <BaseButton
          variant="plain"
          v-for="(tab, index) in histories"
          :key="tab.id"
          type="button"
          role="tab"
          :id="'history-tab-' + tab.id"
          aria-controls="funds-history-content"
          :aria-selected="activeHistory.id === tab.id"
          :show-selection="false"
          :tabindex="activeHistory.id === tab.id ? 0 : -1"
          @click="activeHistory = tab"
          @keydown="navigateHistory($event, index)"
        >
          {{ t(tab.title) }}
          <small v-if="historyTotals[tab.id] != null">{{
            historyTotals[tab.id]
          }}</small>
        </BaseButton>
      </div>
    </div>
    <div
      id="funds-history-content"
      role="tabpanel"
      :aria-labelledby="'history-tab-' + activeHistory.id"
      tabindex="0"
    >
      <KeepAlive>
        <component
          :is="activeHistory.component"
          @total="rememberHistoryTotal"
        />
      </KeepAlive>
    </div>
  </section>
  <TopUpDialog
    ref="dialog"
    @closed="clearFundingQuery"
    :methods="methods"
    :limits="site.settings?.custom_top_up"
  />
</template>
<style scoped>
.topup-skeleton {
  --skeleton-option-height: 50px;
  width: 350px;
  max-width: 100%;
}
.cabinet-main .wallet-panel {
  background: #09152e url('/art/v2/funds-panel.webp') center/100% 100%;
}
.cabinet-main .next-charge {
  background: #09152e url('/art/v2/next-charge.webp') center/100% 100%;
}
.wallet-panel img {
  width: min(35%, 190px);
  float: right;
}
.wallet-panel {
  min-height: clamp(180px, 16vw, 270px);
}
.wallet-panel .amount {
  font-size: clamp(2.4rem, 3.8vw, 3.8rem);
  margin-block: 12px;
}
.cabinet-main .wallet-panel .amount {
  color: var(--ink);
}
.cabinet-main .wallet-panel .wallet-description {
  width: min(420px, 65%);
  line-height: 1.55;
  margin-bottom: 0;
}
.cabinet-main .topup-actions {
  gap: 10px;
}
.topup-actions .button {
  min-height: 50px;
  border-radius: 16px;
}
.cabinet-main .next-charge,
.cabinet-main .funds-history {
  padding: clamp(18px, 1.5vw, 28px);
}
.next-charge .charge-heading {
  gap: 12px;
  margin-bottom: 14px;
}
.charge-heading img {
  width: 44px;
  height: 36px;
  object-fit: cover;
}
.next-charge > p {
  margin: 0 0 4px;
}
.next-charge .covered {
  margin-top: 14px;
}
.topup-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.next-charge {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.next-charge a {
  margin-top: auto;
  padding-top: 18px;
}
.covered {
  color: var(--cyan);
}
.history-heading,
.history-tabs {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.history-heading {
  justify-content: space-between;
  margin-bottom: 14px;
}
.history-heading h2 {
  margin: 0;
}
.history-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--muted);
  min-height: 40px;
  padding: 8px 14px;
  border-radius: 12px;
  background: #ffffff0b;
}
.history-tabs small {
  font-size: 0.78rem;
  opacity: 0.78;
}
.history-tabs button[aria-selected='true'] {
  color: #0a1430;
  background: #fff;
  box-shadow: none;
}
.funds-history :deep(#funds-history-content > section) {
  background: none;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  padding: 0;
  margin: 0;
}
.funds-history :deep(#funds-history-content > section > h2),
.funds-history :deep(#funds-history-content .balance-heading) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
@media (max-width: 480px) {
  .history-heading {
    align-items: flex-start;
    flex-direction: column;
  }
  .history-tabs {
    gap: 4px;
  }
  .history-tabs button {
    font-size: 0.77rem;
    padding-inline: 9px;
  }
}
.charge-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}
.wallet-panel {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.wallet-panel img {
  position: absolute;
  z-index: -1;
  right: 0;
  top: -10px;
  width: min(34%, 230px);
  float: none;
}
.wallet-panel :is(p, .amount) {
  max-width: 65%;
}
.wallet-panel .funds-label {
  font-size: 0.94rem;
  color: var(--muted);
}
.wallet-panel .amount {
  font-weight: 720;
  line-height: 1.1;
}
.topup-actions {
  margin-top: 22px;
}
.topup-actions .button {
  margin: 0;
}
.cabinet-main .next-charge .covered {
  color: #49ddcf;
}
.cabinet-main .next-charge .amount {
  font-size: 1.9rem;
}
@media (min-width: 821px) {
  .wallet-panel {
    min-height: 297px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .wallet-panel .funds-label {
    margin-bottom: 0;
  }
  .wallet-panel .topup-actions {
    margin-top: auto;
    padding-top: 16px;
  }
}
</style>
