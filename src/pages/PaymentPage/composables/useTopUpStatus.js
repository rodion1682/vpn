import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/client'
import { fetchBalance } from '@/api/balance'
import { useCurrencyStore } from '@/stores/preferences/currency'

const pollInterval = 2500
const pollDuration = 120000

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
    ([id, type, currencyStatus, currency], _, onCleanup) => {
      resetPayment(currencyStatus)
      if (currencyStatus !== 'ready') return
      if (
        type !== 'topup' ||
        typeof id !== 'string' ||
        !/^[a-f0-9-]{36}$/i.test(id)
      ) {
        state.value = 'invalid'
        return
      }
      return startPaymentPolling(id, currency, onCleanup)
    },
    { immediate: true },
  )

  function startPaymentPolling(id, currency, onCleanup) {
    const controller = new AbortController()
    const poll = {
      timer: null,
      deadline: Date.now() + pollDuration,
      signal: controller.signal,
    }
    onCleanup(() => {
      clearTimeout(poll.timer)
      controller.abort()
    })
    return pollPayment(id, currency, poll)
  }

  function resetPayment(currencyStatus) {
    state.value = currencyStatus === 'error' ? 'error' : 'loading'
    funds.value = null
    balanceFailed.value = false
    payment.value = null
    status.value = ''
  }

  async function pollPayment(id, currency, poll) {
    const { signal } = poll
    try {
      const row = await api('/balance/top-ups/' + id, {
        privateRequest: true,
        currency,
        signal,
      })
      if (signal.aborted) return
      status.value = labels[row.status]
      payment.value = row
      if (!status.value) throw new Error('Invalid status')
      if (
        row.status === 'pending' &&
        Date.now() + pollInterval <= poll.deadline
      )
        poll.timer = setTimeout(
          () => pollPayment(id, currency, poll),
          pollInterval,
        )
      else await loadBalance(currency, signal)
      if (!signal.aborted) state.value = 'ready'
    } catch {
      if (!signal.aborted) state.value = 'error'
    }
  }

  async function loadBalance(currency, signal) {
    try {
      const result = await fetchBalance(currency, signal)
      if (!signal.aborted) funds.value = result.balance
    } catch {
      if (!signal.aborted) balanceFailed.value = true
    }
  }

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
