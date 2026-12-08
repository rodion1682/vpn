<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { trafficLabel } from '@/utils/subscriptionCatalog'
import { apiFeatures } from '@/config/apiFeatures'
import OrderHistory from '../billing/OrderHistory.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'
import RenewalPanel from './RenewalPanel.vue'
import AddOnCard from './AddOnCard.vue'
import AccountUpgrade from './AccountUpgrade.vue'

const { t, locale } = useDisplay()
const account = useAccountStore()
const route = useRoute()
const showUpgrades = computed(() => route.query.view === 'upgrade')
const subscription = computed(() => account.subscription)
const expiry = computed(() => {
  const value = Date.parse(subscription.value.expires_at)
  return Number.isFinite(value)
    ? new Intl.DateTimeFormat(locale.value, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(value)
    : ''
})
</script>
<template>
  <template v-if="subscription">
    <nav class="subscription-views" :aria-label="t('account_subscription')">
      <BaseButton
        to="/account/subscription"
        variant="plain"
        :aria-current-value="showUpgrades ? 'false' : 'page'"
        :class="{ 'is-current': !showUpgrades }"
        >{{ t('common_renew') }}</BaseButton
      >
      <BaseButton
        to="/account/subscription?view=upgrade"
        variant="plain"
        :aria-current-value="showUpgrades ? 'page' : 'false'"
        :class="{ 'is-current': showUpgrades }"
        >{{ t('account_upgrade') }}</BaseButton
      >
    </nav>
    <AccountUpgrade v-if="showUpgrades" />
    <AddOnCard v-else kind="renewal">
      <template #before-review>
        <section v-enter-view class="glass account-panel current-subscription">
          <h2>{{ t('subscription_info_current') }}</h2>
          <div class="current-details">
            <div class="current-line">
              <strong class="current-tier">{{ subscription.tier }}</strong>
              <span class="eyebrow"
                ><i></i>{{ t('common_' + subscription.status) }}</span
              >
            </div>
            <div v-if="expiry" class="current-expiry">
              <span>{{ t('common_until') }}</span>
              <time :datetime="subscription.expires_at">{{ expiry }}</time>
            </div>
            <small
              >{{ t('common_ticket_devices', subscription.device_limit) }}
              ·
              {{ trafficLabel(subscription.traffic_package_gb) }}
              {{ t('subscription_hero_per_month') }}</small
            >
          </div>
          <BaseButton to="/account/connect">{{
            t('common_nav_apps')
          }}</BaseButton>
        </section>
      </template>
      <RenewalPanel />
    </AddOnCard>
    <OrderHistory
      v-if="!showUpgrades && apiFeatures.invoices"
      class="subscription-orders"
    />
  </template>
</template>
<style scoped>
.subscription-views {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  max-width: 100%;
  margin-bottom: 20px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #ffffff0b;
}
.subscription-views a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  color: var(--muted);
}
.subscription-views a:hover {
  color: var(--ink);
  background: #ffffff10;
}
.subscription-views .is-current {
  border-color: #759aff;
  color: var(--ink);
  background: #20386b;
}
.subscription-views a:focus-visible {
  outline: 2px solid #a6c4ff;
  outline-offset: 2px;
}

.current-tier {
  text-transform: capitalize;
}
.current-line,
.current-expiry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 8px;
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
.current-expiry {
  margin-top: 8px;
  color: var(--muted);
  font-size: 0.84rem;
}
.current-expiry time {
  color: var(--ink);
  font-weight: 600;
}
.current-details small {
  margin-top: 5px;
}
.current-subscription h2 {
  margin-bottom: 12px;
}
.current-subscription .button {
  min-height: 44px;
  margin-top: 14px;
  border-color: var(--line);
  background: #ffffff0b;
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
