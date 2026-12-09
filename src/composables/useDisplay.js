import { formatPrice } from '@/utils/formatPrice'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

export function useDisplay() {
  const { t, te, locale } = useI18n()

  const gigabyteFormatter = computed(
    () => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2 }),
  )
  const regions = computed(
    () =>
      new Intl.DisplayNames([locale.value], { type: 'region', style: 'short' }),
  )
  const unit = computed(
    () =>
      new Intl.NumberFormat(locale.value, {
        style: 'unit',
        unit: 'month',
        unitDisplay: 'long',
      }),
  )

  function money(value) {
    return formatPrice(value, locale.value) || t('common_empty')
  }

  function gigabyteNumber(bytes) {
    return gigabyteFormatter.value.format(bytes / 1024 ** 3)
  }

  function monthlyOptionPrice(price) {
    return price.amount
      ? '+' + money(price) + t('prices_per_month')
      : t('prices_included')
  }

  function country(row) {
    return regions.value.of(row.country_code) || row.country_name
  }

  function dayAndMonth(value) {
    return new Date(value).toLocaleDateString(locale.value, {
      day: 'numeric',
      month: 'long',
    })
  }

  function fullDate(value) {
    return new Date(value).toLocaleDateString(locale.value, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  function quoteLineLabel(kind) {
    const key = 'quote_line_' + kind
    return t(te(key) ? key : 'quote_line_other')
  }

  return {
    t,
    te,
    locale,
    money,
    gigabyteNumber,
    monthlyOptionPrice,
    country,
    dayAndMonth,
    fullDate,
    quoteLineLabel,
    months: number => unit.value.format(number),
  }
}
