<script setup>
import BaseForm from '@/components/base/BaseForm.vue'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api } from '@/services/apiClient'
import { afterAuth } from '@/router'
import { useAuth } from '@/stores/auth'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import AuthFeedback from './AuthFeedback.vue'
import AuthEmailField from './AuthEmailField.vue'
import { useAuthSubmission } from '../composables/useAuthSubmission'
import NewPasswordFields from './NewPasswordFields.vue'
import TermsConsent from '@/components/help/TermsConsent.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const { locale } = useI18n()
const email = ref(String(route.query.email || ''))
const password = ref('')
const confirmation = ref('')
const firstName = ref('')
const lastName = ref('')
const termsAccepted = ref(false)
const invitedCode = sessionStorage.getItem('tunnel.referral') || ''
const referralCode = ref(invitedCode)
const { busy, invalid, message, reject, submit } = useAuthSubmission()

async function signup() {
  if (password.value !== confirmation.value)
    return reject('common_mismatch', ['password_confirmation'])
  if (!firstName.value || !lastName.value || !termsAccepted.value)
    return reject('common_validation_failed')
  const body = {
    email: email.value,
    password: password.value,
    password_confirmation: confirmation.value,
    first_name: firstName.value,
    last_name: lastName.value,
    name: [firstName.value, lastName.value].join(' '),
    locale: locale.value,
    terms_accepted: termsAccepted.value,
  }
  if (referralCode.value) body.referral_code = referralCode.value
  const session = await api('/auth/register', { method: 'POST', body })
  auth.accept(session)
  sessionStorage.removeItem('tunnel.referral')
  await router.replace(afterAuth(route.query.next))
}
</script>
<template>
  <BaseForm @submit="submit(signup)">
    <AuthFeedback :message="message" />
    <div class="name-fields">
      <BaseInput
        v-model.trim="firstName"
        required
        name="first_name"
        :aria-invalid="invalid.includes('first_name')"
        autocomplete="given-name"
        :maxlength="Math.max(0, 63 - lastName.length)"
        :label="$t('payer_first_name')"
      />
      <BaseInput
        v-model.trim="lastName"
        required
        name="last_name"
        :aria-invalid="invalid.includes('last_name')"
        autocomplete="family-name"
        :maxlength="Math.max(0, 63 - firstName.length)"
        :label="$t('payer_last_name')"
      />
    </div>
    <AuthEmailField v-model="email" :invalid="invalid.includes('email')" />
    <NewPasswordFields
      v-model:password="password"
      v-model:confirmation="confirmation"
      :invalid="invalid"
      :mismatch="message === 'common_mismatch'"
    />
    <BaseInput
      v-model.trim="referralCode"
      name="referral_code"
      :validate-success="false"
      :aria-invalid="invalid.includes('referral_code')"
      :success="!!invitedCode && referralCode === invitedCode"
      :success-message="$t('field_validation_referral_prefilled')"
      maxlength="32"
      :label="$t('site_referral')"
    />
    <TermsConsent
      v-model="termsAccepted"
      class="signup-consent"
      :label="$t('auth_form_accept_terms')"
      :invalid="invalid.includes('terms_accepted')"
    />
    <BaseButton variant="primary" type="submit" wide :disabled="busy">{{
      $t(busy ? 'common_loading' : 'common_create')
    }}</BaseButton>
  </BaseForm>
</template>
<style scoped>
.name-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 12px;
}
.signup-consent {
  color: var(--muted);
}
@media (max-width: 370px) {
  .name-fields {
    grid-template-columns: 1fr;
  }
}
</style>
