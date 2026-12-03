<script setup>
import BaseLoadError from '@/components/base/BaseLoadError.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteHeader from './components/layout/SiteHeader.vue'
import { useCurrencyStore } from './stores/preferences/currency'
import { useAuth } from '@/stores/auth/session'

const currency = useCurrencyStore()
const auth = useAuth()
const route = useRoute()
const router = useRouter()
const scale = ref(1)
function resize() {
  scale.value = Math.min(1, document.documentElement.clientWidth / 320)
}
function endSession() {
  auth.clear()
  if (route.meta.auth)
    router.replace({ name: 'login', query: { next: route.fullPath } })
}
onMounted(() => {
  resize()
  currency.loadCurrencies()
  window.addEventListener('resize', resize)
  window.addEventListener('session-ended', endSession)
})
onUnmounted(() => {
  window.removeEventListener('resize', resize)
  window.removeEventListener('session-ended', endSession)
})
</script>

<template>
  <div
    class="app-frame"
    :class="{
      'home-frame': route.name === 'home',
      'cabinet-frame': route.meta.cabinet,
    }"
    :style="scale < 1 ? { width: '320px', zoom: scale } : undefined"
  >
    <SiteHeader />
    <BaseLoadError
      v-if="currency.status === 'error'"
      class="site-error"
      @retry="currency.loadCurrencies"
    />
    <RouterView :key="route.meta.cabinet ? 'cabinet' : route.path" />
    <SiteFooter v-if="!route.meta.cabinet" />
  </div>
</template>
