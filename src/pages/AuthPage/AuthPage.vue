<script setup>
import { computed } from 'vue'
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
const accountPrompts = {
  login: {
    text: 'auth_form_no_account',
    route: 'register',
    action: 'auth_form_register_action',
  },
  register: {
    text: 'auth_form_has_account',
    route: 'login',
    action: 'common_sign_in',
  },
}

const accountPrompt = computed(() => accountPrompts[route.name])
</script>
<template>
  <EmailVerification v-if="route.name === 'verify-email'" />
  <BasePagePanel
    v-else
    class="auth-screen"
    :class="route.name"
    :title="$t(titles[route.name])"
  >
    <p v-if="accountPrompt">
      {{
        $t(route.name === 'login' ? 'site_login_intro' : 'site_register_intro')
      }}
    </p>
    <LoginForm v-if="route.name === 'login'" />
    <SignupForm v-else-if="route.name === 'register'" />
    <PasswordRecoveryForm v-else :reset="route.name === 'reset-password'" />
    <nav v-if="accountPrompt" class="auth-account-prompt">
      {{ $t(accountPrompt.text) }}
      <RouterLink
        :to="{ name: accountPrompt.route, query: { next: route.query.next } }"
        >{{ $t(accountPrompt.action) }}</RouterLink
      >
    </nav>
    <nav v-else class="form-links">
      <RouterLink :to="{ name: 'login', query: { next: route.query.next } }">{{
        $t('common_login')
      }}</RouterLink>
    </nav>
  </BasePagePanel>
</template>
<style scoped>
.auth-account-prompt {
  color: var(--muted);
  font-size: 0.9rem;
  text-align: center;
}
.auth-account-prompt a {
  color: #d7e5ff;
  text-decoration: underline;
  text-underline-offset: 3px;
}
:deep(form .button.primary.wide:not(:has(> *))) {
  justify-content: center;
}
</style>
