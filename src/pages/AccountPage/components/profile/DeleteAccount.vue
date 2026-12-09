<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { useAuth } from '@/stores/auth'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CloseIcon, TrashIcon } from '@/components/icons'

const { t } = useI18n()
const router = useRouter()
const auth = useAuth()
const dialog = ref(null)
const busy = ref(false)
const failed = ref(false)

async function removeAccount() {
  if (busy.value) return

  const token = sessionToken()

  busy.value = true
  failed.value = false
  try {
    await api('/me', { method: 'DELETE', privateRequest: true })
    if (sessionToken() === token) {
      auth.clear()
      await router.replace('/')
    }
  } catch {
    failed.value = true
  } finally {
    busy.value = false
  }
}

function open(event) {
  failed.value = false
  event.currentTarget.focus({ preventScroll: true })
  dialog.value.showModal()
}
</script>
<template>
  <section v-enter-view class="delete-account glass account-panel">
    <div>
      <h2>{{ t('profile_forms_deletion') }}</h2>
      <p>{{ t('account_delete_warning') }}</p>
    </div>
    <BaseButton tone="danger" @click="open">{{
      t('account_delete_account')
    }}</BaseButton>
    <dialog
      v-dismiss-on-backdrop="!busy"
      ref="dialog"
      class="glass"
      aria-labelledby="delete-title"
      aria-describedby="delete-description"
      @cancel="busy && $event.preventDefault()"
    >
      <header class="delete-heading">
        <h2 id="delete-title">{{ t('account_confirm_delete') }}</h2>
        <BaseButton
          variant="plain"
          class="delete-close"
          :aria-label="t('account_close')"
          :disabled="busy"
          @click="dialog.close()"
          ><SvgIcon :icon="CloseIcon"
        /></BaseButton>
      </header>
      <p id="delete-description">{{ t('account_delete_warning') }}</p>
      <BaseNotice v-if="failed" tone="error" :title="t('common_error')" />
      <div class="remove-actions">
        <BaseButton autofocus :disabled="busy" @click="dialog.close()">{{
          t('account_cancel')
        }}</BaseButton>
        <BaseButton
          class="remove-button"
          tone="danger-solid"
          :disabled="busy"
          @click="removeAccount"
          ><SvgIcon :icon="TrashIcon" />{{
            t('account_delete_account')
          }}</BaseButton
        >
      </div>
    </dialog>
  </section>
</template>
<style scoped>
.delete-account {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin-top: 24px;
}
.delete-account p {
  max-width: 70ch;
}
.delete-account > .button {
  --danger-button-text: #ffb6bb;
  --danger-button-border: #985e71;
  --danger-button-fill: #28182b;
  border-radius: 14px;
}
dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(460px, calc(100% - 32px));
  max-height: calc(90 * var(--layout-dvh));
  overflow: auto;
  padding: clamp(20px, 2vw, 28px);
  background: linear-gradient(140deg, #121c35, #080d21);
  color: var(--ink);
}
dialog::backdrop {
  background: #030614bb;
}
.delete-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}
.delete-account .delete-heading h2 {
  margin: 0;
  font-size: 1.35rem;
}
.delete-close {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #ffffff10;
}
.delete-account dialog p {
  color: var(--muted);
  line-height: 1.55;
}
.remove-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 20px;
}
.remove-actions .button {
  margin: 0;
  justify-content: center;
  border-radius: 14px;
}
.remove-actions .remove-button {
  flex: 1;
}
@media (max-width: 550px) {
  dialog {
    inset: auto 0 0;
    width: 100%;
    max-width: 100%;
    margin: 0;
    padding-bottom: max(20px, env(safe-area-inset-bottom));
    border-radius: 24px 24px 0 0;
  }
  .remove-actions {
    display: grid;
  }
  .remove-actions .remove-button {
    grid-row: 1;
  }
}
</style>
