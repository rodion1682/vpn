<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import ClientDownloads from '@/components/clients/ClientDownloads.vue'
import ConnectionSteps from '@/components/clients/ConnectionSteps.vue'
import { platforms } from '@/components/clients/platforms'
import {
  AndroidHeadIcon,
  GlobeIcon,
  NotebookIcon,
  PhoneIcon,
  TerminalWindowIcon,
  WindowPanesIcon,
} from '@/components/icons'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { useClientCatalog } from '@/composables/useClientCatalog'
import GuideConnectionQr from './components/GuideConnectionQr.vue'

const { t } = useI18n()
const route = useRoute()
const { apps, appState, loadApps } = useClientCatalog()

const available = computed(() => [
  ...new Set(
    apps.value.flatMap(app => app.downloads.map(link => link.platform)),
  ),
])

const choice = ref('')

const platform = computed(() =>
  available.value.includes(choice.value) ? choice.value : available.value[0],
)

const stages = ['buy', 'install', 'connect', 'devices']
const actions = ['register', 'fund', 'configure', 'pay']
const deviceIcons = new Map([
  ['ios', PhoneIcon],
  ['android', AndroidHeadIcon],
  ['windows', WindowPanesIcon],
  ['macos', NotebookIcon],
  ['linux', TerminalWindowIcon],
])
</script>
<template>
  <main class="public-page guide-page">
    <div class="shell">
      <header v-enter-view class="public-heading">
        <span class="eyebrow"><i></i>{{ t('site_guide') }}</span>
        <h1>{{ t('site_guide') }}</h1>
        <p>{{ t('site_guide_intro') }}</p>
      </header>
      <nav
        class="filter-links guide-nav"
        :aria-label="t('guide_page_sections')"
      >
        <RouterLink
          v-for="(key, i) in stages"
          :key="key"
          class="pill"
          :style="{ '--step-index': i }"
          :to="'/how-it-works#guide-' + key"
          :aria-current="route.hash === '#guide-' + key ? 'location' : 'false'"
          ><b>0{{ i + 1 }}</b
          >{{ t('guide_' + key + '_tab') }}</RouterLink
        >
      </nav>
      <section
        v-for="(key, i) in stages"
        :id="'guide-' + key"
        :key="key"
        class="guide-section"
        tabindex="-1"
      >
        <header v-enter-view class="public-heading">
          <span class="guide-step-label"
            >{{ t('guide_page_step') }}{{ i + 1 }}</span
          >
          <h2>{{ t('guide_' + key + '_title') }}</h2>
          <p>{{ t('guide_' + key + '_intro') }}</p>
        </header>
        <ol v-if="key === 'buy'" v-enter-view class="guide-grid purchase-steps">
          <li v-for="(action, index) in actions" :key="action" class="glass">
            <img
              :src="'/art/v2/guide-' + action + '.webp'"
              width="84"
              height="84"
              alt=""
            />
            <b aria-hidden="true">{{ index + 1 }}</b>
            <h3>{{ t('guide_' + action + '_title') }}</h3>
            <p>{{ t('guide_' + action + '_body') }}</p>
          </li>
        </ol>
        <div
          v-else-if="key === 'connect'"
          v-enter-view
          class="glass guide-connect"
        >
          <ConnectionSteps :platform="platform" />
          <GuideConnectionQr />
        </div>
        <BaseAsyncNotice
          v-else-if="appState !== 'ready'"
          :state="appState"
          @retry="loadApps"
        />
        <p v-else-if="!available.length">{{ t('common_apps_missing') }}</p>
        <div
          v-else-if="key === 'install'"
          v-enter-view
          class="glass guide-install"
        >
          <div>
            <h3>
              {{
                apps.map(app => app.name).join(' ' + t('guide_page_or') + ' ')
              }}
            </h3>
            <p>
              {{ t('guide_page_download') }}
            </p>
            <p class="download-note">
              {{ t('guide_page_official_sources') }}
            </p>
          </div>
          <div>
            <div class="filter-links" :aria-label="t('guide_page_platform')">
              <BaseButton
                v-for="os in available"
                :key="os"
                variant="pill"
                :show-selection="false"
                :aria-pressed="os === platform"
                @click="choice = os"
              >
                <SvgIcon v-if="platforms[os]" :icon="platforms[os].icon" />{{
                  platforms[os]?.name || os
                }}
              </BaseButton>
            </div>
            <template v-for="app in apps" :key="app.client">
              <div
                v-if="app.downloads.some(link => link.platform === platform)"
                class="guide-download"
              >
                <span class="app-initial" aria-hidden="true">{{
                  Array.from(app.name.trim() || app.client)[0]
                }}</span>
                <strong>{{ app.name }}</strong>
                <ClientDownloads
                  :downloads="
                    app.downloads.filter(link => link.platform === platform)
                  "
                  show-store
                />
              </div>
            </template>
          </div>
        </div>
        <div v-else v-enter-view class="guide-grid guide-devices">
          <article v-for="os in available" :key="os" class="glass">
            <span class="device-icon">
              <SvgIcon :icon="deviceIcons.get(os) ?? GlobeIcon" />
            </span>
            <h3>{{ platforms[os]?.name || os }}</h3>
            <div class="client-tags">
              <span
                v-for="app in apps.filter(app =>
                  app.downloads.some(link => link.platform === os),
                )"
                :key="app.client"
                >{{ app.name }}</span
              >
            </div>
          </article>
        </div>
      </section>
      <div v-enter-view class="glass guide-end">
        <img src="/art/v2/guide-pay.webp" width="150" height="150" alt="" />
        <div>
          <h2>{{ t('site_ready') }}</h2>
          <p>{{ t('guide_page_buy_help') }}</p>
        </div>
        <BaseButton to="/account/buy" variant="primary"
          >{{ t('site_buy') }} →</BaseButton
        >
      </div>
    </div>
  </main>
