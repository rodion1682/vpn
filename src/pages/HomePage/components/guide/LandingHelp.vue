<script setup>
import { useI18n } from 'vue-i18n'
import FaqList from '@/components/help/FaqList.vue'
import ContactBanner from './ContactBanner.vue'

const { t } = useI18n()
const steps = ['country', 'traffic', 'payment']
</script>
<template>
  <div class="steps-band">
    <div class="shell">
      <section class="landing-steps" v-enter-view>
        <div class="public-heading">
          <span class="eyebrow"><i></i>{{ t('site_guide') }}</span>
          <h2>{{ t('site_three_steps') }}</h2>
        </div>
        <ol class="step-cards">
          <li v-for="(key, index) in steps" :key="key" class="glass">
            <span aria-hidden="true">0{{ index + 1 }}</span>
            <img
              :src="'/art/v2/step-' + key + '.webp'"
              width="96"
              height="96"
              loading="lazy"
              alt=""
            />
            <div>
              <h3>{{ t('home_steps_' + key + '_title') }}</h3>
              <p>{{ t('home_steps_' + key + '_body') }}</p>
            </div>
          </li>
        </ol>
        <RouterLink class="guide-link" to="/how-it-works"
          >{{ t('site_full_guide') }} →</RouterLink
        >
      </section>
    </div>
  </div>
  <div class="help-band">
    <div class="shell">
      <section v-enter-view id="faq" tabindex="-1" class="landing-faq">
        <div class="public-heading">
          <span class="eyebrow"><i></i>{{ t('footer_copy_faq_link') }}</span>
          <h2>{{ t('common_faq') }}</h2>
          <p>{{ t('site_faq_hint') }}</p>
          <RouterLink class="wide-faq-link" to="/faq"
            >{{ t('site_all_faq') }} →</RouterLink
          >
        </div>
        <FaqList compact />
        <RouterLink class="mobile-faq-link" to="/faq"
          >{{ t('site_all_faq') }} →</RouterLink
        >
      </section>
      <ContactBanner />
    </div>
  </div>
</template>
<style scoped>
.landing-steps {
  padding-block: 40px clamp(70px, 6.25vw, 120px);
  position: relative;
}
.guide-link {
  color: #a7c7ff;
  font-size: 0.9rem;
}
.steps-band,
.help-band {
  background: var(--art) center / 100% 100% no-repeat;
}
.steps-band {
  --art: url('/art/v2/steps.webp');
}
.help-band {
  --art: url('/art/v2/faq-contact.webp');
  padding-bottom: 30px;
}
@media (min-width: 761px) {
  .guide-link {
    position: absolute;
    right: 0;
    top: 118px;
  }
  .landing-faq {
    min-height: 580px;
  }
}
@media (max-width: 760px) {
  .steps-band {
    --art: url('/art/v2/steps-mobile.webp');
  }
  .help-band {
    --art: url('/art/v2/faq-contact-mobile.webp');
    padding-bottom: 0;
  }
  .guide-link {
    display: block;
    margin-top: 12px;
  }
  .landing-faq .public-heading p {
    display: none;
  }
}
.landing-steps .public-heading {
  position: relative;
}
.public-heading a {
  color: #a7c7ff;
  font-size: 0.9rem;
}
.step-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  padding: 0;
  list-style: none;
}
.step-cards li {
  position: relative;
  padding: 16px 24px 24px;
  min-height: 240px;
  --desktop-fill: url('/art/v2/step-one.webp');
}
.step-cards li:nth-child(2) {
  --desktop-fill: url('/art/v2/step-two.webp');
}
.step-cards li:nth-child(3) {
  --desktop-fill: url('/art/v2/step-three.webp');
}
.step-cards li > span {
  position: absolute;
  right: 20px;
  top: 14px;
  font-size: 3.3rem;
  font-weight: 700;
  color: #ffffff21;
}
.step-cards h3 {
  margin: 10px 0;
  font-size: 1.35rem;
}
.landing-faq {
  display: grid;
  grid-template-columns: minmax(0, 380fr) minmax(0, 812fr);
  gap: clamp(24px, 3vw, 48px);
  padding-bottom: clamp(68px, 6.25vw, 120px);
}
@media (min-width: 761px) {
  .landing-steps .public-heading a {
    position: absolute;
    right: 0;
    bottom: 0;
  }
}
@media (max-width: 760px) {
  .landing-steps {
    padding: 10px 0 56px;
  }
  .step-cards,
  .landing-faq {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .step-cards li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 122px;
    padding: 12px;
  }
  .step-cards li > span {
    display: none;
  }
  .step-cards img {
    width: 66px;
  }
  .step-cards h3 {
    margin: 0 0 6px;
    font-size: 1.08rem;
  }
  .step-cards p {
    font-size: 0.88rem;
  }
  .landing-faq {
    padding-bottom: 48px;
  }
  .public-heading {
    margin-bottom: 12px;
  }
}
</style>
<style scoped>
.mobile-faq-link {
  display: none;
}
@media (max-width: 760px) {
  .wide-faq-link {
    display: none;
  }
  .mobile-faq-link {
    display: block;
    color: #a7c7ff;
    font-size: 0.9rem;
  }
  .step-cards {
    counter-reset: guide-step;
  }
  .step-cards li {
    counter-increment: guide-step;
  }
  .step-cards h3::before {
    content: counter(guide-step) '. ';
  }
}
</style>
