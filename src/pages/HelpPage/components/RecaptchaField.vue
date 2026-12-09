<script>
let sdk

function loadCaptcha() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha)
  if (sdk) return sdk

  sdk = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = setTimeout(fail, 10000)

    function cleanup() {
      clearTimeout(timeout)
      delete window.tunnelCaptchaReady
      script.onerror = null
    }

    function fail() {
      cleanup()
      script.remove()
      sdk = null
      reject(new Error('captcha'))
    }

    window.tunnelCaptchaReady = () => {
      if (!window.grecaptcha?.render) {
        fail()
        return
      }
      cleanup()
      resolve(window.grecaptcha)
    }
    script.src =
      'https://www.google.com/recaptcha/api.js?render=explicit&hl=ru&onload=tunnelCaptchaReady'
    script.async = true
    script.onerror = fail
    document.head.append(script)
  })
  return sdk
}
</script>

<script setup>
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'

const props = defineProps({ siteKey: { type: String, required: true } })
const token = defineModel({ type: String, default: '' })
const state = defineModel('state', { type: String, default: 'loading' })

const container = useTemplateRef('container')
let widget

async function render() {
  state.value = 'loading'
  try {
    const captcha = await loadCaptcha()
    if (!container.value) return

    state.value = 'ready'
    widget = captcha.render(container.value, {
      sitekey: props.siteKey,
      theme: 'dark',
      size: container.value.clientWidth >= 304 ? 'normal' : 'compact',
      callback: acceptToken,
      'expired-callback': expireToken,
      'error-callback': showError,
    })
  } catch {
    showError()
  }
}

function acceptToken(value) {
  token.value = value
  state.value = 'ready'
}

function expireToken() {
  token.value = ''
  state.value = 'expired'
}

function showError() {
  token.value = ''
  state.value = 'error'
}

function reset(nextState = 'ready') {
  token.value = ''
  if (widget === undefined) return

  try {
    state.value = nextState
    window.grecaptcha?.reset(widget)
  } catch {
    showError()
  }
}

function retry() {
  if (widget === undefined) return render()
  reset()
}

onMounted(render)
onBeforeUnmount(() => reset())

defineExpose({ reset })
</script>

<template>
  <div v-show="state !== 'error'" class="captcha-panel">
    <div v-if="state === 'loading'" class="captcha-loading" role="status">
      {{ $t('common_loading') }}
    </div>
    <div ref="container" class="captcha-widget"></div>
  </div>
  <BaseNotice
    v-if="state === 'error'"
    tone="error"
    :title="$t('captcha_load_failed')"
  >
    <template #actions>
      <BaseButton @click="retry">{{ $t('common_retry') }}</BaseButton>
    </template>
  </BaseNotice>
  <BaseNotice
    v-else-if="state === 'expired' || state === 'rejected'"
    tone="error"
    :title="$t(state === 'expired' ? 'captcha_expired' : 'captcha_rejected')"
    :message="$t('field_validation_captcha')"
  />
</template>

<style scoped>
.captcha-panel {
  min-width: 0;
  padding: 10px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #10182a;
}
.captcha-widget {
  max-width: 100%;
  overflow-x: auto;
}
.captcha-widget :deep(iframe) {
  display: block;
}
.captcha-loading {
  color: var(--muted);
  font-size: 0.875rem;
}
</style>
