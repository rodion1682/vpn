<script setup>
import BaseFormError from '@/components/base/BaseFormError.vue'

defineProps({ feedback: String, nativeInvalid: Boolean })
</script>

<template>
  <BaseFormError
    v-if="nativeInvalid || (feedback && feedback !== 'account_saved')"
    :title="
      !nativeInvalid && feedback === 'common_error'
        ? $t('form_error_submit_failed')
        : undefined
    "
    :message="
      !nativeInvalid && feedback && feedback !== 'common_validation_failed'
        ? $t(feedback)
        : undefined
    "
  />
</template>
