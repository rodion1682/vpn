<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CreditCardIcon, BoltIcon, SortDirectionIcon } from '@/components/icons'
import { computed, onWatcherCleanup, ref, watch } from 'vue'
import { apiFeatures } from '@/config/apiFeatures'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import { useSiteSettings } from '@/stores/siteSettings'
import { toMinorUnits } from '@/utils/formatPrice'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import HistoryPagination from './HistoryPagination.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import DepositRangeFilter from './DepositRangeFilter.vue'
import DepositStatus from './DepositStatus.vue'
import InvoiceDownload from './InvoiceDownload.vue'

const emit = defineEmits(['total'])

const { t, money, locale } = useDisplay()
const site = useSiteSettings()
const showInvoices = apiFeatures.depositHistory && apiFeatures.invoices
const page = ref(1)
const search = ref('')
const filters = ref({
  status: '',
  transaction_id: '',
  amount_min: '',
  amount_max: '',
  date_from: '',
  date_to: '',
  sort_by: 'date_desc',
})
const statuses = computed(() => [
  { value: '', label: t('deposits_status_all') },
  { value: 'pending', label: t('deposits_pending') },
  { value: 'paid', label: t('deposits_paid') },
  { value: 'failed', label: t('deposits_failed') },
  { value: 'expired', label: t('deposits_expired') },
])
const sortOptions = computed(() => [
  { value: 'date_desc', label: t('deposits_newest') },
  { value: 'date_asc', label: t('deposits_oldest') },
  { value: 'amount_desc', label: t('deposits_amount_descending') },
  { value: 'amount_asc', label: t('deposits_amount_ascending') },
])
const paymentTitles = computed(() => {
  const methods =
    site.settings?.all_payment_methods ?? site.settings?.payment_methods ?? []
  return {
    ...Object.fromEntries(methods.map(method => [method.code, method.title])),
    card: t('deposits_card'),
    sbp: t('deposits_sbp'),
  }
})
const dateFormat = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, { day: 'numeric', month: 'long' }),
)
const timeFormat = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, {
      hour: '2-digit',
      minute: '2-digit',
    }),
)

const statusLabel = computed(() => statusTitle(filters.value.status))
const isFiltered = computed(() => {
  const { sort_by, ...criteria } = filters.value
  return Object.values(criteria).some(Boolean)
})
const endpoint = computed(() => {
  if (!apiFeatures.depositHistory)
    return '/balance/transactions?page=' + page.value + '&type=top_up'

  const query = { ...filters.value }
  for (const key of ['amount_min', 'amount_max']) {
    if (query[key] !== '') query[key] = toMinorUnits(query[key])
  }

  const searchParams = new URLSearchParams({ page: page.value })
  for (const [key, value] of Object.entries(query)) {
    if (value !== '') searchParams.set(key, value)
  }
  return '/deposit/history?' + searchParams
})

const { state, data, retry } = useAccountResource(endpoint)
const total = computed(() => data.value?.meta?.total)

watch(search, queueSearch)
watch(total, reportTotal)

function reportTotal(count) {
  if (!isFiltered.value && Number.isSafeInteger(count))
    emit('total', 'deposits', count)
}

function queueSearch() {
  const timer = setTimeout(applySearch, 350)
  onWatcherCleanup(() => clearTimeout(timer))
}

function applySearch() {
  applyFilters({ transaction_id: search.value.trim() })
}

function applyFilters(updates) {
  if (
    Object.entries(updates).every(
      ([key, value]) => filters.value[key] === value,
    )
  )
    return

  page.value = 1
  filters.value = { ...filters.value, ...updates }
}

function applyAmounts(from, to) {
  applyFilters({ amount_min: from, amount_max: to })
}

function applyDates(from, to) {
  applyFilters({ date_from: from, date_to: to })
}

function statusTitle(status) {
  return statuses.value.find(option => option.value === status)?.label ?? status
}

