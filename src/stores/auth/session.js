import { ref } from 'vue'
import { clearCheckoutSession } from '@/features/subscription/checkoutStorage'
import { defineStore } from 'pinia'
import { api, sessionToken, setSession } from '@/api/client'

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

  async function logout() {
    const token = sessionToken()

    await api('/auth/logout', { method: 'POST', privateRequest: true })
    if (token === sessionToken()) clear()
  }

  return { loggedIn, user, accept, clear, logout }
})
