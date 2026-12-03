import { referenceData } from '@/api/referenceData'
import { defineStore } from 'pinia'
import { computed, ref, watch, onWatcherCleanup } from 'vue'
import { useCurrencyStore } from '@/stores/preferences/currency'

export const useSiteSettings = defineStore('site-settings', () => {
  const currency = useCurrencyStore()
  const settings = ref(null)
  const status = ref('idle')
  const revision = ref(0)
  const supportEmail = computed(
    () => settings.value?.support_email?.trim() || '',
  )

  watch(settingsRequest, refreshSettings, { immediate: true })

  function settingsRequest() {
    return {
      status: currency.status,
      code: currency.selectedCode,
      revision: revision.value,
    }
  }

  function refreshSettings({ status, code }) {
    settings.value = null
    if (status !== 'ready') return
    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    return loadSettings(code, controller.signal)
  }

  async function loadSettings(code, signal) {
    status.value = 'loading'
    try {
      const data = await referenceData('/settings', code)
      if (signal.aborted) return
      settings.value = data
      status.value = 'ready'
    } catch {
      if (!signal.aborted) status.value = 'error'
    }
  }

  function retry() {
    revision.value++
  }

  return { settings, status, supportEmail, retry }
})
