import { defineStore } from 'pinia'
import { api } from '@/services/apiClient'
import { fetchBalance, lastBalance } from '@/services/balance'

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
    balance: null,
    balanceCurrency: '',
    nextCharge: null,
    balanceState: 'loading',
    state: 'loading',
  }),
  actions: {
    async loadCartCount(currency, signal) {
      this.cartCount = null
      try {
        const cart = await api('/cart', {
          currency,
          signal,
          privateRequest: true,
        })
        if (!signal.aborted) this.cartCount = cart.items?.length ?? null
      } catch {
        if (!signal.aborted) this.cartCount = null
      }
    },
    async loadBalance(currency, signal) {
      this.balanceCurrency = currency
      this.balance = lastBalance(currency)
      this.nextCharge = null
      this.balanceState = 'loading'
      try {
        const funds = await fetchBalance(currency, signal)
        if (signal.aborted || this.balanceCurrency !== currency) return
        this.balance = funds.balance
        this.nextCharge = funds.next_charge
        this.balanceState = 'ready'
      } catch {
        if (!signal.aborted && this.balanceCurrency === currency)
          this.balanceState = 'error'
      }
    },
    async load(currency, signal) {
      this.state = 'loading'
      const options = { privateRequest: true, currency, signal }
      try {
        const [user, subscription] = await Promise.all([
          api('/me', options),
          fetchSubscription(options),
        ])
        if (signal.aborted) return
        this.user = user
        this.subscription = subscription
        this.state = 'ready'
      } catch {
        if (!signal.aborted) this.state = 'error'
      }
    },
  },
})
