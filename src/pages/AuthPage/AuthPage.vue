<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BasePagePanel from '@/components/base/BasePagePanel.vue'
import TermsConsent from '@/components/help/TermsConsent.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAuthForm } from './composables/useAuthForm'
const { t } = useDisplay()
const passwordPattern = '^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])\\S{8,64}$'
const {
  termsAccepted,
  firstName,
  lastName,
  referralCode,
  awaitingVerification,
  resendVerification,
  email,
  password,
  repeat,
  mode,
  titles,
  busy,
  message,
  invalid,
  done,
  newPassword,
  next,
  submit,
} = useAuthForm()
</script>

<template>
  <BasePagePanel
    class="auth-screen"
    :class="mode"
    :title="
      mode === 'verify-email'
        ? 'Подтвердите email'
        : t(mode === 'login' ? 'v2.welcome' : titles[mode])
    "
  >
    <template v-if="mode === 'verify-email'" #before-title
      ><img
        class="verify-art"
        src="/art/v2/contact.webp"
        width="104"
        height="104"
        alt=""
    /></template>
    <template v-if="mode === 'verify-email'">
      <p v-if="awaitingVerification">{{ t('email_not_verified') }}</p>
      <BaseButton
        v-if="awaitingVerification"
        variant="primary"
        :disabled="busy"
        @click="resendVerification"
        >{{ t('resend') }}</BaseButton><BaseButton
        v-if="done || awaitingVerification"
        variant="text"
        to="/account"
        >{{ t('returnAccount') }}</BaseButton
      ></template
    >
    <p v-if="mode === 'login' || mode === 'register'">
      {{ t(mode === 'login' ? 'v2.loginIntro' : 'v2.registerIntro') }}
    </p>
    <form v-if="mode !== 'verify-email' && !done" @submit.prevent="submit">
      <div v-if="mode === 'register'" class="name-fields">
        <BaseInput
          v-model.trim="firstName"
          name="first_name"
          required
          :aria-invalid="invalid.includes('first_name')"
          autocomplete="given-name"
          :maxlength="Math.max(0, 63 - lastName.length)"
          :label="t('payer.first_name')"
        /><BaseInput
          v-model.trim="lastName"
          name="last_name"
          required
          :aria-invalid="invalid.includes('last_name')"
          autocomplete="family-name"
          :maxlength="Math.max(0, 63 - firstName.length)"
          :label="t('payer.last_name')"
        />
      </div>
      <BaseInput
        v-model.trim="email"
        :label="t('email')"
        placeholder="name@example.com"
        type="email"
        name="email"
        autocomplete="email"
        required
        maxlength="255"
        :aria-invalid="invalid.includes('email')"
        :aria-describedby="
          invalid.includes('email') && message ? 'auth-feedback' : undefined
        "
      />
      <BaseInput
        v-if="mode !== 'forgot-password'"
        v-model="password"
        :label="t('password')"
        name="password"
        type="password"
        :autocomplete="newPassword ? 'new-password' : 'current-password'"
        required
        :pattern="newPassword ? passwordPattern : undefined"
        :aria-invalid="invalid.includes('password')"
        :aria-describedby="
          invalid.includes('password') && message ? 'auth-feedback' : undefined
        "
        :hint="newPassword ? t('passwordHint') : undefined"
      >
        <template v-if="mode === 'login'" #label-action
          ><RouterLink :to="{ name: 'forgot-password', query: next }">{{
            t('forgot')
          }}</RouterLink></template
        >
      </BaseInput>
      <BaseInput
        v-if="newPassword"
        v-model="repeat"
        :label="t('repeat')"
        name="password_confirmation"
        required
        type="password"
        autocomplete="new-password"
        :aria-invalid="invalid.includes('password_confirmation')"
        :aria-describedby="
          invalid.includes('password_confirmation') && message
            ? 'auth-feedback'
            : undefined
        "
      />
      <BaseInput
        v-if="mode === 'register'"
        v-model.trim="referralCode"
        name="referral_code"
        maxlength="32"
        :label="t('v2.referral')"
      />
      <TermsConsent v-if="mode === 'register'" v-model="termsAccepted" />
      <BaseButton type="submit" variant="primary" wide :disabled="busy">
        {{
          busy
            ? t('loading')
            : t(
                {
                  'forgot-password': 'send',
                  login: 'signIn',
                  register: 'create',
                }[mode] || titles[mode],
              )
        }}
      </BaseButton>
    </form>
    <p v-if="message" id="auth-feedback" class="notice" role="status">
      {{ t(message) }}
    </p>
    <nav class="form-links">
      <RouterLink
        v-if="mode !== 'login'"
        :to="{ name: 'login', query: next }"
        >{{ t('login') }}</RouterLink><template v-else
        >Нет аккаунта?
        <RouterLink :to="{ name: 'register', query: next }">{{
          t('register')
        }}</RouterLink></template
      >
    </nav>
  </BasePagePanel>
</template>
<style scoped>
.verify-art {
  justify-self: center;
}
.name-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
@media (max-width: 370px) {
  .name-fields {
    grid-template-columns: 1fr;
  }
}
</style>
