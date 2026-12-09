<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import BaseAmountInput from '@/components/base/BaseAmountInput.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CreditCardIcon, BoltIcon } from '@/components/icons'
import { computed, ref } from 'vue'
import { apiFeatures } from '@/config/apiFeatures'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import { useSiteSettings } from '@/stores/siteSettings'
import { toMinorUnits } from '@/utils/formatPrice'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import HistoryPagination from './HistoryPagination.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import InvoiceDownload from './InvoiceDownload.vue'

const { t, money, locale } = useDisplay()
const site = useSiteSettings()
const showInvoices = apiFeatures.depositHistory && apiFeatures.invoices
const page = ref(1)
const filters = ref({
  status: '',
  transaction_id: '',
  amount_min: '',
  amount_max: '',
  date_from: '',
  date_to: '',
  sort_by: 'date_desc',
})
const applied = ref({})
const statuses = computed(() => [
  { value: '', label: t('deposits_all_statuses') },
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

const invalidAmountRange = computed(() => {
  const { amount_min, amount_max } = filters.value

  return (
    amount_min !== '' &&
    amount_max !== '' &&
    toMinorUnits(amount_min) > toMinorUnits(amount_max)
  )
})

function depositDateTime(value) {
  const date = new Date(value)
  return [dateFormat.value.format(date), timeFormat.value.format(date)].join(
    ', ',
  )
}

function apply() {
  if (invalidAmountRange.value) return

  const query = { ...filters.value }
  for (const key of ['amount_min', 'amount_max']) {
    if (query[key] !== '') query[key] = toMinorUnits(query[key])
  }
  page.value = 1
  applied.value = Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== ''),
  )
}

const endpoint = computed(() =>
  apiFeatures.depositHistory
    ? '/deposit/history?' +
      new URLSearchParams({ ...applied.value, page: page.value })
    : '/balance/transactions?page=' + page.value + '&type=top_up',
)

const { state, data, retry } = useAccountResource(endpoint)
</script>
<template>
  <section v-enter-view class="glass account-panel">
    <h2>{{ t('deposits_history') }}</h2>
    <BaseForm
      v-if="apiFeatures.depositHistory"
      class="history-filters"
      @submit="apply"
    >
      <BaseSelect
        v-model="filters.status"
        :label="t('deposits_status')"
        :options="statuses"
      />
      <BaseInput
        v-model.trim="filters.transaction_id"
        :validate-success="false"
        :label="t('deposits_transaction_id')"
        maxlength="255"
      />
      <BaseAmountInput
        v-model="filters.amount_min"
        :validate-success="false"
        :label="t('deposits_amount_min')"
      />
      <BaseAmountInput
        v-model="filters.amount_max"
        :validate-success="false"
        :label="t('deposits_amount_max')"
        :error="
          invalidAmountRange ? t('deposits_invalid_amount_range') : undefined
        "
      />
      <BaseInput
        v-model="filters.date_from"
        :validate-success="false"
        :label="t('deposits_date_from')"
        type="date"
        :max="filters.date_to || undefined"
        :range-message="t('field_validation_date_range')"
      />
      <BaseInput
        v-model="filters.date_to"
        :validate-success="false"
        :label="t('deposits_date_to')"
        type="date"
        :min="filters.date_from || undefined"
        :range-message="t('field_validation_date_range')"
      />
      <BaseSelect
        v-model="filters.sort_by"
        :label="t('deposits_sort')"
        :options="sortOptions"
      />
      <BaseButton type="submit" :disabled="invalidAmountRange">{{
        t('promo_apply')
      }}</BaseButton>
    </BaseForm>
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
                <b v-if="row.order_nr">{{
                  t('deposits_order_reference', { number: row.order_nr })
                }}</b>
                <b v-else>{{ row.transaction_id || '-' }}</b>
                <small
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
                  <span class="deposit-status" :data-status="row.status">{{
                    statuses.find(s => s.value === row.status)?.label ||
                    row.status
                  }}</span>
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
.history-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  align-items: end;
  gap: 10px;
  margin: 0 0 8px;
}
.history-filters :deep([role='combobox']) {
  justify-content: space-between;
  width: 100%;
  min-height: 44px;
  border-radius: 12px;
}
.history-filters :deep(input) {
  min-height: 44px;
  padding: 9px 10px;
}
.history-filters > .button {
  margin: 0;
  min-height: 44px;
  justify-content: center;
  padding: 8px 12px;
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
.deposit-amount strong {
  font-size: 1rem;
}
.deposit-method,
.deposit-status {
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
.deposit-status {
  padding: 4px 10px;
  border-radius: 20px;
  background: #ffffff0b;
  color: #a4b1ce;
  font-size: 0.75rem;
  line-height: 1.4;
}
.deposit-status::before {
  content: '';
  flex: 0 0 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.deposit-status[data-status='pending'] {
  color: #a9bfff;
  background: #151f40;
}
.deposit-status[data-status='paid'] {
  color: #55e4d6;
  background: #0c303a;
}
.deposit-status[data-status='failed'] {
  color: #ff829f;
  background: #331c31;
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
@media (min-width: 1500px) {
  .history-filters {
    grid-template-columns:
      repeat(2, minmax(0, 1fr)) repeat(2, minmax(0, 0.75fr))
      repeat(2, minmax(0, 0.9fr)) minmax(0, 1.2fr) auto;
  }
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
