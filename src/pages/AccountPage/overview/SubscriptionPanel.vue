<script setup>
import { periodLabel, trafficLabel } from '@/features/subscription/catalog'
import { computed } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useAccountStore } from '@/stores/account/overview'
import BaseButton from '@/components/base/BaseButton.vue'
const { t, locale } = useDisplay(),
  account = useAccountStore()
const sub = computed(() => account.subscription)
const term = computed(
  () =>
    periodLabel(sub.value) ||
    {
      week: t('subscriptionHero.week'),
      month: t('subscriptionHero.month'),
      quarter: t('subscriptionHero.threeMonths'),
      half_year: t('subscriptionHero.sixMonths'),
      year: t('subscriptionHero.year'),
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
      <span class="eyebrow"><i></i>{{ t(sub.status) }}</span>
      <p class="tier-name">
        {{ sub.tier }}<template v-if="term"> · {{ term }}</template>
      </p>
      <h2>
        {{
          sub.status === 'active'
            ? $t('subscriptionHero.activeUntil')
            : t('until')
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
          <span>{{ t('cab.available') }} </span>
          <b>{{ t('cab.days', sub.days_left) }}</b><small v-if="totalDays > 0"
            >{{ $t('overviewCounts.of') }} {{ totalDays }}</small
          >
        </div>
        <progress
          v-if="totalDays > 0"
          :value="sub.days_left"
          :max="totalDays"
          :aria-label="t('cab.available')"
        />
      </div>
      <div class="subscription-tags">
        <span>{{ t('v2.countryCount', sub.locations?.length ?? 0) }}</span><span
          >{{ $t('topUp.to') }} {{ sub.device_limit }}
          {{ $t('subscriptionHero.devices') }}</span
        ><span
          >{{ trafficLabel(sub.traffic_package_gb) }}
          {{ $t('subscriptionHero.perMonth') }}</span
        ><span class="tier-tag">{{ sub.tier }}</span>
      </div>
      <div class="subscription-actions">
        <BaseButton to="/account/subscription" variant="primary">{{
          $t('subscriptionHero.renew')
        }}</BaseButton>
        <BaseButton v-if="sub.status === 'active'" to="/account/countries">{{
          $t('subscriptionHero.buyOptions')
        }}</BaseButton>
      </div>
    </div>
  </section>
  <section v-enter-view v-else class="glass account-panel no-subscription">
    <span class="eyebrow"><i></i>{{ t('noSub') }}</span>
    <h2>
      {{ $t('subscriptionHero.create') }}<br /><em>{{
        $t('subscriptionHero.yourSubscription')
      }}</em>
    </h2>
    <p>
      {{ $t('subscriptionHero.chooseHelp') }}
    </p>
    <BaseButton to="/account/buy" variant="primary">{{
      $t('subscriptionHero.openBuilder')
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
  right: 0;
  top: 0;
  width: min(34%, 250px);
}
.subscription-copy {
  max-width: 71%;
}
.subscription-copy .tier-name {
  margin: 18px 0 4px;
  color: #c0cce6;
  text-transform: capitalize;
}
.subscription-copy h2 {
  font-size: clamp(1.7rem, 2.1vw, 2.45rem);
  margin-bottom: 20px;
  letter-spacing: -0.04em;
}
.subscription-progress {
  max-width: 420px;
  font-size: 0.88rem;
  color: #c4cde1;
}
progress {
  width: 100%;
  height: 8px;
  display: block;
  margin: 8px 0;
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
  margin-top: 14px;
}
.subscription-tags span {
  font-size: 0.76rem;
  padding: 5px 9px;
  border-radius: 8px;
  background: #ffffff0d;
}
.subscription-actions .button {
  margin-top: 12px;
}
.cabinet-main .no-subscription {
  min-height: 340px;
  background: #0b1531 url('/art/v2/empty-sub.webp') right center / auto 100%
    no-repeat;
}
.no-subscription h2,
.no-subscription p {
  max-width: 65%;
}
.no-subscription h2 {
  font-size: clamp(2rem, 3vw, 3rem);
  margin: 24px 0 12px;
}
@media (max-width: 820px) {
  .cabinet-main .subscription-hero {
    background-image: url('/art/v2/overview-mobile.webp');
  }
  .subscription-actions {
    display: grid;
    margin-top: 14px;
  }
  .subscription-actions .button {
    margin: 0;
    min-height: 50px;
    justify-content: center;
  }
  .subscription-copy {
    max-width: none;
  }
  .subscription-copy h2 {
    max-width: 76%;
  }
  .shield {
    width: 30%;
    top: 12px;
  }
  .subscription-tags {
    margin-top: 18px;
  }
}
.subscription-progress small {
  float: right;
}
.subscription-progress {
  max-width: 440px;
}
.tier-tag {
  text-transform: capitalize;
}
.cabinet-main .no-subscription {
  min-height: 420px;
  padding: clamp(24px, 3vw, 48px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
}
.cabinet-main .no-subscription {
  background:
    url('/art/v2/onboarding-ring.webp') right -250px center / auto 155%
      no-repeat,
    url('/art/v2/empty-sub.webp') center/100% 100%;
}
.no-subscription h2 {
  line-height: 1.04;
  letter-spacing: -0.04em;
}
.no-subscription em {
  color: #8acbff;
  font-style: normal;
}
.no-subscription p {
  max-width: min(100%, 520px);
  font-size: 1.05rem;
}
@media (max-width: 820px) {
  .tier-tag {
    display: none;
  }
  .cabinet-main .no-subscription {
    background-size: auto 78%;
    background-position: 160% center;
    background-image:
      linear-gradient(90deg, #080d21f2, #080d21aa),
      url('/art/v2/empty-sub.webp');
  }
}
</style>
