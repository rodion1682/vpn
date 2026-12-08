import { ref, watch, onWatcherCleanup, toValue } from 'vue'
import { isPayableTotal } from '@/utils/formatPrice'
import { api } from '@/services/apiClient'
import { scheduleQuoteRequest } from '@/utils/scheduleQuoteRequest'

export function useOrderQuote(items, currency) {
  const quote = ref(null)
  const state = ref('idle')
  const revision = ref(0)

  watch([items, currency, revision], scheduleOrderQuote, {
    immediate: true,
    deep: true,
    flush: 'sync',
  })

  function scheduleOrderQuote() {
    const selection = toValue(items)
    const code = toValue(currency)
    quote.value = null
    state.value = selection.length && code ? 'loading' : 'idle'
    if (!selection.length || !code) return

    const cancelQuote = scheduleQuoteRequest(signal =>
      loadOrderQuote(selection, code, signal),
    )
    onWatcherCleanup(cancelQuote)
  }

  async function loadOrderQuote(items, code, signal) {
    try {
      const result = await api('/orders/quote', {
        privateRequest: true,
        method: 'POST',
        currency: code,
        body: { items },
        signal,
      })
      if (signal.aborted) return
      if (!isPayableTotal(result?.total, code))
        throw new Error('Invalid order quote')
      quote.value = result
      state.value = 'ready'
    } catch {
      if (!signal.aborted) state.value = 'error'
    }
  }

  return { quote, state, retry: () => revision.value++ }
}
