<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import PaymentResultDetails from './components/PaymentResultDetails.vue'
import PaymentSupport from './components/PaymentSupport.vue'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useTopUpStatus } from './composables/useTopUpStatus'

const { t } = useDisplay()

const { state, status, funds, balanceFailed, payment, reload } =
  useTopUpStatus()
</script>

<template>
  <BasePagePanel
    class="auth-screen payment-screen"
    :title="
      state === 'ready' && status === 'failed'
        ? t('payment_result_failed')
        : t('common_payment')
    "
  >
    <template
      v-if="state === 'ready' && ['failed', 'paymentExpired'].includes(status)"
      #before-title
    >
      <div class="payment-illustration">
        <img src="/art/v2/payment-error.webp" width="108" height="108" alt="" />
      </div>
    </template>
    <BaseNotice
      v-if="state === 'invalid'"
      tone="error"
      :title="t('common_bad_token')"
    />
    <BaseAsyncNotice
      v-else-if="state !== 'ready'"
      :state="state"
      @retry="reload"
    />
    <PaymentResultDetails
      v-else
      :status="status"
      :payment="payment"
      :funds="funds"
      :balance-failed="balanceFailed"
      @reload="reload"
    />
    <BaseButton v-if="status === 'credited'" variant="primary" to="/checkout">{{
      t('payment_result_resume')
    }}</BaseButton>
    <BaseButton class="return-account" to="/account">{{
      t('common_return_account')
    }}</BaseButton>
    <PaymentSupport />
  </BasePagePanel>
</template>
<style scoped>
:global(.app-frame:has(.payment-screen)) {
  background: #041030 url('./assets/payment-background.webp') center / cover
    no-repeat;
}
.payment-screen.inner {
  align-content: start;
  padding-top: max(
    calc(var(--header-inset) + var(--header-height) + 32px),
    min(calc(17.33 * var(--layout-svh)), 201px)
  );
}
.payment-screen :deep(.form-panel) {
  gap: 20px;
  border-color: #476095;
  border-radius: 30px;
}
.payment-screen :deep(.form-panel h1) {
  font-size: clamp(1.7rem, 3vw, 2rem);
}
.payment-illustration {
  position: relative;
  height: 70px;
}
.payment-illustration img {
  position: absolute;
  top: -18px;
  left: -14px;
  width: 108px;
}
.return-account {
  justify-content: center;
  min-height: 52px;
}
@media (max-width: 550px) {
  .payment-screen.inner {
    padding-top: calc(var(--header-inset) + var(--header-height) + 24px);
  }
  .payment-screen :deep(.form-panel) {
    gap: 16px;
    border-radius: 22px;
  }
}
@media (forced-colors: active) {
  :global(.app-frame:has(.payment-screen)) {
    background: Canvas;
  }
}
</style>
