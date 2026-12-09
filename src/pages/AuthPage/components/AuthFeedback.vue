<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'

defineProps({ message: String })

const successes = ['common_sent', 'common_verified', 'common_reset_done']
const formErrors = [
  'common_validation_failed',
  'common_invalid_credentials',
  'common_mismatch',
]
</script>
<template>
  <BaseNotice
    v-if="successes.includes(message)"
    id="auth-feedback"
    tone="success"
    :title="$t(message)"
  />
  <BaseFormError
    v-else-if="message"
    id="auth-feedback"
    :title="
      formErrors.includes(message) ? undefined : $t('form_error_submit_failed')
    "
    :message="message === 'common_validation_failed' ? undefined : $t(message)"
  />
</template>
