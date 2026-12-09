<script setup>
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import { CopyIcon, LinkIcon } from '@/components/icons'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { api } from '@/services/apiClient'
import { sessionToken } from '@/storage/apiSession'
import { useAuth } from '@/stores/auth'
import { storeToRefs } from 'pinia'
import { onWatcherCleanup, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const { loggedIn, user } = storeToRefs(useAuth())
const state = ref('example')
const connection = ref(null)
const retryCount = ref(0)
const linkField = ref(null)
const copied = ref(false)

watch([loggedIn, user, retryCount], refreshConnection, { immediate: true })

function refreshConnection() {
  const token = sessionToken()
  connection.value = null
  copied.value = false
  if (!loggedIn.value || !token) {
    state.value = 'example'
    return
  }

  state.value = 'loading'
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())
  return loadConnection(token, controller.signal)
}

async function loadConnection(token, signal) {
  const options = { privateRequest: true, signal }
  const isCurrent = () => !signal.aborted && token === sessionToken()
  try {
    const subscription = await api('/subscription', options)
    if (!isCurrent()) return
    if (subscription.status !== 'active') {
      state.value = 'example'
      return
    }

    const result = await api('/subscription/connect', options)
    if (!isCurrent()) return
    if (result.qr_code || result.subscription_url) {
      connection.value = result
      state.value = 'ready'
    } else {
      state.value = 'error'
    }
  } catch (error) {
    if (isCurrent())
      state.value =
        error.code === 'subscription_not_found' ? 'example' : 'error'
  }
}

async function copyLink() {
  const current = connection.value
  const token = sessionToken()
  if (!current?.subscription_url || !token) return
  copied.value = false
  const isCurrent = () =>
    current === connection.value && token === sessionToken()
  try {
    await navigator.clipboard.writeText(current.subscription_url)
    if (isCurrent()) copied.value = true
  } catch {
    if (!isCurrent()) return
    linkField.value?.focus()
    linkField.value?.select()
  }
}
</script>
<template>
  <aside class="guide-qr">
    <template v-if="state === 'example'">
      <img
        src="/art/connection-qr-example.svg"
        width="220"
        height="220"
        :alt="t('common_example_qr')"
      />
      <p>{{ t('guide_page_qr_location') }}</p>
      <BaseButton to="/account/connect">{{
        t('guide_page_open_connection')
      }}</BaseButton>
    </template>
    <template v-else-if="state === 'ready'">
      <img
        v-if="connection.qr_code"
        :src="connection.qr_code"
        width="220"
        height="220"
        :alt="t('common_scan')"
      />
      <template v-if="connection.subscription_url">
        <BaseInput
          ref="linkField"
          :model-value="connection.subscription_url"
          :label="t('common_link_manual')"
          :icon="LinkIcon"
          readonly
        />
        <BaseButton @click="copyLink"
          ><SvgIcon :icon="CopyIcon" />{{ t('common_copy_link') }}</BaseButton
        >
        <small v-if="copied" role="status">{{ t('common_copied') }}</small>
      </template>
    </template>
    <BaseAsyncNotice v-else :state="state" @retry="retryCount++" />
  </aside>
</template>
<style scoped>
.guide-qr {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 14px;
  min-width: 0;
  padding: clamp(20px, 2vw, 28px);
  border: 1px solid var(--line);
  border-radius: 20px;
  background: #ffffff08;
}
.guide-qr img {
  width: min(220px, 100%);
  height: auto;
  background: white;
  border-radius: 18px;
  padding: 12px;
}
.guide-qr .base-field,
.guide-qr .skeleton {
  width: 100%;
  min-width: 0;
}
</style>
