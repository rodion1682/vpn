<script setup>
import { periodLabel, trafficLabel } from '@/utils/subscriptionCatalog'
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/accountOverview'
import BaseButton from '@/components/base/BaseButton.vue'

const { t, locale } = useDisplay()
const account = useAccountStore()

const sub = computed(() => account.subscription)
const term = computed(
  () =>
    periodLabel(sub.value) ||
    {
      week: t('subscription_hero_week'),
      month: t('subscription_hero_month'),
      quarter: t('subscription_hero_three_months'),
      half_year: t('subscription_hero_six_months'),
      year: t('subscription_hero_year'),
    }[sub.value?.period] ||
    '',
)
const totalDays = computed(() =>
  sub.value?.started_at && sub.value.expires_at
    ? Math.ceil(
        (Date.parse(sub.value.expires_at) - Date.parse(sub.value.started_at)) /
          86400000,
      )
    : 0,
)
</script>
<template>
  <section
    v-enter-view
    v-if="sub"
    class="glass account-panel subscription-hero"
  >
    <img
      class="shield"
      src="/art/v2/shield.webp"
      width="250"
      height="250"
      alt=""
    />
    <div class="subscription-copy">
      <span class="eyebrow" :data-status="sub.status"
        ><i></i>{{ t('common_' + sub.status) }}</span
      >
      <p class="tier-name">
        {{ sub.tier }}<template v-if="term"> · {{ term }}</template>
      </p>
      <h2>
        <span v-if="sub.status === 'active'" class="active-word"
          >{{ t('common_active') }} </span>{{
          sub.status === 'active' ? t('top_up_to') : t('common_until')
        }}
        {{
          new Date(sub.expires_at)
            .toLocaleDateString(locale, {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })
            .replace(/ г\.$/, '')
        }}
      </h2>
      <div v-if="sub.days_left != null" class="subscription-progress">
        <div>
          <span>{{ t('account_available') }}</span>
          <b>{{ t('account_days', sub.days_left) }}</b>
          <small v-if="totalDays > 0"
            >{{ t('overview_counts_of') }} {{ totalDays }}</small
          >
        </div>
        <progress
          v-if="totalDays > 0"
          :value="sub.days_left"
          :max="totalDays"
          :aria-label="t('account_available')"
        />
      </div>
      <div class="subscription-tags">
        <span>{{ t('site_country_count', sub.locations?.length ?? 0) }}</span>
        <span
          ><span class="desktop-word">{{ t('top_up_to') }} </span
          >{{ t('subscription_hero_device_limit', sub.device_limit) }}</span
        >
        <span
          >{{ trafficLabel(sub.traffic_package_gb) }}
          <span class="desktop-word">{{
            t('subscription_hero_monthly')
          }}</span><span class="mobile-word">{{
            t('subscription_hero_per_month')
          }}</span></span
        >
        <span class="tier-tag">{{ sub.tier }}</span>
      </div>
      <div class="subscription-actions">
        <BaseButton to="/account/subscription" variant="primary">{{
          t('subscription_hero_renew')
        }}</BaseButton>
        <BaseButton v-if="sub.status === 'active'" to="/account/countries">{{
          t('subscription_hero_buy_options')
        }}</BaseButton>
      </div>
    </div>
  </section>
  <section v-enter-view v-else class="glass account-panel no-subscription">
    <span class="eyebrow"
      ><i></i>{{ t('subscription_hero_empty_status') }}</span
    >
    <h2>
      {{ t('subscription_hero_create') }}<br /><em>{{
        t('subscription_hero_your_subscription')
      }}</em>
    </h2>
    <p>
      {{ t('subscription_hero_choose_help') }}
    </p>
    <BaseButton to="/account/buy" variant="primary">{{
      t('subscription_hero_open_builder')
    }}</BaseButton>
  </section>
