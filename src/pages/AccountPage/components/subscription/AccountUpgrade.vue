<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import { useCurrencyStore } from '@/stores/currency'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import UpgradeOptions from './UpgradeOptions.vue'
import { useOrderQuote } from '../../composables/useOrderQuote'
import { useUpgradeCart } from '../../composables/useUpgradeCart'

defineProps({
  section: { type: String, required: true },
  cartItems: { type: Array, required: true },
})
const emit = defineEmits(['cart-updated'])

const { t, te, money } = useDisplay()
const account = useAccountStore()
const { selectedCode } = storeToRefs(useCurrencyStore())

const subscription = computed(() => account.subscription)
const canUpgrade = computed(() =>
  ['active', 'limited'].includes(subscription.value?.status),
)
const selection = ref([])
const includesQueuedPremium = ref(false)
const quoteItems = computed(() =>
  includesQueuedPremium.value
    ? [{ type: 'upgrade_tier', tier: 'premium' }, ...selection.value]
    : selection.value,
)
const { quote, state, retry } = useOrderQuote(quoteItems, selectedCode)
const {
  addUpgrades,
  busy,
  retryPending,
  message,
  replacing,
  saved,
  cartItems: savedCart,
} = useUpgradeCart(selection)
const showCart = computed(
  () =>
    retryPending.value ||
    [
      'account_upgrade_added',
      'account_upgrade_already_queued',
      'account_upgrade_finish_purchase',
    ].includes(message.value),
)

const submitLabel = computed(() => {
  if (replacing.value) return 'account_replace'
  return retryPending.value ? 'common_retry' : 'account_upgrade_add_to_cart'
})

watch(savedCart, publishCart)

function publishCart(items) {
  if (items) emit('cart-updated', items)
}

function updateSelection(items, withQueuedPremium) {
  selection.value = items
  includesQueuedPremium.value = withQueuedPremium
}

function quoteLabel(kind) {
  const key = 'quote_line_' + kind
  return t(te(key) ? key : 'quote_line_other')
}
</script>

<template>
  <div v-if="canUpgrade" class="inline-upgrade">
    <UpgradeOptions
      :subscription="subscription"
      :section="section"
      :cart-items="cartItems"
      :reset-version="saved"
      :disabled="busy || retryPending"
      @selection="updateSelection"
    />
    <section v-enter-view class="glass account-panel upgrade-summary">
      <h2>{{ t('account_upgrade_total') }}</h2>
      <BaseAsyncNotice
        v-if="state === 'loading' || state === 'error'"
        :state="state"
        @retry="retry"
      />
      <p v-else-if="!quote && message !== 'account_upgrade_added'">
        {{ t('account_upgrade_select_options') }}
      </p>
      <template v-else-if="quote">
        <dl v-if="quote.lines?.length" class="upgrade-breakdown">
          <div v-for="(line, index) in quote.lines" :key="index">
            <dt>{{ quoteLabel(line.kind) }}</dt>
            <dd>{{ money(line.amount) }}</dd>
          </div>
        </dl>
        <div class="key-row upgrade-total">
          <span>{{ t('common_total') }}</span>
          <strong>{{ money(quote.total) }}</strong>
        </div>
        <small v-if="includesQueuedPremium">{{
          t('account_upgrade_queued_premium')
        }}</small>
      </template>
      <p v-if="replacing" role="status">
        {{ t('account_upgrade_replace_exclusive') }}
      </p>
      <p v-else-if="message" role="status">{{ t(message) }}</p>
      <BaseButton
        variant="primary"
        wide
        :disabled="!quote || busy"
        @click="addUpgrades"
      >
        {{ t(submitLabel) }}
      </BaseButton>
      <small>{{ t('account_upgrade_hint') }}</small>
      <BaseButton v-if="showCart" variant="link" to="/checkout">{{
        t('account_cart')
      }}</BaseButton>
    </section>
  </div>
  <section v-else v-enter-view class="glass account-panel">
    <p>{{ t('account_upgrade_renew_first') }}</p>
  </section>
</template>

<style scoped>
.inline-upgrade {
  display: grid;
  gap: 12px;
}

.upgrade-summary {
  align-self: start;
  display: grid;
  gap: 14px;
}
.upgrade-summary h2,
.upgrade-summary p,
.upgrade-summary dl {
  margin: 0;
}
.upgrade-breakdown > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  padding: 5px 0;
}
.upgrade-breakdown dd {
  margin: 0;
  white-space: nowrap;
}
.upgrade-total {
  margin: 0;
}
.upgrade-total strong {
  font-size: clamp(1.25rem, 2vw, 1.9rem);
  white-space: nowrap;
}
.upgrade-summary small {
  color: var(--muted);
}
.upgrade-summary .primary {
  justify-content: center;
  margin: 0;
}
</style>
