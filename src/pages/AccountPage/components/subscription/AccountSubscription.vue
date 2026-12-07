<script setup>
import { trafficLabel } from '@/utils/subscriptionCatalog'
import { apiFeatures } from '@/config/apiFeatures'
import OrderHistory from '../billing/OrderHistory.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import RenewalPanel from './RenewalPanel.vue'
import AddOnCard from './AddOnCard.vue'

const { t, locale } = useDisplay()
const account = useAccountStore()
</script>
<template>
  <AddOnCard v-if="account.subscription" kind="renewal">
    <template #before-review>
      <section v-enter-view class="glass account-panel current-subscription">
        <h2>{{ t('subscription_info_current') }}</h2>
        <div class="current-details">
          <div class="current-line">
            <b class="current-tier">{{ account.subscription.tier }}</b>
            <span class="eyebrow"
              ><i></i>{{ t('common_' + account.subscription.status) }}</span
            >
          </div>
          <div class="key-row">
            <span>{{ t('common_until') }}</span>
            <b>{{
              new Date(account.subscription.expires_at).toLocaleDateString(
                locale,
              )
            }}</b>
          </div>
          <small
            >{{ t('common_ticket_devices', account.subscription.device_limit) }}
            ·
            {{ trafficLabel(account.subscription.traffic_package_gb) }}
            {{ t('subscription_hero_per_month') }}</small
          >
        </div>
        <BaseButton to="/account/connect">{{
          t('common_nav_apps')
        }}</BaseButton>
      </section>
      <OrderHistory v-if="apiFeatures.invoices" class="subscription-orders" />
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
.current-subscription.account-panel {
  padding: clamp(18px, 2vw, 26px);
}
.current-details {
  border-radius: 15px;
  background: #ffffff0b;
  padding: 12px 15px;
}
.current-details .key-row {
  border: 0;
  margin: 6px 0 0;
  padding: 0;
  align-items: baseline;
  color: var(--muted);
  font-size: 0.84rem;
}
.current-details .key-row b {
  color: var(--ink);
}
.current-details small {
  margin-top: 5px;
}
.current-subscription h2 {
  margin-bottom: 12px;
}
.current-subscription .button {
  min-height: 44px;
  margin-top: 12px;
}
.subscription-orders.account-panel {
  padding: clamp(16px, 1.5vw, 22px);
}
.subscription-orders :deep(h2) {
  margin: 0 0 8px;
}
.subscription-orders :deep(.key-row) {
  margin: 0;
  padding: 8px 0;
}
.subscription-orders :deep(.button) {
  margin: 0;
}
</style>
