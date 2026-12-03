import { ref } from 'vue'

export function useAuthSubmission() {
  const busy = ref(false)
  const done = ref(false)
  const invalid = ref([])
  const message = ref('')

  function reject(key, fields = []) {
    message.value = key
    invalid.value = fields
  }

  async function submit(action) {
    if (busy.value) return
    busy.value = true
    reject('')
    try {
      await action()
    } catch (error) {
      const fields = error.fields || []
      const knownErrors = [
        'validation_failed',
        'invalid_credentials',
        'too_many_requests',
      ]
      const key = fields.includes('token')
        ? 'badToken'
        : knownErrors.includes(error.code)
          ? error.code
          : 'error'
      reject(key, fields)
    } finally {
      busy.value = false
    }
  }

  return { busy, done, invalid, message, reject, submit }
}
