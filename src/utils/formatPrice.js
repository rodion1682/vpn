export function toMinorUnits(amount) {
  return Math.round(Number(amount.replace(',', '.')) * 100)
}

export function formatPrice(money, locale) {
  if (money == null) return ''
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: money.currency,
    minimumFractionDigits:
      money.currency === 'RUB' && money.amount % 100 === 0 ? 0 : undefined,
  }).formatToParts(money.amount / 100)

  const symbol = parts.find(part => part.type === 'currency').value
  const amount = parts
    .filter(part => part.type !== 'currency' && part.type !== 'literal')
    .map(part => part.value)
    .join('')

  return amount + '\u00a0' + symbol
}

export function isPayableTotal(total, currency = total?.currency) {
  return (
    Number.isSafeInteger(total?.amount) &&
    total.amount >= 0 &&
    total.currency === currency &&
    /^[A-Z]{3}$/.test(currency)
  )
}
