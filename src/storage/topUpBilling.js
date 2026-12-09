const billingFields = ['address', 'city', 'zip_code', 'country', 'phone']

export function topUpBillingDetails(values) {
  return Object.fromEntries(
    billingFields.map(field => [
      field,
      typeof values?.[field] === 'string' ? values[field].trim() : '',
    ]),
  )
}

export function readTopUpBilling(userId) {
  try {
    return topUpBillingDetails(
      JSON.parse(localStorage.getItem(storageKey(userId))),
    )
  } catch {
    return topUpBillingDetails()
  }
}

export function saveTopUpBilling(userId, values) {
  try {
    const details = topUpBillingDetails(values)
    localStorage.setItem(storageKey(userId), JSON.stringify(details))
  } catch {}
}

function storageKey(userId) {
  return 'tunnel.topup.billing.' + userId
}
