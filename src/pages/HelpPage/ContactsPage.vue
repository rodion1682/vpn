<script setup>
import SvgIcon from '@/components/icons/SvgIcon.vue'
import {
  DocumentIcon,
  GlobeIcon,
  MailIcon,
  PhoneIcon,
  InfoIcon,
} from '@/components/icons'
import ContactForm from './components/ContactForm.vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSiteSettings } from '@/stores/siteSettings'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'

const { t } = useI18n()
const site = useSiteSettings()

const captchaKey = computed(() => {
  const settings = site.settings
  if (settings && Object.hasOwn(settings, 'recaptcha_site_key'))
    return settings.recaptcha_site_key ?? ''

  return import.meta.env.VITE_RECAPTCHA_SITE_KEY || ''
})

const icons = {
  company: DocumentIcon,
  reg: DocumentIcon,
  address: GlobeIcon,
  email: MailIcon,
  phone: PhoneIcon,
}

const details = computed(() =>
  [
    ['company', site.settings?.company_name],
    ['reg', site.settings?.company_reg_number],
    ['address', site.settings?.company_address],
    ['email', site.supportEmail],
    ['phone', site.settings?.company_phone],
  ].filter(([, v]) => v),
)
</script>
<template>
  <main class="public-page contacts-page">
    <div class="shell">
      <header v-enter-view class="public-heading">
        <span class="eyebrow"><i></i>{{ t('site_contacts') }}</span>
        <h1>{{ t('site_contact_title') }}</h1>
        <p>{{ t('site_contact_intro') }}</p>
      </header>
      <BaseAsyncNotice
        v-if="site.status !== 'ready'"
        :state="site.status"
        @retry="site.retry"
      />
      <div v-else class="contact-grid">
        <section v-enter-view class="glass">
          <ContactForm
            :site-key="captchaKey"
            :support-email="site.supportEmail"
          />
        </section>
        <aside>
          <section v-enter-view v-if="details.length" class="glass">
            <h2>{{ t('site_company_details') }}</h2>
            <dl>
              <div v-for="[key, value] in details" :key="key">
                <dt>
                  <SvgIcon :icon="icons[key]" />{{
                    key === 'phone' ? t('payer_phone') : t('site_' + key)
                  }}
                </dt>
                <dd>
                  <a v-if="key === 'email'" :href="'mailto:' + value">{{
                    value
                  }}</a>
                  <template v-else>{{ value }}</template>
                </dd>
              </div>
            </dl>
          </section>
          <section v-enter-view class="glass">
            <h2>
              <SvgIcon :icon="InfoIcon" /> {{ t('contact_page_fastest') }}
            </h2>
            <p>
              {{ t('contact_page_payment_help') }}
            </p>
          </section>
        </aside>
      </div>
    </div>
  </main>
</template>
<style scoped>
.contacts-page {
  --page-art: url('/art/v2/contacts.webp');
}
.contact-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.76fr) minmax(0, 1fr);
  gap: 24px;
}
.contact-grid section {
  padding: clamp(20px, 2.5vw, 36px);
}
.contact-grid > section {
  background: #091127 url('/art/v2/contact-form.webp') center/100% 100%;
}
.contact-grid aside section:first-child {
  background: #091127 url('/art/v2/contact-details.webp') center/100% 100%;
}
.contact-grid h2 {
  font-size: 1.5rem;
  margin-bottom: 22px;
}
form,
aside,
dl {
  display: grid;
  gap: 20px;
  align-content: start;
}
aside {
  align-self: start;
}
dl > div {
  display: flex;
  gap: 14px;
  align-items: center;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}
dl > div:last-child {
  padding-bottom: 0;
  border: 0;
}
dl > div > svg {
  color: var(--muted);
}
.contact-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
textarea {
  display: block;
  width: 100%;
  margin-top: 8px;
  resize: vertical;
  background: var(--field-fill, #0c1525);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 12px;
  font: inherit;
}
dt {
  font-size: 0.82rem;
  color: var(--muted);
}
dd {
  overflow-wrap: anywhere;
}
@media (max-width: 760px) {
  .contact-grid,
  .contact-fields {
    grid-template-columns: 1fr;
  }
}
</style>
