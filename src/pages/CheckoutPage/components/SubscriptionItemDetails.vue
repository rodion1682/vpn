<script setup>
import { computed, onWatcherCleanup, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useDisplay } from '@/composables/useDisplay'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from '@/stores/currency'
import { periodLabel, trafficLabel } from '@/utils/subscriptionCatalog'

const props = defineProps({ item: { type: Object, required: true } })

const { t, country } = useDisplay()
const { selectedCode } = storeToRefs(useCurrencyStore())
const catalog = shallowRef(null)

const details = computed(() => {
  const { item } = props
  const plan = catalog.value?.plans?.find(plan => plan.period === item.period)
  const tier = catalog.value?.options?.tiers.find(
    tier => tier.tier === item.tier,
  )
  const locations =
    item.locations ??
    catalog.value?.locations?.filter(
      location =>
        location.is_included || item.location_ids?.includes(location.id),
    )
  const countries = [...new Set(locations?.map(country).filter(Boolean))]
  const traffic =
    item.traffic_mb != null ? item.traffic_mb / 1024 : item.traffic_gb

  return [
    { key: 'term', value: periodLabel(plan) || plan?.name || item.period },
    { key: 'tier', value: tier?.name || item.tier },
    { key: 'countries', value: countries.join(', ') },
    {
      key: 'devices',
      value: item.device_limit && t('ticketDevices', item.device_limit),
    },
    {
      key: 'traffic',
      value:
        traffic != null &&
        t('checkoutScreen.monthlyTraffic', { amount: trafficLabel(traffic) }),
    },
  ].filter(detail => detail.value)
})

watch(selectedCode, loadCatalog, { immediate: true })

async function loadCatalog(currency) {
  catalog.value = null
  if (!currency) return

  let stale = false
  onWatcherCleanup(() => {
    stale = true
  })

  const [plans, options, locations] = await Promise.all([
    referenceData('/catalog/plans', currency).catch(() => null),
    referenceData('/catalog/options', currency).catch(() => null),
    referenceData('/catalog/locations', currency).catch(() => null),
  ])
  if (!stale) catalog.value = { plans, options, locations }
}
</script>

<template>
  <dl v-if="details.length" class="subscription-details">
    <div v-for="detail in details" :key="detail.key">
      <dt>{{ t(detail.key) }}</dt>
      <dd>{{ detail.value }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.subscription-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 105px), 1fr));
  gap: 8px 16px;
  margin: 10px 0 0;
  font-size: 0.875rem;
}
.subscription-details dt {
  color: var(--muted);
}
.subscription-details dd {
  margin: 0;
}
</style>
