import { storeToRefs } from 'pinia'
import { ref, watch, onWatcherCleanup } from 'vue'
import { api } from '@/services/apiClient'
import { scheduleQuoteRequest } from '@/utils/scheduleQuoteRequest'
import { useCurrencyStore } from '@/stores/currency'

function isPayableTotal(total, currency) {
  return (
    Number.isSafeInteger(total?.amount) &&
    total.amount >= 0 &&
    total.currency === currency &&
    /^[A-Z]{3}$/.test(currency)
  )
}

export function useBuilderQuote({ selection, config, availability }) {
  const { selectedCode } = storeToRefs(useCurrencyStore())
  const promoCode = ref('')
  const quote = ref(null)
  const quoteState = ref('loading')
  const invalidPromo = ref(false)
  const revision = ref(0)

  watch(
    [availability, selectedCode, promoCode, selection, revision],
    scheduleQuote,
    { immediate: true, flush: 'sync' },
  )

  function scheduleQuote() {
    quote.value = null
    invalidPromo.value = false
    quoteState.value =
      availability.value === 'unavailable' ? 'unavailable' : 'loading'
    if (availability.value !== 'ready') return

    const currency = selectedCode.value
    const code = promoCode.value
    const cancelQuote = scheduleQuoteRequest(signal =>
      loadQuote(currency, code, signal),
    )
    onWatcherCleanup(cancelQuote)
  }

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
      invalidPromo.value = Boolean(code && error.fields?.includes('promo_code'))
    }
  }

  function retryQuote() {
    if (invalidPromo.value) {
      promoCode.value = ''
      return
    }

    revision.value++
  }

  return { promoCode, quote, quoteState, invalidPromo, retryQuote }
}
