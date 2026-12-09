<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { computed } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({
  status: String,
  payment: Object,
  funds: Object,
  balanceFailed: Boolean,
})

const emit = defineEmits(['reload'])

const { t, money } = useDisplay()
const paymentMethod = computed(() => {
  const method = props.payment?.payment_method
  return method === 'card' || method === 'sbp'
    ? t('deposits_' + method)
    : method
})
</script>
<template>
  <BaseNotice
    v-if="status === 'credited'"
    tone="success"
    :title="t('common_credited')"
    :message="
      funds ? t('funds_balance_now', { balance: money(funds) }) : undefined
    "
  />
  <BaseNotice
    v-else-if="status === 'paymentExpired'"
    tone="error"
    :title="t('common_payment_expired')"
  />
  <h2
    v-else-if="status !== 'failed'"
    role="status"
    class="payment-state"
    :class="status"
  >
    {{ t('common_' + status) }}
  </h2>
  <BaseNotice
    v-if="status === 'failed'"
    tone="error"
    :message="t('payment_result_cannot_fund')"
  />
  <div class="receipt">
    <div v-if="payment?.id" class="key-row">
      <span>{{ t('payment_result_payment_id') }}</span>
      <b>{{ payment.id }}</b>
    </div>
    <div v-if="payment?.amount" class="key-row">
      <span>{{ t('account_amount') }}</span>
      <b
        >{{ money(payment.amount)
        }}<template v-if="paymentMethod"> · {{ paymentMethod }}</template></b
      >
    </div>
    <div v-if="status === 'failed'" class="key-row">
      <span>{{ t('deposits_status') }}</span>
      <strong class="error-chip" role="status">{{
        t('deposits_failed')
      }}</strong>
    </div>
    <div v-if="funds && status !== 'credited'" class="key-row">
      <span>{{ t('common_balance') }}</span><b>{{ money(funds) }}</b>
    </div>
  </div>
  <BaseNotice
    v-if="balanceFailed"
    tone="error"
    :title="t('payment_result_balance_unavailable')"
  >
    <template #actions
      ><BaseButton @click="emit('reload')">{{
        t('payment_result_reload')
      }}</BaseButton></template
    >
  </BaseNotice>
  <BaseButton
    v-if="status === 'failed' || status === 'paymentExpired'"
    variant="primary"
    to="/account/top-ups"
    >{{ t('payment_result_fund_again') }}</BaseButton
  >

  <BaseButton v-if="status === 'pending'" @click="emit('reload')">
    {{ t('common_refresh') }}
  </BaseButton>
</template>
<style scoped>
.receipt {
  padding: 4px 16px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #141d3aba;
}
.receipt:empty {
  display: none;
}
.receipt .key-row {
  align-items: center;
  margin: 0;
  padding: 10px 0;
  min-height: 40px;
  font-size: 0.875rem;
}
.receipt .key-row:first-child {
  border-top: 0;
}
.receipt .key-row > span {
  flex: none;
  color: var(--muted);
}
.receipt .key-row > b {
  min-width: 0;
  text-align: end;
  overflow-wrap: anywhere;
}
.payment-state {
  justify-self: start;
  padding: 8px 12px;
  margin: 0;
  color: #d3ddff;
  border-radius: 12px;
  background: #253963;
  font-size: 1rem;
  line-height: 1.35;
  letter-spacing: normal;
}
.error-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #ffa1b8;
  background: #58203d66;
  border-radius: 20px;
  padding: 4px 10px;
  font-size: 0.8rem;
}
.error-chip::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
</style>
