<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { trafficLabel } from '@/utils/subscriptionCatalog'

const props = defineProps({ id: { type: [String, Number], required: true } })

const { data, state, retry } = useAccountResource(
  () => '/orders/' + encodeURIComponent(props.id),
)
const { t, te, locale } = useDisplay()
</script>
<template>
  <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry">
    <template #loading>
      <CabinetSkeleton layout="rows" :count="2" />
    </template>
  </BaseAsyncNotice>
  <div v-else class="order-detail">
    <time v-if="data.created_at" :datetime="data.created_at">{{
      new Date(data.created_at).toLocaleString(locale)
    }}</time>
    <ul>
      <li v-for="(item, i) in data.items" :key="i">
        {{
          te('cart_action_' + item.type)
            ? t('cart_action_' + item.type)
            : t('order_details_item')
        }}<span v-if="item.tier"> · {{ item.tier }}</span
        ><span v-if="item.device_limit">
          · {{ t('common_ticket_devices', item.device_limit) }}</span
        ><span v-if="item.traffic_mb || item.traffic_gb">
          ·
          {{
            trafficLabel(
              item.traffic_mb != null
                ? item.traffic_mb / 1024
                : item.traffic_gb,
            )
          }}</span
        >
      </li>
    </ul>
  </div>
</template>
<style scoped>
.order-detail {
  padding: 10px 0;
  color: var(--muted);
}
</style>