</template>
<style scoped>
.guide-page {
  --page-art: url('/art/v2/guide.webp');
}
.guide-nav {
  gap: 10px;
}
.guide-nav .pill {
  min-height: 48px;
  gap: 12px;
  padding-inline: 18px;
  border-color: rgb(255 255 255 / 15%);
  border-radius: 15px;
  background: #040a1c url('/art/v2/guide-nav.webp') center
    calc(var(--step-index) * 100% / 3) / 100% 400% no-repeat;
}
.guide-nav b,
.guide-step-label {
  color: #49e4d7;
}
.guide-nav [aria-current='location'] {
  border-color: #607ab3;
  background: #142244;
}
@media (forced-colors: active) {
  .guide-nav .pill {
    background: Canvas;
    border-color: LinkText;
  }
  .guide-nav [aria-current='location'] {
    border-color: Highlight;
    text-decoration: underline;
  }
}
.guide-section {
  padding-top: clamp(44px, 4vw, 70px);
  scroll-margin-top: 12px;
}
.guide-section .public-heading {
  margin-bottom: 32px;
}
.guide-step-label {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}
.guide-section h2 {
  font-size: clamp(1.7rem, 2.4vw, 2.4rem);
  margin: 10px 0 12px;
}
.guide-section h3 {
  font-size: 1.2rem;
}
.guide-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 195px), 1fr));
  gap: 20px;
  padding: 0;
  list-style: none;
}
.guide-grid > * {
  position: relative;
  padding: clamp(18px, 2vw, 26px);
}
.purchase-steps li {
  min-height: 232px;
  background: #080d1e url('/art/v2/guide-step.webp') center/100% 100%;
}
.purchase-steps img {
  width: 84px;
  height: 84px;
  margin: -14px 0 0 -14px;
  object-fit: contain;
}
.purchase-steps b {
  position: absolute;
  top: 20px;
  right: 22px;
  color: #ffffff20;
  font-size: 2.6rem;
}
.guide-grid p,
.guide-install p,
.guide-end p {
  margin-top: 10px;
  font-size: 0.96rem;
  line-height: 1.6;
}
.guide-connect,
.guide-install {
  display: grid;
  grid-template-columns: minmax(0, 1.66fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(24px, 3vw, 48px);
  padding: clamp(20px, 3vw, 36px);
}
.guide-connect {
  background: #091126 url('/art/v2/guide-connect.webp') center/100% 100%;
}
.guide-install {
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.4fr);
  background: #091126 url('/art/v2/guide-install.webp') center/100% 100%;
}
.guide-install h3 {
  font-size: 1.65rem;
}
.download-note,
.guide-download {
  padding: 14px;
  border-radius: 14px;
  background: #ffffff0b;
}
.guide-download,
.client-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.guide-download {
  margin-top: 12px;
  gap: 14px;
  border: 1px solid var(--line);
}
.guide-download .download-list {
  margin-left: auto;
}
.app-initial,
.device-icon {
  display: grid;
  place-items: center;
  flex: none;
  color: white;
}
.app-initial {
  width: 52px;
  height: 52px;
  border: 1px solid rgb(255 255 255 / 14%);
  border-radius: 15px;
  background: linear-gradient(135deg, #1b2a55, #0e1736);
  font-size: 22px;
  font-weight: 700;
  line-height: 27px;
}
.guide-devices article {
  min-height: 210px;
  background: #091126 url('/art/v2/guide-device.webp') center/100% 100%;
}
.device-icon {
  margin-bottom: 14px;
  width: 60px;
  height: 60px;
  border: 1px solid rgb(140 175 255 / 45%);
  border-radius: 18px;
  background: linear-gradient(
    140deg,
    rgb(69 128 255 / 45%),
    rgb(34 211 197 / 18%)
  );
}
.device-icon :deep(svg) {
  width: 28px;
  height: 28px;
  stroke-width: 1.7;
}
.client-tags {
  margin-top: 14px;
}
.client-tags span {
  padding: 4px 9px;
  font-size: 0.76rem;
  background: #ffffff10;
  border-radius: 8px;
}
.guide-end {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 24px;
  padding: clamp(20px, 2.5vw, 36px);
  margin-top: clamp(32px, 4vw, 72px);
  background: #091126 url('/art/v2/guide-cta.webp') center/100% 100%;
}
.guide-end img {
  width: clamp(70px, 8vw, 130px);
}
.guide-end .button {
  margin-left: auto;
}
@media (max-width: 760px) {
  .guide-connect,
  .guide-install {
    grid-template-columns: 1fr;
  }
  .guide-end .button {
    margin: 0;
  }
  .guide-devices {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .purchase-steps li {
    min-height: 0;
  }
}
</style>
