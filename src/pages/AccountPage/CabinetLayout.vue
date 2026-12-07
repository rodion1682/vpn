<script setup>
import { computed, watch, onScopeDispose, onWatcherCleanup } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from '@/composables/useDisplay'
import { useCurrencyStore } from '@/stores/currency'
import { useAccountStore } from '@/stores/accountOverview'
import { lastBalance } from '@/services/balance'
import { cabinetNav, mobileNav } from './cabinetNav'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import CabinetLogout from './components/CabinetLogout.vue'
import { useSiteSettings } from '@/stores/siteSettings'
import { InfoIcon, LogoutIcon } from '@/components/icons'
import BaseLoadError from '@/components/base/BaseLoadError.vue'

const site = useSiteSettings()
const account = useAccountStore()
const currency = useCurrencyStore()
const { t } = useDisplay()
const route = useRoute()

const moreSection = computed(
  () =>
    cabinetNav.some(item => item.path === route.path) &&
    !mobileNav.some(item => item.path === route.path),
)

let requestSignal

watch(overviewRequest, refreshOverview, { immediate: true })

function overviewRequest() {
  return {
    currencyStatus: currency.status,
    currencyCode: currency.selectedCode,
    routeName: route.name,
  }
}

function refreshOverview({ currencyStatus, currencyCode, routeName }) {
  if (currencyStatus !== 'ready' || routeName === 'checkout') {
    showCachedBalance(currencyCode, currencyStatus)
    return
  }
  const controller = new AbortController()
  requestSignal = controller.signal
  onWatcherCleanup(() => controller.abort())
  return loadOverview(currencyCode, controller.signal)
}

function showCachedBalance(code, currencyStatus) {
  const status = currencyStatus === 'error' ? 'error' : 'loading'
  account.state = status
  account.balanceState = status
  account.balance = lastBalance(code)
}

function loadOverview(code, signal) {
  return Promise.all([
    account.loadCartCount(code, signal),
    account.load(code, signal),
    account.loadBalance(code, signal),
  ])
}

function retry() {
  if (currency.status === 'error') return currency.loadCurrencies()
  if (currency.status !== 'ready') return
  if (account.state === 'error')
    account.load(currency.selectedCode, requestSignal)
  if (account.balanceState === 'error')
    account.loadBalance(currency.selectedCode, requestSignal)
}

onScopeDispose(() => account.$reset())
</script>
<template>
  <div class="cabinet-layout">
    <div class="cabinet-shell">
      <aside class="glass cabinet-side">
        <nav :aria-label="t('common_account')">
          <RouterLink v-for="item in cabinetNav" :key="item.key" :to="item.path"
            ><SvgIcon :icon="item.icon" />{{ t('account_' + item.key)
            }}<small
              v-if="item.key === 'cart' && account.displayedCartCount"
              class="nav-count"
              >{{ account.displayedCartCount }}</small
            ></RouterLink
          >
        </nav>
        <div class="side-foot">
          <RouterLink to="/contacts" class="side-support">
            <SvgIcon :icon="InfoIcon" />
            <span
              >{{ t('common_support')
              }}<small v-if="site.supportEmail">{{
                site.supportEmail
              }}</small></span
            >
          </RouterLink>
          <CabinetLogout variant="text"
            ><SvgIcon :icon="LogoutIcon" />{{
              t('common_sign_out')
            }}</CabinetLogout
          >
        </div>
      </aside>
      <main class="cabinet-main">
        <BaseLoadError
          v-if="account.state === 'error' || account.balanceState === 'error'"
          @retry="retry"
        />
        <RouterView v-slot="{ Component, route: sectionRoute }">
          <component :is="Component" :key="sectionRoute.path" />
        </RouterView>
      </main>
    </div>
    <nav class="glass cabinet-tabs" :aria-label="t('common_account')">
      <RouterLink
        v-for="item in mobileNav"
        :key="item.key"
        :to="item.path"
        v-bind="
          item.key === 'more' && moreSection
            ? { 'aria-current': 'location' }
            : {}
        "
        :class="{ 'section-current': item.key === 'more' && moreSection }"
      >
        <SvgIcon :icon="item.icon" />
        <span>{{
          item.key === 'topups' ? t('common_balance') : t('account_' + item.key)
        }}</span>
      </RouterLink>
    </nav>
  </div>
</template>
