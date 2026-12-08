<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { trafficLabel } from '@/utils/subscriptionCatalog'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  InfoIcon,
  MailIcon,
  ChevronDownIcon,
  UserIcon,
  LogoutIcon,
} from '@/components/icons'
import CabinetLogout from './components/CabinetLogout.vue'
import HeaderPreferences from '@/components/layout/HeaderPreferences.vue'
import { cabinetNav } from './cabinetNav'
import { useAccountStore } from '@/stores/accountOverview'
import { useAuth } from '@/stores/auth'

const { t, locale } = useI18n()
const account = useAccountStore()
const auth = useAuth()

const user = computed(() => account.user || auth.user)
const name = computed(
  () =>
    [user.value?.first_name, user.value?.last_name].filter(Boolean).join(' ') ||
    user.value?.name,
)

const sections = [
  'subscription',
  'countries',
  'devices',
  'traffic',
  'cart',
  'referrals',
  'profile',
].map(key => cabinetNav.find(item => item.key === key))
const publicLinks = computed(() => [
  { path: '/faq', label: t('footer_copy_faq_link'), icon: InfoIcon },
  { path: '/how-it-works', label: t('site_guide'), icon: InfoIcon },
  { path: '/contacts', label: t('site_contact'), icon: MailIcon },
])

const details = computed(() => {
  const sub = account.subscription
  return {
    subscription: sub
      ? [
          sub.tier,
          sub.expires_at &&
            t('top_up_to') +
              ' ' +
              new Date(sub.expires_at).toLocaleDateString(locale.value, {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }),
        ]
          .filter(Boolean)
          .join(' · ')
      : '',
    countries:
      sub?.locations &&
      t(
        'site_country_count',
        new Set(sub.locations.map(row => row.country_code)).size,
      ),
    traffic:
      sub?.traffic?.remaining_bytes != null
        ? t('account_available') +
          ' ' +
          trafficLabel(sub.traffic.remaining_bytes / 1024 ** 3)
        : '',

    devices:
      sub?.devices_count != null && sub.device_limit != null
        ? t('common_count_of', {
            current: sub.devices_count,
            total: sub.device_limit,
          })
        : '',
    cart: account.displayedCartCount
      ? t('account_cart_positions', account.displayedCartCount)
      : '',
    profile: t('more_menu_profile_hint'),
  }
})
</script>
<template>
  <header v-enter-view class="cabinet-title">
    <h1>{{ t('account_more') }}</h1>
  </header>
  <RouterLink
    v-enter-view
    v-if="user"
    to="/account/profile"
    class="glass more-user"
  >
    <span class="avatar"
      ><template v-if="name">{{ name.slice(0, 1) }}</template
      ><SvgIcon v-else :icon="UserIcon"
    /></span>
    <div>
      <strong>{{ name || t('account_profile') }}</strong>
      <small v-if="user.email">{{ user.email }}</small>
    </div>
  </RouterLink>
  <div
    v-else-if="account.state === 'loading'"
    class="glass more-user"
    role="status"
  >
    <span class="sr-only">{{ t('common_loading') }}</span>
    <CabinetSkeleton layout="rows" :count="1" class="more-user-skeleton" />
  </div>
  <nav
    v-enter-view
    class="glass cabinet-more-list account-sections"
    :aria-label="t('more_menu_sections')"
  >
    <RouterLink v-for="item in sections" :key="item.key" :to="item.path">
      <span class="more-icon"><SvgIcon :icon="item.icon" /></span>
      <span class="more-label"
        >{{ t('account_' + item.key)
        }}<small v-if="details[item.key]">{{ details[item.key] }}</small></span
      >
      <SvgIcon class="more-arrow" :icon="ChevronDownIcon" />
    </RouterLink>
  </nav>
  <nav
    v-enter-view
    class="glass cabinet-more-list website-links"
    :aria-label="t('more_menu_website')"
  >
    <h2>{{ t('more_menu_website') }}</h2>
    <RouterLink v-for="item in publicLinks" :key="item.path" :to="item.path"
      ><span class="more-icon"><SvgIcon :icon="item.icon" /></span
      >{{ item.label }}<SvgIcon class="more-arrow" :icon="ChevronDownIcon"
    /></RouterLink>
    <HeaderPreferences class="more-prefs" />
  </nav>
  <CabinetLogout class="more-logout" tone="danger" wide
    ><SvgIcon :icon="LogoutIcon" />{{ t('common_sign_out') }}</CabinetLogout
  >
</template>
<style scoped>
.more-user-skeleton {
  width: 100%;
}
.more-user,
.cabinet-more-list {
  margin-bottom: 16px;
}
.more-user {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: linear-gradient(125deg, #17437699, #0a1435);
}
.avatar {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  flex: none;
  border-radius: 50%;
  font-weight: 700;
  font-size: 1.35rem;
  background: linear-gradient(135deg, #4589ff, #1bbec1);
}
.more-user div,
.more-label {
  min-width: 0;
  overflow-wrap: anywhere;
}
small {
  display: block;
  font-size: 0.78rem;
  color: var(--muted);
  font-weight: 400;
}
.cabinet-more-list {
  gap: 0;
  padding: 4px 18px;
}
.cabinet-more-list a {
  padding: 11px 0;
  gap: 14px;
  min-height: 66px;
  border-radius: 0;
  font-size: 0.94rem;
  font-weight: 600;
}
.cabinet-more-list a + a {
  min-height: 67px;
  border-top: 1px solid var(--line);
}
.cabinet-more-list .more-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  background: #ffffff0b;
}
.cabinet-more-list .more-arrow {
  width: 18px;
  height: 18px;
  margin-inline-start: auto;
  color: var(--muted);
  transform: rotate(-90deg);
}
.more-label small::first-letter {
  text-transform: uppercase;
}
.cabinet-more-list h2 {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin: 12px 0 4px;
}
.more-prefs:has(.base-select) {
  padding: 10px 0;
}
@media (max-width: 820px) {
  .more-user {
    background: #091029 url('/art/v2/more-profile.webp') center/100% 100%;
  }
  .account-sections {
    background: #070c1e url('/art/v2/more-sections.webp') center/100% 100%;
  }
  .website-links {
    background: #070c1e url('/art/v2/more-links.webp') center/100% 100%;
  }
}
</style>
