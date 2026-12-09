import { onScopeDispose, ref, shallowRef } from 'vue'
import { sessionToken } from '@/storage/apiSession'
import { useUpgradeCart } from './useUpgradeCart'

export function useDirectUpgrades(currency) {
  const selection = shallowRef([])
  const waiting = shallowRef([])
  const running = ref(false)
  const cart = useUpgradeCart(selection, { quoteBeforeWrite: true })
  let live = true

  function sameChoice(left, right) {
    return (
      left?.type === right.type &&
      left?.tier === right.tier &&
      left?.device_limit === right.device_limit &&
      left?.traffic_mb === right.traffic_mb
    )
  }

  function chooseUpgrade(item) {
    const next = waiting.value.find(choice => choice.type === item.type)
    if (sameChoice(next, item)) return
    if (!next && running.value && sameChoice(selection.value[0], item)) return

    waiting.value = [
      ...waiting.value.filter(choice => choice.type !== item.type),
      item,
    ]
    return sendChoices()
  }

  function retryUpgrade() {
    return sendChoices(true)
  }

  function cancelUpgrade() {
    selection.value = []
    waiting.value = []
    cart.resetAttempt()
  }

  async function sendChoices(retry = false) {
    if (running.value) return
    const token = sessionToken()
    const code = currency.selectedCode
    const isCurrent = () =>
      live && token === sessionToken() && code === currency.selectedCode

    running.value = true
    try {
      if (!retry) cart.resetAttempt()
      if (retry && !(await cart.addUpgrades())) return

      while (waiting.value.length && isCurrent()) {
        const [item, ...rest] = waiting.value
        waiting.value = rest
        selection.value = [item]
        if (await cart.addUpgrades()) continue
        if (
          cart.replacing.value ||
          !waiting.value.some(next => next.type === item.type)
        )
          return
        cart.resetAttempt()
      }
      if (isCurrent()) selection.value = []
    } finally {
      running.value = false
      if (live && !isCurrent()) {
        selection.value = []
        cart.resetAttempt()
        if (waiting.value.length) void sendChoices()
      }
    }
  }

  onScopeDispose(() => {
    live = false
    waiting.value = []
  })

  return {
    ...cart,
    chooseUpgrade,
    retryUpgrade,
    cancelUpgrade,
    running,
    selection,
    waiting,
  }
}
