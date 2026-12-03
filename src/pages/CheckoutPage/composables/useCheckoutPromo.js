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
    async ([basket, code, currency], _, cleanup) => {
      invalidPromo.value = false
      promoQuote.value = null
      promoState.value = 'idle'
      if (!basket?.items.length || !code) return
      const controller = new AbortController()
      cleanup(() => controller.abort())
      promoState.value = 'loading'
      try {
        const items = quoteItems(basket.items)
        const result = await api('/orders/quote', {
          privateRequest: true,
          method: 'POST',
          currency,
          body: { items, promo_code: code },
          signal: controller.signal,
        })
        if (!result?.total) throw new Error('Invalid quote')
        if (!controller.signal.aborted) {
          promoQuote.value = result
          promoState.value = 'ready'
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          promoState.value = 'error'
          invalidPromo.value = error.fields?.includes('promo_code') ?? false
        }
      }
    },
    { flush: 'sync' },
  )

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
