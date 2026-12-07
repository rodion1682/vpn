<script setup>
import { usePagesStore } from '@/stores/pages'
import { useSocialLinksStore } from '@/stores/socialLinks'
import { assetUrl } from '@/utils/webUrl'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSiteSettings } from '@/stores/siteSettings'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseLoadError from '@/components/base/BaseLoadError.vue'
import SiteLogo from './SiteLogo.vue'

const { t } = useI18n()
const site = useSiteSettings()
const route = useRoute()

const compact = computed(() =>
  [
    'login',
    'register',
    'verify-email',
    'reset-password',
    'forgot-password',
    'fail-payment',
    'success-payment',
    'pending-payment',
  ].includes(route.name),
)

const pages = usePagesStore()
const socialLinks = useSocialLinksStore()

socialLinks.load()
pages.load()

const legalLinks = computed(() => pages.links)
const details = computed(() =>
  [
    ['company', site.settings?.company_name],
    ['reg', site.settings?.company_reg_number],
    ['address', site.settings?.company_address],
    ['phone', site.settings?.company_phone],
  ].filter(([, v]) => v),
)
const methods = computed(() =>
  (site.settings?.payment_methods || []).filter(row => row.available !== false),
)
const footerImages = computed(() =>
  (site.settings?.footer_images || [])
    .map(image => ({ url: assetUrl(image.url), height: image.height }))
    .filter(image => image.url),
)
const copyright = computed(() => site.settings?.copyright?.trim())
const year = computed(
  () => site.settings?.copyright_year || new Date().getFullYear(),
)
</script>
<template>
  <footer
    id="footer"
    tabindex="-1"
    class="site-footer"
    :class="{ compact }"
    :aria-label="t('common_footer_navigation')"
  >
    <div class="shell">
      <div v-enter-view v-if="!compact" class="footer-columns">
        <div class="footer-brand">
          <SiteLogo />
          <p>
            {{ t('footer_copy_description') }}
            <span class="desktop-brand-copy">
              {{ t('footer_copy_clients') }}</span
            >
          </p>
          <div class="social-links">
            <a
              v-for="link in socialLinks.links"
              :key="link.href"
              :href="link.href"
              :aria-label="link.name"
              ><img
                v-if="link.icon"
                :src="link.icon"
                alt=""
                width="24"
                height="24"
              /><template v-else>{{ link.name }}</template></a
            >
          </div>
        </div>
        <nav :aria-label="t('site_nav')">
          <h2>{{ t('site_nav') }}</h2>
          <RouterLink to="/">{{ t('common_home') }}</RouterLink>
          <RouterLink to="/faq">{{ t('footer_copy_faq_link') }}</RouterLink>
          <RouterLink to="/how-it-works">{{ t('site_guide') }}</RouterLink>
          <RouterLink to="/contacts">{{ t('site_contact') }}</RouterLink>
          <RouterLink to="/account/buy">{{ t('site_buy') }}</RouterLink>
        </nav>
        <nav v-if="legalLinks.length" :aria-label="t('site_documents')">
          <h2>{{ t('site_documents') }}</h2>
          <a v-for="link in legalLinks" :key="link.href" :href="link.href">{{
            link.titleKey ? t(link.titleKey) : link.title
          }}</a>
        </nav>
        <section
          v-if="
            details.length || site.supportEmail || site.settings?.requisites
          "
        >
          <h2>{{ t('site_company') }}</h2>
          <dl>
            <div v-for="[key, value] in details" :key="key">
              <dt>
                {{ key === 'phone' ? t('payer_phone') : t('site_' + key) }}
              </dt>
              <dd>{{ value }}</dd>
            </div>
            <div v-if="site.supportEmail">
              <dt>{{ t('common_email') }}</dt>
              <dd>
                <a :href="'mailto:' + site.supportEmail">{{
                  site.supportEmail
                }}</a>
              </dd>
            </div>
          </dl>
          <p v-if="!details.length">{{ site.settings?.requisites }}</p>
        </section>
      </div>
      <template v-if="!compact">
        <BaseAsyncValue v-if="site.status === 'loading'" state="loading" />
        <BaseLoadError
          v-if="site.status === 'error'"
          :message="t('common_company_details_unavailable')"
          @retry="site.retry"
        />
        <div
          v-if="footerImages.length || methods.length"
          class="footer-payment"
        >
          <span>{{ t('site_payments') }}</span>
          <template v-if="footerImages.length">
            <img
              v-for="(image, index) in footerImages"
              :key="index"
              class="footer-payment-image"
              :src="image.url"
              :height="image.height || undefined"
              alt=""
            />
          </template>
          <template v-else>
            <b v-for="m in methods" :key="m.code"
              ><img
                v-if="assetUrl(m.image_url || m.icon_url || m.icon)"
                :src="assetUrl(m.image_url || m.icon_url || m.icon)"
                :alt="m.title"
                height="20"
              /><template v-else>{{ m.title }}</template></b
            >
          </template>
          <p>
            {{ t('footer_copy_payment_info') }}
          </p>
        </div>
      </template>
      <div class="footer-bottom">
        <p v-if="!compact" class="footer-note">
          {{ t('footer_copy_requirements') }}
        </p>
        <div class="footer-credit">
          <span v-if="copyright">{{ copyright }}</span>
          <span v-else>
            © {{ year }} TunnelVPN<template v-if="!compact"
              >. {{ t('site_copyright') }}</template
            >
          </span>
          <RouterLink v-if="compact" to="/contacts">{{
            t('site_contact')
          }}</RouterLink><a
            v-for="link in compact ? legalLinks : []"
            :key="link.href"
            :href="link.href"
            >{{ link.titleKey ? t(link.titleKey) : link.title }}</a
          >
        </div>
      </div>
    </div>
  </footer>
