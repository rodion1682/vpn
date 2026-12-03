<script setup>
import BaseAmountInput from '@/components/base/BaseAmountInput.vue'
import { computed, ref } from 'vue'
import { apiFeatures } from '@/api/features'
import { useAccountResource } from '../composables/useAccountResource'
import { useDisplay } from '@/composables/useDisplay'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BasePagination from '@/components/base/BasePagination.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import InvoiceDownload from '@/features/billing/InvoiceDownload.vue'
const { money } = useDisplay()
const page = ref(1)
const filters = ref({
  status: '',
  number: '',
  amount: '',
  date_from: '',
  date_to: '',
  sort: '-created_at',
})
const applied = ref({})
const statuses = [
  { value: '', label: 'Все статусы' },
  { value: 'pending', label: 'Ожидает' },
  { value: 'paid', label: 'Оплачено' },
  { value: 'failed', label: 'Ошибка' },
  { value: 'expired', label: 'Истекло' },
]
const sortOptions = [
  { value: '-created_at', label: 'Сначала новые' },
  { value: 'created_at', label: 'Сначала старые' },
]
const paymentLabels = { card: 'Карта', sbp: 'СБП' }
const dateTime = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})
function apply() {
  const query = Object.fromEntries(
    Object.entries(filters.value).filter(([, v]) => v !== ''),
  )
  if (query.amount)
    query.amount = Math.round(Number(query.amount.replace(',', '.')) * 100)
  page.value = 1
  applied.value = query
}
const endpoint = computed(() =>
  apiFeatures.depositHistory
    ? '/deposit/history?' +
      new URLSearchParams({ ...applied.value, page: page.value })
    : '/balance/transactions?page=' + page.value + '&type=top_up',
)
const { state, data, retry } = useAccountResource(() => endpoint.value)
</script>
<template>
  <section v-enter-view class="glass account-panel">
    <h2>История пополнений</h2>
    <form
      v-if="apiFeatures.depositHistory"
      class="history-filters"
      @submit.prevent="apply"
    >
      <BaseSelect
        v-model="filters.status"
        label="Статус"
        :options="statuses"
      /><BaseInput
        v-model.trim="filters.number"
        label="Номер"
      /><BaseAmountInput
        v-model="filters.amount"
        label="Сумма"
        inputmode="decimal"
        pattern="[0-9]+([.,][0-9]{1,2})?"
      /><BaseInput
        v-model="filters.date_from"
        label="С даты"
        type="date"
        :max="filters.date_to || undefined"
      /><BaseInput
        v-model="filters.date_to"
        label="По дату"
        type="date"
        :min="filters.date_from || undefined"
      /><BaseSelect
        v-model="filters.sort"
        label="Сортировка"
        :options="sortOptions"
      /><BaseButton type="submit">Применить</BaseButton>
    </form>
    <BaseAsyncNotice
      v-if="state !== 'ready'"
      :state="state"
      @retry="retry"
    /><template v-else
      ><p v-if="!data.data.length">Пополнений пока нет.</p>
      <table v-if="data.data.length" class="deposit-list">
        <thead>
          <tr>
            <th v-if="apiFeatures.depositHistory" scope="col">Номер</th>
            <th scope="col">Дата</th>
            <th scope="col">Сумма</th>
            <th scope="col">Валюта</th>
            <template v-if="apiFeatures.depositHistory"
              ><th scope="col">Способ</th>
              <th scope="col">Статус</th></template
            >
            <th v-else scope="col">Операция</th>
            <th
              v-if="apiFeatures.depositHistory && apiFeatures.invoices"
              scope="col"
            >
              Инвойс
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in data.data" :key="row.id">
            <td v-if="apiFeatures.depositHistory" data-label="Номер">
              <b>{{ row.number ? '№' + row.number : '—' }}</b>
            </td>
            <td data-label="Дата">
              <time :datetime="row.created_at">{{
                dateTime.format(new Date(row.created_at))
              }}</time>
            </td>
            <td data-label="Сумма">
              <strong>{{ money(row.amount) }}</strong>
            </td>
            <td data-label="Валюта">{{ row.amount.currency }}</td>
            <template v-if="apiFeatures.depositHistory">
              <td data-label="Способ">
                {{ paymentLabels[row.method] || row.method || '—' }}
              </td>
              <td data-label="Статус">
                <span class="deposit-status" :class="row.status">{{
                  statuses.find(s => s.value === row.status)?.label ||
                  row.status
                }}</span>
              </td>
            </template>
            <td v-else data-label="Операция">
              {{ row.description || 'Пополнение' }}
            </td>
            <td
              v-if="apiFeatures.depositHistory && apiFeatures.invoices"
              data-label="Инвойс"
            >
              <InvoiceDownload
                v-if="row.status === 'paid'"
                :path="'/deposit/download/' + encodeURIComponent(row.id)"
                :filename="'deposit-' + row.id"
              /><span v-else>—</span>
            </td>
          </tr>
        </tbody>
      </table>
      <BasePagination
        v-model="page"
        :total-pages="data.meta.last_page"
        label="История пополнений"
    /></template>
  </section>
</template>
<style scoped>
.history-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  align-items: end;
  gap: 12px;
  margin: 16px 0;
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
  height: 60px;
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
