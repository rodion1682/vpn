<script setup>
import BaseInput from '@/components/base/BaseInput.vue'

defineProps({ invalid: Boolean })

const email = defineModel({ type: String, required: true })
</script>
<template>
  <BaseInput
    v-model.trim="email"
    :label="$t('common_email')"
    :placeholder="$t('auth_form_example_email')"
    type="email"
    name="email"
    autocomplete="email"
    required
    maxlength="255"
    :aria-invalid="invalid"
    :aria-describedby="invalid ? 'auth-feedback' : undefined"
  />
</template>
