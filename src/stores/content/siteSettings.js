import { referenceData } from '@/api/referenceData'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useCurrencyStore } from '@/stores/preferences/currency'

export const useSiteSettings = defineStore('site-settings', () => {
  const currency = useCurrencyStore()
  const settings = ref(null)
  const status = ref('idle')
  const revision = ref(0)
  const supportEmail = computed(
    () => settings.value?.support_email?.trim() || '',
  )

  watch(
    () => [currency.status, currency.selectedCode, revision.value],
    ([currencyStatus, code], _, onCleanup) => {
      settings.value = null
      if (currencyStatus !== 'ready') return
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      return loadSettings(code, controller.signal)
    },
    { immediate: true },
  )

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
