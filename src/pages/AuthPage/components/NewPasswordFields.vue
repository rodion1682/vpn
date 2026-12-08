<script setup>
import BaseInput from '@/components/base/BaseInput.vue'

defineProps({ invalid: { type: Array, required: true }, mismatch: Boolean })

const password = defineModel('password', { type: String, required: true })
const confirmation = defineModel('confirmation', {
  type: String,
  required: true,
})
</script>
<template>
  <BaseInput
    v-model="password"
    :label="$t('common_password')"
    name="password"
    type="password"
    autocomplete="new-password"
    required
    pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])\S{8,64}$"
    :hint="$t('common_password_hint')"
    :format-message="$t('common_password_hint')"
    :aria-invalid="invalid.includes('password')"
    :aria-describedby="
      invalid.includes('password') ? 'auth-feedback' : undefined
    "
  />
  <BaseInput
    v-model="confirmation"
    :label="$t('common_repeat')"
    name="password_confirmation"
    type="password"
    autocomplete="new-password"
    required
    :validate-success="confirmation === password"
    :error="
      mismatch && confirmation !== password ? $t('common_mismatch') : undefined
    "
    :aria-invalid="
      invalid.includes('password_confirmation') &&
      (!mismatch || confirmation !== password)
    "
    :aria-describedby="
      invalid.includes('password_confirmation') &&
      (!mismatch || confirmation !== password)
        ? 'auth-feedback'
        : undefined
    "
  />
</template>
