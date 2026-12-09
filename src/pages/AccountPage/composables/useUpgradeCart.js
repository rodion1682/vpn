import { computed, onScopeDispose, ref } from 'vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { clearCheckoutDraft, hasPendingPurchase } from '@/storage/checkout'
import { useAccountStore } from '@/stores/accountOverview'
import { useCurrencyStore } from '@/stores/currency'
import { isPayableTotal } from '@/utils/formatPrice'
import { isSubscriptionItem } from '@/utils/orderItems'
import { remainingUpgrades } from '../utils/queuedUpgrades'

export function useUpgradeCart(selection, { quoteBeforeWrite = false } = {}) {
  const account = useAccountStore()
  const currency = useCurrencyStore()
  const busy = ref(false)
  const retryPending = ref(false)
  const message = ref('')
  const saved = ref(0)
  const cart = ref(null)
  const replacement = ref(null)

  const messageTone = computed(() => {
    if (
      ['account_upgrade_added', 'account_upgrade_already_queued'].includes(
        message.value,
      )
    )
      return 'success'
    return message.value === 'account_upgrade_finish_purchase'
      ? 'info'
      : 'error'
  })
  const controller = new AbortController()

  const selectionKey = computed(() =>
    JSON.stringify([currency.selectedCode, selection.value]),
  )
  const replacing = computed(
    () => replacement.value?.selection === selectionKey.value,
  )

  function resetAttempt() {
    replacement.value = null
    retryPending.value = false
    message.value = ''
  }

  function publishCart(updated) {
    cart.value = updated
    account.cartCount = updated.items.length
  }

  function finishAdding(status) {
    retryPending.value = false
    saved.value++
    message.value = status
  }

  function confirmReplacement(items, selection) {
    const subscriptionItems = items.filter(isSubscriptionItem)
    if (!subscriptionItems.length) return true

    const cart = JSON.stringify(subscriptionItems)
    if (
      replacement.value?.selection === selection &&
      replacement.value.cart === cart
    )
      return true

    replacement.value = { selection, cart }
    return false
  }

  async function addUpgrades() {
    if (busy.value || !selection.value.length) return
    if (hasPendingPurchase()) {
      message.value = 'account_upgrade_finish_purchase'
      return
    }

    const items = selection.value
    const key = selectionKey.value
    const code = currency.selectedCode
    const token = sessionToken()
    const { signal } = controller
    const request = { privateRequest: true, currency: code, signal }
    let writeAttempted = retryPending.value

    function stillCurrent() {
      return (
        !signal.aborted &&
        token === sessionToken() &&
        code === currency.selectedCode
      )
    }

    busy.value = true
    message.value = ''
    try {
      const currentCart = await api('/cart', request)
      if (!stillCurrent()) return

      const pending = remainingUpgrades(items, currentCart.items)
      if (!pending.length) {
        publishCart(currentCart)
        replacement.value = null
        finishAdding('account_upgrade_already_queued')
        return true
      }
      if (!confirmReplacement(currentCart.items, key)) return

      replacement.value = null
      if (quoteBeforeWrite) {
        const quote = await api('/orders/quote', {
          ...request,
          method: 'POST',
          body: { items: pending },
        })
        if (!isPayableTotal(quote?.total, code))
          throw new Error('Invalid quote')
      }
      for (const body of pending) {
        if (!stillCurrent()) return
        writeAttempted = true
        const updatedCart = await api('/cart/items', {
          ...request,
          method: 'POST',
          body,
        })
        if (token !== sessionToken()) return
        clearCheckoutDraft()
        if (!stillCurrent()) return
        publishCart(updatedCart)
      }
      finishAdding('account_upgrade_added')
      return true
    } catch {
      if (!stillCurrent()) return
      retryPending.value = writeAttempted
      message.value = writeAttempted
        ? 'account_upgrade_cart_retry'
        : 'common_error'
    } finally {
      busy.value = false
    }
  }

  onScopeDispose(() => controller.abort())

  return {
    addUpgrades,
    resetAttempt,
    busy,
    retryPending,
    message,
    messageTone,
    replacing,
    saved,
    cart,
  }
}
