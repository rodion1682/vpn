<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'

defineProps({
  status: String,
  payment: Object,
  funds: Object,
  balanceFailed: Boolean,
})
const emit = defineEmits(['reload'])
const { t, money } = useDisplay()
</script>
<template>
  <h2 v-if="status !== 'failed'" role="status">{{ t(status) }}</h2>
  <p v-if="status === 'failed'">
    {{ $t('paymentResult.cannotFund') }}
  </p>
  <div v-if="payment?.id" class="key-row">
    <span>{{ t('payment') }}</span><b>{{ payment.id }}</b>
  </div>
  <div v-if="payment?.amount" class="key-row">
    <span>{{ t('cab.amount') }}</span><b>{{ money(payment.amount) }}</b>
  </div>
  <div v-if="status === 'failed'" class="key-row">
    <span>{{ $t('deposits.status') }}</span><strong
      class="error-chip"
      role="status"
      >{{ $t('deposits.failed') }}</strong
    >
  </div>
  <p v-if="balanceFailed" role="status">
    {{ $t('paymentResult.balanceUnavailable') }}
    <BaseButton @click="emit('reload')">{{
      $t('paymentResult.reload')
    }}</BaseButton>
  </p>
  <p v-if="funds">{{ t('balance') }} · {{ money(funds) }}</p>
  <BaseButton
    v-if="status === 'failed' || status === 'paymentExpired'"
    variant="primary"
    to="/account/top-ups"
    >{{ $t('paymentResult.fundAgain') }}</BaseButton
  >

  <BaseButton v-if="status === 'pending'" @click="emit('reload')">
    {{ t('refresh') }}
  </BaseButton>
</template>
<style scoped>
.error-chip {
  color: #ffa1b8;
  background: #58203d66;
  border-radius: 20px;
  padding: 4px 10px;
  font-size: 0.8rem;
}
</style>
