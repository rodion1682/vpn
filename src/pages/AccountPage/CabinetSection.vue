<script setup>
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import CabinetLogout from './components/CabinetLogout.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { LogoutIcon } from '@/components/icons'
import ClientConnection from './components/connection/ClientConnection.vue'
import AccountDevices from './components/subscription/AccountDevices.vue'
import AccountTraffic from './components/subscription/AccountTraffic.vue'
import AccountReferrals from './components/referrals/AccountReferrals.vue'
import AccountProfile from './components/profile/AccountProfile.vue'
import AccountTopUps from './components/billing/AccountTopUps.vue'
import AccountSubscription from './components/subscription/AccountSubscription.vue'
import AccountCountries from './components/subscription/AccountCountries.vue'

const props = defineProps({ section: { type: String, required: true } })

const { t } = useDisplay()
const account = useAccountStore()

const key = computed(() =>
  props.section === 'top-ups' ? 'topups' : props.section,
)
const subtitle = computed(() => {
  const { subscription, user } = account
  if (props.section === 'connect' && subscription?.device_limit) {
    return t('cabinetPage.deviceLink', { limit: subscription.device_limit })
  }
  if (props.section === 'subscription' && subscription?.expires_at) {
    return subscriptionSubtitle(subscription)
  }
  if (props.section === 'profile' && user) return profileSubtitle(user)
  return t('cab.' + key.value + 'Hint')
})

const purchaseCompleted = window.history.state?.purchaseCompleted === true

function formatDate(value) {
  return new Date(value).toLocaleDateString('ru', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function subscriptionSubtitle(subscription) {
  const { tier, status, expires_at, days_left } = subscription
  const plan = tier && tier[0].toUpperCase() + tier.slice(1)
  const expiry = t('cabinetPage.subscriptionEnds', {
    status: t(status),
    date: formatDate(expires_at),
  })
  const remaining =
    days_left != null &&
    t('cabinetPage.remaining', {
      days: t('cab.days', days_left),
    })
  return [plan, expiry, remaining].filter(Boolean).join(' · ')
}

function profileSubtitle(user) {
  const name =
    [user.first_name, user.last_name].filter(Boolean).join(' ') || user.name
  const joined =
    user.created_at &&
    t('cabinetPage.memberSince', { date: formatDate(user.created_at) })
  return [name, user.email, joined].filter(Boolean).join(' · ')
}
</script>
<template>
  <p
    v-if="section === 'connect' && purchaseCompleted"
    role="status"
    class="notice"
  >
    {{ t('cabinetPage.purchaseSuccess') }}
  </p>
  <header v-enter-view class="cabinet-title">
    <h1>{{ t('cab.' + key) }}</h1>
    <p>{{ subtitle }}</p>
    <CabinetLogout v-if="section === 'profile'" class="profile-logout"
      ><SvgIcon :icon="LogoutIcon" />{{
        t('cabinetPage.logout')
      }}</CabinetLogout
    >
  </header>
  <AccountTopUps v-if="section === 'top-ups'" />
  <AccountProfile v-else-if="section === 'profile'" />
  <AccountReferrals v-else-if="section === 'referrals'" />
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
    <h2>{{ t('noSub') }}</h2>
    <BaseButton variant="primary" to="/account/buy">{{
      t('v2.buy')
    }}</BaseButton>
  </section>
  <AccountDevices v-else-if="section === 'devices'" />
  <AccountTraffic v-else-if="section === 'traffic'" />
  <AccountSubscription v-else-if="section === 'subscription'" />
  <div v-else-if="section === 'connect'">
    <ClientConnection v-if="account.subscription.status === 'active'" open />
    <p v-else>{{ t(account.subscription.status) }}</p>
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
