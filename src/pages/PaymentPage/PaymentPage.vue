<script setup>
import { useSiteSettings } from '@/stores/content/siteSettings'
const site = useSiteSettings()
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useTopUpStatus } from './composables/useTopUpStatus'
const { t, money } = useDisplay()

const { state, status, funds, balanceFailed, payment, reload } =
  useTopUpStatus()
</script>

<template>
  <BasePagePanel
    class="auth-screen payment-screen"
    :title="
      state === 'ready' && status === 'failed'
        ? 'Оплата не прошла'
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
    <template v-else>
      <h2 v-if="status !== 'failed'" role="status">{{ t(status) }}</h2>
      <p v-if="status === 'failed'">
        Не удалось пополнить баланс. Попробуйте ещё раз или выберите другой
        способ оплаты.
      </p>
      <div v-if="payment?.id" class="key-row">
        <span>{{ t('payment') }}</span><b>{{ payment.id }}</b>
      </div>
      <div v-if="payment?.amount" class="key-row">
        <span>{{ t('cab.amount') }}</span><b>{{ money(payment.amount) }}</b>
      </div>
      <div v-if="status === 'failed'" class="key-row">
        <span>Статус</span
        ><strong class="error-chip" role="status">Ошибка</strong>
      </div>
      <p v-if="balanceFailed" role="status">
        Баланс пока недоступен.
        <BaseButton @click="reload">Обновить</BaseButton>
      </p>
      <p v-if="funds">{{ t('balance') }} · {{ money(funds) }}</p>
      <BaseButton
        v-if="status === 'failed' || status === 'paymentExpired'"
        variant="primary"
        to="/account/top-ups"
        >Пополнить ещё раз</BaseButton
      >

      <BaseButton v-if="status === 'pending'" @click="reload">
        {{ t('refresh') }}
      </BaseButton>
    </template>
    <BaseButton v-if="status === 'credited'" variant="primary" to="/checkout"
      >Продолжить покупку</BaseButton
    >
    <p class="payment-help">
      Если возникла проблема с оплатой,
      <RouterLink to="/contacts">свяжитесь с поддержкой</RouterLink
      ><template v-if="site.supportEmail">
        или напишите на
        <a :href="'mailto:' + site.supportEmail">{{
          site.supportEmail
        }}</a></template
      >.
    </p>
    <BaseButton variant="text" to="/account">{{
      t('returnAccount')
    }}</BaseButton>
  </BasePagePanel>
</template>

<style scoped>
.error-chip {
  color: #ffa1b8;
  background: #58203d66;
  border-radius: 20px;
  padding: 4px 10px;
  font-size: 0.8rem;
}
.payment-help {
  padding: 14px 16px;
  background: #132246;
  border-radius: 14px;
}
</style>
