<script setup>
import { trafficLabel } from '@/features/subscription/catalog'
import { apiFeatures } from '@/api/features'
import OrderHistory from '../billing/OrderHistory.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import BaseButton from '@/components/base/BaseButton.vue'
import RenewalPanel from './RenewalPanel.vue'
import AddOnCard from './AddOnCard.vue'

const { t, locale } = useDisplay()
const account = useAccountStore()
</script>
<template>
  <AddOnCard v-if="account.subscription" kind="renewal">
    <template #before-review>
      <section v-enter-view class="glass account-panel">
        <h2>{{ t('subscriptionInfo.current') }}</h2>
        <div class="current-line">
          <b class="current-tier">{{ account.subscription.tier }}</b>
          <span class="eyebrow"
            ><i></i>{{ t(account.subscription.status) }}</span
          >
        </div>
        <div class="key-row">
          <span>{{ t('until') }}</span>
          <b>{{
            new Date(account.subscription.expires_at).toLocaleDateString(locale)
          }}</b>
        </div>
        <small
          >{{ t('ticketDevices', account.subscription.device_limit) }} ·
          {{ trafficLabel(account.subscription.traffic_package_gb) }}
          {{ t('subscriptionHero.perMonth') }}</small
        >
        <BaseButton to="/account/connect">{{ t('navApps') }}</BaseButton>
      </section>
      <OrderHistory v-if="apiFeatures.invoices" />
    </template>
    <RenewalPanel />
    <AddOnCard kind="upgrade_tier" />
  </AddOnCard>
</template>
<style scoped>
.current-tier {
  text-transform: capitalize;
}
.current-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.account-panel small {
  display: block;
  color: var(--muted);
}
.account-panel .button {
  width: 100%;
  justify-content: center;
}
</style>
