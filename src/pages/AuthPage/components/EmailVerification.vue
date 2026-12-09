<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/apiClient'
import { useAuth } from '@/stores/auth'
import BaseButton from '@/components/base/BaseButton.vue'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import AuthAccountPrompt from './AuthAccountPrompt.vue'
import AuthFeedback from './AuthFeedback.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'

const auth = useAuth()
const route = useRoute()
const { busy, done, message, reject, submit } = useAuthSubmission()

const awaitingVerification = computed(() => !route.query.token && auth.loggedIn)
const title = computed(() => {
  if (done.value) return 'common_verified'
  if (message.value === 'common_bad_token')
    return 'auth_form_invalid_verification'
  return 'auth_form_verify_email'
})

function resend() {
  return submit(async () => {
    await api('/auth/email/resend', { method: 'POST', privateRequest: true })
    message.value = 'common_sent'
  })
}

onMounted(() => {
  if (awaitingVerification.value) return
  if (!route.query.token) return reject('common_bad_token')
  submit(async () => {
    await api('/auth/email/verify', {
      method: 'POST',
      body: { token: route.query.token },
    })
    message.value = 'common_verified'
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
      {{ $t('auth_form_verification_instructions') }}
    </p>
    <p v-else-if="busy" role="status" class="verify-instructions">
      {{ $t('auth_form_checking_link') }}
    </p>
    <BaseNotice
      v-if="done"
      tone="success"
      :title="$t('auth_form_verification_complete')"
    />
    <AuthFeedback v-else-if="message" :message="message" />
    <BaseButton
      v-if="awaitingVerification"
      variant="primary"
      :disabled="busy"
      @click="resend"
      >{{ $t('common_resend') }}</BaseButton
    >
    <BaseButton
      v-if="awaitingVerification || done || (auth.loggedIn && message)"
      :variant="awaitingVerification ? 'secondary' : 'primary'"
      to="/account"
      >{{ $t('common_return_account') }}</BaseButton
    >
    <AuthAccountPrompt v-if="!auth.loggedIn" />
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
@media (max-width: 550px) {
  .verify-email :deep(.form-panel) {
    gap: 16px;
    border-radius: 22px;
  }
}
</style>
