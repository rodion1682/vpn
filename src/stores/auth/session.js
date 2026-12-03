import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api, sessionToken, setSession } from '@/api/client'

export const useAuth = defineStore('auth', () => {
  const loggedIn = ref(Boolean(sessionToken()))
  const user = ref(null)

  function clear() {
    setSession(null)
    loggedIn.value = false
    user.value = null
    sessionStorage.removeItem('tunnel.checkout')
    sessionStorage.removeItem('tunnel.purchase')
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
