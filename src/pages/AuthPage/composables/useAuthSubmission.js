import { ref } from 'vue'

const knownErrors = new Set([
  'validation_failed',
  'invalid_credentials',
  'too_many_requests',
])

function authErrorMessage(code, fields) {
  if (fields.includes('token')) return 'common_bad_token'
  return knownErrors.has(code) ? 'common_' + code : 'common_error'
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

  function rejectInvalidForm() {
    reject('common_validation_failed')
  }

  async function submit(action) {
    if (busy.value) return
    busy.value = true
    reject('')
    try {
      await action()
    } catch (error) {
      const fields = error.fields || []
      const code =
        error.status === 422 && !knownErrors.has(error.code)
          ? 'validation_failed'
          : error.code
      const key = authErrorMessage(code, fields)
      reject(key, fields)
    } finally {
      busy.value = false
    }
  }

  return { busy, done, invalid, message, reject, rejectInvalidForm, submit }
}
