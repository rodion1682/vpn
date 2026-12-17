<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { computed, ref, watch } from 'vue'
import { useSiteSettings } from '@/stores/siteSettings'
import TopUpDialog from '@/components/billing/TopUpDialog.vue'
import PromoCodeField from '@/components/subscription/PromoCodeField.vue'
import { apiFeatures } from '@/config/apiFeatures'
import { useCurrencyStore } from '@/stores/currency'
import OrderBreakdown from './components/OrderBreakdown.vue'
import OrderReview from './components/OrderReview.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'
import { useCheckout } from './composables/useCheckout'
import CartItems from './components/CartItems.vue'
import { isSubscriptionItem } from '@/utils/orderItems'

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
  removeDraft,
  changeSubscription,
  removeItem,
  purchase,
  resend,
  reload,
  clearDraftPromo,
} = useCheckout()

const selection = computed(() => (pending.value ? null : draft.value))

const cartSelection = computed(() =>
  selection.value && state.value === 'draft-promo-rate-limited'
    ? { ...selection.value, lines: [] }
    : selection.value,
)
const addOns = computed(
  () =>
    !selection.value &&
    !!cart.value?.items.length &&
    !cart.value.items.some(isSubscriptionItem),
)
const cartName = computed(() =>
  addOns.value ? t('checkout_screen_add_on_cart') : t('account_cart'),
)
const confirmedPrice = computed(
  () => pending.value ?? (draft.value ? null : price.value),
)

const messageTone = computed(() => {
  if (message.value === 'common_sent') return 'success'
  return ['common_changed', 'common_cart_empty'].includes(message.value)
    ? 'info'
    : 'error'
})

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
      {{ addOns ? t('checkout_screen_subtitle') : t('common_checkout_help') }}
    </p>
  </header>
  <div class="checkout-grid">
    <CartItems
      :cart="cart"
      :cart-name="cartName"
      :state="state === 'draft-promo-rate-limited' ? 'ready' : state"
      :add-ons="addOns"
      :can-remove="!pending"
      :selection="cartSelection"
      :busy="busy"
      @remove="removeItem"
      @remove-selection="removeDraft"
      @change-subscription="changeSubscription"
    />
    <section v-enter-view class="glass checkout-panel">
      <h2>
        {{ addOns ? t('checkout_screen_total') : t('common_summary_total') }}
      </h2>
      <BaseNotice
        v-if="state === 'draft-promo-rate-limited'"
        tone="error"
        :title="t('common_too_many_requests')"
        :message="t('promo_remove_to_continue')"
      >
        <template #actions>
          <BaseButton @click="clearDraftPromo">{{
            t('promo_clear')
          }}</BaseButton>
          <BaseButton @click="reload">{{ t('common_retry') }}</BaseButton>
        </template>
      </BaseNotice>
      <BaseAsyncNotice
        v-else-if="state !== 'ready'"
        :state="state"
        @retry="reload"
      >
        <template #loading>
          <CabinetSkeleton layout="rows" :count="2" action />
        </template>
      </BaseAsyncNotice>
      <template v-else>
        <div v-if="selection || !price" class="key-row">
          <span>{{ t('common_balance') }}</span>
          <b>{{ money(balance) }}</b>
        </div>
        <template v-if="selection">
          <p v-if="cart?.items.length">{{ t('common_confirm_replace') }}</p>
          <div class="key-row selection-total">
            <span>{{ t('common_total') }}</span>
            <strong>{{ money(selection.total) }}</strong>
          </div>
          <BaseAsyncNotice v-if="busy && !cart?.items.length" state="loading" />
          <BaseButton
            v-else
            variant="primary"
            wide
            :disabled="busy"
            @click="applyDraft"
          >
            {{
              t(
                cart?.items.length
                  ? 'checkout_replace_cart'
                  : 'account_add_to_cart',
              )
            }}
          </BaseButton>
        </template>
        <OrderBreakdown
          v-if="confirmedPrice"
          :add-ons="addOns && !pending"
          :base-total="cart?.price?.total"
          :lines="confirmedPrice.lines"
          :item-count="cart?.items.length"
          :total="confirmedPrice.total"
        />
        <PromoCodeField
          v-if="
            apiFeatures.promoCodes && !draft && !pending && cart?.items.length
          "
          v-model="promoCode"
          :state="promoState"
          :invalid="invalidPromo"
          :currency="currency.selectedCode"
        />
        <BaseAsyncNotice
          v-if="
            !draft &&
            !pending &&
            !invalidPromo &&
            ['loading', 'error'].includes(promoState)
          "
          :state="promoState"
          @retry="retryPromo"
        />
        <OrderReview
          v-if="confirmedPrice"
          ref="payControl"
          :balance="balance"
          :total="confirmedPrice.total"
          :busy="busy"
          @purchase="purchase"
        />
        <BaseNotice
          v-if="shortfall"
          tone="error"
          :title="t('common_shortfall') + ' · ' + money(shortfall)"
        >
          <template #actions>
            <BaseButton
              variant="link"
              :to="{
                path: '/account/top-ups',
                query: {
                  amount: shortfall.amount,
                  currency: shortfall.currency,
                },
              }"
              >{{ t('account_topups') }} →</BaseButton
            >
          </template>
        </BaseNotice>
        <BaseFormError v-else-if="message === 'common_validation_failed'" />
        <BaseNotice
          v-else-if="message"
          :tone="messageTone"
          :title="t(message)"
        />
        <BaseButton
          v-if="message === 'common_email_not_verified'"
          variant="text"
          :disabled="busy"
          @click="resend"
        >
          {{ t('common_resend') }}
        </BaseButton>
      </template>
      <nav v-if="!cart?.items.length || draft" class="form-links">
        <RouterLink to="/account/buy">{{ t('common_nav_builder') }}</RouterLink>
        <RouterLink to="/account">{{ t('common_account') }}</RouterLink>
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
@media (max-width: 1000px) {
  .checkout-grid {
    grid-template-columns: 1fr;
  }
}
.cabinet-main .checkout-panel {
  border-radius: 24px;
  padding: clamp(20px, 1.5vw, 26px);
  background: #080e23 url('/art/v2/cart-summary.webp') center/100% 100%;
}
.checkout-grid h2 {
  font-size: 1.25rem;
}
.selection-total strong {
  font-size: clamp(1.7rem, 2.1vw, 2rem);
  line-height: 1.15;
}
</style>
