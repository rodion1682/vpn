<script setup>
import { useRoute } from 'vue-router'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import LoginForm from './components/LoginForm.vue'
import SignupForm from './components/SignupForm.vue'
import PasswordRecoveryForm from './components/PasswordRecoveryForm.vue'
import EmailVerification from './components/EmailVerification.vue'

const route = useRoute()
const titles = {
  login: 'site_welcome',
  register: 'common_register',
  'forgot-password': 'common_forgot',
  'reset-password': 'common_reset',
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
      {{
        $t(route.name === 'login' ? 'site_login_intro' : 'site_register_intro')
      }}
    </p>
    <LoginForm v-if="route.name === 'login'" />
    <SignupForm v-else-if="route.name === 'register'" />
    <PasswordRecoveryForm v-else :reset="route.name === 'reset-password'" />
    <nav class="form-links">
      <RouterLink
        v-if="route.name !== 'login'"
        :to="{ name: 'login', query: { next: route.query.next } }"
        >{{ $t('common_login') }}</RouterLink
      >
      <template v-else>
        {{ $t('auth_form_no_account') }}
        <RouterLink
          :to="{ name: 'register', query: { next: route.query.next } }"
          >{{ $t('common_register') }}</RouterLink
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
