import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { referenceData } from '@/services/referenceData'

const storageKey = 'tunnel.currency'
const fallbackCurrency = {
  code: import.meta.env.VITE_FALLBACK_CURRENCY_CODE,
  symbol: import.meta.env.VITE_FALLBACK_CURRENCY_SYMBOL,
  value: Number(import.meta.env.VITE_FALLBACK_CURRENCY_VALUE),
}

function defaultCurrency(currencies) {
  return (
    currencies.find(item => item.default) ||
    currencies.find(item => item.code === fallbackCurrency.code) ||
    currencies[0]
  )
}

export const useCurrencyStore = defineStore('currency', () => {
  const currencies = ref([])
  const selectedCode = ref(localStorage.getItem(storageKey) || '')
  const status = ref('idle')
  const displayCurrency = computed(
    () =>
      currencies.value.find(item => item.code === selectedCode.value) ||
      fallbackCurrency,
  )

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

  return {
    currencies,
    selectedCode,
    displayCurrency,
    status,
    selectCurrency,
    loadCurrencies,
  }
})
