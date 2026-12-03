import { computed, ref, watch } from 'vue'
import { api } from '@/api/client'
import { quoteItems } from '@/features/subscription/orderItems'

export function useCheckoutPromo(cart, currencyStore, initialCode = '') {
  const promoCode = ref(initialCode)
  const invalidPromo = ref(false)
  const promoQuote = ref(null)
  const promoState = ref('idle')
  const promoRevision = ref(0)

  watch(
    () => [
      cart.value,
      promoCode.value,
      currencyStore.selectedCode,
      promoRevision.value,
    ],
    ([basket, code, currency], _, onCleanup) => {
      invalidPromo.value = false
      promoQuote.value = null
      promoState.value = 'idle'
      if (!basket?.items.length || !code) return
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return loadPromoQuote(basket.items, code, currency, controller.signal)
    },
    { flush: 'sync' },
  )

  async function loadPromoQuote(rows, code, currency, signal) {
    promoState.value = 'loading'
    try {
      const result = await api('/orders/quote', {
        privateRequest: true,
        method: 'POST',
        currency,
        body: { items: quoteItems(rows), promo_code: code },
        signal,
      })
      if (signal.aborted) return
      if (!result?.total) throw new Error('Invalid quote')
      promoQuote.value = result
      promoState.value = 'ready'
    } catch (error) {
      if (signal.aborted) return
      promoState.value = 'error'
      invalidPromo.value = error.fields?.includes('promo_code') ?? false
    }
  }

  const price = computed(() =>
    promoCode.value ? promoQuote.value : cart.value?.price,
  )

  return {
    promoCode,
    promoState,
    invalidPromo,
    price,
    retryPromo: () => promoRevision.value++,
  }
}
