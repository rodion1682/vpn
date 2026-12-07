<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { setDisclosure } from '@/directives/disclosure'
import { CloseIcon, MenuIcon } from '@/components/icons/index.js'
import HeaderAccountLinks from './HeaderAccountLinks.vue'
import HeaderPreferences from './HeaderPreferences.vue'
import SiteLogo from './SiteLogo.vue'
import SiteNavigation from './SiteNavigation.vue'
import { useAuth } from '@/stores/auth'
import { useSiteSettings } from '@/stores/siteSettings'

import { useSocialLinksStore } from '@/stores/socialLinks'
import { useAccountStore } from '@/stores/accountOverview'
import { useCurrencyStore } from '@/stores/currency'
import { useDisplay } from '@/composables/useDisplay'

const route = useRoute()
const auth = useAuth()
const account = useAccountStore()
const currency = useCurrencyStore()
const { t, money } = useDisplay()
const menu = ref(null)
const site = useSiteSettings()
const socialLinks = useSocialLinksStore()
const cabinetFunds = computed(
  () => account.balanceForHeader(currency.selectedCode)?.balance,
)

socialLinks.load()

function closeMenu() {
  setDisclosure(menu.value, false)
}

function closeFromOutside(event) {
  if (!menu.value?.contains(event.target)) closeMenu()
}

function closeFromKeyboard() {
  if (!menu.value?.open) return
  closeMenu()
  menu.value.querySelector('summary')?.focus()
}

watch(() => route.fullPath, closeMenu)

onMounted(() => document.addEventListener('pointerdown', closeFromOutside))
onUnmounted(() => document.removeEventListener('pointerdown', closeFromOutside))
</script>

