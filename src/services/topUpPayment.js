import { api } from './apiClient'

const topUpKey = 'tunnel.topup'

async function paymentSignature(body) {
  const bytes = new TextEncoder().encode(JSON.stringify(body))
  const hash = await crypto.subtle.digest('SHA-256', bytes)

  return Array.from(new Uint8Array(hash), byte =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}

export async function createTopUpPayment(body, isCurrent) {
  try {
    const signature = await paymentSignature(body)
    const saved = JSON.parse(sessionStorage.getItem(topUpKey) || 'null')

    if (!isCurrent()) return

    const intent =
      saved?.signature === signature
        ? saved
        : { signature, key: crypto.randomUUID() }
    sessionStorage.setItem(topUpKey, JSON.stringify(intent))

    const result = await api('/balance/top-ups', {
      method: 'POST',
      privateRequest: true,
      body,
      key: intent.key,
    })
    if (!isCurrent()) return

    const url = new URL(result.payment_url)
    if (url.protocol !== 'https:') throw Error('Invalid payment URL')
    sessionStorage.removeItem(topUpKey)
    return url.href
  } catch (error) {
    if (isCurrent() && [403, 422].includes(error.status))
      sessionStorage.removeItem(topUpKey)
    throw error
  }
}
