import { computed, onMounted, ref } from 'vue'
import { referenceData } from '@/services/referenceData'

export function useClientCatalog() {
  const apps = ref([])
  const appState = ref('loading')

  const platforms = computed(
    () =>
      new Set(apps.value.flatMap(app => app.downloads.map(row => row.platform)))
        .size,
  )

  async function loadApps() {
    appState.value = 'loading'
    try {
      apps.value = await referenceData('/catalog/apps')
      appState.value = 'ready'
    } catch {
      appState.value = 'error'
    }
  }

  onMounted(loadApps)

  return { apps, appState, platforms, loadApps }
}