</template>
<style scoped>
.cabinet-main .subscription-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: #080e23 url('/art/v2/overview-card.webp') center / 100% 100%
    no-repeat;
  min-height: clamp(280px, 19.7vw, 378px);
}
.shield {
  position: absolute;
  z-index: -1;
  right: -6px;
  top: -4px;
  width: min(34%, 250px);
}
.subscription-copy > .eyebrow,
.no-subscription > .eyebrow {
  min-height: 30px;
  padding: 5px 12px;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 18px;
}
.subscription-copy > .eyebrow[data-status='active'] {
  background: #5da8b81c;
}
.no-subscription > .eyebrow i,
.subscription-copy > .eyebrow:not([data-status='active']) i {
  background: #96a4be;
  box-shadow: none;
}
.subscription-copy .tier-name {
  margin: 23px 0 7px;
  color: #b7c3db;
  text-transform: capitalize;
  font-size: 0.9375rem;
  line-height: 1.25;
}
.subscription-copy h2 {
  max-width: 70%;
  font-size: clamp(1.7rem, 2.1vw, 2.45rem);
  margin: 0 0 21px;
  line-height: 1.14;
  letter-spacing: -0.04em;
  text-wrap: initial;
}
.subscription-progress {
  max-width: 440px;
  font-size: 0.875rem;
  line-height: 1.25;
  color: #c4cde1;
}
.subscription-progress > div {
  display: flex;
  align-items: baseline;
  gap: 4px;
  flex-wrap: wrap;
}
.subscription-progress b {
  font-size: 1rem;
  font-weight: 600;
  color: var(--ink);
}
.subscription-progress small {
  margin-left: auto;
  font-size: inherit;
}
progress {
  width: 100%;
  height: 8px;
  display: block;
  margin-top: 9px;
  appearance: none;
  border: 0;
  border-radius: 20px;
  overflow: hidden;
  background: #222a41;
}
progress::-webkit-progress-bar {
  background: #222a41;
}
progress::-webkit-progress-value {
  background: linear-gradient(100deg, #4483ff, #19d0bf);
}
progress::-moz-progress-bar {
  background: linear-gradient(100deg, #4483ff, #19d0bf);
}
.subscription-tags,
.subscription-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.subscription-tags {
  margin-top: 22px;
}
.subscription-tags > span {
  font-size: 0.8125rem;
  padding: 7px 12px;
  border: 1px solid #ffffff0f;
  border-radius: 10px;
  background: #ffffff0d;
  color: #d3ddf2;
}
.tier-tag {
  text-transform: capitalize;
}
.mobile-word {
  display: none;
}
.subscription-actions {
  margin-top: 24px;
}
.subscription-actions .button {
  margin: 0;
  min-height: 50px;
}
.cabinet-main .no-subscription {
  min-height: 420px;
  padding: clamp(24px, 3vw, 48px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  background:
    url('/art/v2/onboarding-ring.webp') right -279px top calc(50% - 52px) / auto
      147% no-repeat,
    url('/art/v2/empty-sub.webp') center/100% 100%;
}
.no-subscription h2 {
  font-size: clamp(2rem, 3vw, 3.06rem);
  line-height: 1.06;
  letter-spacing: -0.04em;
  margin: 18px 0;
}
.no-subscription em {
  color: #8acbff;
  font-style: normal;
}
.no-subscription p {
  max-width: min(100%, 520px);
  font-size: 1.0625rem;
  margin: 0;
}
.no-subscription .button {
  min-height: 56px;
  margin-top: 20px;
}
@media (max-width: 820px) {
  .cabinet-main .subscription-hero {
    padding: 22px;
    background-image: url('/art/v2/overview-mobile.webp');
  }
  .shield {
    width: min(40%, 140px);
    right: -16px;
    top: -14px;
  }
  .active-word {
    display: block;
  }
  .subscription-copy .tier-name {
    font-size: 0.875rem;
    margin-top: 18px;
  }
  .subscription-copy h2 {
    max-width: 74%;
    font-size: 1.74rem;
    line-height: 1.15;
    margin: 0 0 19px;
    text-wrap: balance;
  }
  .subscription-tags {
    margin-top: 18px;
  }
  .subscription-tags > span {
    padding: 5px 10px;
    font-size: 0.75rem;
  }
  .tier-tag,
  .desktop-word {
    display: none;
  }
  .mobile-word {
    display: inline;
  }
  .subscription-actions {
    display: grid;
    gap: 10px;
    margin-top: 18px;
  }
  .subscription-actions .button {
    min-height: 52px;
  }
  .cabinet-main .no-subscription {
    background:
      linear-gradient(90deg, #080d21d9 35%, transparent),
      url('/art/v2/onboarding-ring.webp') left 30% center / auto 88% no-repeat,
      url('/art/v2/empty-sub.webp') center/100% 100%;
  }
}
</style>
