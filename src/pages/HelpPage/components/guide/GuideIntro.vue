<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()
const stages = ['buy', 'install', 'connect', 'devices']
</script>

<template>
  <header v-enter-view class="public-heading">
    <span class="eyebrow"><i></i>{{ $t('site_guide') }}</span>
    <h1>{{ $t('site_guide') }}</h1>
    <p>{{ $t('site_guide_intro') }}</p>
  </header>
  <nav class="filter-links guide-nav" :aria-label="$t('guide_page_sections')">
    <RouterLink
      v-for="(key, i) in stages"
      :key="key"
      class="pill"
      :style="{ '--step-index': i }"
      :to="'/how-it-works#guide-' + key"
      :aria-current="route.hash === '#guide-' + key ? 'location' : 'false'"
      ><b>0{{ i + 1 }}</b
      >{{ $t('guide_' + key + '_tab') }}</RouterLink
    >
  </nav>
</template>
