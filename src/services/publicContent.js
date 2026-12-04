import { api } from './apiClient'

const requests = new Map()

export async function publicList(path) {
  const key = 'tunnel.content.v1:' + path
  const cached = cachedPublicList(key)
  if (cached !== undefined) return cached
  if (requests.has(path)) return requests.get(path)

  const request = fetchPublicList(path, key).finally(() =>
    requests.delete(path),
  )
  requests.set(path, request)
  return request
}

function cachedPublicList(key) {
  try {
    const raw = sessionStorage.getItem(key)
    if (raw === 'null') return null
    const list = JSON.parse(raw)
    if (Array.isArray(list)) return list
  } catch {}
}

async function fetchPublicList(path, key) {
  let list
  try {
    const result = await api(path)
    list = Array.isArray(result) ? result : result?.data
    if (!Array.isArray(list)) throw new Error('Invalid public list')
  } catch (error) {
    if (error.status !== 404 && error.status !== 405) throw error
    list = null
  }
  try {
    sessionStorage.setItem(key, JSON.stringify(list))
  } catch {}
  return list
}