</template>
<style scoped>
.social-links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
}
.footer-payment b img {
  max-width: 76px;
  height: 20px;
  object-fit: contain;
}
.footer-payment-image {
  max-width: 100%;
  object-fit: contain;
}
.footer-note {
  margin: 12px 0;
  font-size: 0.8rem;
}
.site-footer {
  color: #c4cce1;
  background: #040816;
  border-top: 1px solid #ffffff13;
  font-size: 0.88rem;
}
.footer-columns {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: clamp(22px, 3vw, 54px);
  padding: clamp(34px, 4vw, 64px) 0 40px;
}
.footer-columns > div,
.footer-columns > nav,
.footer-columns > section {
  min-width: 0;
  flex: 1;
}
.footer-brand {
  max-width: 320px;
}
.footer-brand + nav:last-child {
  flex: 0 1 auto;
  margin-inline-start: auto;
}
.footer-columns h2 {
  color: #96a8c9;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 16px;
}
.footer-columns nav {
  display: grid;
  justify-items: start;
  gap: 8px;
}
.footer-columns nav h2 {
  margin-bottom: 6px;
}
.footer-brand p {
  margin-top: 16px;
}
.footer-columns dl {
  display: grid;
  gap: 10px;
}
.footer-columns dt {
  font-size: 0.77rem;
  color: var(--muted);
}
.footer-columns dd {
  overflow-wrap: anywhere;
}
.footer-bottom,
.footer-payment {
  border-top: 1px solid #ffffff18;
  padding-block: 22px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.footer-payment b {
  background: #e8edf7;
  color: #091329;
  padding: 5px 9px;
  border-radius: 6px;
}
.footer-payment p {
  margin-inline-start: auto;
  max-width: 550px;
}
.footer-bottom {
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: nowrap;
  gap: 24px;
  padding-block: 36px;
}
.footer-note {
  margin: 0;
  color: var(--muted);
}
.footer-credit {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  flex: none;
  font-size: 0.8rem;
  color: var(--muted);
}
.compact {
  border: 0;
}
.compact .footer-bottom {
  border: 0;
  padding-block: 22px;
  justify-content: center;
}
.compact .footer-credit {
  justify-content: center;
  border: 0;
}
@media (max-width: 760px) {
  .desktop-brand-copy {
    display: none;
  }
  .footer-bottom {
    flex-direction: column;
    padding-block: 28px;
  }
  .compact .footer-bottom {
    align-items: center;
  }
  .footer-columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 30px;
  }
  .footer-brand,
  .footer-columns section {
    grid-column: 1/-1;
  }
  .footer-brand + nav:last-child {
    grid-column: 1 / -1;
    justify-self: end;
  }
  .footer-payment p {
    margin: 0;
    width: 100%;
  }
}
</style>
