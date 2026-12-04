import { ref } from 'vue'
import { defineStore } from 'pinia'
import { referenceData } from '@/services/referenceData'

const storageKey = 'tunnel.currency'

function defaultCurrency(currencies) {
  return (
    currencies.find(item => item.code === 'RUB') ||
    currencies.find(item => item.default) ||
    currencies[0]
  )
}

export const useCurrencyStore = defineStore('currency', () => {
  const currencies = ref([])
  const selectedCode = ref(localStorage.getItem(storageKey) || '')
  const status = ref('idle')

  function hasCurrency(code) {
    return currencies.value.some(item => item.code === code)
  }

  function selectCurrency(code) {
    if (!hasCurrency(code)) return
    selectedCode.value = code
    localStorage.setItem(storageKey, code)
  }

  async function loadCurrencies() {
    if (status.value === 'ready' || status.value === 'loading') return
    status.value = 'loading'
    try {
      const available = await referenceData('/currencies')
      currencies.value = available
      if (!hasCurrency(selectedCode.value)) {
        selectCurrency(defaultCurrency(available).code)
      }
      status.value = 'ready'
    } catch {
      status.value = 'error'
    }
  }

  return { currencies, selectedCode, status, selectCurrency, loadCurrencies }
})
