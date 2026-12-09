import { formatPrice } from '@/utils/formatPrice'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

export function useDisplay() {
  const { t, te, locale } = useI18n()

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
    money: value => formatPrice(value, locale.value) || t('common_empty'),
    country,
    dayAndMonth,
    fullDate,
    quoteLineLabel,
    months: number => unit.value.format(number),
  }
}
