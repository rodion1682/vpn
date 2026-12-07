import { ref } from 'vue'
import { clearCheckoutSession } from '@/storage/checkout'
import { defineStore } from 'pinia'
import { api } from '@/services/apiClient'
import { sessionToken, setSession } from '@/storage/apiSession'

export const useAuth = defineStore('auth', () => {
  const loggedIn = ref(Boolean(sessionToken()))
  const user = ref(null)

  function clear() {
    setSession(null)
    loggedIn.value = false
    user.value = null
    clearCheckoutSession()
  }

  function accept(result) {
    if (user.value && user.value.id !== result.user.id) clear()
    setSession(result.access_token)
    user.value = result.user
    loggedIn.value = true
  }

  function logout() {
    const token = sessionToken()

    if (token) {
      void api('/auth/logout', {
        method: 'POST',
        privateRequest: true,
        signal: AbortSignal.timeout(6000),
      }).catch(() => undefined)
    }

    clear()
  }

  return { loggedIn, user, accept, clear, logout }
})
