import { storeToRefs } from 'pinia'
import { onScopeDispose, ref, watch, onWatcherCleanup } from 'vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { fetchBalance } from '@/services/balance'
import { useAccountStore } from '@/stores/accountOverview'
import { normalizeTrafficInput } from '@/utils/subscriptionCatalog'
import { isPayableTotal } from '@/utils/formatPrice'
import {
  checkoutDraft as draft,
  clearCheckoutDraft,
  purchaseForUser,
  saveCheckoutDraft,
} from '@/storage/checkout'

export function useCheckoutResources(currencyStore) {
  const account = useAccountStore()
  const { selectedCode, status: currencyStatus } = storeToRefs(currencyStore)
  const cart = ref(null)
  const balance = ref(null)
  const userId = ref('')
  const state = ref('loading')
  const shortfall = ref(null)
  const pending = ref(null)
  const retryCount = ref(0)
  let disposed = false

  watch(cart, updateCartCount)
  watch([currencyStatus, selectedCode, retryCount], refreshCheckout, {
    immediate: true,
  })

  function updateCartCount(basket) {
    account.cartCount = basket?.items?.length ?? null
  }

  function refreshCheckout() {
    state.value = currencyStatus.value === 'error' ? 'error' : 'loading'
    shortfall.value = null
    if (currencyStatus.value !== 'ready') return

    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    return loadCheckout(selectedCode.value, controller.signal)
  }

  function sessionIsCurrent(owner) {
    return !disposed && owner === sessionToken()
  }

  async function request(path, options = {}) {
    const owner = sessionToken()
    try {
      return await api(path, {
        privateRequest: true,
        currency: selectedCode.value,
        ...options,
      })
    } finally {
      assertCurrentSession(owner)
    }
  }

  function assertCurrentSession(owner) {
    if (!sessionIsCurrent(owner))
      throw new DOMException('Session changed', 'AbortError')
  }

  async function loadCheckout(currency, signal) {
    const owner = sessionToken()
    const isCurrent = () => !signal.aborted && sessionIsCurrent(owner)

    try {
      const snapshot = await fetchCheckout(currency, signal)
      if (!isCurrent()) return

      const intent = purchaseForUser(snapshot.user.id)
      const savedDraft = draft.value
      if (!intent && savedDraft && draftNeedsQuote(savedDraft, currency)) {
        const updatedDraft = await refreshDraftQuote(
          savedDraft,
          currency,
          signal,
        )
        if (!isCurrent()) return
        if (!updatedDraft && draft.value === savedDraft) {
          state.value = 'draft-promo-rate-limited'
          return
        }
        if (updatedDraft) replaceDraftIfCurrent(savedDraft, updatedDraft)
      }

      showCheckout(snapshot, intent, currency)
    } catch {
      if (isCurrent()) state.value = 'error'
    }
  }

  async function refreshDraftQuote(selection, currency, signal) {
    try {
      return await quoteDraft(selection, currency, signal)
    } catch (error) {
      if (!selection.promoCode || error.status !== 429) throw error
      return null
    }
  }

  function draftNeedsQuote(selection, currency) {
    return (
      selection.total?.currency !== currency ||
      selection.config.traffic_gb != null
    )
  }

  function replaceDraftIfCurrent(original, updated) {
    if (draft.value !== original) return
    saveCheckoutDraft(updated)
  }

  async function fetchCheckout(currency, signal) {
    const [basket, funds, user] = await Promise.all([
      request('/cart', { currency, signal }),
      fetchBalance(currency, signal),
      request('/me', { currency, signal }),
    ])
    return { basket, balance: funds.balance, user }
  }

  function showCheckout(snapshot, intent, currency) {
    cart.value = snapshot.basket
    balance.value = snapshot.balance
    userId.value = snapshot.user.id
    pending.value = intent
    account.user = snapshot.user
    account.acceptBalance(snapshot.balance, currency)
    state.value = 'ready'
  }

  async function requoteDraft(config) {
    const original = draft.value
    const currency = selectedCode.value
    const owner = sessionToken()
    const updated = await quoteDraft({ ...original, config }, currency)
    assertCurrentSession(owner)
    if (currency === selectedCode.value)
      replaceDraftIfCurrent(original, updated)
  }

  async function quoteDraft(selection, currency, signal) {
    const config = normalizeTrafficInput(selection.config)
    const body = selection.promoCode
      ? { ...config, promo_code: selection.promoCode }
      : config
    const quote = await api('/catalog/quote', {
      method: 'POST',
      body,
      currency,
      signal,
    })
    if (!isPayableTotal(quote.total, currency)) throw new Error('Invalid quote')
    return {
      ...selection,
      config,
      total: quote.total,
      lines: quote.lines,
      currency,
    }
  }

  function acceptCart(basket, currency) {
    if (currency === selectedCode.value) cart.value = basket
    else reload()
  }

  function clearDraftPromo() {
    if (!draft.value?.promoCode) return
    saveCheckoutDraft({ ...draft.value, promoCode: '', total: null, lines: [] })
    reload()
  }

  function discardDraft() {
    clearCheckoutDraft()
  }

  function reload() {
    if (currencyStatus.value === 'error') return currencyStore.loadCurrencies()
    retryCount.value++
  }

  onScopeDispose(() => {
    disposed = true
  })

  return {
    cart,
    balance,
    userId,
    state,
    draft,
    pending,
    shortfall,
    request,
    acceptCart,
    requoteDraft,
    discardDraft,
    clearDraftPromo,
    reload,
  }
}
