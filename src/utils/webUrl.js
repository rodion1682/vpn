const staticDomain = import.meta.env.VITE_STATIC_DOMAIN?.trim().replace(
  /\/+$/,
  '',
)

export function webUrl(value, base = location.origin) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value, base)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function assetUrl(value) {
  if (!staticDomain || typeof value !== 'string') return webUrl(value)

  const path = value.trim()
  if (path.startsWith('/storage/'))
    return webUrl(path.slice('/storage/'.length), staticDomain + '/')
  if (!path || /^(?:\/|[a-z][a-z\d+.-]*:)/i.test(path)) return webUrl(path)

  return webUrl(path, staticDomain + '/')
}
