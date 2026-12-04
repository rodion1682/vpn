import { ref } from 'vue'
import { defineStore } from 'pinia'
import { referenceData } from '@/services/referenceData'

const storageKey = 'tunnel.currency'

export const useCurrencyStore = defineStore('currency', () => {
  const currencies = ref([])
  const selectedCode = ref(localStorage.getItem(storageKey) || '')
  const status = ref('idle')

  function selectCurrency(code) {
    if (!currencies.value.some(item => item.code === code)) return
    selectedCode.value = code
    localStorage.setItem(storageKey, code)
  }

  async function loadCurrencies() {
    if (status.value === 'ready' || status.value === 'loading') return
    status.value = 'loading'
    try {
      const available = await referenceData('/currencies')
      currencies.value = available
      if (!available.some(item => item.code === selectedCode.value)) {
        selectCurrency(
          (
            available.find(item => item.code === 'RUB') ||
            available.find(item => item.default) ||
            available[0]
          ).code,
        )
      }
      status.value = 'ready'
    } catch {
      status.value = 'error'
    }
  }

  return { currencies, selectedCode, status, selectCurrency, loadCurrencies }
})
