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
    ([currencyStatus, code], _, onCleanup) => {
      state.value = currencyStatus === 'error' ? 'error' : 'loading'
      shortfall.value = null
      if (currencyStatus !== 'ready') return
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return loadCheckout(code, controller.signal)
    },
    { immediate: true },
  )

  async function loadCheckout(code, signal) {
    const owner = sessionToken()
    try {
      const [basket, funds, user] = await Promise.all([
        request('/cart', { signal }),
        fetchBalance(code, signal),
        request('/me', { signal }),
      ])
      if (signal.aborted || owner !== sessionToken()) return
      const saved = read('tunnel.purchase')
      const intent = saved?.user === user.id ? saved : null
      const selection = draft.value
      if (!intent && selection && selection.total?.currency !== code) {
        await repriceDraft(selection, code, signal, owner)
        if (signal.aborted || owner !== sessionToken()) return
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
      if (!signal.aborted && owner === sessionToken()) state.value = 'error'
    }
  }

  async function repriceDraft(selection, code, signal, owner) {
    const quote = await api('/catalog/quote', {
      method: 'POST',
      body: {
        ...selection.config,
        ...(selection.promoCode ? { promo_code: selection.promoCode } : {}),
      },
      currency: code,
      signal,
    })
    if (signal.aborted || owner !== sessionToken() || draft.value !== selection)
      return
    draft.value = { ...selection, total: quote.total, currency: code }
    sessionStorage.setItem('tunnel.checkout', JSON.stringify(draft.value))
  }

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
