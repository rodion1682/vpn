<script setup>
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import ClientDownloads from '@/components/clients/ClientDownloads.vue'
import ClientPlatformPicker from '@/components/clients/ClientPlatformPicker.vue'
import { clientDownloadsForPlatform } from '@/utils/clientCatalog'
import { computed } from 'vue'
import GuideSection from './GuideSection.vue'

const props = defineProps({
  apps: { type: Array, required: true },
  available: { type: Array, required: true },
  appState: { type: String, required: true },
  platform: String,
})

const emit = defineEmits(['retry', 'select'])

const availableApps = computed(() =>
  clientDownloadsForPlatform(props.apps, props.platform).filter(
    app => app.downloads.length,
  ),
)
</script>

<template>
  <GuideSection section="install" :step="2">
    <BaseAsyncNotice
      v-if="appState !== 'ready'"
      :state="appState"
      @retry="emit('retry')"
    />
    <p v-else-if="!available.length">{{ $t('common_apps_missing') }}</p>
    <div v-else v-enter-view class="glass guide-install">
      <div>
        <h3>
          {{ apps.map(app => app.name).join(' ' + $t('guide_page_or') + ' ') }}
        </h3>
        <p>
          {{ $t('guide_page_download') }}
        </p>
        <p class="download-note">
          {{ $t('guide_page_official_sources') }}
        </p>
      </div>
      <div>
        <ClientPlatformPicker
          :available="available"
          :model-value="platform"
          :aria-label="$t('guide_page_platform')"
          @update:model-value="emit('select', $event)"
        />
        <div
          v-for="app in availableApps"
          :key="app.client"
          class="guide-download"
        >
          <span class="app-initial" aria-hidden="true">{{
            Array.from(app.name.trim() || app.client)[0]
          }}</span>
          <strong>{{ app.name }}</strong>
          <ClientDownloads :downloads="app.downloads" show-store />
        </div>
      </div>
    </div>
  </GuideSection>
</template>
