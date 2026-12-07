<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseSelect from '@/components/base/BaseSelect.vue'
import { useCurrencyStore } from '@/stores/currency'
import BaseButton from '@/components/base/BaseButton.vue'
import { selectLanguage } from '@/i18n'

const { t, n, locale } = useI18n()
const currency = useCurrencyStore()

const currencyOptions = computed(() =>
  currency.currencies.map(item => ({
    value: item.code,
    label: [item.symbol, item.code].filter(Boolean).join(' '),
  })),
)
const selected = computed(() => currency.displayCurrency)
const nextLanguage = computed(() => (locale.value === 'ru' ? 'en' : 'ru'))
const languageLabel = computed(() =>
  t('common_switch_language', {
    current: t('language_name_' + locale.value),
    language: t('language_name_' + nextLanguage.value),
  }),
)
const rateLabel = computed(() => {
  const rate = Number(selected.value?.value)
  if (!Number.isFinite(rate) || rate <= 0) return undefined

  return t('common_currency_rate', {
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
  <div class="header-preferences">
    <BaseButton
      variant="pill"
      type="button"
      :aria-label="languageLabel"
      @click="selectLanguage(nextLanguage)"
    >
      {{ nextLanguage.toUpperCase() }}
    </BaseButton>
    <BaseSelect
      v-if="currencyOptions.length > 1"
      :label="t('common_currency')"
      :title="rateLabel"
      :options="currencyOptions"
      :model-value="currency.selectedCode"
      :value-label="
        selected?.symbol
          ? selected.symbol + ' ' + currency.selectedCode
          : currency.selectedCode
      "
      @update:model-value="currency.selectCurrency"
    >
      <span>
        {{ selected?.symbol }}
        <span :class="{ 'currency-code': uniqueSymbol }">{{
          currency.selectedCode
        }}</span>
      </span>
    </BaseSelect>
    <span
      v-else-if="currency.status === 'error'"
      class="pill"
      :title="rateLabel"
    >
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
