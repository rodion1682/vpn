let observer

export const vEnterView = {
  mounted(element) {
    if (
      !window.IntersectionObserver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    element.classList.add('enter-pending')
    observer ??= new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        entry.target.classList.replace('enter-pending', 'enter-view')
      }
    })
    observer.observe(element)
  },
  beforeUnmount(element) {
    observer?.unobserve(element)
  },
}
