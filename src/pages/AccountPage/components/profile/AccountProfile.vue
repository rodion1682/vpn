<script setup>
import CabinetPageSkeleton from '@/pages/AccountPage/components/CabinetPageSkeleton.vue'
import { ref } from 'vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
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
  feedback.value = 'common_mismatch'
  fields.value = ['password_confirmation']
}

function showSaveError(error) {
  fields.value = error.fields || []
  feedback.value =
    error.status === 422 || error.code === 'validation_failed'
      ? 'common_validation_failed'
      : 'common_error'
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
    feedback.value = 'account_saved'
    return true
  } catch (error) {
    if (owner === sessionToken()) showSaveError(error)
    return false
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <CabinetPageSkeleton
    v-if="!account.user && account.state === 'loading'"
    page="profile"
  />
  <section v-enter-view v-else-if="!account.user" class="glass account-panel">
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
      <h2>{{ t('common_balance') }}</h2>
      <strong v-if="account.balance" class="amount">{{
        money(account.balance)
      }}</strong>
      <div v-else class="amount">
        <BaseAsyncValue :state="account.balanceState" width="7ch" />
      </div>
      <small v-if="account.balance && account.balanceState !== 'ready'">{{
        t('common_last_known_balance')
      }}</small>
      <p>{{ t('profile_forms_billing_help') }}</p>
      <div class="profile-fund-actions">
        <BaseButton variant="primary" to="/account/top-ups?fund=1">{{
          t('account_add_funds')
        }}</BaseButton>
        <RouterLink class="history-link" to="/account/top-ups?view=statement">{{
          t('profile_forms_history_link')
        }}</RouterLink>
      </div>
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
  position: absolute;
  top: -10px;
  right: 0;
  width: min(34%, 190px);
  height: auto;
  z-index: -1;
}
.profile-funds strong,
.profile-funds small {
  display: block;
}
.profile-fund-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  margin-top: auto;
  padding-top: 18px;
}
.profile-fund-actions .button {
  margin: 0;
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
  justify-self: start;
  border-radius: 16px;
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
  position: relative;
  z-index: 0;
  overflow: hidden;
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  min-height: 266px;
}
.profile-funds p {
  color: var(--muted);
  font-size: 0.875rem;
  max-width: 77%;
}
@media (max-width: 550px) {
  .profile-grid .profile-funds {
    min-height: 220px;
  }
}
</style>
