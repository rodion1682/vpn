import { computed, onScopeDispose, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { clearCheckoutDraft, hasPendingPurchase } from '@/storage/checkout'
import { isSubscriptionItem } from '@/utils/orderItems'

export function useSingleAddOnCart(item, quote, currency) {
  const router = useRouter()
  const busy = ref(false)
  const message = ref('')
  const confirmingReplacement = computed(
    () => message.value === 'account_replace_cart',
  )
  let active = true

  function clearMessage() {
    message.value = ''
  }

  async function submit() {
    if (!quote.value || !item.value || busy.value) return
    if (hasPendingPurchase()) {
      await router.push('/checkout')
      return
    }

    const body = item.value
    const code = currency.value
    const token = sessionToken()
    const confirmed = confirmingReplacement.value
    const request = { privateRequest: true, currency: code }

    busy.value = true
    clearMessage()

    try {
      const cart = await api('/cart', request)
      if (!active || token !== sessionToken() || code !== currency.value) return

      const wouldReplace =
        body.type === 'renewal'
          ? cart.items.length > 0
          : cart.items.some(isSubscriptionItem)
      if (!confirmed && wouldReplace) {
        message.value = 'account_replace_cart'
        return true
      }

      await api('/cart/items', { ...request, method: 'POST', body })
      if (token !== sessionToken()) return
      clearCheckoutDraft()
      if (active) await router.push('/checkout')
    } catch {
      message.value = 'common_error'
    } finally {
      busy.value = false
    }
  }

  onScopeDispose(() => {
    active = false
  })

  return { busy, message, confirmingReplacement, clearMessage, submit }
}
