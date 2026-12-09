<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/apiClient'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseForm from '@/components/base/BaseForm.vue'
import AuthEmailField from './AuthEmailField.vue'
import AuthFeedback from './AuthFeedback.vue'
import NewPasswordFields from './NewPasswordFields.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'

const props = defineProps({ reset: Boolean })

const route = useRoute()
const email = ref(String(route.query.email || ''))
const password = ref('')
const confirmation = ref('')
const { busy, done, invalid, message, reject, submit } = useAuthSubmission()

function submitRecovery() {
  return submit(requestPasswordRecovery)
}

async function requestPasswordRecovery() {
  if (props.reset && password.value !== confirmation.value)
    return reject('common_mismatch', ['password_confirmation'])
  const path = props.reset ? '/auth/password/reset' : '/auth/password/forgot'
  await api(path, { method: 'POST', body: recoveryDetails() })
  message.value = props.reset ? 'common_reset_done' : 'common_sent'
  done.value = true
}

function recoveryDetails() {
  const details = { email: email.value }
  if (!props.reset) return details

  return {
    ...details,
    password: password.value,
    password_confirmation: confirmation.value,
    token: route.query.token,
  }
}
</script>
<template>
  <BaseForm v-if="!done" @submit="submitRecovery">
    <AuthFeedback :message="message" />
    <AuthEmailField v-model="email" :invalid="invalid.includes('email')" />
    <NewPasswordFields
      v-if="reset"
      v-model:password="password"
      v-model:confirmation="confirmation"
      :invalid="invalid"
      :mismatch="message === 'common_mismatch'"
    />
    <BaseButton type="submit" variant="primary" wide :disabled="busy">{{
      $t(busy ? 'common_loading' : reset ? 'common_reset' : 'common_send')
    }}</BaseButton>
  </BaseForm>
  <AuthFeedback v-else :message="message" />
</template>
