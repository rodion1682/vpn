import { computed, onMounted, ref } from 'vue'
import { referenceData } from '@/services/referenceData'
import { clientPlatforms } from '@/utils/clientCatalog'

export function useClientCatalog() {
  const apps = ref([])
  const appState = ref('loading')

  const platforms = computed(() => clientPlatforms(apps.value).length)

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
