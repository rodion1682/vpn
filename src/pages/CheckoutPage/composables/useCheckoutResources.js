import { ref, watch, onScopeDispose } from 'vue'
import { api, sessionToken } from '@/api/client'
import { fetchBalance } from '@/api/balance'
import { useAccountStore } from '@/stores/account/overview'

export function useCheckoutResources(currencyStore) {
  const account = useAccountStore()
  const cart = ref(null)

  watch(cart, value => {
    account.cartCount = value?.items?.length ?? null
  })

  const balance = ref(null)
  const userId = ref('')
  const state = ref('loading')
  const shortfall = ref(null)
  const draft = ref(read('tunnel.checkout'))
  const pending = ref(null)
  const revision = ref(0)

  function read(key) {
    try {
      return JSON.parse(sessionStorage.getItem(key))
    } catch {
      return null
    }
  }

  let mounted = true

  onScopeDispose(() => {
    mounted = false
  })

  async function request(path, options = {}) {
    const owner = sessionToken()
    const result = await api(path, {
      privateRequest: true,
      currency: currencyStore.selectedCode,
      ...options,
    })

    if (owner !== sessionToken() || !mounted)
      throw new DOMException('Session changed', 'AbortError')
    return result
  }

  watch(
    () => [currencyStore.status, currencyStore.selectedCode, revision.value],
    async ([currencyStatus, code], _, cleanup) => {
      const controller = new AbortController()
      cleanup(() => controller.abort())
      state.value = currencyStatus === 'error' ? 'error' : 'loading'
      shortfall.value = null
      if (currencyStatus !== 'ready') return
      try {
        const options = { signal: controller.signal }
        const [basket, funds, user] = await Promise.all([
          request('/cart', options),
          fetchBalance(code, controller.signal),
          request('/me', options),
        ])
        if (controller.signal.aborted) return
        const saved = read('tunnel.purchase')
        const intent = saved?.user === user.id ? saved : null
        const selection = draft.value
        if (!intent && selection && selection.total?.currency !== code) {
          const quote = await api('/catalog/quote', {
            method: 'POST',
            body: {
              ...selection.config,
              ...(selection.promoCode
                ? { promo_code: selection.promoCode }
                : {}),
            },
            currency: code,
            signal: controller.signal,
          })
          if (controller.signal.aborted) return
          if (draft.value === selection) {
            draft.value = { ...selection, total: quote.total, currency: code }
            sessionStorage.setItem(
              'tunnel.checkout',
              JSON.stringify(draft.value),
            )
          }
        }
        cart.value = basket
        balance.value = funds.balance
        account.user = user
        account.balance = funds.balance
        account.balanceState = 'ready'
        userId.value = user.id
        pending.value = intent
        state.value = 'ready'
      } catch {
        if (!controller.signal.aborted) state.value = 'error'
      }
    },
    { immediate: true },
  )

  function reload() {
    if (currencyStore.status === 'error') return currencyStore.loadCurrencies()
    revision.value++
  }

  return {
    cart,
    balance,
    userId,
    state,
    draft,
    pending,
    shortfall,
    request,
    reload,
  }
}
