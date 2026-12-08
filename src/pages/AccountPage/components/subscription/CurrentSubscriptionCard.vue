<script setup>
import { computed, onWatcherCleanup, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { apiFeatures } from '@/config/apiFeatures'
import { useCurrencyStore } from '@/stores/currency'
import { useDisplay } from '@/composables/useDisplay'
import { periodLabel, trafficLabel } from '@/utils/subscriptionCatalog'
import BaseButton from '@/components/base/BaseButton.vue'
import InvoiceDownload from '../billing/InvoiceDownload.vue'

const props = defineProps({
  subscription: { type: Object, required: true },
  plans: { type: Array, default: () => [] },
})

const { t, money, locale } = useDisplay()
const { selectedCode, status: currencyStatus } = storeToRefs(useCurrencyStore())
const order = ref(null)
const subscriptionId = computed(() => props.subscription.id)
const startedAt = computed(() => toSecond(props.subscription.started_at))
const expiry = computed(() => formatDate(props.subscription.expires_at))

const orderTitle = computed(() => {
  const item = order.value?.item
  if (!item) return ''
  const plan = props.plans.find(row => row.period === item.period)
  const title = item.tier
    ? item.tier.charAt(0).toUpperCase() + item.tier.slice(1)
    : t(
        item.type === 'renewal'
          ? 'cart_action_renewal'
          : 'subscription_info_current',
      )
  return [title, periodLabel(plan)].filter(Boolean).join(' · ')
})
const orderTotal = computed(
  () => order.value?.display_price?.total ?? order.value?.price?.total,
)
const invoicePath = computed(() =>
  apiFeatures.invoices && order.value?.id
    ? '/orders/' + encodeURIComponent(order.value.id) + '/download'
    : '',
)

watch([subscriptionId, startedAt, selectedCode, currencyStatus], refreshOrder, {
  immediate: true,
})

function toSecond(value) {
  return Math.floor(Date.parse(value) / 1000)
}

function formatDate(value) {
  const date = Date.parse(value)
  if (!Number.isFinite(date)) return ''
  return new Intl.DateTimeFormat(locale.value, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

async function refreshOrder() {
  order.value = null
  if (!Number.isFinite(startedAt.value) || currencyStatus.value !== 'ready')
    return

  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  const { signal } = controller
  const currency = selectedCode.value
  const started = startedAt.value
  const token = sessionToken()

  try {
    const latest = await findLatestOrder(started, {
      currency,
      signal,
      privateRequest: true,
    })
    if (!signal.aborted && token === sessionToken()) order.value = latest
  } catch {
    if (!signal.aborted && token === sessionToken()) order.value = null
  }
}

async function findLatestOrder(started, request) {
  for (let page = 1; ; page++) {
    const result = await api('/orders?status=paid&page=' + page, request)
    const rows = result?.data || []
    for (const row of rows) {
      const created = toSecond(row.created_at)
      if (
        !Number.isFinite(created) ||
        created < started ||
        row.status !== 'paid'
      )
        continue
      const item = row.items?.find(({ type }) =>
        ['new_subscription', 'renewal'].includes(type),
      )
      if (item) return { ...row, item }
    }
    const oldest = toSecond(rows.at(-1)?.created_at)
    if (!rows.length || oldest < started || !(page < result.meta?.last_page))
      return null
  }
}
</script>

<template>
  <section v-enter-view class="glass account-panel current-subscription">
    <h2>{{ t('subscription_info_current') }}</h2>
    <div class="current-details">
      <div class="current-line">
        <strong class="current-tier">{{ subscription.tier }}</strong>
        <span class="eyebrow"
          ><i></i>{{ t('common_' + subscription.status) }}</span
        >
      </div>
      <div v-if="expiry" class="current-expiry">
        <span>{{ t('common_until') }}</span>
        <time :datetime="subscription.expires_at">{{ expiry }}</time>
      </div>
      <small>
        {{ t('common_ticket_devices', subscription.device_limit) }} ·
        {{ trafficLabel(subscription.traffic_package_gb) }}
        {{ t('subscription_hero_per_month') }}
      </small>
    </div>
    <div v-if="order" class="current-order">
      <div class="order-meta">
        <span>{{
          t('subscription_info_order_number', { number: order.number })
        }}</span>
        <time :datetime="order.created_at">{{
          formatDate(order.created_at)
        }}</time>
      </div>
      <div class="current-line">
        <strong>{{ orderTitle }}</strong>
        <b v-if="orderTotal">{{ money(orderTotal) }}</b>
      </div>
    </div>
    <InvoiceDownload
      v-if="invoicePath"
      :path="invoicePath"
      :filename="'order-' + order.number"
      :label="t('subscription_info_invoice')"
      variant="secondary"
      show-icon
    />
    <BaseButton v-else to="/account/connect">{{
      t('common_nav_apps')
    }}</BaseButton>
  </section>
</template>

<style scoped>
.current-tier {
  text-transform: capitalize;
}
.current-line,
.current-expiry,
.order-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
}
.current-subscription.account-panel {
  padding: clamp(18px, 2vw, 26px);
}
.current-details,
.current-order {
  padding: 12px 15px;
  border-radius: 15px;
  background: #ffffff0b;
}
.current-expiry,
.order-meta {
  color: var(--muted);
  font-size: 0.84rem;
}
.current-expiry {
  margin-top: 8px;
}
.current-expiry time {
  color: var(--ink);
  font-weight: 600;
}
.current-subscription small {
  display: block;
  margin-top: 5px;
  color: var(--muted);
}
.current-order {
  margin-top: 10px;
}
.order-meta {
  margin-bottom: 5px;
}
.current-subscription h2 {
  margin-bottom: 12px;
}
.current-subscription :deep(.button) {
  width: 100%;
  justify-content: center;
  min-height: 44px;
  margin-top: 14px;
  border-color: var(--line);
  background: #ffffff0b;
}
</style>
