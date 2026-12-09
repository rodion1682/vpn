<script setup>
import ConnectionSteps from '@/components/clients/ConnectionSteps.vue'
import GuideConnectionQr from './GuideConnectionQr.vue'
import GuideSection from './GuideSection.vue'

defineProps({ platform: String })
</script>

<template>
  <GuideSection section="connect" :step="3">
    <div v-enter-view class="glass guide-connect">
      <ConnectionSteps :platform="platform" />
      <GuideConnectionQr />
    </div>
  </GuideSection>
</template>
