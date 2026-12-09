<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { computed, ref, watch } from 'vue'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import HistoryPagination from './HistoryPagination.vue'

const emit = defineEmits(['total'])

const props = defineProps({ recent: Boolean })

const page = ref(1)
const { t, money, dayAndMonth } = useDisplay()
const labels = computed(() => ({
  top_up: t('statement_deposit'),
  purchase: t('guide_buy_tab'),
  refund: t('statement_refund'),
  referral_bonus: t('statement_referral'),
  adjustment: t('statement_adjustment'),
}))
const { data, state, retry } = useAccountResource(
  () => '/balance/transactions?page=' + page.value,
)

const rows = computed(() => {
  const all = data.value?.data || []
  return props.recent ? all.slice(0, 4) : all
})
const total = computed(() => data.value?.meta?.total)

watch(total, reportTotal)

function reportTotal(count) {
  if (Number.isSafeInteger(count)) emit('total', 'statement', count)
}
</script>
<template>
  <section v-enter-view class="glass account-panel">
    <header class="balance-heading">
      <h2>{{ recent ? t('statement_recent') : t('statement_title') }}</h2>
      <RouterLink v-if="recent" to="/account/top-ups?view=statement">{{
        t('statement_all')
      }}</RouterLink>
    </header>
    <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry">
      <template #loading>
        <CabinetSkeleton layout="rows" :count="recent ? 3 : 4" />
      </template>
    </BaseAsyncNotice>
    <template v-else>
      <p v-if="!data.data?.length" class="empty-statement">
        {{ t('statement_empty') }}
      </p>
      <div v-for="row in rows" :key="row.id" class="key-row">
        <span
          class="operation-icon"
          :class="{ credit: row.amount.amount > 0 }"
          aria-hidden="true"
          >{{ row.amount.amount > 0 ? '+' : '−' }}</span
        >
        <div class="operation-text">
          <b>{{
            labels[row.type] || row.description || t('statement_operation')
          }}</b>
          <small v-if="row.description && labels[row.type]">{{
            row.description
          }}</small>
        </div>
        <time :datetime="row.created_at">{{
          dayAndMonth(row.created_at)
        }}</time>
        <div class="operation-amount">
          <strong :class="{ credit: row.amount.amount > 0 }"
            >{{ row.amount.amount > 0 ? '+' : ''
            }}{{ money(row.amount) }}</strong
          >
          <small v-if="row.balance_after"
            >{{ t('common_balance') }} {{ money(row.balance_after) }}</small
          >
        </div>
      </div>
      <HistoryPagination
        v-if="!recent"
        v-model="page"
        :total-pages="data.meta?.last_page || 1"
        :label="t('funds_statement')"
      />
    </template>
  </section>
</template>
<style scoped>
.balance-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  justify-content: space-between;
}
.balance-heading a {
  color: #b4cfff;
  font-size: 0.84rem;
}
.credit {
  color: var(--cyan);
}
small {
  display: block;
  color: var(--muted);
}
.balance-heading h2 {
  font-size: 1.25rem;
}
.key-row {
  margin-top: 0;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) minmax(70px, 0.4fr) minmax(
      86px,
      auto
    );
  align-items: center;
  gap: 16px;
  min-height: 68px;
  padding: 10px 0;
}
.operation-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #ffffff0a;
}
.operation-icon.credit {
  background: #1b9f9228;
}
.key-row time,
.key-row small {
  color: var(--muted);
  font-size: 0.79rem;
}
.operation-amount {
  text-align: right;
}
.operation-text b {
  font-size: 0.94rem;
  font-weight: 550;
}
.key-row .credit {
  color: #50e0cb;
}
.empty-statement {
  padding: 30px 16px;
  text-align: center;
  border: 1px dashed var(--line);
  border-radius: 16px;
  color: var(--muted);
}
@media (max-width: 820px) {
  .balance-heading {
    gap: 6px;
    align-items: baseline;
  }
  .balance-heading h2 {
    font-size: 1.02rem;
  }
  .balance-heading a {
    font-size: 0.75rem;
  }
  .operation-icon {
    display: none;
  }
  .key-row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 10px;
    min-height: 54px;
  }
  .key-row time {
    grid-row: 2;
  }
  .operation-amount {
    grid-column: 2;
    grid-row: 1/3;
  }
  .operation-amount small {
    max-width: 10em;
  }
  .operation-text b {
    font-size: 0.87rem;
  }
}
</style>