function depositDateTime(value) {
  const date = new Date(value)
  return [dateFormat.value.format(date), timeFormat.value.format(date)].join(
    ', ',
  )
}
</script>
<template>
  <section v-enter-view class="glass account-panel deposit-history-shell">
    <h2>{{ t('deposits_history') }}</h2>
    <div v-if="apiFeatures.depositHistory" class="history-filters">
      <BaseSelect
        class="status-filter"
        :model-value="filters.status"
        :label="t('deposits_status')"
        :options="statuses"
        :show-selection="false"
        @update:model-value="applyFilters({ status: $event })"
      >
        {{ t('deposits_status_value', { status: statusLabel }) }}
        <template #option="{ option }">
          <DepositStatus v-if="option.value" :status="option.value">{{
            option.label
          }}</DepositStatus>
          <span v-else>{{ option.label }}</span>
        </template>
      </BaseSelect>
      <BaseForm class="history-search" role="search" @submit="applySearch">
        <BaseInput
          v-model="search"
          type="search"
          :aria-label="t('deposits_transaction_id')"
          :placeholder="t('deposits_transaction_id')"
          :validate-success="false"
          enterkeyhint="search"
          maxlength="255"
        />
      </BaseForm>
      <DepositRangeFilter
        :from="filters.amount_min"
        :to="filters.amount_max"
        @apply="applyAmounts"
      />
      <DepositRangeFilter
        class="date-filter"
        date
        :from="filters.date_from"
        :to="filters.date_to"
        @apply="applyDates"
      />
      <BaseSelect
        class="sort-filter"
        :model-value="filters.sort_by"
        :label="t('deposits_sort')"
        :options="sortOptions"
        :show-selection="false"
        @update:model-value="applyFilters({ sort_by: $event })"
      >
        <template #leading><SvgIcon :icon="SortDirectionIcon" /></template>
      </BaseSelect>
    </div>
    <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry">
      <template #loading>
        <CabinetSkeleton layout="rows" :count="4" />
      </template>
    </BaseAsyncNotice>
    <template v-else>
      <p v-if="!data.data.length">{{ t('deposits_empty') }}</p>
      <div v-else class="deposit-table">
        <table
          class="deposit-list"
          role="table"
          :aria-label="t('deposits_history')"
        >
          <colgroup v-if="apiFeatures.depositHistory">
            <col class="number-column" />
            <col class="date-column" />
            <col class="amount-column" />
            <col class="currency-column" />
            <col />
            <col class="status-column" />
            <col v-if="showInvoices" class="invoice-column" />
          </colgroup>
          <thead role="rowgroup">
            <tr role="row">
              <th
                v-if="apiFeatures.depositHistory"
                scope="col"
                role="columnheader"
              >
                {{ t('deposits_number') }}
              </th>
              <th scope="col" role="columnheader">{{ t('deposits_date') }}</th>
              <th class="deposit-amount" scope="col" role="columnheader">
                {{ t('account_amount') }}
              </th>
              <th scope="col" role="columnheader">
                {{ t('common_currency') }}
              </th>
              <template v-if="apiFeatures.depositHistory">
                <th scope="col" role="columnheader">
                  {{ t('deposits_method') }}
                </th>
                <th scope="col" role="columnheader">
                  {{ t('deposits_status') }}
                </th>
              </template>
              <th v-else scope="col" role="columnheader">
                {{ t('statement_operation') }}
              </th>
              <th v-if="showInvoices" scope="col" role="columnheader">
                {{ t('deposits_invoice') }}
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <tr role="row" v-for="row in data.data" :key="row.id">
              <td
                role="cell"
                v-if="apiFeatures.depositHistory"
                class="deposit-number"
                :data-label="t('deposits_number')"
              >
                <b v-if="row.order_nr" :title="row.order_nr">{{
                  t('deposits_order_reference', { number: row.order_nr })
                }}</b>
                <b v-else :title="row.transaction_id">{{
                  row.transaction_id || '-'
                }}</b>
                <small
                  :title="row.transaction_id"
                  v-if="
                    row.order_nr &&
                    row.transaction_id &&
                    row.transaction_id !== row.order_nr
                  "
                >
                  {{ t('deposits_transaction_id') }} {{ row.transaction_id }}
                </small>
              </td>
              <td role="cell" :data-label="t('deposits_date')">
                <time :datetime="row.created_at">{{
                  depositDateTime(row.created_at)
                }}</time>
              </td>
              <td
                role="cell"
                class="deposit-amount"
                :data-label="t('account_amount')"
              >
                <strong>{{ money(row.amount) }}</strong>
              </td>
              <td role="cell" :data-label="t('common_currency')">
                {{ row.amount.currency }}
              </td>
              <template v-if="apiFeatures.depositHistory">
                <td role="cell" :data-label="t('deposits_method')">
                  <span class="deposit-method"
                    ><SvgIcon
                      v-if="['card', 'sbp'].includes(row.payment_method)"
                      :icon="
                        row.payment_method === 'sbp' ? BoltIcon : CreditCardIcon
                      "
                    />{{
                      paymentTitles[row.payment_method] ||
                      row.payment_method ||
                      '-'
                    }}</span
                  >
                </td>
                <td role="cell" :data-label="t('deposits_status')">
                  <DepositStatus :status="row.status">{{
                    statusTitle(row.status)
                  }}</DepositStatus>
                </td>
              </template>
              <td role="cell" v-else :data-label="t('statement_operation')">
                {{ row.description || t('statement_deposit') }}
              </td>
              <td
                role="cell"
                v-if="showInvoices"
                class="deposit-invoice"
                :data-label="t('deposits_invoice')"
              >
                <InvoiceDownload
                  v-if="row.status === 'paid'"
                  :path="'/deposit/download/' + encodeURIComponent(row.id)"
                  :filename="'deposit-' + (row.order_nr || row.id)"
                  :label="t('deposits_download')"
                  variant="secondary"
                  show-icon
                />
                <span v-else class="muted">-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <HistoryPagination
        v-model="page"
        :total-pages="data.meta.last_page"
        :label="t('deposits_history')"
      />
    </template>
  </section>
