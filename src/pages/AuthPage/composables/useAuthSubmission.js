import { ref } from 'vue'

const knownErrors = new Set([
  'validation_failed',
  'invalid_credentials',
  'too_many_requests',
])

function authErrorMessage(error, fields) {
  if (fields.includes('token')) return 'common_bad_token'
  if (knownErrors.has(error.code)) return 'common_' + error.code
  return error.status === 422 ? 'common_validation_failed' : 'common_error'
}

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
      reject(authErrorMessage(error, fields), fields)
    } finally {
      busy.value = false
    }
  }

  return { busy, done, invalid, message, reject, submit }
}
