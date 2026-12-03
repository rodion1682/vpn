<script setup>
import { useSiteSettings } from '@/stores/content/siteSettings'

const site = useSiteSettings()
</script>
<template>
  <p class="payment-help">
    Если возникла проблема с оплатой,
    <RouterLink to="/contacts">свяжитесь с поддержкой</RouterLink
    ><template v-if="site.supportEmail">
      или напишите на
      <a :href="'mailto:' + site.supportEmail">{{
        site.supportEmail
      }}</a></template
    >.
  </p>
</template>
<style scoped>
.payment-help {
  padding: 14px 16px;
  background: #132246;
  border-radius: 14px;
}
</style>
