import { defineStore } from 'pinia'
import { api } from '@/services/apiClient'
import { fetchBalance, lastBalance } from '@/services/balance'
import { sessionToken } from '@/storage/apiSession'
import { checkoutDraft, hasPendingPurchase } from '@/storage/checkout'

async function fetchSubscription(options) {
  try {
    const subscription = await api('/subscription', options)
    if (subscription?.traffic_package_mb == null) return subscription

    return {
      ...subscription,
      traffic_package_gb: subscription.traffic_package_mb / 1024,
    }
  } catch (error) {
    if (error.code === 'subscription_not_found') return null
    throw error
  }
}

export const useAccountStore = defineStore('account-overview', {
  state: () => ({
    user: null,
    cartCount: null,
    subscription: null,
    overviewCurrency: '',
    balance: null,
    balanceCurrency: '',
    confirmedBalance: null,
    nextCharge: null,
    balanceState: 'loading',
    state: 'loading',
  }),
  getters: {
    displayedCartCount({ cartCount }) {
      return checkoutDraft.value && !hasPendingPurchase() ? 1 : cartCount
    },
    balanceForHeader({ confirmedBalance }) {
      return currency => {
        const token = sessionToken()
        if (!token || !currency) return null

        if (
          confirmedBalance?.currency === currency &&
          confirmedBalance.token === token
        )
          return { balance: confirmedBalance.balance, label: 'common_balance' }

        const cached = lastBalance(currency)
        return cached?.currency === currency
          ? { balance: cached, label: 'common_last_known_balance' }
          : null
      }
    },
  },
  actions: {
    acceptBalance(balance, currency) {
      this.balance = balance
      this.balanceCurrency = currency
      this.balanceState = 'ready'
      this.confirmedBalance =
        balance?.currency === currency
          ? { balance, currency, token: sessionToken() }
          : null
    },
    async loadCartCount(currency, signal) {
      const token = sessionToken()
      const cart = await api('/cart', {
        currency,
        signal,
        privateRequest: true,
      }).catch(() => null)
      if (cart && !signal.aborted && token === sessionToken())
        this.cartCount = cart.items?.length ?? null
    },
    async loadBalance(currency, signal) {
      const token = sessionToken()
      this.balanceCurrency = currency
      this.balance = lastBalance(currency)
      this.nextCharge = null
      this.balanceState = 'loading'
      try {
        const funds = await fetchBalance(currency, signal)
        if (
          signal.aborted ||
          this.balanceCurrency !== currency ||
          token !== sessionToken()
        )
          return
        this.acceptBalance(funds.balance, currency)
        this.nextCharge = funds.next_charge
      } catch {
        if (
          !signal.aborted &&
          this.balanceCurrency === currency &&
          token === sessionToken()
        )
          this.balanceState = 'error'
      }
    },
    async load(currency, signal) {
      const token = sessionToken()
      const hasCurrentOverview =
        this.state === 'ready' && this.overviewCurrency === currency

      this.overviewCurrency = currency
      if (!hasCurrentOverview) this.state = 'loading'

      const options = { privateRequest: true, currency, signal }
      try {
        const [user, subscription] = await Promise.all([
          api('/me', options),
          fetchSubscription(options),
        ])
        if (signal.aborted || token !== sessionToken()) return
        this.user = user
        this.subscription = subscription
        this.state = 'ready'
      } catch {
        if (!signal.aborted && token === sessionToken() && !hasCurrentOverview)
          this.state = 'error'
      }
    },
  },
})
