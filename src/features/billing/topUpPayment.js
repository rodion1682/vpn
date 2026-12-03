import { api } from '@/api/client'

export async function createTopUpPayment(body, isCurrent) {
  try {
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify(body)),
    )
    const signature = Array.from(new Uint8Array(hash), v =>
      v.toString(16).padStart(2, '0'),
    ).join('')
    const saved = JSON.parse(sessionStorage.getItem('tunnel.topup') || 'null')
    if (!isCurrent()) return
    const intent =
      saved?.signature === signature
        ? saved
        : { signature, key: crypto.randomUUID() }
    sessionStorage.setItem('tunnel.topup', JSON.stringify(intent))
    const result = await api('/balance/top-ups', {
      method: 'POST',
      privateRequest: true,
      body,
      key: intent.key,
    })
    if (!isCurrent()) return
    const url = new URL(result.payment_url)
    if (url.protocol !== 'https:') throw Error('Invalid payment URL')
    sessionStorage.removeItem('tunnel.topup')
    return url.href
  } catch (error) {
    if (isCurrent() && [403, 422].includes(error.status))
      sessionStorage.removeItem('tunnel.topup')
    throw error
  }
}
