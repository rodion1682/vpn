import { ref, watch } from 'vue'
import { api } from '@/api/client'
import { useCurrencyStore } from '@/stores/preferences/currency'

export function useAccountResource(endpoint) {
  const currency = useCurrencyStore()
  const data = ref(null)
  const state = ref('loading')
  const revision = ref(0)

  watch(
    [endpoint, () => currency.selectedCode, () => currency.status, revision],
    ([path, currencyCode, currencyStatus], _, onCleanup) => {
      data.value = null
      state.value = currencyStatus === 'error' ? 'error' : 'loading'
      if (!path || currencyStatus !== 'ready') return

      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return loadResource(path, currencyCode, controller.signal)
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
      if (signal.aborted) return
      state.value = error.code === 'subscription_not_found' ? 'empty' : 'error'
    }
  }

  function retry() {
    if (currency.status === 'error') return currency.loadCurrencies()
    revision.value++
  }

  return { data, state, retry }
}
