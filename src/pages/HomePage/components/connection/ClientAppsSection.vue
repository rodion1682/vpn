<script setup>
import ClientDownloads from '@/components/clients/ClientDownloads.vue'
import { useI18n } from 'vue-i18n'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { computed } from 'vue'

const props = defineProps({ apps: Array, appState: String })

defineEmits(['retry'])

const { t, locale } = useI18n()

const clientNames = computed(() =>
  new Intl.ListFormat(locale.value, { type: 'disjunction' }).format(
    props.apps.map(app => app.name),
  ),
)

const captions = { happ: 'common_happ_hint', hiddify: 'common_hiddify_hint' }
</script>

<template>
  <section
    tabindex="-1"
    id="apps"
    aria-labelledby="apps-title"
    class="apps-section"
  >
    <div v-enter-view class="shell glass apps-panel">
      <img
        class="apps-art"
        src="/art/devices.webp"
        width="180"
        height="180"
        loading="lazy"
        decoding="async"
        alt=""
      />
      <div class="connection-copy">
        <span class="eyebrow"><i></i>{{ t('common_nav_apps') }}</span>
        <h2 id="apps-title">{{ t('common_connect_title') }}</h2>
        <p>{{ t('common_connect_intro') }}</p>
        <ol class="connection-steps" role="list">
          <li v-for="(step, index) in ['pay', 'install', 'open']" :key="step">
            <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
            <div>
              <strong>{{ t('home_connect_steps_' + step + '_title') }}</strong>
              <small>{{
                step === 'install' && clientNames
                  ? clientNames
                  : t('home_connect_steps_' + step + '_hint')
              }}</small>
            </div>
          </li>
        </ol>
      </div>
      <div class="client-list">
        <BaseAsyncNotice
          v-if="appState !== 'ready'"
          :state="appState"
          @retry="$emit('retry')"
        />
        <p v-else-if="!apps.length">{{ t('common_apps_missing') }}</p>
        <article
          v-for="app in appState === 'ready' ? apps : []"
          :key="app.client"
          :aria-label="app.name"
        >
          <div class="client-heading">
            <span
              class="client-mark"
              aria-hidden="true"
              :class="{ hiddify: app.client === 'hiddify' }"
              >{{ app.name.slice(0, 2) }}</span
            >
            <div>
              <h3>{{ app.name }}</h3>
              <small v-if="captions[app.client]">{{
                t(captions[app.client])
              }}</small>
            </div>
          </div>
          <ClientDownloads :downloads="app.downloads" />
        </article>
        <div class="connection-note">
          <img
            src="/art/connection-qr-example.svg"
            width="84"
            height="84"
            :alt="t('common_example_qr')"
            loading="lazy"
            decoding="async"
          />
          <div>
            <strong>{{ t('common_connection_qr_title') }}</strong>
            <small class="wide-qr-hint">{{
              t('common_connection_qr_hint')
            }}</small>
            <small class="mobile-qr-hint">{{ t('site_qr_hint_short') }}</small>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.apps-panel .mobile-qr-hint {
  display: none;
}
@media (min-width: 1200px) {
  .apps-panel {
    min-height: 613px;
    padding: 56px;
    grid-template-columns: minmax(0, 420fr) minmax(0, 650fr);
    gap: 56px;
  }
}
@media (max-width: 760px) {
  .apps-panel {
    padding: 24px 20px;
    gap: 22px;
  }
  .connection-copy h2 {
    font-size: clamp(1.95rem, 8.5vw, 2.4rem);
    line-height: 1.04;
  }
  .connection-copy p {
    font-size: 0.94rem;
    line-height: 1.5;
  }
  .connection-steps {
    gap: 12px;
    margin: 17px 0 0;
    padding: 0;
    list-style: none;
  }
  .connection-steps li {
    gap: 12px;
    line-height: 1.22;
  }
  .step-number {
    width: 40px;
    height: 40px;
    border-radius: 12px;
  }
  .apps-panel small {
    font-size: 0.8rem;
    margin-top: 3px;
    line-height: 1.35;
  }
  .client-heading {
    margin-bottom: 12px;
    gap: 10px;
  }
  .client-heading h3 {
    font-size: 1.08rem;
  }
  .client-mark {
    width: 44px;
    height: 44px;
  }
  .client-list {
    gap: 10px;
  }
  .client-list article,
  .connection-note {
    padding: 14px;
  }
  .connection-note {
    gap: 12px;
  }
  .apps-panel .mobile-qr-hint {
    display: block;
  }
  .apps-panel .wide-qr-hint {
    display: none;
  }
  .connection-note strong {
    font-size: 0.95rem;
    line-height: 1.25;
    display: block;
  }
}
</style>