<template>
  <header
    :class="{ 'cabinet-header': route.meta.cabinet }"
    class="site-header shell glass"
  >
    <SiteLogo :cabinet="!!route.meta.cabinet" />
    <SiteNavigation
      class="main-nav"
      :aria-label="t('common_main_navigation')"
    />
    <div class="header-actions">
      <HeaderPreferences class="desktop-prefs" />
      <HeaderAccountLinks class="desktop-account" />
      <RouterLink
        class="mobile-account"
        :to="
          auth.loggedIn
            ? route.meta.cabinet
              ? '/account/top-ups'
              : '/account'
            : '/login'
        "
      >
        {{
          auth.loggedIn
            ? route.meta.cabinet && cabinetFunds
              ? money(cabinetFunds)
              : t('common_account')
            : t('common_sign_in')
        }}
      </RouterLink>
      <details
        v-disclosure
        ref="menu"
        class="mobile-menu"
        @keydown.esc="closeFromKeyboard"
      >
        <summary :aria-label="t('common_menu')">
          <SvgIcon class="menu-open-icon" :icon="MenuIcon" /><SvgIcon
            class="menu-close-icon"
            :icon="CloseIcon"
          />
        </summary>
        <div class="mobile-flyout">
          <SiteNavigation
            class="glass mobile-links"
            :aria-label="t('common_main_navigation')"
            @click="
              event => {
                if (event.target.closest('a')) closeMenu()
              }
            "
          >
            <HeaderPreferences class="menu-prefs" />
            <HeaderAccountLinks class="menu-account" />
          </SiteNavigation>
          <div
            v-if="site.supportEmail || socialLinks.links.length"
            class="menu-contact"
          >
            <div v-if="socialLinks.links.length" class="menu-socials">
              <a
                v-for="link in socialLinks.links"
                :key="link.href"
                :href="link.href"
                :aria-label="link.name"
              >
                <img
                  v-if="link.icon"
                  :src="link.icon"
                  alt=""
                  width="20"
                  height="20"
                />
                <template v-else>{{ link.name }}</template>
              </a>
            </div>
            <a v-if="site.supportEmail" :href="'mailto:' + site.supportEmail">{{
              site.supportEmail
            }}</a>
          </div>
        </div>
      </details>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: absolute;
  z-index: 4;
  inset-inline: 0;
  top: var(--header-inset);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px clamp(16px, 1.5vw, 28px);
  min-height: var(--header-height);
  padding: 6px 9px 6px 20px;
  background: #102446 url(/art/header-glass-desktop.jpg) center / 100% 100%
    no-repeat;
  border-color: rgb(255 255 255 / 15%);
  box-shadow: var(--glass-shadow);
  border-radius: 22px;
  background-image: url('/art/v2/header.webp');
}
.main-nav,
.header-actions {
  display: flex;
  align-items: center;
}
.main-nav {
  gap: 26px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #aab6d3;
}
.main-nav :deep(a:hover),
.main-nav :deep([aria-current='location']) {
  color: #f2f5ff;
}
.header-actions {
  gap: clamp(8px, calc(calc(5 * var(--layout-vw)) - 42px), 29px);
  margin-inline-start: auto;
}
.mobile-menu {
  display: none;
  position: relative;
}
.mobile-account {
  display: none;
}
.menu-prefs {
  padding: 10px 12px;
}
.mobile-menu summary {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  list-style: none;
  border-radius: 50%;
  font-size: 1.3rem;
  line-height: 1;
}
@media (hover: hover) {
  .mobile-menu summary:hover {
    background: #263a59;
    color: #e5eeff;
  }
}
.mobile-menu summary:active {
  background: #192e4e;
  box-shadow: inset 0 0 0 1px #809fd0;
}
.mobile-menu summary::-webkit-details-marker {
  display: none;
}
.mobile-links {
  position: absolute;
  right: 0;
  top: calc(100% + 10px);
  display: grid;
  min-width: 10rem;
  padding: 7px;
}
.mobile-links > :deep(a) {
  padding: 0.8rem;
}
.mobile-menu:not([open]) .mobile-links {
  display: none;
}
.menu-account {
  display: grid;
  gap: 4px;
}
@media (max-width: 1023px) {
  .desktop-account,
  .desktop-prefs,
  .main-nav {
    display: none;
  }
  .mobile-menu {
    display: block;
    position: static;
  }
  .mobile-account {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-size: 0.9rem;
    font-weight: 650;
    padding-inline: 8px;
  }
  .mobile-links {
    left: 0;
    right: 0;
    top: calc(100% + 10px);
    padding: 12px 20px 20px;
    background: #090f25fa;
    border-radius: 20px;
    box-shadow: 0 12px 40px #020617aa;
  }
  .mobile-links > :deep(a) {
    border-bottom: 1px solid var(--line);
    padding: 18px 4px;
    font-weight: 600;
    font-size: 1.15rem;
  }
  .menu-account {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  .mobile-menu .mobile-links {
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 760px) {
  .site-header {
    width: calc(100% - 24px);
    border-radius: 18px;
    background-image: url(/art/header-glass-mobile.jpg);
    padding: 6px 6px 6px 14px;
    gap: 4px 0.5rem;
  }
}
.mobile-menu:not([open]) .menu-close-icon,
.mobile-menu[open] .menu-open-icon {
  display: none;
}
@media (forced-colors: active) {
  .site-header {
    background: Canvas;
    border-color: CanvasText;
    box-shadow: none;
  }
}
@media (max-width: 820px) {
  .site-header.cabinet-header {
    background: transparent;
    border: 0;
    box-shadow: none;
    width: calc(100% - 32px);
    padding: 0;
    top: 6px;
    min-height: 54px;
  }
  .cabinet-header .mobile-account,
  .cabinet-header .mobile-menu {
    display: none;
  }
  .cabinet-header .desktop-account {
    display: flex;
    gap: 8px;
  }
}
@media (max-width: 1023px) {
  .mobile-flyout {
    position: absolute;
    left: 0;
    right: 0;
    top: calc(100% + 12px);
    max-height: calc(
      calc(100 * var(--layout-dvh)) - var(--header-inset) -
        var(--header-height) - 24px
    );
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .mobile-menu .mobile-links {
    position: static;
    width: 100%;
    min-width: 0;
  }
  .mobile-links > :deep(a) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .mobile-links > :deep(a)::after {
    content: '›';
    font-size: 1.35rem;
    color: #96abc8;
  }
  .mobile-links .menu-account {
    padding-top: 12px;
    gap: 8px;
  }
  .mobile-links .menu-account :deep(.account-action) {
    flex: 1;
    min-height: 48px;
    border: 1px solid var(--line);
  }
  .menu-contact {
    display: grid;
    gap: 10px;
    padding: 24px 16px;
    margin-top: clamp(16px, calc(12 * var(--layout-vh)), 110px);
    font-size: 0.9rem;
    color: #b5cdff;
    overflow-wrap: anywhere;
  }
  .menu-socials {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .menu-socials a {
    display: grid;
    place-items: center;
    min-width: 40px;
    min-height: 40px;
    padding: 6px;
    border: 1px solid var(--line);
    border-radius: 11px;
    background: #10182b;
  }
  :global(.app-frame:has(.mobile-menu[open])) {
    height: calc(100 * var(--layout-dvh));
    overflow: hidden;
    background:
      linear-gradient(#050917aa, #050917e8 65%, #050917 83%),
      url('/art/v2/hero-mobile.webp') center top / 100% auto no-repeat,
      #050917;
  }
  :global(.app-frame:has(.mobile-menu[open]) > :not(.site-header)) {
    visibility: hidden;
  }
}
</style>
