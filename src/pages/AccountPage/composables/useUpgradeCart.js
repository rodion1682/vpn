import { computed, onScopeDispose, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { clearCheckoutDraft, hasPendingPurchase } from '@/storage/checkout'
import { useAccountStore } from '@/stores/accountOverview'
import { useCurrencyStore } from '@/stores/currency'

export function useUpgradeCart(selection) {
  const account = useAccountStore()
  const currency = useCurrencyStore()
  const router = useRouter()
  const busy = ref(false)
  const retryPending = ref(false)
  const message = ref('')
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
      await router.push('/checkout')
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
      for (const body of items) {
        if (!stillCurrent()) return
        writeAttempted = true
        cart = await api('/cart/items', { ...request, method: 'POST', body })
        if (token !== sessionToken()) return
        clearCheckoutDraft()
        if (!stillCurrent()) return
        account.cartCount = cart.items.length
      }
      retryPending.value = false
      await router.push('/checkout')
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

  return { addUpgrades, busy, retryPending, message, replacing }
}
