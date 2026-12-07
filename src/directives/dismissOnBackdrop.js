const listeners = new WeakMap()

function isBackdrop(dialog, event) {
  if (event.target !== dialog) return false

  const { top, right, bottom, left } = dialog.getBoundingClientRect()
  const { clientX, clientY } = event

  return (
    clientX < left || clientX >= right || clientY < top || clientY >= bottom
  )
}

function requestClose(dialog) {
  if (typeof dialog.requestClose === 'function') {
    dialog.requestClose()
    return
  }

  if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) {
    dialog.close()
  }
}

export const vDismissOnBackdrop = {
  mounted(dialog, { value: enabled }) {
    if ('closedBy' in dialog) {
      dialog.closedBy = enabled ? 'any' : 'none'
      return
    }

    const controller = new AbortController()
    const state = { controller, enabled }
    const options = { signal: controller.signal }
    let startedOnBackdrop = false

    function clearPointer() {
      startedOnBackdrop = false
    }

    function rememberPointer(event) {
      startedOnBackdrop =
        event.isPrimary &&
        event.button === 0 &&
        dialog.open &&
        isBackdrop(dialog, event)
    }

    function dismiss(event) {
      const shouldClose =
        state.enabled &&
        startedOnBackdrop &&
        dialog.open &&
        event.detail > 0 &&
        isBackdrop(dialog, event)

      clearPointer()
      if (shouldClose) requestClose(dialog)
    }

    listeners.set(dialog, state)
    dialog.addEventListener('pointerdown', rememberPointer, {
      ...options,
      capture: true,
    })
    dialog.addEventListener('pointercancel', clearPointer, options)
    dialog.addEventListener('click', dismiss, options)
    dialog.addEventListener('close', clearPointer, options)
  },
  updated(dialog, { value: enabled }) {
    if ('closedBy' in dialog) {
      dialog.closedBy = enabled ? 'any' : 'none'
      return
    }

    listeners.get(dialog).enabled = enabled
  },
  beforeUnmount(dialog) {
    listeners.get(dialog)?.controller.abort()
    listeners.delete(dialog)
  },
}
