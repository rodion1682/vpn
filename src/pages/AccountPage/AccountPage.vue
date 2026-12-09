<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import CabinetPageSkeleton from '@/pages/AccountPage/components/CabinetPageSkeleton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import SubscriptionPanel from './components/overview/SubscriptionPanel.vue'
import { ref, computed, onMounted, onScopeDispose } from 'vue'
import BalanceHistory from './components/billing/BalanceHistory.vue'
import ClientConnection from './components/connection/ClientConnection.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import RenewalPanel from './components/subscription/RenewalPanel.vue'
import OverviewMetrics from './components/overview/OverviewMetrics.vue'
import ReferralInvite from './components/overview/ReferralInvite.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon } from '@/components/icons'
import { api } from '@/services/apiClient'

const phoneLayout = window.matchMedia('(max-width:820px)')
const compact = ref(phoneLayout.matches)

function updateLayout(event) {
  compact.value = event.matches
}

onMounted(() => phoneLayout.addEventListener('change', updateLayout))
onScopeDispose(() => phoneLayout.removeEventListener('change', updateLayout))

const { t } = useDisplay()
const account = useAccountStore()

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

const steps = computed(() => [
  {
    image: '/art/v2/wallet.webp',
    title: t('guide_fund_title'),
    text: t('onboarding_balance_help'),
    to: '/account/top-ups',
  },
  {
    image: '/art/tier.webp',
    title: t('guide_configure_title'),
    text: t('onboarding_build_help'),
    to: '/account/buy',
  },
  {
    image: '/art/v2/connect-icon.webp',
    title: t('onboarding_connect'),
    text: t('onboarding_connect_help'),
    to: '/account/connect',
  },
])
</script>
<template>
  <header v-enter-view class="cabinet-title">
    <h1>{{ t('account_overview') }}</h1>
    <p>
      {{
        empty
          ? account.user?.first_name
            ? t('onboarding_greeting_by_name', {
                name: account.user.first_name,
              })
            : t('onboarding_greeting')
          : t('account_overview_hint')
      }}
    </p>
  </header>
  <div
    v-if="account.user?.is_email_verified === false"
    class="glass verification-note"
  >
    <SvgIcon :icon="InfoIcon" />
    <div>
      <b>{{ t('auth_form_verify_email') }}</b>
      <p>
        {{ t('onboarding_verification', { email: account.user.email }) }}
      </p>
      <BaseNotice
        v-if="resendState === 'sent' || resendState === 'error'"
        :tone="resendState === 'sent' ? 'success' : 'error'"
        :title="
          t(resendState === 'sent' ? 'onboarding_email_resent' : 'common_error')
        "
      />
    </div>
    <BaseButton
      :disabled="resendState === 'sending'"
      @click="resendVerification"
      >{{ t('common_resend') }}</BaseButton
    >
  </div>
  <CabinetPageSkeleton v-if="account.state === 'loading'" page="overview" />
  <div v-else class="account-grid" :class="{ 'empty-overview': empty }">
    <SubscriptionPanel v-if="account.state === 'ready'" />
    <section v-enter-view v-else class="glass account-panel">
      <h2>{{ t('common_sub') }}</h2>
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
    >
      <img :src="step.image" alt="" width="58" height="58" />
      <span aria-hidden="true">{{ index + 1 }}</span>
      <h2>{{ step.title }}</h2>
      <p>{{ step.text }}</p>
    </RouterLink>
  </div>
  <OverviewMetrics v-if="account.state !== 'loading'" />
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
.verification-note > svg {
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
  padding: 26px;
}
.onboarding-steps img {
  width: 72px;
  margin: -12px 0 0 -12px;
}
.onboarding-steps h2 {
  font-size: 1.22rem;
  font-weight: 600;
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

.account-grid > :deep(.renewal-panel) {
  padding: clamp(20px, 2vw, 28px);
}
.account-grid :deep(.renewal-head) {
  gap: 8px;
}
.account-grid :deep(.renewal-head img) {
  width: 60px;
  margin: -10px 0 -8px -8px;
}
.account-grid :deep(.renewal-head h2) {
  font-size: 1.24rem;
  font-weight: 600;
}
.account-grid :deep(.renewal-panel > p) {
  font-size: 0.9375rem;
  margin-bottom: 0;
}
.account-grid :deep(.funds-row) {
  padding: 14px 16px;
  gap: 8px;
  margin-top: 18px;
}
.account-grid :deep(.funds-row .covered)::before {
  content: '✓';
  margin-right: 8px;
}
@media (max-width: 820px) {
  .account-grid > :deep(.renewal-panel) {
    padding: 22px;
    min-height: 293px;
  }
  .overview-history :deep(.balance-heading) {
    align-items: center;
    margin-bottom: 6px;
  }
  .overview-history :deep(.balance-heading h2),
  .overview-history :deep(.key-row) {
    margin: 0;
  }
  .overview-history :deep(.balance-heading h2) {
    font-size: 1.125rem;
  }
  .overview-history :deep(.key-row) {
    min-height: 60px;
    padding-block: 9px;
  }
  .overview-history :deep(.operation-text small),
  .overview-history :deep(.operation-amount small) {
    display: none;
  }
}
</style>
