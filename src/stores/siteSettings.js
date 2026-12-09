import { referenceData } from '@/services/referenceData'
import { defineStore, storeToRefs } from 'pinia'
import { computed, ref, watch, onWatcherCleanup } from 'vue'
import { useCurrencyStore } from './currency'

export const useSiteSettings = defineStore('site-settings', () => {
  const { selectedCode, status: currencyStatus } =
    storeToRefs(useCurrencyStore())

  const settings = ref(null)
  const status = ref('idle')
  const revision = ref(0)
  const supportEmail = computed(
    () => settings.value?.support_email?.trim() || '',
  )

  function refreshSettings() {
    settings.value = null
    if (currencyStatus.value !== 'ready') return

    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    return loadSettings(selectedCode.value, controller.signal)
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

  watch([currencyStatus, selectedCode, revision], refreshSettings, {
    immediate: true,
  })

  return { settings, status, supportEmail, retry }
})
