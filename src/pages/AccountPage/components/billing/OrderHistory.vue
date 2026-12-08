<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import OrderDetails from './OrderDetails.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { ChevronDownIcon } from '@/components/icons'
import { apiFeatures } from '@/config/apiFeatures'
import InvoiceDownload from './InvoiceDownload.vue'
import HistoryPagination from './HistoryPagination.vue'
import { ref, watch, onWatcherCleanup } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { api } from '@/services/apiClient'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'

const { t, money } = useDisplay()
const selected = ref(null)
const page = ref(1)
const revision = ref(0)
const orders = ref(null)
const orderState = ref('loading')

watch(orderHistoryRequest, loadOrders, { immediate: true })

function orderHistoryRequest() {
  return { pageNumber: page.value, revision: revision.value }
}

async function loadOrders({ pageNumber }) {
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  const { signal } = controller
  orderState.value = 'loading'
  try {
    const result = await api('/orders?page=' + pageNumber, {
      privateRequest: true,
      signal,
    })
    if (signal.aborted) return
    orders.value = result
    orderState.value = 'ready'
  } catch {
    if (!signal.aborted) orderState.value = 'error'
  }
}
</script>

<template>
  <section v-enter-view class="glass account-panel order-history">
    <h2>{{ t('common_orders') }}</h2>
    <BaseAsyncNotice
      v-if="orderState !== 'ready'"
      :state="orderState"
      @retry="revision++"
    >
      <template #loading>
        <CabinetSkeleton layout="rows" :count="3" />
      </template>
    </BaseAsyncNotice>
    <template v-else>
      <p v-if="!orders.data.length">{{ t('common_no_orders') }}</p>
      <div v-for="row in orders.data" :key="row.id">
        <div class="key-row">
          <button
            class="order-link"
            :aria-expanded="selected === row.id"
            @click="selected = selected === row.id ? null : row.id"
          >
            #{{ row.number }} · {{ t('common_' + row.status) }}
            <SvgIcon :icon="ChevronDownIcon" />
          </button>
          <strong>{{
            money(row.display_price?.total || row.price.total)
          }}</strong>
          <InvoiceDownload
            v-if="apiFeatures.invoices && row.status === 'paid'"
            :path="'/orders/' + encodeURIComponent(row.id) + '/download'"
            :filename="'order-' + row.number"
          />
        </div>
        <Transition name="popover">
          <div v-if="selected === row.id">
            <OrderDetails :id="row.id" />
          </div>
        </Transition>
      </div>
      <HistoryPagination
        v-model="page"
        :total-pages="orders.meta.last_page"
        :label="t('common_orders')"
      />
    </template>
  </section>
</template>

<style scoped>
.order-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  color: #c3d6ff;
  font: inherit;
  text-align: start;
}
.order-link[aria-expanded='true'] svg {
  transform: rotate(180deg);
}
.order-history .key-row {
  align-items: center;
  justify-content: flex-start;
  flex-wrap: wrap;
  padding: 8px 4px;
  margin: 0;
}
.order-history .key-row strong {
  margin-inline-start: auto;
}
.cabinet-main .order-history {
  background: #0b1530 url('/art/v2/history-card.webp') center / 100% 100%;
}
</style>
