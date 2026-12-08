<script setup>
import BaseForm from '@/components/base/BaseForm.vue'
import { computed, ref } from 'vue'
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

const { t } = useDisplay()
const current = ref('')
const password = ref('')
const repeat = ref('')
const formVersion = ref(0)

const confirmationInvalid = computed(
  () =>
    props.fields.includes('password_confirmation') &&
    (props.feedback !== 'common_mismatch' || repeat.value !== password.value),
)

const emit = defineEmits(['mismatch'])

async function submit() {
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
    formVersion.value++
  }
}
</script>
<template>
  <BaseForm
    :key="formVersion"
    v-enter-view
    class="glass account-panel"
    @submit="submit"
  >
    <h2>{{ t('common_password') }}</h2>
    <ProfileFormError id="profile-password-feedback" :feedback="feedback" />
    <BaseInput
      :key="formVersion + ':current'"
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
      :key="formVersion + ':password'"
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
      :format-message="t('common_password_hint')"
    />
    <BaseInput
      :key="formVersion + ':repeat'"
      v-model="repeat"
      :aria-describedby="
        confirmationInvalid ? 'profile-password-feedback' : undefined
      "
      required
      type="password"
      :label="t('common_repeat')"
      :placeholder="t('profile_forms_repeat_placeholder')"
      autocomplete="new-password"
      :validate-success="repeat === password"
      :error="
        feedback === 'common_mismatch' && repeat !== password
          ? t('common_mismatch')
          : undefined
      "
      :aria-invalid="confirmationInvalid"
    />
    <BaseButton variant="primary" type="submit" :disabled="busy">{{
      t('profile_forms_change_password')
    }}</BaseButton>
    <p v-if="feedback === 'account_saved'" role="status">
      {{ t(feedback) }}
    </p>
  </BaseForm>
</template>
