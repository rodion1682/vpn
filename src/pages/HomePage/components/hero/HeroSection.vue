<script setup>
import { computed } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { ArrowRightIcon } from '@/components/icons/index.js'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'

defineProps({ appState: String, platforms: Number })

const { t } = useDisplay()
const store = useBuilder()

const countries = computed(
  () => new Set(store.locations.map(row => row.country_code)).size,
)
</script>
<template>
  <section class="home-hero">
    <div class="shell">
      <div v-enter-view class="hero-copy">
        <span class="eyebrow"
          ><i></i><span class="wide-copy">{{ t('home_hero_tag') }}</span
          ><span class="short-copy">{{ t('home_hero_short_tag') }}</span></span
        >
        <h1>
          {{ t('common_headline') }} <span>{{ t('common_headline_end') }}</span>
        </h1>
        <p class="wide-copy">{{ t('home_hero_intro') }}</p>
        <p class="short-copy">{{ t('site_hero_intro_short') }}</p>
        <div class="actions">
          <BaseButton to="/account/buy" variant="primary"
            >{{ t('site_buy') }} <SvgIcon :icon="ArrowRightIcon"
          /></BaseButton>
          <BaseButton to="/how-it-works">{{ t('site_guide') }}</BaseButton>
        </div>
      </div>
      <div v-enter-view class="feature-stats">
        <div>
          <img src="/art/locations.webp" alt="" />
          <span
            ><b
              ><BaseAsyncValue
                :state="store.sections.locations"
                :value="t('site_country_count', countries)" /></b
            ><small>{{ t('common_country_count') }}</small></span
          >
        </div>
        <div>
          <img src="/art/tier.webp" alt="" />
          <span
            ><b
              ><BaseAsyncValue
                :state="store.sections.options"
                :value="store.selectedTier?.name" /></b
            ><small>{{ t('common_tier') }}</small></span
          >
        </div>
        <div>
          <img src="/art/devices.webp" alt="" />
          <span
            ><b
              ><BaseAsyncValue
                :state="appState"
                :value="platforms + ' · ' + t('common_platforms')" /></b
            ><small>Happ {{ t('site_and') }} Hiddify</small></span
          >
        </div>
      </div>
    </div>
  </section>
</template>
<style scoped>
.home-hero {
  min-height: clamp(690px, 46.875vw, 900px);
  padding-block: clamp(145px, 9.9vw, 190px) 65px;
}
.hero-copy {
  max-width: min(65%, 800px);
}
.short-copy {
  display: none;
}
h1 {
  font-size: clamp(3.4rem, 4.38vw, 5.25rem);
  font-weight: 730;
  line-height: 1;
  letter-spacing: -0.055em;
  margin: 24px 0;
}
h1 span {
  display: block;
  color: #8fc9ff;
}
.hero-copy p {
  max-width: 540px;
  font-size: clamp(1rem, 1.3vw, 1.19rem);
  line-height: 1.55;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 30px;
}
.actions .button {
  min-height: 58px;
  padding-inline: 27px;
}
.feature-stats {
  display: flex;
  gap: 12px;
  margin-top: 56px;
}
.feature-stats > div {
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--line);
  border-radius: 18px;
  padding: 8px 18px 8px 8px;
  min-height: 84px;
  flex: 0 1 242px;
  background: rgb(8 15 34 / 72%);
}
.feature-stats img {
  width: clamp(40px, 3.35vw, 64px);
  height: auto;
}
.feature-stats b,
.feature-stats small {
  display: block;
}
@media (max-width: 760px) {
  .home-hero {
    min-height: 0;
    padding: clamp(268px, calc(84.6 * var(--layout-vw)), 405px) 0 36px;
  }
  .hero-copy {
    max-width: none;
  }
  .hero-copy h1 {
    font-size: clamp(2.4rem, 11.3vw, 3.4rem);
    margin: 18px 0 12px;
  }
  .actions {
    display: grid;
    gap: 10px;
    margin-top: 21px;
  }
  .actions .button {
    min-height: 56px;
  }
  .feature-stats {
    display: none;
  }
}
</style>
<style scoped>
@media (max-width: 760px) {
  .short-copy {
    display: initial;
  }
  .hero-copy p.short-copy {
    display: block;
  }
  .wide-copy {
    display: none;
  }
  .hero-copy .eyebrow {
    min-height: 36px;
  }
  .hero-copy h1 {
    line-height: 1;
  }
  .hero-copy p {
    font-size: 1rem;
  }
}
</style>
