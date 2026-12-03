// Keep native summary keyboard behavior while the body opens or closes.
const transitions = new WeakMap()

function reflectExpanded(details, expanded) {
  details.firstElementChild?.setAttribute('aria-expanded', String(expanded))
  const panel = details.querySelector(':scope > summary + *')
  if (panel) panel.inert = !expanded
}

function syncDisclosure(event) {
  const details = event.currentTarget
  reflectExpanded(details, transitions.get(details)?.expand ?? details.open)
}

export function setDisclosure(details, expand) {
  const panel = details?.querySelector(':scope > summary + *')
  if (!panel) return
  const previous = transitions.get(details)
  if ((previous?.expand ?? details.open) === expand) return

  const height = details.open ? panel.getBoundingClientRect().height : 0
  const opacity = height ? getComputedStyle(panel).opacity : 0
  previous?.animation.cancel()
  transitions.delete(details)
  reflectExpanded(details, expand)

  if (
    !panel.animate ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    details.open = expand
    return
  }

  details.open = true
  const animation = panel.animate(
    [
      { height: height + 'px', opacity, overflow: 'clip' },
      {
        height: (expand ? panel.getBoundingClientRect().height : 0) + 'px',
        opacity: expand ? 1 : 0,
        overflow: 'clip',
      },
    ],
    { duration: 500, easing: 'cubic-bezier(.22,.7,.25,1)' },
  )
  transitions.set(details, { animation, expand })
  animation.onfinish = () => {
    details.open = expand
    transitions.delete(details)
  }
}

function toggle(event) {
  const details = event.currentTarget
  if (event.target.closest('summary') !== details.firstElementChild) return
  event.preventDefault()
  setDisclosure(details, !(transitions.get(details)?.expand ?? details.open))
}

export const vDisclosure = {
  mounted(details) {
    reflectExpanded(details, details.open)
    details.addEventListener('toggle', syncDisclosure)
    details.addEventListener('click', toggle)
  },
  beforeUnmount(details) {
    details.removeEventListener('toggle', syncDisclosure)
    details.removeEventListener('click', toggle)
    transitions.get(details)?.animation.cancel()
    transitions.delete(details)
  },
}
