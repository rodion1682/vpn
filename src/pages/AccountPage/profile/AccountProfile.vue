<script setup>
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon } from '@/components/icons'
import DeleteAccount from './DeleteAccount.vue'
import { ref, watch } from 'vue'
import { useAccountStore } from '@/stores/account/overview'
import { api, sessionToken } from '@/api/client'
import { useDisplay } from '@/composables/useDisplay'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
const { t, money } = useDisplay(),
  account = useAccountStore()
const firstName = ref(''),
  lastName = ref(''),
  newEmail = ref(''),
  emailPassword = ref(''),
  current = ref(''),
  password = ref(''),
  repeat = ref('')
const checkPassword = ref(false)
const busy = ref(''),
  feedback = ref(''),
  activeForm = ref(''),
  fields = ref([])
watch(
  () => account.user,
  user => {
    if (user) {
      const [given, ...rest] = (user.name || '').trim().split(/\s+/)
      firstName.value = user.first_name ?? given
      lastName.value = user.last_name ?? rest.join(' ')
    }
  },
  { immediate: true },
)
async function save(form) {
  if (busy.value) return
  activeForm.value = form
  fields.value = []
  feedback.value = ''
  if (form === 'password' && password.value !== repeat.value) {
    feedback.value = 'mismatch'
    fields.value = ['password_confirmation']
    return
  }
  const owner = sessionToken()
  busy.value = form
  const path = form === 'profile' ? '/me' : '/me/' + form
  const body =
    form === 'profile'
      ? {
          name: [firstName.value, lastName.value].join(' '),
          first_name: firstName.value,
          last_name: lastName.value,
          locale: 'ru',
        }
      : form === 'email'
        ? { email: newEmail.value, password: emailPassword.value }
        : {
            current_password: current.value,
            password: password.value,
            password_confirmation: repeat.value,
          }
  try {
    const result = await api(path, {
      method: 'PATCH',
      privateRequest: true,
      body,
    })
    if (owner !== sessionToken()) return
    if (form === 'profile') account.user = result
    if (form === 'email') {
      emailPassword.value = ''
      newEmail.value = ''
      if (result?.email) account.user = result
    }
    if (form === 'password') {
      current.value = password.value = repeat.value = ''
      checkPassword.value = false
    }
    feedback.value = 'cab.saved'
  } catch (error) {
    fields.value = error.fields || []
    feedback.value =
      error.code === 'validation_failed' ? 'validation_failed' : 'error'
  } finally {
    busy.value = ''
  }
}
</script>
<template>
  <section v-enter-view v-if="!account.user" class="glass account-panel">
    <BaseAsyncValue :state="account.state" />
  </section>
  <div v-else class="profile-grid">
    <form
      v-enter-view
      class="glass account-panel"
      @submit.prevent="save('profile')"
    >
      <h2 class="personal-heading">
        <img src="/art/v2/person-icon.webp" width="48" height="48" alt="" />{{
          t('cab.personal')
        }}
      </h2>
      <div class="profile-names">
        <BaseInput
          v-model.trim="firstName"
          required
          :label="t('payer.first_name')"
          autocomplete="given-name"
          :maxlength="Math.max(0, 63 - lastName.length)"
        />
        <BaseInput
          v-model.trim="lastName"
          required
          :label="t('payer.last_name')"
          autocomplete="family-name"
          :maxlength="Math.max(0, 63 - firstName.length)"
        />
      </div>
      <BaseButton type="submit" variant="primary" :disabled="!!busy">{{
        t('save')
      }}</BaseButton>
      <p v-if="activeForm === 'profile' && feedback" role="status">
        {{ t(feedback) }}
      </p>
    </form>
    <section v-enter-view class="glass account-panel profile-funds">
      <img src="/art/v2/profile-art.webp" width="160" height="160" alt="" />
      <h2>{{ t('balance') }}</h2>
      <strong v-if="account.balance" class="amount">{{
        money(account.balance)
      }}</strong><BaseAsyncValue v-else :state="account.balanceState" /><small
        v-if="account.balance && account.balanceState !== 'ready'"
        >{{ t('lastKnownBalance') }}</small
      >
      <p>Покупки и продление оплачиваются с баланса.</p>
      <BaseButton variant="primary" to="/account/top-ups?fund=1">{{
        t('cab.addFunds')
      }}</BaseButton><RouterLink
        class="history-link"
        to="/account/top-ups?view=statement"
        >История операций →</RouterLink
      >
    </section>
    <form
      v-enter-view
      class="glass account-panel"
      @submit.prevent="save('email')"
    >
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
        type="email"
        required
        maxlength="255"
        placeholder="name@example.com"
        label="Новый email"
        :aria-invalid="activeForm === 'email' && fields.includes('email')"
        autocomplete="email"
      /><BaseInput
        v-model="emailPassword"
        required
        type="password"
        label="Пароль от аккаунта"
        placeholder="Для подтверждения"
        autocomplete="current-password"
      /><small class="email-hint"
        ><SvgIcon :icon="InfoIcon" /> Пока новый адрес не подтверждён, покупки и
        пополнение будут недоступны.</small
      ><BaseButton variant="primary" type="submit" :disabled="!!busy"
        >Сменить email</BaseButton
      >
      <p v-if="activeForm === 'email' && feedback" role="status">
        {{ t(feedback) }}
      </p>
    </form>
    <form
      v-enter-view
      class="glass account-panel"
      @submit.prevent="save('password')"
    >
      <h2>Пароль</h2>
      <BaseInput
        v-model="current"
        required
        type="password"
        :label="t('cab.currentPassword')"
        autocomplete="current-password"
      /><BaseInput
        v-model="password"
        required
        type="password"
        :label="t('cab.newPassword')"
        autocomplete="new-password"
        pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])\S{8,64}"
        :hint="t('passwordHint')"
        @blur="checkPassword = true"
        @invalid="checkPassword = true"
        :error="
          checkPassword && password && password.length < 8
            ? 'Минимум 8 символов'
            : undefined
        "
      /><BaseInput
        v-model="repeat"
        required
        type="password"
        :label="t('repeat')"
        placeholder="Ещё раз новый пароль"
        autocomplete="new-password"
        :aria-invalid="
          activeForm === 'password' && fields.includes('password_confirmation')
        "
      /><BaseButton variant="primary" type="submit" :disabled="!!busy"
        >Сменить пароль</BaseButton
      >
      <p v-if="activeForm === 'password' && feedback" role="status">
        {{ t(feedback) }}
      </p>
    </form>
  </div>
  <DeleteAccount v-if="account.user" />
