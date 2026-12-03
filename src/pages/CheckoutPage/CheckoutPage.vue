<script setup>
import CartItems from './components/CartItems.vue'
import { ref, computed, watch } from 'vue'
import { useSiteSettings } from '@/stores/content/siteSettings'
import TopUpDialog from '@/features/billing/TopUpDialog.vue'
import PromoCodeField from '@/features/subscription/PromoCodeField.vue'
import { apiFeatures } from '@/api/features'
import { useCurrencyStore } from '@/stores/preferences/currency'
import OrderReview from './components/OrderReview.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useCheckout } from './composables/useCheckout'

const currency = useCurrencyStore()
const { t, money } = useDisplay()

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
const cartName = computed(() =>
  addOns.value ? t('checkoutScreen.addOnCart') : t('cab.cart'),
)

const payControl = ref(null)

function restorePayFocus() {
  payControl.value?.focus()
}

const site = useSiteSettings()
const topUp = ref(null)
let shownShortfall = null

const methods = computed(() =>
  (site.settings?.payment_methods || []).filter(row => row.available !== false),
)
const canTopUp = computed(() =>
  Boolean(site.settings?.custom_top_up && methods.value.length),
)

watch([shortfall, topUp, canTopUp], showShortfallDialog, { flush: 'post' })

function showShortfallDialog() {
  const missing = shortfall.value
  if (!missing) {
    shownShortfall = null
    return
  }
  if (!topUp.value || !canTopUp.value || shownShortfall === missing) return
  topUp.value.showModal(missing, true)
  shownShortfall = missing
}
</script>

<template>
  <header v-enter-view class="cabinet-title">
    <h1>{{ cartName }}</h1>
    <p>
      {{ addOns ? t('checkoutScreen.subtitle') : t('checkoutHelp') }}
    </p>
  </header>
  <div class="checkout-grid">
    <CartItems
      :cart="cart"
      :cart-name="cartName"
      :state="state"
      :add-ons="addOns"
      :can-remove="!pending && !draft"
      :has-draft="!!draft"
      :busy="busy"
      @remove="removeItem"
    />
    <section v-enter-view class="glass checkout-panel">
      <h2>{{ addOns ? t('checkoutScreen.total') : t('summaryTotal') }}</h2>
      <BaseAsyncNotice
        v-if="state !== 'ready'"
        :state="state"
        @retry="reload"
      />
      <template v-else>
        <div v-if="draft || !price" class="key-row">
          <span>{{ t('balance') }}</span>
          <b>{{ money(balance) }}</b>
        </div>
        <template v-if="draft && !pending">
          <p>{{ t('confirmReplace') }}</p>
          <div class="key-row">
            <span>{{ t('total') }}</span>
            <strong>{{ money(draft.total) }}</strong>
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
.checkout-grid h2 {
  font-size: 1.55rem;
}
@media (max-width: 1000px) {
  .checkout-grid {
    grid-template-columns: 1fr;
  }
}
.cabinet-main .checkout-panel {
  border-radius: 24px;
  padding: clamp(20px, 1.5vw, 28px);
  background: linear-gradient(145deg, #0b1222ee, #050a1fef);
}
.checkout-grid h2 {
  font-size: 1.25rem;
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
.cabinet-main .checkout-panel {
  background: #080e23 url('/art/v2/cart-summary.webp') center/100% 100%;
}
</style>
