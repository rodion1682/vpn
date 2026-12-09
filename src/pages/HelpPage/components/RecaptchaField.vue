<script>
let sdk
function loadCaptcha() {
  if (window.grecaptcha?.render) return Promise.resolve(window.grecaptcha)
  if (sdk) return sdk
  sdk = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    window.tunnelCaptchaReady = () => {
      delete window.tunnelCaptchaReady
      resolve(window.grecaptcha)
    }
    script.src =
      'https://www.google.com/recaptcha/api.js?render=explicit&hl=ru&onload=tunnelCaptchaReady'
    script.async = true
    script.onerror = () => {
      script.remove()
      delete window.tunnelCaptchaReady
      sdk = null
      reject(new Error('captcha'))
    }
    document.head.append(script)
  })
  return sdk
}
</script>
<script setup>
import BaseNotice from '@/components/base/BaseNotice.vue'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'

const props = defineProps({ siteKey: { type: String, required: true } })
const token = defineModel({ type: String, default: '' })

const container = ref(null)
const failed = ref(false)
let widget

async function render() {
  failed.value = false
  try {
    const captcha = await loadCaptcha()
    if (!container.value) return
    widget = captcha.render(container.value, {
      sitekey: props.siteKey,
      theme: 'dark',
      size: 'compact',
      callback: value => {
        token.value = value
      },
      'expired-callback': () => {
        token.value = ''
      },
      'error-callback': () => {
        token.value = ''
        failed.value = true
      },
    })
  } catch {
    failed.value = true
  }
}

function reset() {
  token.value = ''
  if (widget !== undefined) window.grecaptcha?.reset(widget)
}

function retry() {
  if (widget === undefined) render()
  else {
    failed.value = false
    reset()
  }
}

onMounted(render)
onBeforeUnmount(reset)

defineExpose({ reset })
</script>
<template>
  <div ref="container"></div>
  <BaseNotice v-if="failed" tone="error" :title="$t('captcha_load_failed')">
    <template #actions
      ><BaseButton @click="retry">{{
        $t('common_retry')
      }}</BaseButton></template
    >
  </BaseNotice>
</template>
