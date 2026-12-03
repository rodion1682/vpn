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
    async ([currencyStatus, code], _, onCleanup) => {
      settings.value = null
      if (currencyStatus !== 'ready') return
      const controller = new AbortController()
      onCleanup(() => controller.abort())
      status.value = 'loading'
      try {
        const data = await referenceData('/settings', code)
        if (controller.signal.aborted) return
        settings.value = data
        status.value = 'ready'
      } catch {
        if (!controller.signal.aborted) status.value = 'error'
      }
    },
    { immediate: true },
  )

  function retry() {
    revision.value++
  }

  return { settings, status, supportEmail, retry }
})
