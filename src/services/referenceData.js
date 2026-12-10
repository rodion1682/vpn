import { api } from './apiClient'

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
const currencyReferences = new Map()

export async function referenceData(path, currency = '') {
  const valid = shapes[path]

  if (!valid) throw new Error('Unknown reference endpoint: ' + path)

  const key = 'tunnel.reference.v2:' + path + ':' + currency

  const persistent = path === '/catalog/apps'
  const cached = persistent
    ? cachedReference(key, valid)
    : currencyReferences.get(key)
  if (cached !== undefined) return cached
  if (pending.has(key)) return pending.get(key)

  const request = fetchReference(
    path,
    currency,
    key,
    valid,
    persistent,
  ).finally(() => pending.delete(key))
  pending.set(key, request)
  return request
}

function cachedReference(key, valid) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (valid(saved)) return saved
  } catch {}
}

async function fetchReference(path, currency, key, valid, persistent) {
  const data = await api(path, { currency })
  if (!valid(data)) throw new Error('Invalid reference data: ' + path)

  if (!persistent) {
    currencyReferences.set(key, data)
    return data
  }
  try {
    sessionStorage.setItem(key, JSON.stringify(data))
  } catch {}
  return data
}
