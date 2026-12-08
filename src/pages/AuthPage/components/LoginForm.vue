<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/services/apiClient'
import { afterAuth } from '@/router'
import { useAuth } from '@/stores/auth'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import AuthFeedback from './AuthFeedback.vue'
import AuthEmailField from './AuthEmailField.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const email = ref(String(route.query.email || ''))
const password = ref('')
const { busy, invalid, message, rejectInvalidForm, submit } =
  useAuthSubmission()

const credentialsRejected = computed(
  () => message.value === 'common_invalid_credentials',
)
const emailInvalid = computed(
  () => credentialsRejected.value || invalid.value.includes('email'),
)
const passwordInvalid = computed(
  () => credentialsRejected.value || invalid.value.includes('password'),
)

async function login() {
  const session = await api('/auth/login', {
    method: 'POST',
    body: { email: email.value, password: password.value },
  })
  auth.accept(session)
  await router.replace(afterAuth(route.query.next))
}
</script>
<template>
  <form @invalid.capture="rejectInvalidForm" @submit.prevent="submit(login)">
    <AuthEmailField v-model="email" :invalid="emailInvalid" />
    <BaseInput
      v-model="password"
      :label="$t('common_password')"
      name="password"
      type="password"
      autocomplete="current-password"
      required
      :aria-invalid="passwordInvalid"
      :aria-describedby="passwordInvalid ? 'auth-feedback' : undefined"
    >
      <template #label-action>
        <RouterLink
          :to="{ name: 'forgot-password', query: { next: route.query.next } }"
          >{{ $t('common_forgot') }}</RouterLink
        >
      </template>
    </BaseInput>
    <BaseButton type="submit" variant="primary" wide :disabled="busy">{{
      $t(busy ? 'common_loading' : 'common_sign_in')
    }}</BaseButton>
    <AuthFeedback :message="message" />
  </form>
</template>
