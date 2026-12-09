<script setup>
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { platforms } from '@/components/clients/platforms'
import {
  AndroidHeadIcon,
  GlobeIcon,
  NotebookIcon,
  PhoneIcon,
  TerminalWindowIcon,
  WindowPanesIcon,
} from '@/components/icons'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import GuideSection from './GuideSection.vue'

defineProps({
  apps: { type: Array, required: true },
  available: { type: Array, required: true },
  appState: { type: String, required: true },
})

const emit = defineEmits(['retry'])

const deviceIcons = new Map([
  ['ios', PhoneIcon],
  ['android', AndroidHeadIcon],
  ['windows', WindowPanesIcon],
  ['macos', NotebookIcon],
  ['linux', TerminalWindowIcon],
])
</script>

<template>
  <GuideSection section="devices" :step="4">
    <BaseAsyncNotice
      v-if="appState !== 'ready'"
      :state="appState"
      @retry="emit('retry')"
    />
    <p v-else-if="!available.length">{{ $t('common_apps_missing') }}</p>
    <div v-else v-enter-view class="guide-grid guide-devices">
      <article v-for="os in available" :key="os" class="glass">
        <span class="device-icon">
          <SvgIcon :icon="deviceIcons.get(os) ?? GlobeIcon" />
        </span>
        <h3>{{ platforms[os]?.name || os }}</h3>
        <div class="client-tags">
          <span
            v-for="app in apps.filter(app =>
              app.downloads.some(link => link.platform === os),
            )"
            :key="app.client"
            >{{ app.name }}</span
          >
        </div>
      </article>
    </div>
  </GuideSection>
</template>
