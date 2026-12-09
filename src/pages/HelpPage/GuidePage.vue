<script setup>
import { useClientCatalog } from '@/composables/useClientCatalog'
import GuideIntro from './components/guide/GuideIntro.vue'
import GuidePurchaseSection from './components/guide/GuidePurchaseSection.vue'
import GuideInstallSection from './components/guide/GuideInstallSection.vue'
import GuideConnectSection from './components/guide/GuideConnectSection.vue'
import GuideDevicesSection from './components/guide/GuideDevicesSection.vue'
import GuideCallToAction from './components/guide/GuideCallToAction.vue'
import { computed, ref } from 'vue'
import './assets/guide-page.css'

const { apps, appState, loadApps } = useClientCatalog()

const available = computed(() => [
  ...new Set(
    apps.value.flatMap(app => app.downloads.map(link => link.platform)),
  ),
])

const choice = ref('')

const platform = computed(() =>
  available.value.includes(choice.value) ? choice.value : available.value[0],
)
</script>

<template>
  <main class="public-page guide-page">
    <div class="shell">
      <GuideIntro />
      <GuidePurchaseSection />
      <GuideInstallSection
        :apps="apps"
        :available="available"
        :app-state="appState"
        :platform="platform"
        @retry="loadApps"
        @select="choice = $event"
      />
      <GuideConnectSection :platform="platform" />
      <GuideDevicesSection
        :apps="apps"
        :available="available"
        :app-state="appState"
        @retry="loadApps"
      />
      <GuideCallToAction />
    </div>
  </main>
</template>
