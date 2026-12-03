<script setup>
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  ChartIcon,
  LaptopIcon,
  CartIcon,
  CloseIcon,
  InfoIcon,
} from '@/components/icons'
import { trafficLabel } from '@/features/subscription/catalog'
import { useAccountResource } from '@/pages/AccountPage/composables/useAccountResource'
import { ref, computed, watch } from 'vue'
import { useSiteSettings } from '@/stores/content/siteSettings'
import TopUpDialog from '@/features/billing/TopUpDialog.vue'
import PromoCodeField from '@/features/subscription/PromoCodeField.vue'
import { apiFeatures } from '@/api/features'
import { useCurrencyStore } from '@/stores/preferences/currency'
const currency = useCurrencyStore()
import OrderReview from './components/OrderReview.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useCheckout } from './composables/useCheckout'
const { t, money, country } = useDisplay()

const {
  cart,
  promoCode,
  invalidPromo,
  price,
  promoState,
  retryPromo,
  balance,
  state,
  busy,
  message,
  shortfall,
  draft,
  pending,
  applyDraft,
  removeItem,
  purchase,
  resend,
  reload,
} = useCheckout()
const addOns = computed(
  () =>
    !!cart.value?.items.length &&
    cart.value.items.every(
      item => !['new_subscription', 'renewal'].includes(item.type),
    ),
)
const { data: subscription } = useAccountResource(() =>
  addOns.value ? '/subscription' : null,
)
function trafficSize(item) {
  return item.traffic_mb != null ? item.traffic_mb / 1024 : item.traffic_gb
}
function itemTitle(item) {
  if (item.type === 'add_devices' && item.device_limit)
    return 'Устройства: до ' + item.device_limit
  if (item.type === 'change_traffic_package' && trafficSize(item))
    return 'Трафик: ' + trafficLabel(trafficSize(item)) + ' в месяц'
  return t('actions.' + item.type)
}
function itemDetail(item) {
  if (item.type === 'add_devices' && subscription.value?.device_limit)
    return 'было до ' + subscription.value.device_limit
  const oldTraffic =
    subscription.value &&
    trafficSize({
      traffic_mb: subscription.value.traffic_package_mb,
      traffic_gb: subscription.value.traffic_package_gb,
    })
  if (item.type === 'change_traffic_package' && oldTraffic)
    return 'было ' + trafficLabel(oldTraffic)
  return [
    item.locations
      ?.map(location => location.city)
      .filter(Boolean)
      .join(', '),
    item.tier,
    item.type !== 'add_devices' &&
      item.device_limit &&
      t('ticketDevices', item.device_limit),
    item.type !== 'change_traffic_package' &&
      trafficSize(item) &&
      trafficLabel(trafficSize(item)),
  ]
    .filter(Boolean)
    .join(' · ')
}
function validUntil(item) {
  const sub = subscription.value
  if (!sub || !addOns.value) return ''
  const date =
    item.type === 'add_traffic' ? sub.traffic?.resets_at : sub.expires_at
  if (!date) return ''
  const period =
    item.type !== 'add_traffic' && sub.days_left != null
      ? 'за ' + t('cab.days', sub.days_left) + ' '
      : ''
  return (
    period +
    'до ' +
    new Date(date).toLocaleDateString('ru', { day: 'numeric', month: 'long' })
  )
}
const cartName = computed(() =>
  addOns.value ? 'Корзина докупок' : t('cab.cart'),
)
const payControl = ref(null)
function restorePayFocus() {
  payControl.value?.focus()
}
const site = useSiteSettings(),
  topUp = ref(null)
const methods = computed(() =>
  (site.settings?.payment_methods || []).filter(row => row.available !== false),
)
watch(
  [shortfall, topUp],
  ([missing, dialog]) => {
    if (
      missing &&
      dialog &&
      site.settings?.custom_top_up &&
      methods.value.length
    )
      dialog.showModal(missing, true)
  },
  { flush: 'post' },
)
</script>

