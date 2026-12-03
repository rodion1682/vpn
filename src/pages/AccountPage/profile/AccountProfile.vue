<script setup>
import { ref } from 'vue'
import { api, sessionToken } from '@/api/client'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import PersonalDetailsForm from './PersonalDetailsForm.vue'
import ChangeEmailForm from './ChangeEmailForm.vue'
import ChangePasswordForm from './ChangePasswordForm.vue'
import DeleteAccount from './DeleteAccount.vue'

const account = useAccountStore()
const { t, money } = useDisplay()
const activeForm = ref('')
const busy = ref(false)
const feedback = ref('')
const fields = ref([])

function showMismatch() {
  activeForm.value = 'password'
  feedback.value = 'mismatch'
  fields.value = ['password_confirmation']
}

async function save(form, body) {
  if (busy.value) return false
  const owner = sessionToken()
  activeForm.value = form
  busy.value = true
  fields.value = []
  feedback.value = ''
  try {
    const path = form === 'profile' ? '/me' : '/me/' + form
    const result = await api(path, {
      method: 'PATCH',
      privateRequest: true,
      body,
    })
    if (owner !== sessionToken()) return false
    if (form === 'profile' || (form === 'email' && result?.email))
      account.user = result
    feedback.value = 'cab.saved'
    return true
  } catch (error) {
    if (owner === sessionToken()) {
      fields.value = error.fields || []
      feedback.value =
        error.code === 'validation_failed' ? 'validation_failed' : 'error'
    }
    return false
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section v-enter-view v-if="!account.user" class="glass account-panel">
    <BaseAsyncValue :state="account.state" />
  </section>
  <div v-else class="profile-grid">
    <PersonalDetailsForm
      :busy="busy"
      :save="save"
      :feedback="activeForm === 'profile' ? feedback : undefined"
      :fields="activeForm === 'profile' ? fields : undefined"
    />
    <section v-enter-view class="glass account-panel profile-funds">
      <img src="/art/v2/profile-art.webp" width="160" height="160" alt="" />
      <h2>{{ t('balance') }}</h2>
      <strong v-if="account.balance" class="amount">{{
        money(account.balance)
      }}</strong><BaseAsyncValue v-else :state="account.balanceState" /><small
        v-if="account.balance && account.balanceState !== 'ready'"
        >{{ t('lastKnownBalance') }}</small
      >
      <p>{{ $t('profileForms.billingHelp') }}</p>
      <BaseButton variant="primary" to="/account/top-ups?fund=1">{{
        t('cab.addFunds')
      }}</BaseButton><RouterLink
        class="history-link"
        to="/account/top-ups?view=statement"
        >{{ $t('profileForms.historyLink') }}</RouterLink
      >
    </section>
    <ChangeEmailForm
      :busy="busy"
      :save="save"
      :feedback="activeForm === 'email' ? feedback : undefined"
      :fields="activeForm === 'email' ? fields : undefined"
    />
    <ChangePasswordForm
      :busy="busy"
      :save="save"
      :feedback="activeForm === 'password' ? feedback : undefined"
      :fields="activeForm === 'password' ? fields : undefined"
      @mismatch="showMismatch"
    />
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

.profile-grid > form:first-child {
  background: #09152e url('/art/v2/personal-panel.webp') center/100% 100%;
}
.profile-grid .profile-funds {
  background: #09152e url('/art/v2/profile-balance.webp') center/100% 100%;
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
.profile-grid form :deep(.button) {
  margin-top: 4px;
}
.profile-grid form:first-child :deep(.button) {
  margin-top: 16px;
}
.profile-grid :deep(h2) {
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
