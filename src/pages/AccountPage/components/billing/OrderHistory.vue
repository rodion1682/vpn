<script setup>
import OrderDetails from './OrderDetails.vue'
import { apiFeatures } from '@/api/features'
import InvoiceDownload from '@/features/billing/InvoiceDownload.vue'
import BasePagination from '@/components/base/BasePagination.vue'
import { ref, watch, onWatcherCleanup } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { api } from '@/api/client'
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
    <h2>{{ t('orders') }}</h2>
    <BaseAsyncNotice
      v-if="orderState !== 'ready'"
      :state="orderState"
      @retry="revision++"
    />
    <template v-else>
      <p v-if="!orders.data.length">{{ t('noOrders') }}</p>
      <div v-for="row in orders.data" :key="row.id">
        <div class="key-row">
          <button
            class="order-link"
            :aria-expanded="selected === row.id"
            @click="selected = selected === row.id ? null : row.id"
          >
            #{{ row.number }} · {{ t(row.status) }}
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
      <BasePagination
        v-model="page"
        :total-pages="orders.meta.last_page"
        :label="t('orders')"
      />
    </template>
  </section>
</template>

<style scoped>
.order-link {
  font: inherit;
  text-align: start;
}
.cabinet-main .order-history {
  background: #0b1530 url('/art/v2/history-card.webp') center / 100% 100%;
}
</style>
