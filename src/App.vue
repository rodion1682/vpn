<script setup>
import BaseLoadError from '@/components/base/BaseLoadError.vue'
import InitialPageSkeleton from '@/components/layout/InitialPageSkeleton.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SiteHeader from './components/layout/SiteHeader.vue'
import { useCurrencyStore } from './stores/currency'
import { useAuth } from './stores/auth'
import { useSiteSettings } from './stores/siteSettings'
import { loadGoogleTag } from './services/googleTag'
import { sessionToken } from './storage/apiSession'
import { failedRoute, retryRouteLoad } from './router'

const currency = useCurrencyStore()
const auth = useAuth()
const site = useSiteSettings()
const route = useRoute()
const router = useRouter()
const initialRoute = router.resolve(router.options.history.location)

const initialNavigation = computed(() => route.matched.length === 0)
const initialCabinet = computed(
  () => initialNavigation.value && auth.loggedIn && initialRoute.meta.cabinet,
)
const cabinet = computed(() => initialCabinet.value || route.meta.cabinet)
const skeletonPage = computed(() =>
  initialCabinet.value ? initialRoute.name?.replace(/^account-/, '') : '',
)

const googleTag = computed(() => {
  if (!route.name || route.query.token) return null
  return site.settings?.google_tag
})

watch(googleTag, loadGoogleTag, { immediate: true })

function updateLayoutScale() {
  const scale = Math.min(1, document.documentElement.clientWidth / 320)

  document.documentElement.style.setProperty('--layout-scale', String(scale))
}

function endSession() {
  auth.clear()
  if (route.meta.auth)
    router.replace({ name: 'login', query: { next: route.fullPath } })
}

function checkRestoredSession() {
  if (route.meta.auth && !sessionToken()) endSession()
}

onMounted(() => {
  updateLayoutScale()
  currency.loadCurrencies()
  window.addEventListener('resize', updateLayoutScale)
  window.addEventListener('session-ended', endSession)
  window.addEventListener('pageshow', checkRestoredSession)
})
onUnmounted(() => {
  window.removeEventListener('resize', updateLayoutScale)
  window.removeEventListener('session-ended', endSession)
  window.removeEventListener('pageshow', checkRestoredSession)
  document.documentElement.style.removeProperty('--layout-scale')
})
</script>

<template>
  <div
    class="app-frame"
    :class="{
      'home-frame': route.name === 'home',
      'cabinet-frame': cabinet,
    }"
  >
    <SiteHeader />
    <BaseLoadError
      v-if="failedRoute"
      class="site-error"
      @retry="retryRouteLoad"
    />
    <BaseLoadError
      v-else-if="currency.status === 'error'"
      class="site-error"
      @retry="currency.loadCurrencies"
    />
    <InitialPageSkeleton
      v-if="initialNavigation && !failedRoute"
      :cabinet-page="skeletonPage"
    />
    <RouterView
      v-else-if="!route.meta.auth || auth.loggedIn"
      :key="route.meta.cabinet ? 'cabinet' : route.path"
    />
    <SiteFooter v-if="!cabinet" />
  </div>
</template>
