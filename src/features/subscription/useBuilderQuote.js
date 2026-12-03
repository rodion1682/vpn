import { ref, watch } from 'vue'
import { api } from '@/api/client'
import { useCurrencyStore } from '@/stores/preferences/currency'

function isPayableTotal(total, currency) {
  return (
    Number.isSafeInteger(total?.amount) &&
    total.amount >= 0 &&
    total.currency === currency &&
    /^[A-Z]{3}$/.test(currency)
  )
}

export function useBuilderQuote({ selection, config, availability }) {
  const currencyStore = useCurrencyStore()
  const promoCode = ref('')
  const quote = ref(null)
  const quoteState = ref('loading')
  const invalidPromo = ref(false)
  const revision = ref(0)

  watch(
    [
      availability,
      () => currencyStore.selectedCode,
      promoCode,
      selection,
      revision,
    ],
    ([status, currency, code], _, onCleanup) => {
      quote.value = null
      invalidPromo.value = false
      quoteState.value = status === 'unavailable' ? 'unavailable' : 'loading'
      if (status !== 'ready') return

      const controller = new AbortController()
      const timer = setTimeout(
        () => loadQuote(currency, code, controller.signal),
        240,
      )
      onCleanup(() => {
        clearTimeout(timer)
        controller.abort()
      })
    },
    { immediate: true, flush: 'sync' },
  )

  async function loadQuote(currency, code, signal) {
    try {
      const result = await api('/catalog/quote', {
        method: 'POST',
        body: { ...config.value, ...(code ? { promo_code: code } : {}) },
        currency,
        signal,
      })
      if (signal.aborted) return
      if (!isPayableTotal(result?.total, currency)) {
        quoteState.value = 'error'
        return
      }

      quote.value = result
      quoteState.value = 'ready'
    } catch (error) {
      if (signal.aborted) return
      quoteState.value = 'error'
      invalidPromo.value = error.fields?.includes('promo_code') ?? false
    }
  }

  function retryQuote() {
    revision.value++
  }

  return { promoCode, quote, quoteState, invalidPromo, retryQuote }
}
