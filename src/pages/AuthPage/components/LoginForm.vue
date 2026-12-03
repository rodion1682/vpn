<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api/client'
import { afterAuth } from '@/router'
import { useAuth } from '@/stores/auth/session'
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
const { busy, invalid, message, submit } = useAuthSubmission()

function login() {
  return submit(async () => {
    const session = await api('/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value },
    })
    auth.accept(session)
    await router.replace(afterAuth(route.query.next))
  })
}
</script>
<template>
  <form @submit.prevent="login">
    <AuthEmailField v-model="email" :invalid="invalid.includes('email')" />
    <BaseInput
      v-model="password"
      :label="$t('password')"
      name="password"
      type="password"
      autocomplete="current-password"
      required
      :aria-invalid="invalid.includes('password')"
      :aria-describedby="
        invalid.includes('password') ? 'auth-feedback' : undefined
      "
    >
      <template #label-action>
        <RouterLink
          :to="{ name: 'forgot-password', query: { next: route.query.next } }"
          >{{ $t('forgot') }}</RouterLink
        >
      </template>
    </BaseInput>
    <BaseButton type="submit" variant="primary" wide :disabled="busy">{{
      $t(busy ? 'loading' : 'signIn')
    }}</BaseButton>
  </form>
  <AuthFeedback :message="message" />
</template>
