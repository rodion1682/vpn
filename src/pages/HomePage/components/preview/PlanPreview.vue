<script setup>
import { useAuth } from '@/stores/auth'
import { periodLabel, trafficLabel } from '@/utils/subscriptionCatalog'
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import PreviewOptions from './PreviewOptions.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseNotice from '@/components/base/BaseNotice.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import SubscriptionBreakdown from '@/components/subscription/SubscriptionBreakdown.vue'

const { t, money, country } = useDisplay()
const store = useBuilder()
const auth = useAuth()

const state = computed(() =>
  Object.values(store.sections).includes('error')
    ? 'error'
    : Object.values(store.sections).includes('loading')
      ? 'loading'
      : 'ready',
)
const rows = computed(() => [
  [t('common_term'), store.plan && periodLabel(store.plan)],
  [t('common_tier'), store.selectedTier?.name],
  [t('common_countries'), store.selectedCountries.length],
  [
    t('common_devices'),
    store.choice.device_limit &&
      t('common_ticket_devices', store.choice.device_limit),
  ],
  [
    t('common_traffic'),
    store.choice.traffic_gb &&
      trafficLabel(store.choice.traffic_gb) + t('prices_per_month'),
  ],
])
</script>
<template>
  <section id="builder" tabindex="-1" class="shell preview-section">
    <header v-enter-view class="public-heading">
      <span class="eyebrow"><i></i>{{ t('common_nav_builder') }}</span>
      <h2>{{ t('site_preview_title') }}</h2>
      <p class="desktop-copy">{{ t('site_preview_intro') }}</p>
      <p class="mobile-copy">{{ t('site_preview_intro_short') }}</p>
    </header>
    <BaseAsyncNotice
      v-if="state === 'error'"
      :state="state"
      @retry="store.reload"
    />
    <div class="preview-grid">
      <div class="preview-editor">
        <PreviewOptions />
      </div>
      <article v-enter-view id="summary" class="glass preview-summary">
        <div class="preview-label">
          <h3 class="desktop-copy">{{ t('common_sub') }}</h3>
          <h3 class="mobile-copy">{{ t('site_sample') }}</h3>
          <small class="desktop-copy">{{ t('site_preview') }}</small>
          <span class="mobile-flags"
            ><BaseCountryFlag
              v-for="row in store.selectedCountries.slice(0, 7)"
              :key="row.id"
              :code="row.country_code"
              :label="country(row)"
          /></span>
        </div>
        <div class="desktop-lines">
          <SubscriptionBreakdown readonly />
        </div>
        <dl class="mobile-lines">
          <div v-for="[label, value] in rows" :key="label">
            <dt>{{ label }}</dt>
            <dd>
              <BaseAsyncValue :state="state" :value="value" />
            </dd>
          </div>
        </dl>
        <div class="preview-total">
          <span>{{
            store.plan
              ? t('common_ticket_total', { term: periodLabel(store.plan) })
              : t('common_summary_total')
          }}</span>
          <strong
            ><BaseAsyncValue
              :state="store.quoteState"
              :value="store.quote && money(store.quote.total)"
          /></strong>
        </div>
        <BaseAsyncNotice
          v-if="store.quoteState === 'error'"
          state="error"
          @retry="store.retryQuote"
        />
        <BaseNotice
          v-if="store.quoteState === 'rate-limited'"
          tone="error"
          :title="t('common_too_many_requests')"
          :message="t('promo_remove_to_continue')"
        >
          <template #actions>
            <BaseButton @click="store.promoCode = ''">{{
              t('promo_clear')
            }}</BaseButton>
          </template>
        </BaseNotice>
        <BaseButton variant="primary" wide to="/account/buy"
          >{{ t('site_buy') }} <span aria-hidden="true">→</span></BaseButton
        >
        <p v-if="auth.loggedIn" class="fine">
          {{ t('plan_preview_review') }}
        </p>
        <p v-else class="fine desktop-copy">{{ t('site_buy_hint') }}</p>
        <p v-if="!auth.loggedIn" class="fine mobile-copy">
          {{ t('site_buy_hint_short') }}
        </p>
      </article>
    </div>
  </section>
</template>
<style scoped>
.preview-section {
  padding-block: 40px clamp(62px, 6.25vw, 120px);
}
.preview-grid {
  display: grid;
  grid-template-columns: minmax(0, 12fr) minmax(0, 7fr);
  gap: 24px;
}
.preview-summary {
  padding: clamp(20px, 2.1vw, 36px);
  min-width: 0;
}
.preview-label,
.preview-total,
.mobile-lines div {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.preview-summary {
  --desktop-fill: url('/art/v2/preview-summary.webp');
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.preview-total {
  border-top: 1px solid var(--line);
  padding-top: 20px;
  margin-top: auto;
}
.preview-total strong {
  font-size: clamp(1.7rem, 2.4vw, 2.5rem);
  white-space: nowrap;
}
.preview-editor {
  min-width: 0;
}
.mobile-lines {
  display: none;
}
.fine {
  font-size: 0.82rem;
  text-align: center;
}
@media (max-width: 800px) {
  .preview-editor {
    display: none;
  }
  .preview-grid {
    display: block;
  }
  .desktop-lines {
    display: none;
  }
  .mobile-lines {
    display: grid;
  }
  .mobile-lines div {
    padding: 10px 0;
    border-bottom: 1px solid #ffffff12;
  }
  .preview-summary {
    --mobile-fill: url('/art/v2/preview-mobile.webp');
    gap: 15px;
  }
  .preview-section {
    padding-block: 36px 48px;
  }
}
</style>
<style scoped>
.mobile-copy,
.mobile-flags {
  display: none;
}
.preview-summary .primary {
  justify-content: center;
  min-height: 56px;
}
@media (min-width: 1000px) {
  .preview-grid {
    min-height: 600px;
  }
}
@media (max-width: 800px) {
  .mobile-copy {
    display: block;
  }
  .desktop-copy,
  .preview-label .desktop-copy {
    display: none;
  }
  .mobile-flags {
    display: flex;
    padding-left: 6px;
    max-width: 49%;
    overflow: hidden;
  }
  .mobile-flags :deep(img) {
    width: 24px;
    height: 24px;
    object-fit: cover;
    border-radius: 50%;
    margin-left: -5px;
  }
  .preview-label h3 {
    font-size: 1.04rem;
  }
  .preview-section .public-heading h2 {
    max-width: 340px;
    margin-block: 14px 8px;
    text-wrap: initial;
  }
  .preview-summary {
    padding: 20px;
    gap: 12px;
  }
  .preview-summary .fine {
    margin: 0;
  }
  .preview-total {
    padding-top: 16px;
  }
  .public-heading {
    margin-bottom: 16px;
  }
  .mobile-lines div {
    min-height: 38px;
    line-height: 1.35;
    padding: 8px 0;
  }
}
</style>