</template>
<style scoped>
.deposit-history-shell {
  container: deposit-history / inline-size;
}
.history-filters {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns:
    minmax(0, 170px) minmax(0, 200px) minmax(0, 180px)
    minmax(0, 156px) minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  margin-bottom: 5px;
  container-type: inline-size;
}
.history-filters :deep([role='combobox']) {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  margin: 0;
  padding: 8px 12px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: #ffffff0b;
  font-size: 0.875rem;
  font-weight: 500;
  text-align: start;
  white-space: normal;
}
.history-filters :deep([role='combobox'] svg) {
  flex: none;
  width: 16px;
  height: 16px;
}
.history-filters :deep([role='listbox']) {
  min-width: 100%;
  max-width: 100cqi;
  background: #151c2d;
  border: 1px solid var(--line);
}
.status-filter :deep([role='listbox']) {
  inset-inline: 0 auto;
}
.history-filters :deep([role='option']) {
  min-height: 36px;
  padding: 4px 8px;
  font-size: 0.875rem;
}
.history-filters :deep([role='option'][aria-selected='true']) {
  color: var(--ink);
  background: #25314d;
}
.sort-filter {
  justify-self: end;
}
.sort-filter :deep([role='listbox']) {
  width: max-content;
}
.history-search {
  min-width: 0;
}
.history-search :deep(input) {
  min-height: 44px;
  border-radius: 14px;
  background: #ffffff0b;
  font-size: 0.875rem;
}
@container deposit-history (width < 940px) {
  .history-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .date-filter :deep(.range-menu) {
    inset-inline: auto 0;
  }
  .sort-filter {
    grid-column: 1 / -1;
  }
}
@container deposit-history (width < 440px) {
  .history-filters {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
  }
}
@container deposit-history (width < 300px) {
  .history-filters {
    grid-template-columns: minmax(0, 1fr);
  }
  .sort-filter {
    justify-self: stretch;
  }
}
.deposit-table {
  container-type: inline-size;
}
.deposit-list {
  width: 100%;
  border-collapse: collapse;
  text-align: start;
  font-size: 0.875rem;
  color: #c4cee4;
}
.deposit-list:has(colgroup) {
  table-layout: fixed;
}
.number-column {
  width: 11%;
}
.date-column {
  width: 17%;
}
.amount-column,
.status-column,
.invoice-column {
  width: 14%;
}
.currency-column {
  width: 8%;
}
.deposit-list :is(th, td) {
  padding: 10px 6px;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
}
.deposit-list th {
  padding-block: 4px 10px;
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 550;
  text-align: start;
}
.deposit-list tbody tr {
  height: 55px;
}
.deposit-list tbody tr:last-child td {
  border-bottom: 0;
}
.deposit-list td:first-child,
.deposit-list th:first-child {
  padding-inline-start: 4px;
}
.deposit-list .deposit-amount {
  text-align: end;
}
.deposit-list :is(b, strong) {
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
.deposit-number small {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-size: 0.72rem;
}
@container (width >= 700px) {
  .deposit-number :is(b, small) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.deposit-amount strong {
  font-size: 1rem;
}
.deposit-method {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.deposit-method svg {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--muted);
}
.deposit-invoice :deep(.button) {
  min-height: 36px;
  margin: 0;
  padding: 6px 10px;
  gap: 6px;
  border-radius: 11px;
  font-size: 0.8rem;
  white-space: nowrap;
}
.deposit-invoice :deep(svg) {
  width: 14px;
  height: 14px;
  color: #9db8ff;
}
.deposit-invoice :deep([role='status']) {
  display: block;
  margin-top: 4px;
}
@container (width < 700px) {
  .deposit-list thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .deposit-list colgroup {
    display: none;
  }
  .deposit-list tbody tr {
    display: grid;
    height: auto;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 10px;
    padding: 14px 0;
    border-top: 1px solid var(--line);
  }
  .deposit-list tbody td {
    display: grid;
    justify-items: start;
    align-content: start;
    gap: 4px;
    padding: 0;
    border: 0;
    text-align: start;
  }
  .deposit-list td::before {
    content: attr(data-label);
    font-size: 0.75rem;
    color: var(--muted);
  }
  .deposit-invoice {
    grid-column: 1 / -1;
  }
  .deposit-invoice :deep(.button) {
    min-height: 44px;
  }
}
</style>
