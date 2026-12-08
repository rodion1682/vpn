<script setup>
import { useRoute } from 'vue-router'

defineProps({ offerSignup: Boolean })

const route = useRoute()
</script>

<template>
  <nav class="auth-account-prompt">
    {{ $t(offerSignup ? 'auth_form_no_account' : 'auth_form_has_account') }}
    <RouterLink
      :to="{
        name: offerSignup ? 'register' : 'login',
        query: { next: route.query.next },
      }"
      >{{
        $t(offerSignup ? 'auth_form_register_action' : 'common_sign_in')
      }}</RouterLink
    >
  </nav>
</template>

<style scoped>
.auth-account-prompt {
  color: var(--muted);
  font-size: 0.9rem;
  text-align: center;
}
</style>