<template>
  <header v-enter-view class="cabinet-title">
    <h1>{{ cartName }}</h1>
    <p>
      {{
        addOns
          ? 'Страны, устройства, Premium и трафик к текущей подписке.'
          : t('checkoutHelp')
      }}
    </p>
  </header>
  <div class="checkout-grid">
    <section v-enter-view class="glass checkout-items">
      <header class="cart-heading">
        <img src="/art/v2/cart-icon.webp" width="48" height="48" alt="" />
        <h2>{{ cartName }}</h2>
        <small v-if="cart?.items.length">{{
          t('cab.cartPositions', cart.items.length)
        }}</small>
      </header>
      <p v-if="state === 'loading'">{{ t('loading') }}</p>
      <template v-else-if="state === 'ready'">
        <article v-for="item in cart?.items" :key="item.id" class="cart-row">
          <BaseCountryFlag
            v-if="
              item.type === 'add_locations' && item.locations?.[0]?.country_code
            "
            :code="item.locations[0].country_code"
          />
          <span v-else class="cart-icon"
            ><SvgIcon
              :icon="
                item.type === 'add_devices'
                  ? LaptopIcon
                  : ['add_traffic', 'change_traffic_package'].includes(
                        item.type,
                      )
                    ? ChartIcon
                    : CartIcon
              "
          /></span>
          <div>
            <b v-if="item.type === 'add_locations' && item.locations?.length">{{
              (item.locations.length === 1 ? 'Страна: ' : 'Страны: ') +
              item.locations.map(country).join(', ')
            }}</b>
            <b v-else>{{ itemTitle(item) }}</b><small>{{
              itemDetail(item)
            }}</small
            ><small class="mobile-validity">{{ validUntil(item) }}</small>
          </div>
          <small v-if="validUntil(item)" class="item-validity">{{
            validUntil(item)
          }}</small><b v-if="item.amount">{{ money(item.amount) }}</b
          ><BaseButton
            v-if="!pending && !draft"
            variant="plain"
            class="remove-cart"
            :aria-label="t('cab.remove')"
            :disabled="busy"
            @click="removeItem(item)"
            ><SvgIcon :icon="CloseIcon"
          /></BaseButton>
        </article>
        <p v-if="!cart?.items.length">
          {{ t(draft ? 'confirmReplace' : 'cart_empty') }}
        </p>
      </template>
      <p v-if="addOns" class="cart-terms">
        <SvgIcon :icon="InfoIcon" />Стоимость докупок рассчитана для текущей
        подписки. Разовый трафик действует до обновления счётчика.
      </p>
      <BaseButton v-else to="/account/buy">{{ t('navBuilder') }}</BaseButton>
    </section>
    <section v-enter-view class="glass checkout-panel">
      <h2>{{ addOns ? 'Итого' : t('summaryTotal') }}</h2>
      <BaseAsyncNotice
        v-if="state !== 'ready'"
        :state="state"
        @retry="reload"
      />
      <template v-else>
        <div v-if="draft || !price" class="key-row">
          <span>{{ t('balance') }}</span><b>{{ money(balance) }}</b>
        </div>
        <template v-if="draft && !pending">
          <p>{{ t('confirmReplace') }}</p>
          <div class="key-row">
            <span>{{ t('total') }}</span><strong>{{
              money(draft.total)
            }}</strong>
          </div>
          <BaseButton
            variant="primary"
            wide
            :disabled="busy"
            @click="applyDraft"
          >
            {{ t('useConfig') }}
          </BaseButton>
        </template>
        <PromoCodeField
          v-if="
            apiFeatures.promoCodes && !draft && !pending && cart?.items.length
          "
          v-model="promoCode"
          :invalid="invalidPromo"
          :currency="currency.selectedCode"
        />
        <BaseAsyncNotice
          v-if="!draft && !pending && ['loading', 'error'].includes(promoState)"
          :state="promoState"
          @retry="retryPromo"
        />
        <OrderReview
          v-if="(!draft && price) || pending"
          ref="payControl"
          :add-ons="addOns && !pending"
          :base-total="cart?.price?.total"
          :balance="balance"
          :lines="pending ? pending.lines : price?.lines"
          :total="pending?.total || price.total"
          :busy="busy"
          @purchase="purchase"
        />
        <div v-if="shortfall" class="notice" role="status">
          {{ t('shortfall') }} · {{ money(shortfall) }}
          <RouterLink
            :to="{
              path: '/account/top-ups',
              query: { amount: shortfall.amount, currency: shortfall.currency },
            }"
            >{{ t('cab.topups') }} →</RouterLink
          >
        </div>
        <p v-else-if="message" class="notice" role="status">{{ t(message) }}</p>
        <BaseButton
          v-if="message === 'email_not_verified'"
          variant="text"
          :disabled="busy"
          @click="resend"
        >
          {{ t('resend') }}
        </BaseButton>
      </template>
      <nav v-if="!cart?.items.length || draft" class="form-links">
        <RouterLink to="/account/buy">{{ t('navBuilder') }}</RouterLink>
        <RouterLink to="/account">{{ t('account') }}</RouterLink>
      </nav>
    </section>
    <TopUpDialog
      ref="topUp"
      @closed="restorePayFocus"
      :methods="methods"
      :limits="site.settings?.custom_top_up"
    />
  </div>
