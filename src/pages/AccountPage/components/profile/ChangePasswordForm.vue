<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { newPasswordPattern } from '@/utils/fieldValidation'
import BaseForm from '@/components/base/BaseForm.vue'
import { computed, ref } from 'vue'
import ProfileFormError from './ProfileFormError.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { fieldErrorAttributes, profileFormProps } from './profileForm'

const props = defineProps(profileFormProps)
const feedbackId = 'profile-password-feedback'

const { t } = useDisplay()
const current = ref('')
const password = ref('')
const repeat = ref('')
const formVersion = ref(0)

const passwordsMatch = computed(() => repeat.value === password.value)
const confirmationInvalid = computed(
  () =>
    props.fields.includes('password_confirmation') &&
    (props.feedback !== 'common_mismatch' || !passwordsMatch.value),
)

const emit = defineEmits(['mismatch'])

async function submit() {
  if (!passwordsMatch.value) {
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
    <ProfileFormError :id="feedbackId" :feedback="feedback" />
    <BaseInput
      v-model="current"
      v-bind="
        fieldErrorAttributes(fields.includes('current_password'), feedbackId)
      "
      required
      type="password"
      :label="t('account_current_password')"
      autocomplete="current-password"
    />
    <BaseInput
      v-model="password"
      v-bind="fieldErrorAttributes(fields.includes('password'), feedbackId)"
      required
      type="password"
      :label="t('account_new_password')"
      autocomplete="new-password"
      :pattern="newPasswordPattern"
      :hint="t('common_password_hint')"
      :format-message="t('common_password_hint')"
    />
    <BaseInput
      v-model="repeat"
      v-bind="fieldErrorAttributes(confirmationInvalid, feedbackId)"
      required
      type="password"
      :label="t('common_repeat')"
      :placeholder="t('profile_forms_repeat_placeholder')"
      autocomplete="new-password"
      :validate-success="passwordsMatch"
      :error="
        feedback === 'common_mismatch' && !passwordsMatch
          ? t('common_mismatch')
          : undefined
      "
    />
    <BaseButton variant="primary" type="submit" :disabled="busy">{{
      t('profile_forms_change_password')
    }}</BaseButton>
    <BaseNotice
      v-if="feedback === 'account_saved'"
      tone="success"
      :title="t(feedback)"
    />
  </BaseForm>
</template>
