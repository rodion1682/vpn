<script setup>
import BaseFormError from '@/components/base/BaseFormError.vue'

defineProps({ feedback: String })
</script>

<template>
  <BaseFormError
    v-if="feedback && feedback !== 'account_saved'"
    :title="
      feedback === 'common_error' ? $t('form_error_submit_failed') : undefined
    "
    :message="
      feedback && feedback !== 'common_validation_failed'
        ? $t(feedback)
        : undefined
    "
  />
</template>
