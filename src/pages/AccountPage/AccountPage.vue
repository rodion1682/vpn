<script setup>
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import SubscriptionPanel from './overview/SubscriptionPanel.vue'
import { ref, computed, onMounted, onScopeDispose } from 'vue'
import BalanceHistory from './billing/BalanceHistory.vue'
import ClientConnection from './connection/ClientConnection.vue'
const phoneLayout = window.matchMedia('(max-width:820px)')
const compact = ref(phoneLayout.matches)
function updateLayout(event) {
  compact.value = event.matches
}
onMounted(() => phoneLayout.addEventListener('change', updateLayout))
onScopeDispose(() => phoneLayout.removeEventListener('change', updateLayout))
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import RenewalPanel from './subscription/RenewalPanel.vue'
import OverviewMetrics from './overview/OverviewMetrics.vue'
import ReferralInvite from './overview/ReferralInvite.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon } from '@/components/icons'
import { api } from '@/api/client'
const { t, money } = useDisplay(),
  account = useAccountStore()
const empty = computed(() => account.state === 'ready' && !account.subscription)
const resendState = ref('idle')
async function resendVerification() {
  if (resendState.value === 'sending') return
  resendState.value = 'sending'
  try {
    await api('/auth/email/resend', { method: 'POST', privateRequest: true })
    resendState.value = 'sent'
  } catch {
    resendState.value = 'error'
  }
}
const steps = [
  {
    image: '/art/v2/wallet.webp',
    title: 'Пополните баланс',
    text: 'Покупки оплачиваются с внутреннего баланса.',
    to: '/account/top-ups',
  },
  {
    image: '/art/tier.webp',
    title: 'Соберите подписку',
    text: 'Выберите срок, тариф, страны, устройства и трафик в конструкторе.',
    to: '/account/buy',
  },
  {
    image: '/art/v2/connect-icon.webp',
    title: 'Подключитесь',
    text: 'Откройте ссылку или QR-код в Happ или Hiddify.',
    to: '/account/connect',
  },
]
</script>
<template>
  <header v-enter-view class="cabinet-title">
    <h1>{{ t('cab.overview') }}</h1>
    <p>
      {{
        empty
          ? 'Здравствуйте' +
            (account.user?.first_name ? ', ' + account.user.first_name : '') +
            '! Начнём с подписки.'
          : t('cab.overviewHint')
      }}
    </p>
  </header>
  <div
    v-if="account.user?.is_email_verified === false"
    class="glass verification-note"
  >
    <SvgIcon :icon="InfoIcon" />
    <div>
      <b>Подтвердите email</b>
      <p>
        Письмо отправлено на {{ account.user.email }}. Без подтверждения
        пополнение и покупки недоступны.
      </p>
      <small
        v-if="resendState === 'sent' || resendState === 'error'"
        role="status"
        >{{ resendState === 'sent' ? 'Письмо отправлено.' : t('error') }}</small
      >
    </div>
    <BaseButton
      :disabled="resendState === 'sending'"
      @click="resendVerification"
      >{{ t('resend') }}</BaseButton
    >
  </div>
  <p
    v-if="account.balance && account.balanceState !== 'ready'"
    class="cached-funds"
  >
    {{ t('lastKnownBalance') }} · <b>{{ money(account.balance) }}</b>
  </p>
  <div class="account-grid" :class="{ 'empty-overview': empty }">
    <SubscriptionPanel v-if="account.state === 'ready'" />
    <section v-enter-view v-else class="glass account-panel">
      <h2>{{ t('sub') }}</h2>
      <BaseAsyncValue :state="account.state" />
    </section>
    <RenewalPanel v-if="account.subscription" overview />
  </div>
  <div v-if="empty" class="onboarding-steps">
    <RouterLink
      v-for="(step, index) in steps"
      :key="step.to"
      v-enter-view
      :to="step.to"
      class="glass account-panel"
      ><img :src="step.image" alt="" width="58" height="58" /><span
        aria-hidden="true"
        >{{ index + 1 }}</span
      >
      <h2>{{ step.title }}</h2>
      <p>{{ step.text }}</p></RouterLink
    >
  </div>
  <OverviewMetrics />
  <ClientConnection
    v-if="compact && account.subscription?.status === 'active'"
    open
    compact
  />
  <div v-if="account.state !== 'error'" class="account-grid overview-history">
    <BalanceHistory recent />
    <ReferralInvite v-if="!compact || empty" />
  </div>
</template>
<style scoped>
.overview-history {
  margin-top: 16px;
}
@media (max-width: 820px) {
  .cabinet-title > p {
    display: none;
  }
}
.verification-note {
  padding: 14px 20px;
  margin-bottom: 20px;
}
@media (max-width: 820px) {
  .cabinet-main .balance-panel {
    background-image: url('/art/v2/balance-mobile.webp');
  }
}
.cabinet-main .empty-overview {
  grid-template-columns: 1fr;
}
.verification-note {
  display: flex;
  align-items: center;
  gap: 16px;
  border-color: #516da3;
  background: linear-gradient(100deg, #111a32ec, #163667ab);
  margin-bottom: 24px;
}
.verification-note svg {
  color: #9dbbff;
  width: 24px;
  height: 24px;
}
.verification-note p {
  font-size: 0.875rem;
  margin: 2px 0;
}
.verification-note .button {
  margin-left: auto;
  flex: none;
}
.onboarding-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  margin: 24px 0;
}
.onboarding-steps a {
  position: relative;
}
.onboarding-steps span {
  position: absolute;
  right: 24px;
  top: 20px;
  font-size: 2.5rem;
  font-weight: 700;
  color: #ffffff26;
}
.onboarding-steps p {
  margin: 10px 0 0;
}
@media (max-width: 700px) {
  .onboarding-steps {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .verification-note {
    flex-wrap: wrap;
  }
  .verification-note div {
    flex: 1;
  }
  .verification-note .button {
    margin: 0;
  }
}
</style>
