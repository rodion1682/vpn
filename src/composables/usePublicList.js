import { ref } from 'vue'
import { publicList } from '@/services/publicContent'

export function usePublicList(endpoint) {
  const rows = ref(null)
  const status = ref('idle')
  let pending

  function load() {
    if (pending || status.value === 'ready') return pending

    status.value = 'loading'
    pending = loadRows().finally(() => {
      pending = undefined
    })
    return pending
  }

  async function loadRows() {
    try {
      rows.value = await publicList(endpoint)
      status.value = 'ready'
    } catch {
      status.value = 'error'
    }
  }

  return { rows, status, load }
}
