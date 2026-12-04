const durationMs = 500
const scrollKeys = [
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Tab',
  'Escape',
]
let currentScroll

export function cancelSectionScroll() {
  currentScroll?.abort()
}

function listenForInterruption(controller, motion, destination) {
  const { signal } = controller
  for (const event of ['wheel', 'touchstart', 'pointerdown']) {
    window.addEventListener(event, cancelSectionScroll, {
      passive: true,
      signal,
    })
  }
  window.addEventListener(
    'keydown',
    event => {
      if (scrollKeys.includes(event.key)) cancelSectionScroll()
    },
    { signal },
  )
  motion.addEventListener(
    'change',
    () => {
      controller.abort()
      if (motion.matches) window.scrollTo(0, destination())
    },
    { signal },
  )
}

export function scrollToSection(
  section,
  { center = false, animate = true } = {},
) {
  cancelSectionScroll()
  if (!section) return

  section.focus({ preventScroll: true })

  const start = window.scrollY
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

  function destination() {
    const rect = section.getBoundingClientRect()
    const offset = center
      ? Math.max(16, (window.innerHeight - rect.height) / 2)
      : 16
    const limit = document.documentElement.scrollHeight - window.innerHeight

    return Math.max(0, Math.min(window.scrollY + rect.top - offset, limit))
  }

  if (animate && (motion.matches || Math.abs(destination() - start) < 1)) {
    window.scrollTo(0, destination())
    return
  }

  const controller = new AbortController()

  currentScroll = controller

  const { signal } = controller
  const started = performance.now()
  let frame

  function advance(now) {
    const progress = Math.min(1, (now - started) / durationMs)
    const eased = (1 - Math.cos(Math.PI * progress)) / 2

    window.scrollTo(0, start + (destination() - start) * eased)
    if (progress === 1) controller.abort()
    else frame = requestAnimationFrame(advance)
  }

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
    currentScroll = undefined
  })
  listenForInterruption(controller, motion, destination)
  if (animate) {
    frame = requestAnimationFrame(advance)
    return
  }

  keepFragmentAligned(destination, signal)
}

function keepFragmentAligned(destination, signal) {
  function alignFragment() {
    if (signal.aborted) return

    const target = destination()

    if (Math.abs(target - window.scrollY) >= 1) window.scrollTo(0, target)
  }

  const layout = new ResizeObserver(alignFragment)

  layout.observe(document.body)
  signal.addEventListener('abort', () => layout.disconnect())
  document.fonts.ready.then(alignFragment)
  alignFragment()
}
