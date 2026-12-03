<script setup>
import { ref } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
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

async function submit() {
  if (
    await props.save('email', {
      email: newEmail.value,
      password: emailPassword.value,
    })
  ) {
    newEmail.value = ''
    emailPassword.value = ''
  }
}
</script>
<template>
  <form v-enter-view class="glass account-panel" @submit.prevent="submit">
    <h2>Email</h2>
    <div class="email-summary">
      <b>{{ account.user.email }}</b><small
        v-if="account.user.is_email_verified"
        class="verified-email"
        >Подтверждён</small
      ><RouterLink
        v-else-if="account.user.is_email_verified === false"
        to="/verify-email"
        >Подтвердить</RouterLink
      >
    </div>
    <BaseInput
      v-model.trim="newEmail"
      :aria-describedby="
        fields.includes('email') ? 'profile-email-feedback' : undefined
      "
      type="email"
      required
      maxlength="255"
      placeholder="name@example.com"
      label="Новый email"
      :aria-invalid="fields.includes('email')"
      autocomplete="email"
    /><BaseInput
      v-model="emailPassword"
      :aria-describedby="
        fields.includes('password') ? 'profile-email-feedback' : undefined
      "
      :aria-invalid="fields.includes('password')"
      required
      type="password"
      label="Пароль от аккаунта"
      placeholder="Для подтверждения"
      autocomplete="current-password"
    /><small class="email-hint"
      ><SvgIcon :icon="InfoIcon" /> Пока новый адрес не подтверждён, покупки и
      пополнение будут недоступны.</small
    ><BaseButton variant="primary" type="submit" :disabled="busy"
      >Сменить email</BaseButton
    >
    <p v-if="feedback" id="profile-email-feedback" role="status">
      {{ t(feedback) }}
    </p>
  </form>
</template>
<style scoped>
.email-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px;
  border-radius: 14px;
  background: #ffffff0b;
  overflow-wrap: anywhere;
}
.verified-email {
  color: #49e0cb;
  background: #103b43;
  padding: 4px 8px;
  border-radius: 12px;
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
