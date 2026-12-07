export function formatPrice(money, locale) {
  if (money == null) return ''
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: money.currency,
    minimumFractionDigits:
      money.currency === 'RUB' && money.amount % 100 === 0 ? 0 : undefined,
  }).format(money.amount / 100)
}

export function isPayableTotal(total, currency = total?.currency) {
  return (
    Number.isSafeInteger(total?.amount) &&
    total.amount >= 0 &&
    total.currency === currency &&
    /^[A-Z]{3}$/.test(currency)
  )
}
