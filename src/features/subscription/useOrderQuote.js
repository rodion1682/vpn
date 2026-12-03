import { ref, watch } from 'vue'
import { api } from '@/api/client'

export function useOrderQuote(item, currency) {
  const quote = ref(null)
  const state = ref('idle')
  const revision = ref(0)

  watch(
    [item, currency, revision],
    ([selection, code], _, cleanup) => {
      quote.value = null
      if (!selection || !code) {
        state.value = 'idle'
        return
      }
      state.value = 'loading'
      const controller = new AbortController()
      const timer = setTimeout(async () => {
        try {
          const result = await api('/orders/quote', {
            privateRequest: true,
            method: 'POST',
            currency: code,
            body: { items: [selection] },
            signal: controller.signal,
          })
          if (!result?.total) throw new Error('Invalid order quote')
          if (!controller.signal.aborted) {
            quote.value = result
            state.value = 'ready'
          }
        } catch {
          if (!controller.signal.aborted) state.value = 'error'
        }
      }, 240)
      cleanup(() => {
        clearTimeout(timer)
        controller.abort()
      })
    },
    { immediate: true, deep: true, flush: 'sync' },
  )

  return { quote, state, retry: () => revision.value++ }
}
