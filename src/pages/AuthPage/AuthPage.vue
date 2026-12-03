<script setup>
import { useRoute } from 'vue-router'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import LoginForm from './components/LoginForm.vue'
import SignupForm from './components/SignupForm.vue'
import PasswordRecoveryForm from './components/PasswordRecoveryForm.vue'
import EmailVerification from './components/EmailVerification.vue'

const route = useRoute()
const titles = {
  login: 'v2.welcome',
  register: 'register',
  'forgot-password': 'forgot',
  'reset-password': 'reset',
}
</script>
<template>
  <EmailVerification v-if="route.name === 'verify-email'" />
  <BasePagePanel
    v-else
    class="auth-screen"
    :class="route.name"
    :title="$t(titles[route.name])"
  >
    <p v-if="route.name === 'login' || route.name === 'register'">
      {{ $t(route.name === 'login' ? 'v2.loginIntro' : 'v2.registerIntro') }}
    </p>
    <LoginForm v-if="route.name === 'login'" />
    <SignupForm v-else-if="route.name === 'register'" />
    <PasswordRecoveryForm v-else :reset="route.name === 'reset-password'" />
    <nav class="form-links">
      <RouterLink
        v-if="route.name !== 'login'"
        :to="{ name: 'login', query: { next: route.query.next } }"
        >{{ $t('login') }}</RouterLink
      >
      <template v-else>
        {{ $t('authForm.noAccount') }}
        <RouterLink
          :to="{ name: 'register', query: { next: route.query.next } }"
          >{{ $t('register') }}</RouterLink
        >
      </template>
    </nav>
  </BasePagePanel>
</template>
<style scoped>
:deep(form .button.primary.wide:not(:has(> *))) {
  justify-content: center;
}
</style>
