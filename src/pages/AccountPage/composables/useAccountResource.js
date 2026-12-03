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
    ([path, code, status], _, onCleanup) => {
      data.value = null
      state.value = status === 'error' ? 'error' : 'loading'
      if (status !== 'ready' || !path) return
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return loadResource(path, code, controller.signal)
    },
    { immediate: true },
  )

  async function loadResource(path, currencyCode, signal) {
    try {
      const result = await api(path, {
        privateRequest: true,
        currency: currencyCode,
        signal,
      })
      if (signal.aborted) return
      data.value = result
      state.value = 'ready'
    } catch (error) {
      if (!signal.aborted)
        state.value =
          error.code === 'subscription_not_found' ? 'empty' : 'error'
    }
  }

  function retry() {
    if (currency.status === 'error') currency.loadCurrencies()
    else revision.value++
  }

  return { data, state, retry }
}
