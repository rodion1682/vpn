<script setup>
import { useSiteSettings } from '@/stores/content/siteSettings'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { InfoIcon } from '@/components/icons'

const site = useSiteSettings()
</script>
<template>
  <aside class="payment-help">
    <span class="help-icon"><SvgIcon :icon="InfoIcon" /></span>
    <div>
      <h2>{{ $t('paymentHelp.heading') }}</h2>
      <i18n-t
        :keypath="
          site.supportEmail
            ? 'paymentHelp.withEmail'
            : 'paymentHelp.withContact'
        "
        tag="p"
      >
        <template #contact>
          <RouterLink to="/contacts">{{
            $t('paymentHelp.contact')
          }}</RouterLink>
        </template>
        <template #email>
          <a :href="'mailto:' + site.supportEmail">{{ site.supportEmail }}</a>
        </template>
      </i18n-t>
    </div>
  </aside>
</template>
<style scoped>
.payment-help {
  display: flex;
  gap: 14px;
  padding: 16px 18px;
  background: #26375a70;
  border: 1px solid var(--line);
  border-radius: 16px;
}
.help-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #ffffff10;
  color: #c8d8ff;
}
.payment-help h2 {
  margin: 0 0 4px;
  font-size: 0.9375rem;
  letter-spacing: normal;
  line-height: 1.5;
}
.payment-help p {
  color: #c5d2ec;
  font-size: 0.875rem;
  line-height: 1.55;
}
.payment-help a {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
