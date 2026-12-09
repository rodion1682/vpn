<script setup>
import { computed } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { newPasswordPattern } from '@/utils/fieldValidation'

const props = defineProps({
  invalid: { type: Array, required: true },
  mismatch: Boolean,
})

const password = defineModel('password', { type: String, required: true })
const confirmation = defineModel('confirmation', {
  type: String,
  required: true,
})

const passwordsMatch = computed(() => confirmation.value === password.value)
const passwordInvalid = computed(() => props.invalid.includes('password'))
const confirmationInvalid = computed(
  () =>
    props.invalid.includes('password_confirmation') &&
    (!props.mismatch || !passwordsMatch.value),
)
</script>
<template>
  <BaseInput
    v-model="password"
    :label="$t('common_password')"
    name="password"
    type="password"
    autocomplete="new-password"
    required
    :pattern="newPasswordPattern"
    :hint="$t('common_password_hint')"
    :format-message="$t('common_password_hint')"
    :aria-invalid="passwordInvalid"
    :aria-describedby="passwordInvalid ? 'auth-feedback' : undefined"
  />
  <BaseInput
    v-model="confirmation"
    :label="$t('common_repeat')"
    name="password_confirmation"
    type="password"
    autocomplete="new-password"
    required
    :validate-success="passwordsMatch"
    :error="mismatch && !passwordsMatch ? $t('common_mismatch') : undefined"
    :aria-invalid="confirmationInvalid"
    :aria-describedby="confirmationInvalid ? 'auth-feedback' : undefined"
  />
</template>
