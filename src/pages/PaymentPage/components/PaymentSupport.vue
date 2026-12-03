<script setup>
import { useSiteSettings } from '@/stores/content/siteSettings'

const site = useSiteSettings()
</script>
<template>
  <i18n-t
    :keypath="
      site.supportEmail ? 'paymentHelp.withEmail' : 'paymentHelp.withContact'
    "
    tag="p"
    class="payment-help"
  >
    <template #contact
      ><RouterLink to="/contacts">{{
        $t('paymentHelp.contact')
      }}</RouterLink></template
    >
    <template #email
      ><a :href="'mailto:' + site.supportEmail">{{
        site.supportEmail
      }}</a></template
    >
  </i18n-t>
</template>
<style scoped>
.payment-help {
  padding: 14px 16px;
  background: #132246;
  border-radius: 14px;
}
</style>
