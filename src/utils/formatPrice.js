// The storefront API returns Money.amount in hundredths of Money.currency.
export function formatPrice(money, locale) {
  if (money == null) return ''
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: money.currency,
    minimumFractionDigits:
      money.currency === 'RUB' && money.amount % 100 === 0 ? 0 : undefined,
  }).format(money.amount / 100)
}