</template>

<style scoped>
.profile-funds img {
  float: right;
  width: min(34%, 160px);
  height: auto;
}
.profile-funds strong,
.profile-funds small {
  display: block;
}
.profile-funds .button {
  margin-top: 24px;
}
.profile-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
  align-items: stretch;
}
@media (max-width: 980px) {
  .profile-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}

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

.profile-grid > form:first-child {
  background: #09152e url('/art/v2/personal-panel.webp') center/100% 100%;
}
.profile-grid .profile-funds {
  background: #09152e url('/art/v2/profile-balance.webp') center/100% 100%;
}
.profile-names {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.profile-grid form .button {
  justify-self: start;
}
@media (max-width: 500px) {
  .profile-names {
    grid-template-columns: minmax(0, 1fr);
  }
}
.personal-heading,
.email-hint {
  display: flex;
  align-items: center;
  gap: 10px;
}
.email-hint {
  align-items: flex-start;
  color: var(--muted);
  font-size: 0.82rem;
}
.email-hint svg {
  margin-top: 3px;
}
.profile-grid :deep(.base-input) {
  min-height: 52px;
}
.history-link {
  display: inline-block;
  margin: 12px 0 0 10px;
  color: #a8c6ff;
  font-size: 0.9rem;
}
.profile-grid {
  margin-top: 0;
}
.profile-grid form {
  align-content: start;
}
.profile-grid form .button {
  margin-top: 4px;
}
.profile-grid form:first-child .button {
  margin-top: 16px;
}
.profile-grid h2 {
  margin-bottom: 0;
}
.profile-funds .amount {
  font-size: clamp(2rem, 3vw, 3rem);
  margin-block: 12px;
}
.profile-grid .profile-funds {
  min-height: 240px;
}
</style>
