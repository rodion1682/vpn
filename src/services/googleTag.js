const googleTagOrigin = 'https://www.googletagmanager.com'
const containerId = /^GTM-[A-Z0-9]+$/
const googleTagId = /^(?:G|GT|AW|DC)-[A-Z0-9]+$/

let loaded = false

function tagFromId(id) {
  if (containerId.test(id)) return { id, path: '/gtm.js' }
  if (googleTagId.test(id))
    return { id, path: id.startsWith('GT-') ? '/gtm.js' : '/gtag/js' }
  return null
}

function tagFromScript(script) {
  const source = script.getAttribute('src')
  if (!source) {
    const code = script.textContent
    if (!code.includes(googleTagOrigin + '/gtm.js?id=')) return null
    const id = code.match(/['"](GTM-[A-Z0-9]+)['"]/)?.[1]
    return id ? tagFromId(id) : null
  }

  let url
  try {
    url = new URL(source, googleTagOrigin)
  } catch {
    return null
  }
  if (url.origin !== googleTagOrigin) return null
  if (!['/gtm.js', '/gtag/js'].includes(url.pathname)) return null

  const tag = tagFromId(url.searchParams.get('id') || '')
  if (!tag) return null
  if (containerId.test(tag.id) && url.pathname !== '/gtm.js') return null
  return { ...tag, path: url.pathname }
}

function readGoogleTag(setting) {
  if (typeof setting !== 'string' || !setting.trim()) return null

  const configuredId = tagFromId(setting.trim())
  if (configuredId) return configuredId

  const snippet = document.createElement('template')
  snippet.innerHTML = setting
  for (const script of snippet.content.querySelectorAll('script')) {
    const tag = tagFromScript(script)
    if (tag) return tag
  }
  return null
}

export function loadGoogleTag(setting) {
  if (loaded) return

  const tag = readGoogleTag(setting)
  if (!tag) return

  loaded = true
  window.dataLayer ??= []

  if (containerId.test(tag.id)) {
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  } else {
    window.gtag ??= function () {
      window.dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    if (tag.path === '/gtag/js') window.gtag('config', tag.id)
  }

  const source = new URL(tag.path, googleTagOrigin)
  source.searchParams.set('id', tag.id)

  const script = document.createElement('script')
  script.src = source.href
  script.async = true
  script.referrerPolicy = 'no-referrer'
  document.head.append(script)
}
