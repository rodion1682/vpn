<script setup>
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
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
import AddOnCard from './components/subscription/AddOnCard.vue'

const props = defineProps({ section: { type: String, required: true } })

const { t, country } = useDisplay()
const account = useAccountStore()

const key = computed(() =>
  props.section === 'top-ups' ? 'topups' : props.section,
)
const subtitle = computed(() => {
  const sub = account.subscription
  if (props.section === 'connect' && sub?.device_limit)
    return (
      t('cabinetPage.deviceLink') +
      ' ' +
      sub.device_limit +
      (' ' + t('cabinetPage.simultaneous'))
    )
  if (props.section === 'subscription' && sub?.expires_at) {
    const end = new Date(sub.expires_at).toLocaleDateString('ru', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    return [
      sub.tier && sub.tier[0].toUpperCase() + sub.tier.slice(1),
      t(sub.status) + (' ' + t('topUp.to') + ' ') + end,
      sub.days_left != null &&
        t('cabinetPage.remaining') + ' ' + t('cab.days', sub.days_left),
    ]
      .filter(Boolean)
      .join(' · ')
  }
  if (props.section === 'profile' && account.user) {
    const user = account.user
    const name =
      [user.first_name, user.last_name].filter(Boolean).join(' ') || user.name
    const joined =
      user.created_at &&
      t('cabinetPage.memberSince') +
        ' ' +
        new Date(user.created_at).toLocaleDateString('ru', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
    return [name, user.email, joined].filter(Boolean).join(' · ')
  }
  return t('cab.' + key.value + 'Hint')
})

const purchaseCompleted = window.history.state?.purchaseCompleted === true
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
  <AddOnCard
    v-else-if="section === 'countries'"
    kind="add_locations"
    class="country-management"
  >
    <section v-enter-view class="glass account-panel">
      <h2>
        <img src="/art/v2/countries-icon.webp" alt="" width="42" height="42" />
        {{ t('cabinetPage.myCountries') }}
        {{ account.subscription.locations?.length ?? 0 }}
      </h2>
      <div class="account-locations">
        <div
          v-for="row in account.subscription.locations"
          :key="row.id"
          class="glass"
        >
          <BaseCountryFlag :code="row.country_code" />
          <div>
            <b>{{ country(row) }}</b>
            <small>{{ row.city }}</small>
          </div>
          <small class="country-origin">{{
            row.is_included ? t('prices.included') : t('cabinetPage.purchased')
          }}</small>
        </div>
      </div>
      <p v-if="!account.subscription.locations?.length">
        {{ t('noSelection') }}
      </p>
    </section>
  </AddOnCard>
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
