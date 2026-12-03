import { useCheckoutPromo } from './useCheckoutPromo'
import { ref, watch, onScopeDispose } from 'vue'
import { quoteItems } from '@/features/subscription/orderItems'
import { useRouter } from 'vue-router'
import { api, sessionToken } from '@/api/client'
import { fetchBalance } from '@/api/balance'
import { useAccountStore } from '@/stores/account/overview'
import { useCurrencyStore } from '@/stores/preferences/currency'

export function useCheckout() {
  const currencyStore = useCurrencyStore()
  const account = useAccountStore()
  const router = useRouter()
  const cart = ref(null)
  watch(cart, value => {
    account.cartCount = value?.items?.length ?? null
  })
  const balance = ref(null)
  const userId = ref('')
  const state = ref('loading')
  const busy = ref(false)
  const message = ref('')
  const shortfall = ref(null)
  const draft = ref(read('tunnel.checkout'))
  const pending = ref(null)
  const { promoCode, promoState, invalidPromo, price, retryPromo } =
    useCheckoutPromo(cart, currencyStore, draft.value?.promoCode)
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
  function signature(value) {
    return JSON.stringify([value.items, value.price?.total])
  }
  function forgetIntent() {
    sessionStorage.removeItem('tunnel.purchase')
    pending.value = null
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
      else revision.value++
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
      else revision.value++
    })
  }
  function purchase() {
    return run(async () => {
      let intent = pending.value
      if (intent && Date.now() - intent.created >= 86400000) {
        forgetIntent()
        revision.value++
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
        else revision.value++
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
    reload: () =>
      currencyStore.status === 'error'
        ? currencyStore.loadCurrencies()
        : revision.value++,
  }
}
