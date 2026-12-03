import { useRouter } from 'vue-router'
import {
  clearPurchaseIntent,
  savePurchaseIntent,
} from '@/features/subscription/checkoutStorage'

const intentLifetime = 24 * 60 * 60 * 1000
const terminalOrderStatuses = new Set([402, 403, 409, 422])

function cartSignature(cart) {
  return JSON.stringify([cart.items, cart.price?.total])
}

export function useCheckoutPurchase(checkout, promo, currencyStore) {
  const router = useRouter()

  function discardIntent(intent) {
    clearPurchaseIntent(intent)
    if (
      checkout.pending.value?.key === intent.key &&
      checkout.pending.value?.user === intent.user
    ) {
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

  async function promoPriceIsCurrent(items, selection) {
    const quote = await promo.requestQuote(
      items,
      selection.promoCode,
      selection.currency,
    )
    return (
      selectionIsCurrent(selection) &&
      JSON.stringify(quote.total) === JSON.stringify(selection.price.total)
    )
  }

  function createIntent(cart, selection) {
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

  function cartChanged(cart, expectedSignature) {
    return cart.items.length > 0 && cartSignature(cart) !== expectedSignature
  }

  async function resumePurchase(intent) {
    if (Date.now() - intent.created >= intentLifetime) {
      discardIntent(intent)
      checkout.reload()
      return 'orderExpired'
    }

    const cart = await checkout.request('/cart', { currency: intent.currency })
    if (cartChanged(cart, intent.cart)) {
      checkout.acceptCart(cart, intent.currency)
      discardIntent(intent)
      return 'changed'
    }

    await placeOrder(intent)
  }

  async function purchase() {
    if (checkout.pending.value) return resumePurchase(checkout.pending.value)
    if (!promo.price.value) return

    const selection = {
      currency: currencyStore.selectedCode,
      promoCode: promo.promoCode.value,
      price: promo.price.value,
    }
    const expectedCart = cartSignature(checkout.cart.value)
    const cart = await checkout.request('/cart', {
      currency: selection.currency,
    })
    if (!selectionIsCurrent(selection)) return 'changed'
    if (cartChanged(cart, expectedCart)) {
      checkout.acceptCart(cart, selection.currency)
      return 'changed'
    }
    if (
      selection.promoCode &&
      !(await promoPriceIsCurrent(cart.items, selection))
    ) {
      promo.retryPromo()
      return 'changed'
    }
    if (!cart.items.length) {
      checkout.acceptCart(cart, selection.currency)
      return 'cart_empty'
    }

    const intent = createIntent(cart, selection)
    await placeOrder(intent)
  }

  return purchase
}
