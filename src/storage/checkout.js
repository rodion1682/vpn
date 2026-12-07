import { shallowRef } from 'vue'

const draftKey = 'tunnel.checkout'
const purchaseKey = 'tunnel.purchase'

function readStoredValue(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key))
  } catch {
    return null
  }
}

export const checkoutDraft = shallowRef(readStoredValue(draftKey))

export function saveCheckoutDraft(draft) {
  sessionStorage.setItem(draftKey, JSON.stringify(draft))
  checkoutDraft.value = draft
}

export function clearCheckoutDraft() {
  sessionStorage.removeItem(draftKey)
  checkoutDraft.value = null
}

export function hasPendingPurchase() {
  return Boolean(sessionStorage.getItem(purchaseKey))
}

export function purchaseForUser(userId) {
  const purchase = readStoredValue(purchaseKey)
  return purchase && purchase.user === userId ? purchase : null
}

export function savePurchaseIntent(intent) {
  sessionStorage.setItem(purchaseKey, JSON.stringify(intent))
}

export function clearPurchaseIntent(intent) {
  if (purchaseForUser(intent.user)?.key === intent.key) {
    sessionStorage.removeItem(purchaseKey)
  }
}

export function clearCheckoutSession() {
  clearCheckoutDraft()
  sessionStorage.removeItem(purchaseKey)
}
