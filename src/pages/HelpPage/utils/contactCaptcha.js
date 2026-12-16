const loads = new Map()
const timeoutMs = 10000

function createLoad(siteKey) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = setTimeout(fail, timeoutMs)

    function finish() {
      clearTimeout(timeout)
      script.onload = null
      script.onerror = null
    }

    function fail() {
      finish()
      script.remove()
      reject(new Error('Could not load reCAPTCHA'))
    }

    script.async = true
    script.src =
      'https://www.google.com/recaptcha/api.js?render=' +
      encodeURIComponent(siteKey) +
      '&hl=ru'
    script.onerror = fail
    script.onload = () => {
      const client = window.grecaptcha
      if (!client?.ready || !client.execute) {
        fail()
        return
      }
      client.ready(() => {
        finish()
        resolve(client)
      })
    }
    document.head.append(script)
  })
}

function load(siteKey) {
  const existing = loads.get(siteKey)
  if (existing) return existing

  const request = createLoad(siteKey).catch(error => {
    loads.delete(siteKey)
    throw error
  })
  loads.set(siteKey, request)
  return request
}

export async function requestContactCaptcha(siteKey) {
  const client = await load(siteKey)

  let timer
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('reCAPTCHA timed out')),
      timeoutMs,
    )
  })
  try {
    const token = await Promise.race([
      client.execute(siteKey, { action: 'contact_us' }),
      deadline,
    ])
    if (typeof token !== 'string' || !token)
      throw new Error('Missing reCAPTCHA token')
    return token
  } finally {
    clearTimeout(timer)
  }
}
