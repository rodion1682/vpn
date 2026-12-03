<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/client'
import { useAuth } from '@/stores/auth/session'
import BaseButton from '@/components/base/BaseButton.vue'
import AuthFeedback from './AuthFeedback.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'

const auth = useAuth()
const route = useRoute()
const { busy, done, message, reject, submit } = useAuthSubmission()

const awaitingVerification = computed(() => !route.query.token && auth.loggedIn)

function resend() {
  return submit(async () => {
    await api('/auth/email/resend', { method: 'POST', privateRequest: true })
    message.value = 'sent'
  })
}

onMounted(() => {
  if (awaitingVerification.value) return
  if (!route.query.token) return reject('badToken')
  submit(async () => {
    await api('/auth/email/verify', {
      method: 'POST',
      body: { token: route.query.token },
    })
    message.value = 'verified'
    done.value = true
  })
})
</script>
<template>
  <p v-if="awaitingVerification">{{ $t('email_not_verified') }}</p>
  <BaseButton
    v-if="awaitingVerification"
    variant="primary"
    :disabled="busy"
    @click="resend"
    >{{ $t('resend') }}</BaseButton
  >
  <BaseButton
    v-if="awaitingVerification || done"
    variant="text"
    to="/account"
    >{{ $t('returnAccount') }}</BaseButton
  >
  <AuthFeedback :message="message" />
</template>
