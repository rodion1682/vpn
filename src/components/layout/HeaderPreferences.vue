<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseSelect from '@/components/base/BaseSelect.vue'
import { useCurrencyStore } from '@/stores/currency'

const { t, n } = useI18n()
const currency = useCurrencyStore()

const currencyOptions = computed(() =>
  currency.currencies.map(item => ({
    value: item.code,
    label: [item.symbol, item.code].filter(Boolean).join(' '),
  })),
)
const selected = computed(() => currency.displayCurrency)
const selectedLabel = computed(() => {
  const { symbol } = selected.value
  return symbol ? symbol + ' ' + currency.selectedCode : currency.selectedCode
})
const rateLabel = computed(() => {
  const base = currency.baseCurrency
  const rate = Number(selected.value?.value)
  if (!base || !Number.isFinite(rate) || rate <= 0) return undefined

  return t('common_currency_rate', {
    base: base.code,
    amount: n(rate, { maximumFractionDigits: 8 }),
    currency: selected.value.code,
  })
})
const uniqueSymbol = computed(
  () =>
    Boolean(selected.value?.symbol) &&
    currency.currencies.filter(item => item.symbol === selected.value.symbol)
      .length === 1,
)
</script>

<template>
  <div v-if="currencyOptions.length > 1" class="header-preferences">
    <BaseSelect
      :label="t('common_currency')"
      :title="rateLabel"
      :options="currencyOptions"
      :model-value="currency.selectedCode"
      :value-label="selectedLabel"
      @update:model-value="currency.selectCurrency"
    >
      <span>
        {{ selected?.symbol }}
        <span :class="{ 'currency-code': uniqueSymbol }">{{
          currency.selectedCode
        }}</span>
      </span>
    </BaseSelect>
  </div>
  <div v-else-if="currency.status === 'error'" class="header-preferences">
    <span class="pill" :title="rateLabel">
      {{ selected.symbol }} {{ selected.code }}
    </span>
  </div>
</template>

<style scoped>
.header-preferences {
  display: inline-flex;
  align-items: center;
  gap: inherit;
}
.pill,
:deep(.pill) {
  background: rgb(255 255 255 / 6%);
  border-color: rgb(255 255 255 / 10%);
  min-height: 38px;
  gap: 6px;
  font-weight: 600;
  color: #fff;
  border-radius: 12px;
}

@media (max-width: 760px) {
  .header-preferences {
    gap: 0;
    padding-inline: 3px;
    background: rgb(255 255 255 / 7%);
    border: 1px solid rgb(255 255 255 / 12%);
    border-radius: 11px;
  }
  .header-preferences :deep(.pill) {
    min-height: 34px;
    min-width: 26px;
    padding-inline: 4px;
    background: transparent;
    border: 0;
  }
  .header-preferences .currency-code,
  .header-preferences :deep(.base-select .pill .svg-icon) {
    display: none;
  }
}
</style>
