<script setup>
import { ref } from 'vue'
import ProfileFormError from './ProfileFormError.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({
  busy: Boolean,
  save: { type: Function, required: true },
  feedback: String,
  fields: { type: Array, default: () => [] },
})

const nativeInvalid = ref(false)

const { t } = useDisplay()
const current = ref('')
const password = ref('')
const repeat = ref('')
const checkPassword = ref(false)

const emit = defineEmits(['mismatch'])

async function submit() {
  nativeInvalid.value = false
  if (password.value !== repeat.value) {
    emit('mismatch')
    return
  }
  if (
    await props.save('password', {
      current_password: current.value,
      password: password.value,
      password_confirmation: repeat.value,
    })
  ) {
    current.value = ''
    password.value = ''
    repeat.value = ''
    checkPassword.value = false
  }
}
</script>
<template>
  <form
    v-enter-view
    class="glass account-panel"
    @invalid.capture="nativeInvalid = true"
    @submit.prevent="submit"
  >
    <h2>{{ t('common_password') }}</h2>
    <ProfileFormError
      id="profile-password-feedback"
      :feedback="feedback"
      :native-invalid="nativeInvalid"
    />
    <BaseInput
      v-model="current"
      :aria-describedby="
        fields.includes('current_password')
          ? 'profile-password-feedback'
          : undefined
      "
      :aria-invalid="fields.includes('current_password')"
      required
      type="password"
      :label="t('account_current_password')"
      autocomplete="current-password"
    />
    <BaseInput
      v-model="password"
      :aria-describedby="
        fields.includes('password') ? 'profile-password-feedback' : undefined
      "
      :aria-invalid="fields.includes('password')"
      required
      type="password"
      :label="t('account_new_password')"
      autocomplete="new-password"
      pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])\S{8,64}"
      :hint="t('common_password_hint')"
      @blur="checkPassword = true"
      @invalid="checkPassword = true"
      :error="
        checkPassword && password && password.length < 8
          ? t('profile_forms_password_length')
          : undefined
      "
    />
    <BaseInput
      v-model="repeat"
      :aria-describedby="
        fields.includes('password_confirmation')
          ? 'profile-password-feedback'
          : undefined
      "
      required
      type="password"
      :label="t('common_repeat')"
      :placeholder="t('profile_forms_repeat_placeholder')"
      autocomplete="new-password"
      :aria-invalid="fields.includes('password_confirmation')"
    />
    <BaseButton variant="primary" type="submit" :disabled="busy">{{
      t('profile_forms_change_password')
    }}</BaseButton>
    <p v-if="!nativeInvalid && feedback === 'account_saved'" role="status">
      {{ t(feedback) }}
    </p>
  </form>
</template>
