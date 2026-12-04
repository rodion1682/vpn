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
const { busy, done, invalid, message, reject, submit } = useAuthSubmission()

function recover() {
  return submit(async () => {
    if (props.reset && password.value !== confirmation.value)
      return reject('mismatch', ['password_confirmation'])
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
    message.value = props.reset ? 'resetDone' : 'sent'
    done.value = true
  })
}
</script>
<template>
  <form v-if="!done" @submit.prevent="recover">
    <AuthEmailField v-model="email" :invalid="invalid.includes('email')" />
    <NewPasswordFields
      v-if="reset"
      v-model:password="password"
      v-model:confirmation="confirmation"
      :invalid="invalid"
    />
    <BaseButton type="submit" variant="primary" wide :disabled="busy">{{
      $t(busy ? 'loading' : reset ? 'reset' : 'send')
    }}</BaseButton>
  </form>
  <AuthFeedback :message="message" />
</template>
