<script setup>
import { useRoute } from 'vue-router'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import AuthAccountPrompt from './components/AuthAccountPrompt.vue'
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
    <AuthAccountPrompt :offer-signup="route.name === 'login'" />
  </BasePagePanel>
</template>
<style scoped>
.auth-screen :deep(.form-panel a:not(.button, .pill)) {
  color: #9db8ff;
  text-decoration: none;
  border-bottom: 1px solid transparent;
}
.auth-screen
  :deep(.form-panel a:not(.button, .pill):is(:hover, :focus-visible)) {
  border-bottom-color: currentColor;
}
@media (prefers-reduced-motion: no-preference) {
  .auth-screen :deep(.form-panel a:not(.button, .pill)) {
    transition: border-bottom-color 0.3s ease;
  }
}
:deep(form .button.primary.wide:not(:has(> *))) {
  justify-content: center;
}
</style>
