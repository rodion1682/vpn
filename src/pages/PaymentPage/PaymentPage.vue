<script setup>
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
        ? $t('paymentResult.failed')
        : t('payment')
    "
  >
    <template
      v-if="state === 'ready' && ['failed', 'paymentExpired'].includes(status)"
      #before-title
    >
      <img src="/art/v2/payment-error.webp" width="64" height="64" alt="" />
    </template>
    <p v-if="state === 'invalid'">{{ t('badToken') }}</p>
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
      $t('paymentResult.resume')
    }}</BaseButton>
    <PaymentSupport />
    <BaseButton variant="text" to="/account">{{
      t('returnAccount')
    }}</BaseButton>
  </BasePagePanel>
</template>
