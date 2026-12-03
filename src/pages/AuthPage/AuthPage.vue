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
  'verify-email': 'authForm.verifyEmail',
}
</script>
<template>
  <BasePagePanel
    class="auth-screen"
    :class="route.name"
    :title="$t(titles[route.name])"
  >
    <template v-if="route.name === 'verify-email'" #before-title>
      <img
        class="verify-art"
        src="/art/v2/contact.webp"
        width="104"
        height="104"
        alt=""
      />
    </template>
    <p v-if="route.name === 'login' || route.name === 'register'">
      {{ $t(route.name === 'login' ? 'v2.loginIntro' : 'v2.registerIntro') }}
    </p>
    <LoginForm v-if="route.name === 'login'" />
    <SignupForm v-else-if="route.name === 'register'" />
    <EmailVerification v-else-if="route.name === 'verify-email'" />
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
.verify-art {
  justify-self: center;
}
</style>
