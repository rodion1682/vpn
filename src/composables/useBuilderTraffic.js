import { parseTrafficMegabytes } from '@/utils/subscriptionCatalog'
import { computed, ref } from 'vue'

function isCustomVolumeAllowed(megabytes, limits) {
  return (
    limits?.enabled &&
    Number.isInteger(megabytes) &&
    megabytes >= limits.min_mb &&
    megabytes <= limits.max_mb &&
    (megabytes - limits.min_mb) % limits.step_mb === 0
  )
}

export function useBuilderTraffic(selectedGb, options) {
  const customTrafficDraft = ref(null)
  const megabytes = computed(() =>
    parseTrafficMegabytes(customTrafficDraft.value ?? ''),
  )
  const customTrafficIssue = computed(() => {
    const draft = customTrafficDraft.value
    if (draft === null) return ''
    if (!draft.trim()) return 'required'

    const mb = megabytes.value
    if (mb === null) return 'format'

    const { custom_traffic: limits, traffic_packages: packages } = options.value
    if (!limits?.enabled || mb < limits.min_mb || mb > limits.max_mb)
      return 'range'
    if (packages.some(row => row.gb * 1024 === mb)) return ''
    return isCustomVolumeAllowed(mb, limits) ? '' : 'step'
  })

  function applyDraft() {
    selectedGb.value = customTrafficIssue.value ? null : megabytes.value / 1024
  }

  function editCustomTraffic(value) {
    customTrafficDraft.value = String(value)
    applyDraft()
  }

  function selectTrafficPackage(gb) {
    customTrafficDraft.value = null
    selectedGb.value = gb
  }

  function restoreTrafficSelection(catalogPackageGb) {
    const limits = options.value.custom_traffic
    if (customTrafficDraft.value !== null && limits?.enabled) {
      applyDraft()
      return
    }

    customTrafficDraft.value = null
    if (!isCustomVolumeAllowed(selectedGb.value * 1024, limits))
      selectedGb.value = catalogPackageGb
  }

  return {
    customTrafficDraft,
    customTrafficIssue,
    editCustomTraffic,
    selectTrafficPackage,
    restoreTrafficSelection,
  }
}
