<script setup>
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

const balanceAfter = computed(() => {
  const total = store.quote?.total
  const funds = account.balance
  return account.balanceState === 'ready' &&
    total &&
    funds?.currency === total.currency &&
    funds.amount >= total.amount
    ? money({ currency: total.currency, amount: funds.amount - total.amount })
    : ''
})
const summaryPeriod = computed(() => {
  const plan = store.plan
  if (store.sections.plans !== 'ready' || !plan) return ''
  const term = periodLabel(plan)
  const unit = plan.duration?.unit ?? plan.duration_unit
  return term && unit !== 'week' ? t('forTerm', { term }) : term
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
      <h3 id="summary-title">{{ t('sub') }}</h3>
    </div>
    <SubscriptionBreakdown @edit="edit" />
    <PromoCodeField
      v-if="apiFeatures.promoCodes"
      v-model="store.promoCode"
      :state="store.quoteState"
      :invalid="store.invalidPromo"
      :currency="currencyStore.selectedCode"
    />
    <p v-if="store.removed.length" class="notice" role="status">
      {{ t('removed') }}: {{ store.removed.map(country).join(', ') }}
    </p>
    <div
      class="order-total"
      aria-live="polite"
      :aria-busy="store.quoteState === 'loading'"
    >
      <span>{{ t('summaryTotal') }}</span>
      <BaseLoadError
        v-if="store.quoteState === 'error' && !store.invalidPromo"
        @retry="store.retryQuote"
      />
      <strong v-else
        ><BaseAsyncValue
          :state="store.quoteState"
          :value="store.quote && money(store.quote.total)"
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
          ? t('buyFor', { price: money(store.quote.total) })
          : t('buy')
      }}
      <SvgIcon :icon="ArrowRightIcon" />
    </BaseButton>
    <p class="fine">
      {{
        balanceAfter
          ? t('prices.balanceRemainder') + ' ' + balanceAfter
          : t('balanceNote')
      }}
    </p>
  </section>
  <div class="mobile-total glass">
    <BaseButton variant="plain" class="summary-link" @click="edit('summary')">
      <small
        >{{ summaryPeriod || t('openSummary') }} <SvgIcon :icon="ArrowUpIcon"
      /></small>
      <strong
        ><BaseAsyncValue
          :state="store.quoteState"
          :value="store.quote && money(store.quote.total)"
          width="5ch"
      /></strong>
      <span v-if="summaryPeriod" class="sr-only">{{ t('openSummary') }}</span>
    </BaseButton>
    <BaseButton
      variant="primary"
      small
      :disabled="!store.quote"
      @click="checkout"
    >
      {{ t('buy') }} <SvgIcon :icon="ArrowUpRightIcon" />
    </BaseButton>
  </div>
</template>
