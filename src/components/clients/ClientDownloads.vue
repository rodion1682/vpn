<script setup>
import { useI18n } from 'vue-i18n'
import SvgIcon from '../icons/SvgIcon.vue'
import { ArrowUpRightIcon, DownloadIcon } from '../icons/index.js'
import { platforms } from './platforms'

defineProps({ downloads: { type: Array, required: true }, showStore: Boolean })

const { t } = useI18n()

function downloadLabel(link) {
  if (link.label) return link.label
  const isAppStore =
    link.platform === 'ios' && /^https:\/\/apps\.apple\.com\//i.test(link.url)
  return t(isAppStore ? 'download_sources_app_store' : 'common_download')
}
</script>
<template>
  <div class="download-list">
    <a
      v-for="link in downloads"
      :key="link.platform"
      :href="link.url"
      target="_blank"
      rel="noopener noreferrer"
    >
      <template v-if="showStore"
        ><SvgIcon :icon="DownloadIcon" />{{ downloadLabel(link)
        }}<span class="sr-only">
          · {{ platforms[link.platform]?.name || link.platform }}</span
        ></template
      >
      <template v-else>
        <SvgIcon :icon="platforms[link.platform]?.icon ?? ArrowUpRightIcon" />
        {{ platforms[link.platform]?.name ?? link.platform }}
      </template>
    </a>
  </div>
</template>
