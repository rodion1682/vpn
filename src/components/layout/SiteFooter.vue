<script setup>
import { usePagesStore } from '@/stores/content/pages'
import { useSocialLinksStore } from '@/stores/content/socials'
import { webUrl } from '@/api/publicContent'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSiteSettings } from '@/stores/content/siteSettings'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseLoadError from '@/components/base/BaseLoadError.vue'
import SiteLogo from './SiteLogo.vue'
const { t } = useI18n(),
  site = useSiteSettings(),
  route = useRoute()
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
    :aria-label="t('footerNavigation')"
  >
    <div class="shell">
      <div v-enter-view v-if="!compact" class="footer-columns">
        <div class="footer-brand">
          <SiteLogo />
          <p>
            VPN, собранный под вас: срок, страны, устройства и трафик.<span
              class="desktop-brand-copy"
            >
              Подключение в Happ и Hiddify.</span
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
        <nav :aria-label="t('v2.nav')">
          <h2>{{ t('v2.nav') }}</h2>
          <RouterLink to="/">{{ t('home') }}</RouterLink><RouterLink to="/faq"
            >FAQ</RouterLink
          ><RouterLink to="/how-it-works">{{ t('v2.guide') }}</RouterLink
          ><RouterLink to="/contacts">{{ t('v2.contact') }}</RouterLink
          ><RouterLink to="/account/buy">{{ t('v2.buy') }}</RouterLink>
        </nav>
        <nav v-if="legalLinks.length" :aria-label="t('v2.documents')">
          <h2>{{ t('v2.documents') }}</h2>
          <a v-for="link in legalLinks" :key="link.href" :href="link.href">{{
            link.titleKey ? $t(link.titleKey) : link.title
          }}</a>
        </nav>
        <section
          v-if="
            details.length || site.supportEmail || site.settings?.requisites
          "
        >
          <h2>{{ t('v2.company') }}</h2>
          <dl>
            <div v-for="[key, value] in details" :key="key">
              <dt>{{ key === 'phone' ? 'Телефон' : t('v2.' + key) }}</dt>
              <dd>{{ value }}</dd>
            </div>
            <div v-if="site.supportEmail">
              <dt>{{ t('email') }}</dt>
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
      <template v-if="!compact"
        ><BaseAsyncValue
          v-if="site.status === 'loading'"
          state="loading"
        /><BaseLoadError
          v-if="site.status === 'error'"
          :message="t('companyDetailsUnavailable')"
          @retry="site.retry"
        />
        <div v-if="methods.length" class="footer-payment">
          <span>{{ t('v2.payments') }}</span><b
            v-for="m in methods"
            :key="m.code"
            ><img
              v-if="webUrl(m.image_url || m.icon_url || m.icon)"
              :src="webUrl(m.image_url || m.icon_url || m.icon)"
              :alt="m.title"
              height="20"
            /><template v-else>{{ m.title }}</template></b
          >
          <p>
            Оплата проходит на стороне платёжной системы. Покупки оплачиваются с
            внутреннего баланса.
          </p>
        </div></template
      >
      <div class="footer-bottom">
        <p v-if="!compact" class="footer-note">
          Для подключения требуется приложение Happ или Hiddify. Доступность VPN
          зависит от устройства и сети.
        </p>
        <div class="footer-credit">
          © {{ year }} TunnelVPN<template v-if="!compact"
            >. {{ t('v2.copyright') }}</template
          ><RouterLink v-if="compact" to="/contacts">{{
            t('v2.contact')
          }}</RouterLink
          ><a
            v-for="link in compact ? legalLinks : []"
            :key="link.href"
            :href="link.href"
            >{{ link.titleKey ? $t(link.titleKey) : link.title }}</a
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
.footer-payment img {
  max-width: 76px;
  height: 20px;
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
