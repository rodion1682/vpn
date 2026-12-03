import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/client'
import { fetchBalance } from '@/api/balance'
import { useCurrencyStore } from '@/stores/preferences/currency'

export function useTopUpStatus() {
  const route = useRoute()
  const currencyStore = useCurrencyStore()
  const state = ref('loading')
  const status = ref('')
  const funds = ref(null)
  const balanceFailed = ref(false)
  const payment = ref(null)
  const revision = ref(0)
  const labels = {
    paid: 'credited',
    failed: 'failed',
    expired: 'paymentExpired',
    pending: 'pending',
  }

  watch(
    () => [
      route.query.top_up_id,
      route.query.type,
      currencyStore.status,
      currencyStore.selectedCode,
      revision.value,
    ],
    async ([id, type, currencyStatus], _, cleanup) => {
      let timer
      const controller = new AbortController()
      cleanup(() => {
        clearTimeout(timer)
        controller.abort()
      })
      const options = {
        privateRequest: true,
        currency: currencyStore.selectedCode,
        signal: controller.signal,
      }
      state.value = currencyStatus === 'error' ? 'error' : 'loading'
      funds.value = null
      balanceFailed.value = false
      payment.value = null
      status.value = ''
      if (currencyStatus !== 'ready') return
      if (
        type !== 'topup' ||
        typeof id !== 'string' ||
        !/^[a-f0-9-]{36}$/i.test(id)
      ) {
        state.value = 'invalid'
        return
      }
      const until = Date.now() + 120000

      async function poll() {
        try {
          const row = await api('/balance/top-ups/' + id, options)
          if (controller.signal.aborted) return
          status.value = labels[row.status]
          payment.value = row
          if (!status.value) throw new Error('Invalid status')
          if (row.status === 'pending' && Date.now() + 2500 <= until)
            timer = setTimeout(poll, 2500)
          else {
            try {
              const result = await fetchBalance(
                options.currency,
                controller.signal,
              )
              if (controller.signal.aborted) return
              funds.value = result.balance
            } catch {
              if (!controller.signal.aborted) balanceFailed.value = true
            }
          }
          if (!controller.signal.aborted) state.value = 'ready'
        } catch {
          if (!controller.signal.aborted) state.value = 'error'
        }
      }

      await poll()
    },
    { immediate: true },
  )

  return {
    state,
    status,
    funds,
    balanceFailed,
    payment,
    reload: () =>
      currencyStore.status === 'error'
        ? currencyStore.loadCurrencies()
        : revision.value++,
  }
}
