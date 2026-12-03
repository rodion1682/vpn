<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/client'
import { useAuth } from '@/stores/auth/session'
import BaseButton from '@/components/base/BaseButton.vue'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CheckIcon, InfoIcon } from '@/components/icons'
import AuthFeedback from './AuthFeedback.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'

const auth = useAuth()
const route = useRoute()
const { busy, done, message, reject, submit } = useAuthSubmission()

const awaitingVerification = computed(() => !route.query.token && auth.loggedIn)
const title = computed(() => {
  if (done.value) return 'verified'
  if (message.value === 'badToken') return 'authForm.invalidVerification'
  return 'authForm.verifyEmail'
})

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
  <BasePagePanel class="auth-screen verify-email" :title="$t(title)">
    <template #before-title>
      <div class="verify-art">
        <img
          src="../assets/verification-envelope.webp"
          width="104"
          height="104"
          alt=""
        />
      </div>
    </template>
    <p v-if="awaitingVerification" class="verify-instructions">
      {{ $t('authForm.verificationInstructions') }}
    </p>
    <p v-else-if="busy" role="status" class="verify-instructions">
      {{ $t('authForm.checkingLink') }}
    </p>
    <p v-if="done" class="verification-feedback success" role="status">
      <SvgIcon :icon="CheckIcon" />{{ $t('authForm.verificationComplete') }}
    </p>
    <div
      v-else-if="message"
      class="verification-feedback"
      :class="message === 'sent' ? 'success' : 'issue'"
    >
      <SvgIcon :icon="message === 'sent' ? CheckIcon : InfoIcon" /><AuthFeedback
        :message="message"
      />
    </div>
    <BaseButton
      v-if="awaitingVerification"
      variant="primary"
      :disabled="busy"
      @click="resend"
      >{{ $t('resend') }}</BaseButton
    >
    <BaseButton
      v-if="awaitingVerification || done || (auth.loggedIn && message)"
      :variant="awaitingVerification ? 'secondary' : 'primary'"
      to="/account"
      >{{ $t('returnAccount') }}</BaseButton
    >
    <nav v-if="!auth.loggedIn" class="form-links">
      <RouterLink :to="{ name: 'login', query: { next: route.query.next } }">{{
        $t('login')
      }}</RouterLink>
    </nav>
  </BasePagePanel>
</template>
<style scoped>
.verify-email :deep(.form-panel) {
  gap: 20px;
  border-radius: 30px;
  border-color: #456399;
}
.verify-art {
  position: relative;
  height: 65px;
}
.verify-art img {
  position: absolute;
  left: -14px;
  top: -18px;
  width: 104px;
}
.verify-instructions {
  margin-top: -10px;
  font-size: 0.9375rem;
  line-height: 1.55;
  color: #c4cfe4;
}
.verify-email .button {
  min-height: 54px;
  justify-content: center;
  border-radius: 16px;
}
.verification-feedback {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  border: 1px solid;
  border-radius: 14px;
  padding: 14px 16px;
  font-size: 0.9rem;
  line-height: 1.5;
}
.verification-feedback .svg-icon {
  margin-top: 3px;
}
.verification-feedback.success {
  color: #a4f6e8;
  background: #102b36;
  border-color: #317b78;
}
.verification-feedback.issue {
  color: #ffd2e0;
  background: #33182d;
  border-color: #834358;
}
.verification-feedback :deep(.notice) {
  margin: 0;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
}
.verify-email .form-links {
  justify-content: center;
}
@media (max-width: 550px) {
  .verify-email :deep(.form-panel) {
    gap: 16px;
    border-radius: 22px;
  }
}
</style>
