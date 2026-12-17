import { useRouter } from 'vue-router'
import { clearPurchaseIntent, savePurchaseIntent } from '@/storage/checkout'

const intentLifetime = 24 * 60 * 60 * 1000
const terminalOrderStatuses = new Set([402, 403, 409, 422])

function cartSignature(cart) {
  return JSON.stringify([cart.items, cart.price?.total])
}

function cartChanged(cart, expectedSignature) {
  return cart.items.length > 0 && cartSignature(cart) !== expectedSignature
}

export function useCheckoutPurchase(checkout, promo, currencyStore) {
  const router = useRouter()

  async function purchase() {
    const pending = checkout.pending.value
    if (pending) return resumePurchase(pending)
    if (promo.price.value) return confirmNewPurchase()
  }

  async function confirmNewPurchase() {
    const selection = {
      currency: currencyStore.selectedCode,
      promoCode: promo.promoCode.value,
      price: promo.price.value,
    }
    const expectedCart = cartSignature(checkout.cart.value)
    const cart = await checkout.request('/cart', {
      currency: selection.currency,
    })
    if (!selectionIsCurrent(selection)) return 'common_changed'
    if (cartChanged(cart, expectedCart)) {
      checkout.acceptCart(cart, selection.currency)
      return 'common_changed'
    }
    if (
      selection.promoCode &&
      !(await confirmPromoQuote(cart.items, selection))
    ) {
      return promo.promoState.value === 'rate-limited'
        ? undefined
        : 'common_changed'
    }
    if (!cart.items.length) {
      checkout.acceptCart(cart, selection.currency)
      return 'common_cart_empty'
    }

    const intent = saveNewIntent(cart, selection)
    await placeOrder(intent)
  }

  async function resumePurchase(intent) {
    if (Date.now() - intent.created >= intentLifetime) {
      discardIntent(intent)
      checkout.reload()
      return 'common_order_expired'
    }

    const cart = await checkout.request('/cart', { currency: intent.currency })
    if (cartChanged(cart, intent.cart)) {
      checkout.acceptCart(cart, intent.currency)
      discardIntent(intent)
      return 'common_changed'
    }

    await placeOrder(intent)
  }

  async function placeOrder(intent) {
    try {
      await checkout.request('/orders', {
        method: 'POST',
        key: intent.key,
        currency: intent.currency,
        body: intent.promoCode ? { promo_code: intent.promoCode } : undefined,
      })
    } catch (error) {
      if (terminalOrderStatuses.has(error.status)) discardIntent(intent)
      throw error
    }
    discardIntent(intent)
    await router.replace({
      name: 'account-connect',
      state: { purchaseCompleted: true },
    })
  }

  function saveNewIntent(cart, selection) {
    const intent = {
      key: crypto.randomUUID(),
      cart: cartSignature(cart),
      total: selection.price.total,
      lines: selection.price.lines,
      promoCode: selection.promoCode,
      user: checkout.userId.value,
      currency: selection.currency,
      created: Date.now(),
    }
    savePurchaseIntent(intent)
    checkout.pending.value = intent
    return intent
  }

  function discardIntent(intent) {
    clearPurchaseIntent(intent)
    const pending = checkout.pending.value
    if (pending?.key === intent.key && pending?.user === intent.user) {
      checkout.pending.value = null
    }
  }

  function selectionIsCurrent(selection) {
    return (
      selection.currency === currencyStore.selectedCode &&
      selection.promoCode === promo.promoCode.value &&
      selection.price === promo.price.value
    )
  }

  async function confirmPromoQuote(items, selection) {
    try {
      const quote = await promo.requestQuote(
        items,
        selection.promoCode,
        selection.currency,
      )
      if (!selectionIsCurrent(selection)) return false
      if (JSON.stringify(quote.total) === JSON.stringify(selection.price.total))
        return true

      promo.retryPromo()
      return false
    } catch (error) {
      if (error.name === 'AbortError') throw error
      if (!selectionIsCurrent(selection)) return false
      if (error.status !== 429) throw error

      promo.markRateLimited()
      return false
    }
  }

  return purchase
}
