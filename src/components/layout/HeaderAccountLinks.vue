<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCurrencyStore } from '@/stores/currency'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CartIcon, UserIcon } from '@/components/icons'
import BaseButton from '@/components/base/BaseButton.vue'
import { useAuth } from '@/stores/auth'
import { useAccountStore } from '@/stores/accountOverview'
import { useDisplay } from '@/composables/useDisplay'

const auth = useAuth()
const account = useAccountStore()
const currency = useCurrencyStore()
const route = useRoute()
const { t, money } = useDisplay()

const displayName = computed(() => {
  const user = account.user || auth.user
  return user?.first_name || user?.name?.split(' ')[0] || ''
})
const publicUser = computed(() => {
  const accountUser = account.state === 'ready' ? account.user : null
  return auth.user || accountUser
})

const publicInitial = computed(() => {
  const user = publicUser.value
  return (user?.first_name || user?.name || '').slice(0, 1)
})

const headerBalance = computed(() => {
  if (!auth.loggedIn) return null
  const code = currency.selectedCode
  if (route.meta.cabinet) return account.balanceForHeader(code)

  const ownsBalance =
    account.state === 'ready' &&
    account.user?.id != null &&
    publicUser.value?.id === account.user.id
  if (!ownsBalance) return null

  const hasLoadedBalance =
    account.balanceState === 'ready' &&
    currency.status === 'ready' &&
    account.balanceCurrency === code &&
    account.balance?.currency === code
  return hasLoadedBalance
    ? { balance: account.balance, label: 'balance' }
    : null
})

const cartLabel = computed(() => {
  const count = account.displayedCartCount
  const label = t('account_cart')
  return count ? label + ' · ' + t('account_cart_positions', count) : label
})
</script>

<template>
  <div class="account-links">
    <div
      v-if="headerBalance"
      class="header-balance"
      :class="{ 'public-balance': !route.meta.cabinet }"
    >
      <RouterLink to="/account/top-ups" class="balance-amount">
        <small>{{ t(headerBalance.label) }}</small>
        <b>{{ money(headerBalance.balance) }}</b>
      </RouterLink>
      <RouterLink
        to="/account/top-ups?fund=1"
        class="balance-plus"
        :aria-label="t('account_add_funds')"
        >+</RouterLink
      >
    </div>
    <template v-if="$route.meta.cabinet && auth.loggedIn">
      <RouterLink class="header-cart" to="/checkout" :aria-label="cartLabel">
        <SvgIcon :icon="CartIcon" />
        <small
          v-if="account.displayedCartCount"
          class="nav-count"
          aria-hidden="true"
          >{{ account.displayedCartCount }}</small
        >
      </RouterLink>
      <RouterLink
        class="header-profile"
        to="/account/profile"
        :aria-label="
          [displayName, t('account_profile')].filter(Boolean).join(' · ')
        "
        ><span
          aria-hidden="true"
          class="avatar"
          :data-initial="displayName.slice(0, 1)"
          ><SvgIcon v-if="!displayName" :icon="UserIcon" /></span
        >{{ displayName || t('account_profile') }}</RouterLink
      >
    </template>
    <BaseButton
      v-else-if="auth.loggedIn"
      variant="plain"
      class="account-action register public-cabinet"
      to="/account"
    >
      <span
        v-if="publicInitial"
        class="avatar"
        aria-hidden="true"
        :data-initial="publicInitial"
      ></span>
      {{ t('common_account') }}
    </BaseButton>
    <template v-else>
      <BaseButton variant="plain" class="account-action" to="/login">
        {{ t('common_sign_in') }}
      </BaseButton>
      <BaseButton
        variant="plain"
        class="account-action register"
        to="/register"
      >
        {{ t('common_register') }}
      </BaseButton>
    </template>
  </div>
</template>

<style scoped>
.header-balance {
  display: grid;
  line-height: 1.15;
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #ffffff0b;
}
.header-balance small {
  font-size: 0.68rem;
}
.account-links {
  display: flex;
  align-items: center;
  gap: inherit;
}
.account-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding-inline: 18px;
  background: transparent;
  border-radius: 14px;
  color: #fff;
  font-size: 0.875rem;
  font-weight: 600;
  white-space: nowrap;
}
.account-action:hover {
  background-color: rgb(255 255 255 / 8%);
  color: #fff;
}
.public-cabinet:has(.avatar) {
  padding-inline: 8px 18px;
  gap: 10px;
}
.public-cabinet .avatar {
  width: 32px;
  height: 32px;
  background: #ffffff38;
}
@media (max-width: 1023px) {
  .menu-account .public-balance {
    display: none;
  }
}
.register {
  min-height: 46px;
  padding-inline: 20px;
  background: var(--brand-blue);
  box-shadow: var(--brand-highlight);
}
.register:hover {
  background: linear-gradient(135deg, #3974f2, #1d46ce);
}
.header-balance {
  position: relative;
  padding-right: 48px;
}
.balance-plus {
  position: absolute;
  inset-inline-end: 4px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  font-size: 1.35rem;
  background: var(--brand-blue);
  border-radius: 10px;
}
.header-cart,
.header-profile,
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.header-cart {
  width: 44px;
  height: 44px;
  border: 1px solid var(--line);
  background: #ffffff0b;
  border-radius: 14px;
}
.header-profile {
  gap: 8px;
  padding-inline-end: 12px;
  font-size: 0.9rem;
  font-weight: 600;
}
.avatar[data-initial]:not([data-initial=''])::before {
  content: attr(data-initial);
}
.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b80fa, #20c9c6);
  color: #fff;
}
@media (max-width: 820px) {
  .header-profile {
    display: none;
  }
  .account-links .header-balance {
    padding: 3px 44px 3px 12px;
    min-height: 40px;
    align-content: center;
    font-size: 0.875rem;
    background: linear-gradient(115deg, #162e4f, #15294cba);
    box-shadow: inset 0 1px #ffffff18;
  }
  .header-balance .balance-plus {
    min-width: 32px;
    height: 32px;
  }
  .header-balance small {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .header-cart {
    width: 40px;
    height: 40px;
    background: linear-gradient(120deg, #182f4b, #0d1a31ce);
  }
}
.header-cart {
  position: relative;
}
.header-cart .nav-count {
  position: absolute;
  right: -5px;
  top: -6px;
}
.balance-amount {
  display: grid;
  align-content: center;
  min-height: 32px;
}
.header-balance {
  padding-left: 14px;
}
.balance-plus {
  color: white;
  min-width: 34px;
  height: 34px;
}
</style>
