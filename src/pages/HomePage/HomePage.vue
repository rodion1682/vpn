<script setup>
import HeroSection from './components/hero/HeroSection.vue'
import PlanPreview from './components/preview/PlanPreview.vue'
import LandingHelp from './components/guide/LandingHelp.vue'
import ClientAppsSection from './components/connection/ClientAppsSection.vue'
import { useClientCatalog } from '@/composables/useClientCatalog'

const { apps, appState, platforms, loadApps } = useClientCatalog()
</script>
<template>
  <main class="landing public-home">
    <HeroSection :app-state="appState" :platforms="platforms" />
    <div class="preview-band">
      <PlanPreview />
    </div>
    <LandingHelp />
    <ClientAppsSection :apps="apps" :app-state="appState" @retry="loadApps" />
  </main>
</template>
<style scoped>
.public-home {
  background: #040816;
}
.public-home :deep(.home-hero) {
  background: url('/art/v2/hero.webp') center top/cover no-repeat;
}
.preview-band {
  background: url('/art/v2/preview.webp') center / 100% 100% no-repeat;
}
.public-home :deep(.apps-section) {
  background: url('/art/v2/apps.webp') center / 100% 100% no-repeat;
  padding-block: clamp(100px, 7.8vw, 150px) clamp(60px, 7.2vw, 140px);
}
.public-home :deep(.apps-panel) {
  --desktop-fill: url('/art/v2/clients.webp');
  --mobile-fill: url('/art/v2/clients-mobile.webp');
}
@media (max-width: 760px) {
  .public-home :deep(.home-hero) {
    background-image: url('/art/v2/hero-mobile.webp');
    background-size: 100% 100%;
  }
  .preview-band {
    background-image: url('/art/v2/preview-mobile-band.webp');
  }
  .public-home :deep(.apps-section) {
    background-image: url('/art/v2/apps-mobile.webp');
    padding-block: 70px;
  }
}
@media (forced-colors: active) {
  .public-home {
    background: Canvas;
  }
}
</style>
