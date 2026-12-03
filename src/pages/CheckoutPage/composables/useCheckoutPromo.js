import { computed, ref, watch } from 'vue'
import { quoteItems } from '@/features/subscription/orderItems'

export function useCheckoutPromo(checkout, currencyStore) {
  const promoCode = ref(checkout.draft.value?.promoCode ?? '')
  const invalidPromo = ref(false)
  const promoQuote = ref(null)
  const promoState = ref('idle')
  const revision = ref(0)

  const price = computed(() =>
    promoCode.value ? promoQuote.value : checkout.cart.value?.price,
  )

  watch(
    [checkout.cart, promoCode, () => currencyStore.selectedCode, revision],
    ([basket, code, currency], _, onCleanup) => {
      promoQuote.value = null
      invalidPromo.value = false
      promoState.value = 'idle'
      if (!basket?.items.length || !code) return

      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return loadPromoQuote(basket.items, code, currency, controller.signal)
    },
    { flush: 'sync' },
  )

  function requestQuote(items, code, currency, signal) {
    return checkout.request('/orders/quote', {
      method: 'POST',
      currency,
      body: { items: quoteItems(items), promo_code: code },
      signal,
    })
  }

  async function loadPromoQuote(items, code, currency, signal) {
    promoState.value = 'loading'
    try {
      const quote = await requestQuote(items, code, currency, signal)
      if (signal.aborted) return
      if (!quote?.total) throw new Error('Invalid quote')

      promoQuote.value = quote
      promoState.value = 'ready'
    } catch (error) {
      if (signal.aborted || error.name === 'AbortError') return
      invalidPromo.value = error.fields?.includes('promo_code') ?? false
      promoState.value = 'error'
    }
  }

  function retryPromo() {
    revision.value++
  }

  return {
    promoCode,
    promoState,
    invalidPromo,
    price,
    requestQuote,
    retryPromo,
  }
}
