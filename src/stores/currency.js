import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { referenceData } from '@/services/referenceData'

const storageKey = 'tunnel.currency'
const fallbackCurrency = {
  code: import.meta.env.VITE_FALLBACK_CURRENCY_CODE,
  symbol: import.meta.env.VITE_FALLBACK_CURRENCY_SYMBOL,
  value: Number(import.meta.env.VITE_FALLBACK_CURRENCY_VALUE),
}

export const useCurrencyStore = defineStore('currency', () => {
  const currencies = ref([])
  const selectedCode = ref(localStorage.getItem(storageKey) || '')
  const status = ref('idle')

  const baseCurrency = computed(() =>
    currencies.value.find(item => item.default === true),
  )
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
        const initialCurrency =
          baseCurrency.value ||
          available.find(item => item.code === fallbackCurrency.code) ||
          available[0]
        selectedCode.value = initialCurrency.code
        localStorage.removeItem(storageKey)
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
    baseCurrency,
    status,
    selectCurrency,
    loadCurrencies,
  }
})
