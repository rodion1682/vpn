<script setup>
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ClientDownloads from '@/components/clients/ClientDownloads.vue'
import { platforms } from '@/components/clients/platforms'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import GuideSection from './GuideSection.vue'

defineProps({
  apps: { type: Array, required: true },
  available: { type: Array, required: true },
  appState: { type: String, required: true },
  platform: String,
})

const emit = defineEmits(['retry', 'select'])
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
        <div class="filter-links" :aria-label="$t('guide_page_platform')">
          <BaseButton
            v-for="os in available"
            :key="os"
            variant="pill"
            :show-selection="false"
            :aria-pressed="os === platform"
            @click="emit('select', os)"
          >
            <SvgIcon v-if="platforms[os]" :icon="platforms[os].icon" />{{
              platforms[os]?.name || os
            }}
          </BaseButton>
        </div>
        <template v-for="app in apps" :key="app.client">
          <div
            v-if="app.downloads.some(link => link.platform === platform)"
            class="guide-download"
          >
            <span class="app-initial" aria-hidden="true">{{
              Array.from(app.name.trim() || app.client)[0]
            }}</span>
            <strong>{{ app.name }}</strong>
            <ClientDownloads
              :downloads="
                app.downloads.filter(link => link.platform === platform)
              "
              show-store
            />
          </div>
        </template>
      </div>
    </div>
  </GuideSection>
</template>
