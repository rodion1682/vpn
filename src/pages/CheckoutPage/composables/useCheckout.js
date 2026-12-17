import { ref, watch } from 'vue'
import { useCurrencyStore } from '@/stores/currency'
import { useCheckoutResources } from './useCheckoutResources'
import { useCheckoutPromo } from './useCheckoutPromo'
import { useCheckoutPurchase } from './useCheckoutPurchase'

const checkoutErrors = new Set([
  'email_not_verified',
  'subscription_exists',
  'cart_empty',
  'too_many_requests',
])

function draftSelectionKey(draft) {
  return draft && JSON.stringify([draft.config, draft.promoCode])
}

function checkoutErrorMessage(error) {
  if (error.status === 429) return 'common_too_many_requests'
  if (
    error.status === 422 &&
    error.fields?.some(field => /^items\.\d+\.traffic_mb$/.test(field))
  ) {
    return 'checkout_traffic_unavailable'
  }
  if (checkoutErrors.has(error.code)) return 'common_' + error.code
  return error.status === 422 ? 'common_validation_failed' : 'common_error'
}

export function useCheckout() {
  const currencyStore = useCurrencyStore()
  const checkout = useCheckoutResources(currencyStore)
  const promo = useCheckoutPromo(checkout, currencyStore)
  const purchase = useCheckoutPurchase(checkout, promo, currencyStore)
  const busy = ref(false)
  const applyingDraft = ref(false)
  const message = ref('')

  let triedAutomaticApply = false

  async function runAction(action) {
    if (busy.value) return
    busy.value = true
    message.value = ''
    checkout.shortfall.value = null
    try {
      const notice = await action()
      if (notice) message.value = notice
    } catch (error) {
      showActionError(error)
    } finally {
      busy.value = false
    }
  }

  function showActionError(error) {
    if (error.name === 'AbortError') return
    if (
      !checkout.draft.value &&
      promo.promoCode.value &&
      error.fields?.includes('promo_code')
    ) {
      promo.invalidPromo.value = true
      return
    }
    checkout.shortfall.value = error.details?.shortfall
    message.value = checkoutErrorMessage(error)
  }

  function applyDraftOnEntry() {
    if (triedAutomaticApply || checkout.state.value !== 'ready') return
    if (!checkout.draft.value || checkout.pending.value) return

    triedAutomaticApply = true
    return runAction(applyDraft)
  }

  async function applyDraft() {
    const selection = checkout.draft.value
    if (!selection || checkout.pending.value) return

    const submittedSelection = draftSelectionKey(selection)
    applyingDraft.value = true
    try {
      await replaceSubscription(selection.config)
      if (draftSelectionKey(checkout.draft.value) === submittedSelection)
        checkout.discardDraft()
    } finally {
      applyingDraft.value = false
    }
  }

  async function updateCart(path, options) {
    const currency = currencyStore.selectedCode
    const basket = await checkout.request(path, { ...options, currency })
    checkout.acceptCart(basket, currency)
  }

  function replaceSubscription(config) {
    return updateCart('/cart/items', {
      method: 'POST',
      body: { ...config, type: 'new_subscription' },
    })
  }

  function changeSubscription(item, config) {
    if (checkout.pending.value) return

    if (checkout.draft.value) {
      if (!item) return runAction(() => checkout.requoteDraft(config))
      return
    }

    if (item?.type !== 'new_subscription') return
    if (!checkout.cart.value?.items.includes(item)) return

    return runAction(() => replaceSubscription(config))
  }

  function clearDraftPromo() {
    promo.promoCode.value = ''
    checkout.clearDraftPromo()
  }

  function removeDraft() {
    promo.promoCode.value = ''
    checkout.discardDraft()
    if (checkout.state.value === 'draft-promo-rate-limited') checkout.reload()
  }

  function removeCartItem(item) {
    return updateCart('/cart/items/' + encodeURIComponent(item.id), {
      method: 'DELETE',
    })
  }

  async function resendVerificationEmail() {
    await checkout.request('/auth/email/resend', { method: 'POST' })
    return 'common_sent'
  }

  watch(checkout.state, applyDraftOnEntry, { immediate: true })

  return {
    cart: checkout.cart,
    balance: checkout.balance,
    state: checkout.state,
    shortfall: checkout.shortfall,
    draft: checkout.draft,
    pending: checkout.pending,
    reload: checkout.reload,
    clearDraftPromo,
    promoCode: promo.promoCode,
    invalidPromo: promo.invalidPromo,
    promoState: promo.promoState,
    price: promo.price,
    retryPromo: promo.retryPromo,
    busy,
    applyingDraft,
    message,
    applyDraft: () => runAction(applyDraft),
    changeSubscription,
    removeDraft: () => runAction(removeDraft),
    removeItem(item) {
      if (checkout.pending.value || !item.id) return
      return runAction(() => removeCartItem(item))
    },
    purchase: () => runAction(purchase),
    resend: () => runAction(resendVerificationEmail),
  }
}
