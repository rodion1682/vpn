<script setup>
import { computed, onScopeDispose, ref, useId, useTemplateRef } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseNotice from '@/components/base/BaseNotice.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CloseIcon } from '@/components/icons'
import { useDisplay } from '@/composables/useDisplay'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'

const { t } = useDisplay()
const dialog = useTemplateRef('dialog')
const heading = useId()
const state = ref('idle')
const image = ref('')
const remaining = ref(0)

let request
let timer
let expiresAt
let opener

const countdown = computed(() => {
  const minutes = Math.floor(remaining.value / 60)
  const seconds = String(remaining.value % 60).padStart(2, '0')
  return minutes + ':' + seconds
})

function open(event) {
  opener = event.currentTarget
  dialog.value.showModal()
  return issueCode()
}

async function issueCode() {
  if (state.value === 'loading') return

  const token = sessionToken()
  const controller = new AbortController()
  request = controller
  state.value = 'loading'

  try {
    const result = await api('/auth/qr', {
      method: 'POST',
      privateRequest: true,
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
    })
    if (!isCurrent(controller, token)) return

    expiresAt = Date.parse(result?.expires_at)
    if (
      !Number.isFinite(expiresAt) ||
      !/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(result?.qr_code)
    )
      throw new Error('Invalid QR response')

    image.value = result.qr_code
    state.value = 'ready'
    updateCountdown()
    if (state.value === 'ready') timer = setInterval(updateCountdown, 250)
  } catch (error) {
    if (isCurrent(controller, token))
      state.value = error.status === 429 ? 'rate-limited' : 'error'
  } finally {
    if (request === controller) request = undefined
  }
}

function isCurrent(controller, token) {
  return (
    request === controller && dialog.value?.open && token === sessionToken()
  )
}

function updateCountdown() {
  remaining.value = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
  if (remaining.value) return

  clearInterval(timer)
  image.value = ''
  state.value = 'expired'
}

function close() {
  dialog.value.close()
  clear()
}

function onClosed() {
  if (dialog.value?.open) return

  clear()
  opener?.focus({ preventScroll: true })
  opener = undefined
}

function clear() {
  request?.abort()
  request = undefined
  clearInterval(timer)
  image.value = ''
  remaining.value = 0
  state.value = 'idle'
}

onScopeDispose(clear)
</script>

<template>
  <div class="app-login-action">
    <BaseButton @click="open">{{ t('app_qr_login') }}</BaseButton>
  </div>
  <dialog
    v-dismiss-on-backdrop="true"
    ref="dialog"
    class="app-login-dialog glass"
    :aria-labelledby="heading"
    @close="onClosed"
  >
    <header>
      <h2 :id="heading">{{ t('app_qr_login') }}</h2>
      <BaseButton :aria-label="t('account_close')" autofocus @click="close">
        <SvgIcon :icon="CloseIcon" />
      </BaseButton>
    </header>
    <p>{{ t('app_qr_scan') }}</p>
    <p v-if="state === 'loading'" role="status">{{ t('common_loading') }}</p>
    <template v-else-if="state === 'ready'">
      <img :src="image" :alt="t('app_qr_login')" width="224" height="224" />
      <p class="app-login-countdown">
        {{ t('app_qr_remaining', { time: countdown }) }}
      </p>
    </template>
    <template v-else-if="state === 'expired'">
      <p role="status">{{ t('app_qr_expired') }}</p>
      <BaseButton @click="issueCode">{{ t('app_qr_new_code') }}</BaseButton>
    </template>
    <BaseNotice
      v-else-if="state === 'error' || state === 'rate-limited'"
      tone="error"
      :title="
        t(
          state === 'rate-limited'
            ? 'app_qr_rate_limited'
            : 'app_qr_unavailable',
        )
      "
    >
      <template #actions>
        <BaseButton @click="issueCode">{{ t('common_retry') }}</BaseButton>
      </template>
    </BaseNotice>
  </dialog>
</template>

<style scoped>
.app-login-action {
  margin-bottom: 16px;
}
.app-login-dialog {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(420px, calc(100% - 32px));
  max-height: calc(100 * var(--layout-dvh) - 32px);
  overflow: auto;
  padding: clamp(16px, 3vw, 28px);
  color: var(--ink);
  background: #0b1530;
}
.app-login-dialog::backdrop {
  background: rgb(2 5 15 / 73%);
}
.app-login-dialog header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  gap: 12px;
}
.app-login-dialog h2 {
  margin: 0;
  font-size: 1.25rem;
}
.app-login-dialog p {
  margin: 14px 0;
  color: var(--muted);
}
.app-login-dialog img {
  display: block;
  width: min(224px, 100%);
  height: auto;
  margin-inline: auto;
  padding: 8px;
  background: white;
  border-radius: 12px;
}
.app-login-countdown {
  text-align: center;
}
</style>
