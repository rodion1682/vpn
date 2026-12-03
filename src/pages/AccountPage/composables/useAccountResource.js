import { ref, watch } from 'vue'
import { api } from '@/api/client'
import { useCurrencyStore } from '@/stores/preferences/currency'

export function useAccountResource(endpoint) {
  const data = ref(null)
  const state = ref('loading')
  const revision = ref(0)
  const currency = useCurrencyStore()

  watch(
    () => [endpoint(), currency.selectedCode, currency.status, revision.value],
    async ([path, code, status], _, cleanup) => {
      data.value = null
      state.value = status === 'error' ? 'error' : 'loading'
      if (status !== 'ready' || !path) return
      const controller = new AbortController()
      cleanup(() => controller.abort())
      try {
        const result = await api(path, {
          privateRequest: true,
          currency: code,
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        data.value = result
        state.value = 'ready'
      } catch (error) {
        if (!controller.signal.aborted)
          state.value =
            error.code === 'subscription_not_found' ? 'empty' : 'error'
      }
    },
    { immediate: true },
  )

  function retry() {
    if (currency.status === 'error') currency.loadCurrencies()
    else revision.value++
  }

  return { data, state, retry }
}