</template>
<style scoped>
.checkout-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(270px, 1fr);
  gap: 24px;
  align-items: start;
}
.checkout-items {
  padding: clamp(20px, 2vw, 32px);
}
.checkout-grid h2 {
  font-size: 1.55rem;
}
.checkout-items > img {
  float: left;
  margin-right: 12px;
  width: 44px;
}
.checkout-items > h2 {
  min-height: 48px;
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}
.cart-row {
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 16px 0;
  border-top: 1px solid var(--line);
}
.cart-row {
  --flag-size: 40px;
}
.cart-icon {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  height: 40px;
  border: 1px solid #576d9c;
  border-radius: 12px;
  color: #bcd3ff;
  background: #17284d;
}
.cart-icon svg {
  width: 20px;
  height: 20px;
}
.cart-row > div {
  overflow-wrap: anywhere;
  min-width: 0;
  flex: 1;
}
.cart-row small {
  display: block;
  color: var(--muted);
}
.checkout-items > .button {
  margin-top: 20px;
}
@media (max-width: 550px) {
  .cart-row {
    display: grid;
    grid-template-columns: 32px minmax(0, 1fr) auto;
    gap: 8px;
    --flag-size: 32px;
  }
  .cart-icon {
    height: 32px;
  }
  .cart-row > button {
    grid-column: 2 / -1;
    justify-self: start;
  }
}
@media (max-width: 1000px) {
  .checkout-grid {
    grid-template-columns: 1fr;
  }
}
.cabinet-main .checkout-items,
.cabinet-main .checkout-panel {
  border-radius: 24px;
  padding: clamp(20px, 1.5vw, 28px);
  background: linear-gradient(145deg, #0b1222ee, #050a1fef);
}
.cart-heading {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}
.cart-heading small {
  margin-left: auto;
  color: var(--muted);
}
.checkout-grid h2 {
  font-size: 1.25rem;
}
.cart-row {
  min-height: 77px;
}
.cart-row b {
  font-weight: 620;
}
.cart-row > b {
  white-space: nowrap;
}
.remove-cart {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #ffffff0e;
  color: #b9c9e6;
  flex: none;
}
.cart-terms {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 0.88rem;
  color: #c1cee4;
  background: #121e3a;
  padding: 16px;
  border-radius: 16px;
  margin-top: 16px;
}
.cabinet-main .checkout-items {
  background: #080e23 url('/art/v2/cart-items.webp') center/100% 100%;
}
.cabinet-main .checkout-panel {
  background: #080e23 url('/art/v2/cart-summary.webp') center/100% 100%;
}
@media (max-width: 550px) {
  .cart-row {
    grid-template-columns: 30px minmax(0, 1fr) auto 32px;
  }
  .cart-row > button {
    grid-column: auto;
    width: 32px;
    height: 40px;
  }
  .cart-row small {
    font-size: 0.77rem;
  }
  .cart-heading {
    flex-wrap: wrap;
  }
}
.cart-row .mobile-validity {
  display: none;
}
.item-validity {
  font-size: 0.8rem;
  margin-inline-end: clamp(4px, 2vw, 40px);
}
@media (max-width: 1100px) {
  .cart-row .item-validity {
    display: none;
  }
  .cart-row .mobile-validity:not(:empty) {
    display: block;
    font-size: 0.75rem;
  }
}
</style>
