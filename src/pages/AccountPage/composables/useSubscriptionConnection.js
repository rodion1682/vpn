import { computed, onMounted, onScopeDispose, ref } from 'vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { clientPlatforms } from '@/utils/clientCatalog'

export function useSubscriptionConnection(openOnMount) {
  const connection = ref(null)
  const state = ref('idle')
  const platform = ref('')
  const resetState = ref('idle')
  const controller = new AbortController()

  const platforms = computed(() => clientPlatforms(connection.value?.apps))

  function isCurrentSession(token) {
    return !controller.signal.aborted && token === sessionToken()
  }

  async function loadConnection() {
    const token = sessionToken()
    state.value = 'loading'

    try {
      const result = await api('/subscription/connect', {
        privateRequest: true,
        signal: controller.signal,
      })
      if (!isCurrentSession(token)) return

      connection.value = result
      platform.value = platforms.value[0] || ''
      state.value = 'ready'
    } catch {
      if (isCurrentSession(token)) state.value = 'error'
    }
  }

  async function reissueLink() {
    if (resetState.value === 'loading') return

    const token = sessionToken()
    resetState.value = 'loading'

    try {
      const result = await api('/subscription/connect/reset', {
        method: 'POST',
        privateRequest: true,
      })
      if (!isCurrentSession(token)) return

      connection.value = result
      resetState.value = 'ready'
      return true
    } catch {
      if (isCurrentSession(token)) resetState.value = 'error'
    }
  }

  onMounted(() => {
    if (openOnMount.value) loadConnection()
  })
  onScopeDispose(() => controller.abort())

  return {
    connection,
    state,
    platform,
    platforms,
    resetState,
    loadConnection,
    reissueLink,
  }
}
