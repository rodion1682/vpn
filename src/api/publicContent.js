import { api } from './client'
const requests = new Map()

// Public content is shared by the landing page, forms and footer within a tab.
export async function publicList(path) {
  const key = 'tunnel.content.v1:' + path
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (saved === null && sessionStorage.getItem(key) === 'null') return null
    if (Array.isArray(saved)) return saved
  } catch {
    /* An unreadable cache can be replaced by a fresh response. */
  }
  if (requests.has(path)) return requests.get(path)
  const request = api(path)
    .then(result => {
      const list = Array.isArray(result) ? result : result?.data
      if (!Array.isArray(list)) throw new Error('Invalid public list')
      return list
    })
    .catch(error => {
      if (error.status === 404 || error.status === 405) return null
      throw error
    })
    .then(list => {
      try {
        sessionStorage.setItem(key, JSON.stringify(list))
      } catch {
        /* Storage is optional. */
      }
      return list
    })
    .finally(() => requests.delete(path))
  requests.set(path, request)
  return request
}

export function webUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value, location.origin)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}
