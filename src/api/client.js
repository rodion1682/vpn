const base = (import.meta.env.VITE_API_BASE || '/api/v1').replace(/\/$/, '')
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

export class ApiError extends Error {
  constructor(status, payload) {
    super(payload.code || 'request_failed')
    this.status = status
    this.code = payload.code
    this.details = payload.details || {}
    this.fields = Object.keys(payload.errors || {})
  }
}

export async function api(
  path,
  {
    method = 'GET',
    body,
    currency,
    signal,
    key,
    pdf = false,
    privateRequest = false,
  } = {},
) {
  const url = new URL(base + path, location.origin)

  if (currency) url.searchParams.set('currency', currency)

  const headers = { Accept: pdf ? 'application/pdf' : 'application/json' }
  const token = privateRequest ? sessionToken() : null

  if (token) headers.Authorization = 'Bearer ' + token
  if (key) headers['Idempotency-Key'] = key
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const timeout =
    method === 'GET' || path === '/catalog/quote'
      ? AbortSignal.timeout(6000)
      : null
  const requestSignal =
    signal && timeout ? AbortSignal.any([signal, timeout]) : signal || timeout
  const response = await fetch(url, {
    method,
    headers,
    body: JSON.stringify(body),
    signal: requestSignal,
  })

  if (
    response.status === 401 &&
    token &&
    token === sessionToken() &&
    !signal?.aborted
  ) {
    setSession(null)
    window.dispatchEvent(new Event('session-ended'))
  }
  if (pdf && response.ok) {
    const blob = await response.blob()
    if ((await blob.slice(0, 5).text()) !== '%PDF-')
      throw new Error('Invalid invoice')
    return blob
  }
  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)

  requestSignal?.throwIfAborted()
  if (!response.ok) {
    throw new ApiError(response.status, payload || {})
  }
  if (payload === null)
    throw new ApiError(response.status, { code: 'invalid_response' })
  return payload
}
