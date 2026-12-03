import { api } from './client'

// Only public lookup data belongs here. Quotes and account data must stay live.
const shapes = {
  '/currencies': data => Array.isArray(data) && data.length > 0,
  '/settings': data =>
    data !== null && typeof data === 'object' && !Array.isArray(data),
  '/catalog/apps': Array.isArray,
  '/catalog/plans': Array.isArray,
  '/catalog/locations': Array.isArray,
  '/catalog/options': data =>
    [data?.tiers, data?.device_limits, data?.traffic_packages].every(
      Array.isArray,
    ),
}
const pending = new Map()

export async function referenceData(path, currency = '') {
  const valid = shapes[path]
  if (!valid) throw new Error('Unknown reference endpoint: ' + path)
  const key = 'tunnel.reference.v1:' + path + ':' + currency
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (valid(saved)) return saved
  } catch {
    // A missing or unreadable cache should never prevent a network read.
  }
  if (pending.has(key)) return pending.get(key)
  const request = api(path, { currency })
    .then(data => {
      if (!valid(data)) throw new Error('Invalid reference data: ' + path)
      try {
        sessionStorage.setItem(key, JSON.stringify(data))
      } catch {
        // Storage may be full. The response is still usable on this page.
      }
      return data
    })
    .finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}
