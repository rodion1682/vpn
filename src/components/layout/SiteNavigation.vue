<script setup>
import { useI18n } from 'vue-i18n'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { ShoppingBagIcon } from '@/components/icons'
const { t } = useI18n()
</script>
<template>
  <nav>
    <RouterLink to="/faq">{{ $t('footerCopy.faqLink') }}</RouterLink>
    <RouterLink to="/how-it-works">{{ t('v2.guide') }}</RouterLink>
    <RouterLink to="/contacts">{{ t('v2.contact') }}</RouterLink>
    <RouterLink to="/account/buy" class="buy-link"
      ><span
        ><SvgIcon :icon="ShoppingBagIcon" />{{ t('v2.buy') }}</span
      ></RouterLink
    >
    <slot />
  </nav>
</template>
<style scoped>
.buy-link span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.buy-link svg {
  width: 14px;
  height: 14px;
}
.buy-link {
  color: #85ece3;
  font-weight: 650;
}
</style>
