<script setup>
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
  <p
    v-if="successes.includes(message)"
    id="auth-feedback"
    class="notice"
    role="status"
  >
    {{ $t(message) }}
  </p>
  <BaseFormError
    v-else-if="message"
    id="auth-feedback"
    :title="
      formErrors.includes(message) ? undefined : $t('form_error_submit_failed')
    "
    :message="message === 'common_validation_failed' ? undefined : $t(message)"
  />
</template>
