import { storeToRefs } from 'pinia'
import { ref, watch, onWatcherCleanup, toRef } from 'vue'
import { api } from '@/api/client'
import { useCurrencyStore } from '@/stores/preferences/currency'

export function useAccountResource(endpoint) {
  const currency = useCurrencyStore()
  const { selectedCode, status: currencyStatus } = storeToRefs(currency)
  const resourcePath = toRef(endpoint)
  const data = ref(null)
  const state = ref('loading')
  const retryCount = ref(0)

  watch(
    [resourcePath, selectedCode, currencyStatus, retryCount],
    refreshResource,
    { immediate: true },
  )

  function refreshResource() {
    const path = resourcePath.value
    data.value = null
    state.value = currencyStatus.value === 'error' ? 'error' : 'loading'
    if (!path || currencyStatus.value !== 'ready') return

    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    return loadResource(path, selectedCode.value, controller.signal)
  }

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
    retryCount.value++
  }

  return { data, state, retry }
}
