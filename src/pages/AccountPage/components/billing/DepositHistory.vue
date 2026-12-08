<script setup>
import BaseAmountInput from '@/components/base/BaseAmountInput.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CreditCardIcon, BoltIcon } from '@/components/icons'
import { computed, ref } from 'vue'
import { apiFeatures } from '@/config/apiFeatures'
import { useAccountResource } from '@/composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'
import HistoryPagination from './HistoryPagination.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import InvoiceDownload from './InvoiceDownload.vue'

const { t, money, locale } = useDisplay()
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
const nativeInvalid = ref(false)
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
const paymentLabels = computed(() => ({
  card: t('deposits_card'),
  sbp: t('deposits_sbp'),
}))
const dateTime = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    }),
)

const invalidAmountRange = computed(() => {
  const { amount_min, amount_max } = filters.value

  return (
    amount_min !== '' &&
    amount_max !== '' &&
    minorUnits(amount_min) > minorUnits(amount_max)
  )
})

function minorUnits(amount) {
  return Math.round(Number(amount.replace(',', '.')) * 100)
}

function apply() {
  nativeInvalid.value = false
  if (invalidAmountRange.value) return

  const query = { ...filters.value }
  for (const key of ['amount_min', 'amount_max']) {
    if (query[key] !== '') query[key] = minorUnits(query[key])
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
    <form
      v-if="apiFeatures.depositHistory"
      class="history-filters"
      @invalid.capture="nativeInvalid = true"
      @submit.prevent="apply"
    >
      <BaseSelect
        v-model="filters.status"
        :label="t('deposits_status')"
        :options="statuses"
      />
      <BaseInput
        v-model.trim="filters.transaction_id"
        :label="t('deposits_transaction_id')"
        maxlength="255"
      />
      <BaseAmountInput
        v-model="filters.amount_min"
        :label="t('deposits_amount_min')"
      />
      <BaseAmountInput
        v-model="filters.amount_max"
        :label="t('deposits_amount_max')"
        :aria-invalid="invalidAmountRange"
        :aria-describedby="
          invalidAmountRange ? 'deposit-amount-range' : undefined
        "
      />
      <BaseInput
        v-model="filters.date_from"
        :label="t('deposits_date_from')"
        type="date"
        :max="filters.date_to || undefined"
      />
      <BaseInput
        v-model="filters.date_to"
        :label="t('deposits_date_to')"
        type="date"
        :min="filters.date_from || undefined"
      />
      <BaseSelect
        v-model="filters.sort_by"
        :label="t('deposits_sort')"
        :options="sortOptions"
      />
      <BaseButton type="submit" :disabled="invalidAmountRange">{{
        t('promo_apply')
      }}</BaseButton>
      <BaseFormError
        v-if="invalidAmountRange || nativeInvalid"
        id="deposit-amount-range"
        class="history-validation"
        :message="
          invalidAmountRange ? t('deposits_invalid_amount_range') : undefined
        "
      />
    </form>
    <BaseAsyncNotice v-if="state !== 'ready'" :state="state" @retry="retry" />
    <template v-else>
      <p v-if="!data.data.length">{{ t('deposits_empty') }}</p>
      <table v-if="data.data.length" class="deposit-list">
        <thead>
          <tr>
            <th v-if="apiFeatures.depositHistory" scope="col">
              {{ t('deposits_number') }}
            </th>
            <th scope="col">{{ t('deposits_date') }}</th>
            <th scope="col">{{ t('account_amount') }}</th>
            <th scope="col">{{ t('common_currency') }}</th>
            <template v-if="apiFeatures.depositHistory">
              <th scope="col">{{ t('deposits_method') }}</th>
              <th scope="col">{{ t('deposits_status') }}</th>
            </template>
            <th v-else scope="col">{{ t('statement_operation') }}</th>
            <th
              v-if="apiFeatures.depositHistory && apiFeatures.invoices"
              scope="col"
            >
              {{ t('deposits_invoice') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in data.data" :key="row.id">
            <td
              v-if="apiFeatures.depositHistory"
              :data-label="t('deposits_number')"
            >
              <b>{{ row.order_nr || row.transaction_id || '—' }}</b>
              <small v-if="row.order_nr && row.transaction_id">
                {{ t('deposits_transaction_id') }} {{ row.transaction_id }}
              </small>
            </td>
            <td :data-label="t('deposits_date')">
              <time :datetime="row.created_at">{{
                dateTime.format(new Date(row.created_at))
              }}</time>
            </td>
            <td :data-label="t('account_amount')">
              <strong>{{ money(row.amount) }}</strong>
            </td>
            <td :data-label="t('common_currency')">
              {{ row.amount.currency }}
            </td>
            <template v-if="apiFeatures.depositHistory">
              <td :data-label="t('deposits_method')">
                <span class="deposit-method"
                  ><SvgIcon
                    v-if="paymentLabels[row.payment_method]"
                    :icon="
                      row.payment_method === 'sbp' ? BoltIcon : CreditCardIcon
                    "
                  />{{
                    paymentLabels[row.payment_method] ||
                    row.payment_method ||
                    '—'
                  }}</span
                >
              </td>
              <td :data-label="t('deposits_status')">
                <span class="deposit-status" :class="row.status">{{
                  statuses.find(s => s.value === row.status)?.label ||
                  row.status
                }}</span>
              </td>
            </template>
            <td v-else :data-label="t('statement_operation')">
              {{ row.description || t('statement_deposit') }}
            </td>
            <td
              v-if="apiFeatures.depositHistory && apiFeatures.invoices"
              :data-label="t('deposits_invoice')"
            >
              <InvoiceDownload
                v-if="row.status === 'paid'"
                :path="'/deposit/download/' + encodeURIComponent(row.id)"
                :filename="'deposit-' + row.id"
              />
              <span v-else>—</span>
            </td>
          </tr>
        </tbody>
      </table>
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
.history-validation {
  grid-column: 1 / -1;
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
.deposit-method {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.deposit-method svg {
  width: 18px;
  height: 18px;
  color: var(--muted);
}
.deposit-list {
  width: 100%;
  border-collapse: collapse;
  text-align: start;
  font-size: 0.9rem;
}
.deposit-list th {
  text-align: start;
  color: var(--muted);
  font-size: 0.8rem;
  font-weight: 550;
}
.deposit-list :is(th, td) {
  padding: 13px 5px;
  border-bottom: 1px solid var(--line);
  overflow-wrap: anywhere;
}
.deposit-list tr:last-child td {
  border-bottom: 0;
}
.deposit-list tbody tr {
  height: 55px;
}
.deposit-list strong {
  font-size: 1rem;
  white-space: nowrap;
}
.deposit-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #bec9e5;
  border-radius: 20px;
  background: #ffffff0b;
  padding: 4px 10px;
  font-size: 0.78rem;
}
.deposit-status::before {
  content: '';
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 50%;
}
.deposit-list td :deep(.text-btn) {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 5px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #ffffff0f;
  color: var(--ink);
  text-decoration: none;
}
@media (min-width: 1500px) {
  .history-filters {
    grid-template-columns: 1fr 1fr 0.8fr 1fr 1fr 1.2fr auto;
  }
}
@media (min-width: 681px) {
  .deposit-list th {
    padding-block: 4px 10px;
  }
}
.deposit-status.paid {
  color: #57e7d8;
  background: #10313b;
}
.deposit-status.failed {
  color: #ff94b1;
  background: #372034;
}
.deposit-status.pending {
  color: #b3c9ff;
  background: #192747;
}
@media (max-width: 680px) {
  .deposit-list thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .deposit-list tbody tr {
    display: grid;
    height: auto;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    padding: 15px 0;
    border-top: 1px solid var(--line);
  }
  .deposit-list td {
    display: grid;
    align-content: start;
    justify-items: start;
    gap: 3px;
    border: 0;
    padding: 0;
  }
  .deposit-list td::before {
    content: attr(data-label);
    font-size: 0.75rem;
    color: var(--muted);
  }
}
</style>
