<script setup>
import BaseLoadError from '@/components/base/BaseLoadError.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import { onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteHeader from './components/layout/SiteHeader.vue'
import { useCurrencyStore } from './stores/preferences/currency'
import { useAuth } from '@/stores/auth/session'

const currency = useCurrencyStore()
const auth = useAuth()
const route = useRoute()
const router = useRouter()

function updateLayoutScale() {
  const scale = Math.min(1, document.documentElement.clientWidth / 320)

  document.documentElement.style.setProperty('--layout-scale', String(scale))
}

function endSession() {
  auth.clear()
  if (route.meta.auth)
    router.replace({ name: 'login', query: { next: route.fullPath } })
}

onMounted(() => {
  updateLayoutScale()
  currency.loadCurrencies()
  window.addEventListener('resize', updateLayoutScale)
  window.addEventListener('session-ended', endSession)
})
onUnmounted(() => {
  window.removeEventListener('resize', updateLayoutScale)
  window.removeEventListener('session-ended', endSession)
  document.documentElement.style.removeProperty('--layout-scale')
})
</script>

<template>
  <div
    class="app-frame"
    :class="{
      'home-frame': route.name === 'home',
      'cabinet-frame': route.meta.cabinet,
    }"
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
