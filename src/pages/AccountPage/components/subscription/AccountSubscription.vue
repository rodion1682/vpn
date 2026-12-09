<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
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
  <AddOnCard v-if="subscription" kind="renewal" :open-upgrade="openUpgrade">
    <template #before-review="{ plans }">
      <CurrentSubscriptionCard :subscription="subscription" :plans="plans" />
    </template>
    <RenewalPanel />
  </AddOnCard>
</template>
