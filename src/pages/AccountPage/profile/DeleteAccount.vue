<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api, sessionToken } from '@/api/client'
import { useAuth } from '@/stores/auth/session'
import BaseButton from '@/components/base/BaseButton.vue'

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

function open() {
  failed.value = false
  dialog.value.showModal()
}
</script>
<template>
  <section v-enter-view class="delete-account glass account-panel">
    <div>
      <h2>{{ t('profileForms.deletion') }}</h2>
      <p>{{ t('cab.deleteWarning') }}</p>
    </div>
    <BaseButton @click="open">{{ t('cab.deleteAccount') }}</BaseButton>
    <dialog
      ref="dialog"
      class="glass"
      aria-labelledby="delete-title"
      @cancel="busy && $event.preventDefault()"
    >
      <h2 id="delete-title">{{ t('cab.confirmDelete') }}</h2>
      <p>{{ t('cab.deleteWarning') }}</p>
      <p v-if="failed" role="status">{{ t('error') }}</p>
      <div class="remove-actions">
        <BaseButton autofocus :disabled="busy" @click="dialog.close()">{{
          t('cab.cancel')
        }}</BaseButton>
        <BaseButton
          class="remove-button"
          :disabled="busy"
          @click="removeAccount"
          >{{ t('cab.deleteAccount') }}</BaseButton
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
.delete-account > .button,
.remove-button {
  color: #ffb6bb;
  border-color: #985e71;
}
dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(460px, calc(100% - 32px));
  max-height: calc(90 * var(--layout-dvh));
  overflow: auto;
  padding: 24px;
  background: #0b152d;
  color: var(--ink);
}
dialog::backdrop {
  background: #030614bb;
  backdrop-filter: blur(5px);
}
.remove-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 20px;
}
</style>
