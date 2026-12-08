import { computed, onScopeDispose, ref } from 'vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { clearCheckoutDraft, hasPendingPurchase } from '@/storage/checkout'
import { useAccountStore } from '@/stores/accountOverview'
import { useCurrencyStore } from '@/stores/currency'
import { remainingUpgrades } from '../utils/queuedUpgrades'

export function useUpgradeCart(selection) {
  const account = useAccountStore()
  const currency = useCurrencyStore()
  const busy = ref(false)
  const retryPending = ref(false)
  const message = ref('')
  const saved = ref(0)
  const cartItems = ref(null)
  const replacement = ref(null)
  const controller = new AbortController()

  const selectionKey = computed(() =>
    JSON.stringify([currency.selectedCode, selection.value]),
  )
  const replacing = computed(
    () => replacement.value?.selection === selectionKey.value,
  )

  onScopeDispose(() => controller.abort())

  async function addUpgrades() {
    if (busy.value || !selection.value.length) return
    if (hasPendingPurchase()) {
      message.value = 'account_upgrade_finish_purchase'
      return
    }

    const items = selection.value
    const code = currency.selectedCode
    const token = sessionToken()
    const { signal } = controller
    const request = { privateRequest: true, currency: code, signal }
    const key = selectionKey.value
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
      let cart = await api('/cart', request)
      if (!stillCurrent()) return
      const pending = remainingUpgrades(items, cart.items)
      if (!pending.length) {
        cartItems.value = cart.items
        account.cartCount = cart.items.length
        replacement.value = null
        retryPending.value = false
        saved.value++
        message.value = 'account_upgrade_already_queued'
        return
      }
      const exclusive = cart.items.filter(
        row => row.type === 'new_subscription' || row.type === 'renewal',
      )
      if (exclusive.length) {
        const signature = JSON.stringify(exclusive)
        if (!replacing.value || replacement.value.cart !== signature) {
          replacement.value = { selection: key, cart: signature }
          return
        }
      }

      replacement.value = null
      for (const body of pending) {
        if (!stillCurrent()) return
        writeAttempted = true
        cart = await api('/cart/items', { ...request, method: 'POST', body })
        if (token !== sessionToken()) return
        clearCheckoutDraft()
        if (!stillCurrent()) return
        cartItems.value = cart.items
        account.cartCount = cart.items.length
      }
      retryPending.value = false
      saved.value++
      message.value = 'account_upgrade_added'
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

  return {
    addUpgrades,
    busy,
    retryPending,
    message,
    replacing,
    saved,
    cartItems,
  }
}
