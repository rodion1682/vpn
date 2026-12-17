import { storeToRefs } from 'pinia'
import { computed, ref, watch, onWatcherCleanup } from 'vue'
import { quoteItems } from '@/utils/orderItems'

export function useCheckoutPromo(checkout, currencyStore) {
  const { selectedCode } = storeToRefs(currencyStore)
  const promoCode = ref(checkout.draft.value?.promoCode ?? '')
  const invalidPromo = ref(false)
  const promoQuote = ref(null)
  const promoState = ref('idle')
  const revision = ref(0)

  const price = computed(() =>
    promoCode.value ? promoQuote.value : checkout.cart.value?.price,
  )

  watch(
    [checkout.cart, checkout.draft, promoCode, selectedCode, revision],
    refreshPromoQuote,
    { flush: 'sync' },
  )

  function refreshPromoQuote() {
    promoQuote.value = null
    invalidPromo.value = false
    promoState.value = 'idle'
    const items = checkout.cart.value?.items
    if (checkout.draft.value || !items?.length || !promoCode.value) return

    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    return loadPromoQuote(items, controller.signal)
  }

  function requestQuote(items, code, currency, signal) {
    return checkout.request('/orders/quote', {
      method: 'POST',
      currency,
      body: { items: quoteItems(items), promo_code: code },
      signal,
    })
  }

  async function loadPromoQuote(items, signal) {
    const code = promoCode.value
    const currency = selectedCode.value
    promoState.value = 'loading'
    try {
      const quote = await requestQuote(items, code, currency, signal)
      if (signal.aborted) return
      if (!quote?.total) throw new Error('Invalid quote')

      promoQuote.value = quote
      promoState.value = 'ready'
    } catch (error) {
      if (signal.aborted || error.name === 'AbortError') return
      if (error.status === 429) return markRateLimited()
      invalidPromo.value = error.fields?.includes('promo_code') ?? false
      promoState.value = 'error'
    }
  }

  function markRateLimited() {
    promoQuote.value = null
    invalidPromo.value = false
    promoState.value = 'rate-limited'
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
    markRateLimited,
    retryPromo,
  }
}
