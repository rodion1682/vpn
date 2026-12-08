<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/apiClient'
import BaseButton from '@/components/base/BaseButton.vue'
import AuthEmailField from './AuthEmailField.vue'
import AuthFeedback from './AuthFeedback.vue'
import NewPasswordFields from './NewPasswordFields.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'

const props = defineProps({ reset: Boolean })

const route = useRoute()
const email = ref(String(route.query.email || ''))
const password = ref('')
const confirmation = ref('')
const { busy, done, invalid, message, reject, rejectInvalidForm, submit } =
  useAuthSubmission()

async function recover() {
  if (props.reset && password.value !== confirmation.value)
    return reject('common_mismatch', ['password_confirmation'])
  const body = { email: email.value }
  if (props.reset)
    Object.assign(body, {
      password: password.value,
      password_confirmation: confirmation.value,
      token: route.query.token,
    })
  await api(props.reset ? '/auth/password/reset' : '/auth/password/forgot', {
    method: 'POST',
    body,
  })
  message.value = props.reset ? 'common_reset_done' : 'common_sent'
  done.value = true
}
</script>
<template>
  <form
    v-if="!done"
    @invalid.capture="rejectInvalidForm"
    @submit.prevent="submit(recover)"
  >
    <AuthFeedback :message="message" />
    <AuthEmailField v-model="email" :invalid="invalid.includes('email')" />
    <NewPasswordFields
      v-if="reset"
      v-model:password="password"
      v-model:confirmation="confirmation"
      :invalid="invalid"
    />
    <BaseButton type="submit" variant="primary" wide :disabled="busy">{{
      $t(busy ? 'common_loading' : reset ? 'common_reset' : 'common_send')
    }}</BaseButton>
  </form>
  <AuthFeedback v-else :message="message" />
</template>
