<script setup>
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/base/BaseButton.vue'
import { useSiteSettings } from '@/stores/siteSettings'

const { t } = useI18n()
const site = useSiteSettings()
</script>
<template>
  <section v-enter-view class="glass contact-banner">
    <img
      src="/art/v2/contact.webp"
      width="170"
      height="170"
      loading="lazy"
      alt=""
    />
    <div>
      <h2>{{ t('site_questions') }}</h2>
      <p class="desktop-hint">{{ t('site_contact_hint') }}</p>
      <p class="mobile-hint">{{ t('site_contact_short') }}</p>
    </div>
    <div class="contact-action">
      <BaseButton to="/contacts" variant="primary"
        >{{ t('site_contact') }} →</BaseButton
      >
      <a v-if="site.supportEmail" :href="'mailto:' + site.supportEmail">{{
        site.supportEmail
      }}</a>
    </div>
  </section>
</template>
<style scoped>
.contact-banner {
  --desktop-fill: url('/art/v2/contact-surface.webp');
  display: flex;
  align-items: center;
  gap: clamp(16px, 2.2vw, 40px);
  padding: 4px clamp(22px, 2vw, 38px);
  background: #091128 url('/art/v2/contact-surface.webp') center/100% 100%;
}
h2 {
  font-size: clamp(1.7rem, 2.7vw, 2.8rem);
  margin-bottom: 8px;
}
.contact-banner img {
  width: clamp(88px, 9vw, 170px);
}
.contact-action {
  margin-inline-start: auto;
  display: grid;
  justify-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.contact-action a[href^='mailto'] {
  font-size: 0.85rem;
}
.mobile-hint {
  display: none;
}
@media (max-width: 760px) {
  .desktop-hint {
    display: none;
  }
  .mobile-hint {
    display: block;
  }
  .contact-banner {
    display: grid;
    position: relative;
    padding: 26px 20px;
    gap: 20px;
  }
  .contact-banner img {
    position: absolute;
    inset: 8px 8px auto auto;
    width: 90px;
  }
  .contact-banner h2 {
    max-width: 65%;
  }
  .contact-banner p {
    max-width: 80%;
  }
  .contact-action {
    margin: 0;
    justify-items: stretch;
    text-align: center;
  }
}
</style>
