<script setup>
import BaseForm from '@/components/base/BaseForm.vue'
import { ref } from 'vue'
import ProfileFormError from './ProfileFormError.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon } from '@/components/icons'

const props = defineProps({
  busy: Boolean,
  save: { type: Function, required: true },
  feedback: String,
  fields: { type: Array, default: () => [] },
})

const { t } = useDisplay()
const account = useAccountStore()
const newEmail = ref('')
const emailPassword = ref('')
const formVersion = ref(0)
const emailEditable = ref(false)
const passwordEditable = ref(false)

function unlockField(editable, field) {
  editable.value = true
  field.readOnly = false
}

function enableEmail(event) {
  unlockField(emailEditable, event.currentTarget)
}

function enablePassword(event) {
  unlockField(passwordEditable, event.currentTarget)
}

function prepareValidation(event) {
  const fields = event.currentTarget.elements
  unlockField(emailEditable, fields.namedItem('new_email'))
  unlockField(passwordEditable, fields.namedItem('email_change_password'))
}

async function submit() {
  if (
    await props.save('email', {
      email: newEmail.value,
      password: emailPassword.value,
    })
  ) {
    newEmail.value = ''
    emailPassword.value = ''
    emailEditable.value = false
    passwordEditable.value = false
    formVersion.value++
  }
}
</script>
<template>
  <BaseForm
    :key="formVersion"
    v-enter-view
    class="glass account-panel"
    autocomplete="off"
    @submit.capture="prepareValidation"
    @submit="submit"
  >
    <h2>{{ t('profile_forms_email_heading') }}</h2>
    <ProfileFormError id="profile-email-feedback" :feedback="feedback" />
    <div class="email-summary">
      <b>{{ account.user.email }}</b>
      <small v-if="account.user.is_email_verified" class="verified-email">{{
        t('profile_forms_verified')
      }}</small>
      <RouterLink
        v-else-if="account.user.is_email_verified === false"
        to="/verify-email"
        >{{ t('profile_forms_verify') }}</RouterLink
      >
    </div>
    <BaseInput
      :key="formVersion + ':newEmail'"
      v-model.trim="newEmail"
      :aria-describedby="
        fields.includes('email') ? 'profile-email-feedback' : undefined
      "
      type="email"
      required
      maxlength="255"
      :placeholder="t('auth_form_example_email')"
      :label="t('profile_forms_new_email')"
      :aria-invalid="fields.includes('email')"
      name="new_email"
      autocomplete="off"
      :readonly="!emailEditable"
      @focus="enableEmail"
      @pointerdown="enableEmail"
    />
    <BaseInput
      :key="formVersion + ':emailPassword'"
      v-model="emailPassword"
      :aria-describedby="
        fields.includes('password') ? 'profile-email-feedback' : undefined
      "
      :aria-invalid="fields.includes('password')"
      required
      type="password"
      :label="t('profile_forms_account_password')"
      :placeholder="t('profile_forms_confirm_placeholder')"
      name="email_change_password"
      autocomplete="off"
      :readonly="!passwordEditable"
      @focus="enablePassword"
      @pointerdown="enablePassword"
    />
    <small class="email-hint"
      ><SvgIcon :icon="InfoIcon" />
      {{ t('profile_forms_verification_help') }}</small
    >
    <BaseButton variant="primary" type="submit" :disabled="busy">{{
      t('profile_forms_change_email')
    }}</BaseButton>
    <p v-if="feedback === 'account_saved'" role="status">
      {{ t(feedback) }}
    </p>
  </BaseForm>
</template>
<style scoped>
.email-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 52px;
  padding: 10px 16px;
  border-radius: 14px;
  background: #ffffff0b;
  overflow-wrap: anywhere;
}
.verified-email {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #49e0cb;
  background: #103b43;
  padding: 4px 8px;
  border-radius: 12px;
}
.verified-email::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.email-hint {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: var(--muted);
  font-size: 0.82rem;
}
.email-hint svg {
  margin-top: 3px;
}
</style>
