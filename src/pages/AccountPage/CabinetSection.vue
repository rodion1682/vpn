<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import CabinetPageSkeleton from '@/pages/AccountPage/components/CabinetPageSkeleton.vue'
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { profileName } from './utils/profileName'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import CabinetLogout from './components/CabinetLogout.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { LogoutIcon } from '@/components/icons'
import ClientConnection from './components/connection/ClientConnection.vue'
import AppQrLogin from './components/connection/AppQrLogin.vue'
import AccountDevices from './components/subscription/AccountDevices.vue'
import AccountTraffic from './components/subscription/AccountTraffic.vue'
import AccountReferrals from './components/referrals/AccountReferrals.vue'
import AccountProfile from './components/profile/AccountProfile.vue'
import AccountTopUps from './components/billing/AccountTopUps.vue'
import AccountSubscription from './components/subscription/AccountSubscription.vue'
import AccountCountries from './components/subscription/AccountCountries.vue'

const props = defineProps({ section: { type: String, required: true } })

const { t, fullDate } = useDisplay()
const account = useAccountStore()

const key = computed(() =>
  props.section === 'top-ups' ? 'topups' : props.section,
)
const subtitle = computed(() => {
  const { subscription, user } = account
  if (props.section === 'connect' && subscription?.device_limit) {
    return t('cabinet_page_device_link', { limit: subscription.device_limit })
  }
  if (props.section === 'subscription' && subscription?.expires_at) {
    return subscriptionSubtitle(subscription)
  }
  if (props.section === 'profile' && user) return profileSubtitle(user)
  return t('account_' + key.value + '_hint')
})

const purchaseCompleted = window.history.state?.purchaseCompleted === true

function subscriptionSubtitle(subscription) {
  const { tier, status, expires_at, days_left } = subscription
  const plan = tier && tier[0].toUpperCase() + tier.slice(1)
  const expiry = t('cabinet_page_subscription_ends', {
    status: t('common_' + status),
    date: fullDate(expires_at),
  })
  const remaining =
    days_left != null &&
    t('cabinet_page_remaining', {
      days: t('account_days', days_left),
    })
  return [plan, expiry, remaining].filter(Boolean).join(' · ')
}

function profileSubtitle(user) {
  const joined =
    user.created_at &&
    t('cabinet_page_member_since', { date: fullDate(user.created_at) })
  return [profileName(user), user.email, joined].filter(Boolean).join(' · ')
}
</script>
<template>
  <BaseNotice
    v-if="section === 'connect' && purchaseCompleted"
    tone="success"
    :title="t('cabinet_page_purchase_success')"
    :message="t('cabinet_page_purchase_connect')"
  />
  <header v-enter-view class="cabinet-title">
    <h1>{{ t('account_' + key) }}</h1>
    <p>{{ subtitle }}</p>
    <CabinetLogout v-if="section === 'profile'" class="profile-logout"
      ><SvgIcon :icon="LogoutIcon" />{{
        t('cabinet_page_logout')
      }}</CabinetLogout
    >
  </header>
  <AppQrLogin v-if="section === 'connect'" />
  <AccountTopUps v-if="section === 'top-ups'" />
  <AccountProfile v-else-if="section === 'profile'" />
  <AccountReferrals v-else-if="section === 'referrals'" />
  <CabinetPageSkeleton
    v-else-if="account.state === 'loading'"
    :page="section"
  />
  <section
    v-enter-view
    v-else-if="account.state !== 'ready'"
    class="glass account-panel"
  >
    <BaseAsyncValue :state="account.state" />
  </section>
  <section
    v-enter-view
    v-else-if="!account.subscription"
    class="glass account-panel empty-sub"
  >
    <img src="/art/v2/step-payment.webp" width="84" height="84" alt="" />
    <h2>{{ t('common_no_sub') }}</h2>
    <BaseButton variant="primary" to="/account/buy">{{
      t('site_buy')
    }}</BaseButton>
  </section>
  <AccountDevices v-else-if="section === 'devices'" />
  <AccountTraffic v-else-if="section === 'traffic'" />
  <AccountSubscription v-else-if="section === 'subscription'" />
  <div v-else-if="section === 'connect'">
    <ClientConnection v-if="account.subscription.status === 'active'" open />
    <p v-else>{{ t('common_' + account.subscription.status) }}</p>
  </div>
  <AccountCountries v-else-if="section === 'countries'" />
</template>

<style scoped>
.cabinet-title:has(.profile-logout) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
}
.cabinet-title :deep(.profile-logout) {
  grid-column: 2;
  grid-row: 1 / 3;
  align-self: end;
}
@media (max-width: 820px) {
  .cabinet-title :deep(.profile-logout) {
    display: none;
  }
}
</style>
