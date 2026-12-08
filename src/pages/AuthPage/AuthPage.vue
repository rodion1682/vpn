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
    <nav v-if="route.name === 'register'" class="register-sign-in">
      {{ $t('auth_form_has_account') }}
      <RouterLink :to="{ name: 'login', query: { next: route.query.next } }">{{
        $t('common_sign_in')
      }}</RouterLink>
    </nav>
    <nav v-else class="form-links">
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
.register-sign-in {
  color: var(--muted);
  font-size: 0.9rem;
  text-align: center;
}
.register-sign-in a {
  color: #d7e5ff;
  text-decoration: underline;
  text-underline-offset: 3px;
}
:deep(form .button.primary.wide:not(:has(> *))) {
  justify-content: center;
}
</style>
