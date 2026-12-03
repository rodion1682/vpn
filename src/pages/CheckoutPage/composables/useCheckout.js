import { useCheckoutResources } from './useCheckoutResources'
import { useCheckoutPromo } from './useCheckoutPromo'
import { ref } from 'vue'
import { quoteItems } from '@/features/subscription/orderItems'
import { useRouter } from 'vue-router'
import { useCurrencyStore } from '@/stores/preferences/currency'

export function useCheckout() {
  const currencyStore = useCurrencyStore()
  const router = useRouter()
  const {
    cart,
    balance,
    userId,
    state,
    draft,
    pending,
    shortfall,
    request,
    reload,
  } = useCheckoutResources(currencyStore)
  const busy = ref(false)
  const message = ref('')
  const { promoCode, promoState, invalidPromo, price, retryPromo } =
    useCheckoutPromo(cart, currencyStore, draft.value?.promoCode)

  function signature(value) {
    return JSON.stringify([value.items, value.price?.total])
  }

  function forgetIntent() {
    sessionStorage.removeItem('tunnel.purchase')
    pending.value = null
  }

  async function run(action) {
    if (busy.value) return
    busy.value = true
    message.value = ''
    shortfall.value = null
    try {
      await action()
    } catch (error) {
      if (error.fields?.includes('promo_code')) invalidPromo.value = true
      shortfall.value = error.details?.shortfall
      message.value = [
        'email_not_verified',
        'subscription_exists',
        'cart_empty',
        'too_many_requests',
      ].includes(error.code)
        ? error.code
        : 'error'
    } finally {
      busy.value = false
    }
  }

  function applyDraft() {
    return run(async () => {
      const currency = currencyStore.selectedCode
      const basket = await request('/cart/items', {
        currency,
        method: 'POST',
        body: { ...draft.value.config, type: 'new_subscription' },
      })
      if (currency === currencyStore.selectedCode) cart.value = basket
      else reload()
      draft.value = null
      sessionStorage.removeItem('tunnel.checkout')
    })
  }

  function removeItem(item) {
    if (pending.value || !item.id) return
    return run(async () => {
      const code = currencyStore.selectedCode
      const result = await request(
        '/cart/items/' + encodeURIComponent(item.id),
        { method: 'DELETE', currency: code },
      )
      if (code === currencyStore.selectedCode) cart.value = result
      else reload()
    })
  }

  function purchase() {
    return run(async () => {
      let intent = pending.value
      if (intent && Date.now() - intent.created >= 86400000) {
        forgetIntent()
        reload()
        message.value = 'orderExpired'
        return
      }
      const currency = intent?.currency ?? currencyStore.selectedCode
      const confirmedPromo = promoCode.value
      const confirmedPrice = price.value
      if (!intent && !confirmedPrice) return
      const confirmedCart = intent?.cart ?? signature(cart.value)
      const current = await request('/cart', { currency })
      if (
        !intent &&
        (currency !== currencyStore.selectedCode ||
          confirmedPromo !== promoCode.value ||
          confirmedPrice !== price.value)
      ) {
        message.value = 'changed'
        return
      }
      if (current.items.length && signature(current) !== confirmedCart) {
        if (currency === currencyStore.selectedCode) cart.value = current
        else reload()
        if (intent) forgetIntent()
        message.value = 'changed'
        return
      }
      if (!intent && confirmedPromo) {
        const updated = await request('/orders/quote', {
          currency,
          method: 'POST',
          body: {
            items: quoteItems(current.items),
            promo_code: confirmedPromo,
          },
        })
        if (
          confirmedPromo !== promoCode.value ||
          currency !== currencyStore.selectedCode ||
          JSON.stringify(updated.total) !== JSON.stringify(confirmedPrice.total)
        ) {
          retryPromo()
          message.value = 'changed'
          return
        }
      }
      if (!intent) {
        if (!current.items.length) {
          cart.value = current
          message.value = 'cart_empty'
          return
        }
        intent = {
          key: crypto.randomUUID(),
          cart: signature(current),
          total: confirmedPrice.total,
          lines: confirmedPrice.lines,
          promoCode: confirmedPromo,
          user: userId.value,
          currency,
          created: Date.now(),
        }
        sessionStorage.setItem('tunnel.purchase', JSON.stringify(intent))
        pending.value = intent
      }
      try {
        await request('/orders', {
          method: 'POST',
          key: intent.key,
          body: intent.promoCode ? { promo_code: intent.promoCode } : undefined,
          currency: intent.currency,
        })
      } catch (error) {
        if ([402, 403, 409, 422].includes(error.status)) forgetIntent()
        throw error
      }
      forgetIntent()
      await router.replace({
        name: 'account-connect',
        state: { purchaseCompleted: true },
      })
    })
  }

  function resend() {
    return run(async () => {
      await request('/auth/email/resend', { method: 'POST' })
      message.value = 'sent'
    })
  }

  return {
    promoCode,
    invalidPromo,
    promoState,
    price,
    retryPromo,
    cart,
    balance,
    state,
    busy,
    message,
    shortfall,
    draft,
    pending,
    applyDraft,
    removeItem,
    purchase,
    resend,
    reload,
  }
}
