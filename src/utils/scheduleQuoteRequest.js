export function scheduleQuoteRequest(loadQuote) {
  const controller = new AbortController()
  const timer = setTimeout(() => loadQuote(controller.signal), 240)

  return function cancelQuote() {
    clearTimeout(timer)
    controller.abort()
  }
}
