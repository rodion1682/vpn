<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { apiFeatures } from '@/config/apiFeatures'
import OrderHistory from '../billing/OrderHistory.vue'
import { useAccountStore } from '@/stores/accountOverview'
import RenewalPanel from './RenewalPanel.vue'
import AddOnCard from './AddOnCard.vue'
import CurrentSubscriptionCard from './CurrentSubscriptionCard.vue'

const account = useAccountStore()
const route = useRoute()
const openUpgrade = computed(() => route.query.view === 'upgrade')
const subscription = computed(() => account.subscription)
</script>
<template>
  <template v-if="subscription">
    <AddOnCard kind="renewal" :open-upgrade="openUpgrade">
      <template #before-review="{ plans }">
        <CurrentSubscriptionCard :subscription="subscription" :plans="plans" />
      </template>
      <RenewalPanel />
    </AddOnCard>
    <OrderHistory v-if="apiFeatures.invoices" class="subscription-orders" />
  </template>
</template>
<style scoped>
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
