const sessionKey = 'tunnel.session'

export function sessionToken() {
  return sessionStorage.getItem(sessionKey)
}

export function setSession(token) {
  if (token !== sessionToken()) {
    sessionStorage.removeItem('tunnel.lastBalances')
    sessionStorage.removeItem('tunnel.topup')
  }
  if (token) sessionStorage.setItem(sessionKey, token)
  else sessionStorage.removeItem(sessionKey)
}
