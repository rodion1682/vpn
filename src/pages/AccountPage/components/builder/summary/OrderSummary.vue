<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { saveCheckoutDraft } from '@/storage/checkout'
import PromoCodeField from '@/components/subscription/PromoCodeField.vue'
import { apiFeatures } from '@/config/apiFeatures'
import { periodLabel } from '@/utils/subscriptionCatalog'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseLoadError from '@/components/base/BaseLoadError.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  ArrowUpIcon,
  ArrowUpRightIcon,
  ArrowRightIcon,
} from '@/components/icons/index.js'
import { computed } from 'vue'
import SubscriptionBreakdown from '@/components/subscription/SubscriptionBreakdown.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import { useCurrencyStore } from '@/stores/currency'
import { scrollToSection } from '@/utils/sectionScroll'
import { useAccountStore } from '@/stores/accountOverview'
import { useRouter } from 'vue-router'

const { t, money, country } = useDisplay()
const store = useBuilder()
const currencyStore = useCurrencyStore()
const router = useRouter()
const account = useAccountStore()

const quotePrice = computed(() => store.quote && money(store.quote.total))
const balanceAfter = computed(() => {
  const total = store.quote?.total
  const funds = account.balance
  if (
    account.balanceState !== 'ready' ||
    !total ||
    funds?.currency !== total.currency
  )
    return ''

  const remainder = funds.amount - total.amount
  return remainder >= 0
    ? money({ currency: total.currency, amount: remainder })
    : ''
})
const summaryPeriod = computed(() => {
  const plan = store.plan
  if (store.sections.plans !== 'ready' || !plan) return ''
  const term = periodLabel(plan)
  const unit = plan.duration?.unit ?? plan.duration_unit
  return term && unit !== 'week' ? t('common_for_term', { term }) : term
})

function edit(id) {
  scrollToSection(document.getElementById(id), { center: true })
}

function checkout() {
  if (!store.quote || !store.valid) return
  saveCheckoutDraft({
    config: store.config,
    promoCode: store.promoCode,
    currency: currencyStore.selectedCode,
    total: store.quote.total,
    lines: store.quote.lines,
  })
  router.push('/checkout')
}
</script>
<template>
  <section
    v-enter-view
    id="summary"
    aria-labelledby="summary-title"
    class="glass order-summary"
    tabindex="-1"
  >
    <div class="summary-heading">
      <h3 id="summary-title">{{ t('common_sub') }}</h3>
    </div>
    <SubscriptionBreakdown @edit="edit" />
    <PromoCodeField
      v-if="apiFeatures.promoCodes"
      v-model="store.promoCode"
      :state="store.quoteState"
      :invalid="store.invalidPromo"
      :currency="currencyStore.selectedCode"
    />
    <BaseNotice v-if="store.removed.length">
      {{ t('common_removed') }}: {{ store.removed.map(country).join(', ') }}
    </BaseNotice>
    <div
      class="order-total"
      aria-live="polite"
      :aria-busy="store.quoteState === 'loading'"
    >
      <span>{{ t('common_summary_total') }}</span>
      <BaseLoadError
        v-if="store.quoteState === 'error' && !store.invalidPromo"
        @retry="store.retryQuote"
      />
      <strong v-else
        ><BaseAsyncValue
          :state="store.quoteState"
          :value="quotePrice"
          width="5ch"
      /></strong>
    </div>
    <BaseButton
      variant="primary"
      wide
      :disabled="!store.quote"
      @click="checkout"
    >
      {{
        store.quote
          ? t('common_buy_for', { price: quotePrice })
          : t('common_buy')
      }}
      <SvgIcon :icon="ArrowRightIcon" />
    </BaseButton>
    <p class="fine">
      {{
        balanceAfter
          ? t('prices_balance_remainder') + ' ' + balanceAfter
          : t('common_balance_note')
      }}
    </p>
  </section>
  <div class="mobile-total glass">
    <BaseButton variant="plain" class="summary-link" @click="edit('summary')">
      <small
        >{{ summaryPeriod || t('common_open_summary') }}
        <SvgIcon :icon="ArrowUpIcon"
      /></small>
      <strong
        ><BaseAsyncValue
          :state="store.quoteState"
          :value="quotePrice"
          width="5ch"
      /></strong>
      <span v-if="summaryPeriod" class="sr-only">{{
        t('common_open_summary')
      }}</span>
    </BaseButton>
    <BaseButton
      variant="primary"
      small
      :disabled="!store.quote"
      @click="checkout"
    >
      {{ t('common_buy') }} <SvgIcon :icon="ArrowUpRightIcon" />
    </BaseButton>
  </div>
</template>
