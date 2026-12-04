import { ref } from 'vue'
import { publicList } from '@/services/publicContent'

export function usePublicList(endpoint) {
  const rows = ref(null)
  const status = ref('idle')
  let pending

  function load() {
    if (pending || status.value === 'ready') return pending

    status.value = 'loading'
    pending = publicList(endpoint)
      .then(result => {
        rows.value = result
        status.value = 'ready'
      })
      .catch(() => {
        status.value = 'error'
      })
      .finally(() => {
        pending = undefined
      })
    return pending
  }

  return { rows, status, load }
}
