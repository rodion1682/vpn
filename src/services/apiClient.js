import { sessionToken, setSession } from '@/storage/apiSession'

const base = (
  import.meta.env.VITE_API_BASE || import.meta.env.VITE_API
).replace(/\/$/, '')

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

  const headers = {
    Accept: pdf ? 'application/json, application/pdf' : 'application/json',
  }
  const token = privateRequest ? sessionToken() : null

  if (token) headers.Authorization = 'Bearer ' + token
  if (key) headers['Idempotency-Key'] = key
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const requestSignal = signalForRequest(method, path, signal)
  const response = await fetch(url, {
    method,
    headers,
    body: JSON.stringify(body),
    signal: requestSignal,
  })

  endUnauthorizedSession(response, token, signal)
  return readResponse(response, pdf, requestSignal)
}

function signalForRequest(method, path, signal) {
  if (method !== 'GET' && path !== '/catalog/quote') return signal || null
  const timeout = AbortSignal.timeout(6000)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

function endUnauthorizedSession(response, token, signal) {
  if (
    response.status !== 401 ||
    !token ||
    token !== sessionToken() ||
    signal?.aborted
  )
    return
  setSession(null)
  window.dispatchEvent(new Event('session-ended'))
}

async function readResponse(response, pdf, requestSignal) {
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
