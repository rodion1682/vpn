<script setup>
import BaseNotice from './BaseNotice.vue'

defineProps({ title: String, message: String })
</script>

<template>
  <BaseNotice
    class="form-error"
    tone="error"
    :title="title || $t('form_error_check_fields')"
    :message="message || $t('form_error_try_again')"
  >
    <template v-if="$slots.default" #actions><slot /></template>
  </BaseNotice>
</template>
