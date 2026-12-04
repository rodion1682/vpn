import { api } from './apiClient'
import { sessionToken } from '@/storage/apiSession'

const storageKey = 'tunnel.lastBalances'

function snapshots() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey)) || {}
  } catch {
    return {}
  }
}

export function lastBalance(currency) {
  return sessionToken() ? (snapshots()[currency] ?? null) : null
}

export async function fetchBalance(currency, signal) {
  const token = sessionToken()
  const result = await api('/balance', {
    privateRequest: true,
    currency,
    signal,
  })

  if (token && token === sessionToken() && !signal?.aborted && result.balance) {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({ ...snapshots(), [currency]: result.balance }),
      )
    } catch {}
  }
  return result
}
