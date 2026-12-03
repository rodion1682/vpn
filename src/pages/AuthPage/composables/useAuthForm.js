import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api/client'
import { useAuth } from '@/stores/auth/session'
import { afterAuth } from '@/router'

export function useAuthForm() {
  const route = useRoute()
  const router = useRouter()
  const auth = useAuth()
  const termsAccepted = ref(false)
  const mode = route.name
  const titles = {
    login: 'login',
    register: 'register',
    'forgot-password': 'forgot',
    'reset-password': 'reset',
    'verify-email': 'verify',
  }
  const email = ref(String(route.query.email || ''))
  const password = ref('')
  const repeat = ref('')
  const firstName = ref(''),
    lastName = ref('')
  const referralCode = ref(sessionStorage.getItem('tunnel.referral') || '')
  const busy = ref(false)
  const message = ref('')
  const invalid = ref([])
  const done = ref(false)
  const awaitingVerification = computed(
    () => mode === 'verify-email' && !route.query.token && auth.loggedIn,
  )
  async function resendVerification() {
    if (busy.value) return
    busy.value = true
    try {
      await api('/auth/email/resend', { method: 'POST', privateRequest: true })
      message.value = 'sent'
    } catch (error) {
      message.value = error.status === 429 ? 'too_many_requests' : 'error'
    } finally {
      busy.value = false
    }
  }
  const newPassword = computed(() =>
    ['register', 'reset-password'].includes(mode),
  )
  const next = { next: route.query.next }

  async function submit() {
    if (busy.value) return
    invalid.value = []
    message.value = ''
    if (newPassword.value && password.value !== repeat.value) {
      invalid.value = ['password_confirmation']
      message.value = 'mismatch'
      return
    }
    busy.value = true
    try {
      let result
      if (mode === 'verify-email') {
        if (!route.query.token) throw new Error('Missing token')
        await api('/auth/email/verify', {
          method: 'POST',
          body: { token: route.query.token },
        })
        message.value = 'verified'
      } else if (mode === 'forgot-password') {
        await api('/auth/password/forgot', {
          method: 'POST',
          body: { email: email.value },
        })
        message.value = 'sent'
      } else {
        const body = { email: email.value, password: password.value }
        if (newPassword.value) body.password_confirmation = repeat.value
        if (mode === 'register') {
          if (!firstName.value || !lastName.value || !termsAccepted.value) {
            message.value = 'validation_failed'
            return
          }
          body.locale = 'ru'
          body.first_name = firstName.value
          body.last_name = lastName.value
          body.terms_accepted = termsAccepted.value
          const fullName = [firstName.value, lastName.value]
            .filter(Boolean)
            .join(' ')
          if (fullName) body.name = fullName
          if (referralCode.value) body.referral_code = referralCode.value
        }
        if (mode === 'reset-password') {
          body.token = route.query.token
          await api('/auth/password/reset', { method: 'POST', body })
          message.value = 'resetDone'
        } else {
          result = await api('/auth/' + mode, { method: 'POST', body })
          auth.accept(result)
          if (mode === 'register') sessionStorage.removeItem('tunnel.referral')
          await router.replace(afterAuth(route.query.next))
        }
      }
      done.value = true
    } catch (error) {
      invalid.value = error.fields || []
      if (
        invalid.value.includes('token') ||
        (mode === 'verify-email' && !route.query.token)
      )
        message.value = 'badToken'
      else
        message.value = [
          'validation_failed',
          'invalid_credentials',
          'too_many_requests',
        ].includes(error.code)
          ? error.code
          : 'error'
    } finally {
      busy.value = false
    }
  }
  onMounted(() => {
    if (mode === 'verify-email' && !awaitingVerification.value) submit()
  })
  return {
    termsAccepted,
    firstName,
    lastName,
    referralCode,
    awaitingVerification,
    resendVerification,
    email,
    password,
    repeat,
    mode,
    titles,
    busy,
    message,
    invalid,
    done,
    newPassword,
    next,
    submit,
  }
}
