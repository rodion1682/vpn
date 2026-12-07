<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
import CustomTrafficInput from '@/components/subscription/CustomTrafficInput.vue'
import { computed } from 'vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import { periodLabel, trafficLabel } from '@/utils/subscriptionCatalog'

const store = useBuilder()
const { t, money, country } = useDisplay()

const devices = computed(() =>
  store.options.device_limits.map(row => ({
    value: row.limit,
    label: t('common_ticket_devices', row.limit),
  })),
)
const traffic = computed(() =>
  store.options.traffic_packages.map(row => ({
    value: row.gb,
    label: trafficLabel(row.gb) + t('prices_per_month'),
  })),
)
</script>

<template>
  <article
    v-enter-view
    class="glass preview-options"
    :aria-label="t('preview_options_configure')"
  >
    <fieldset>
      <legend>{{ t('common_term') }}</legend>
      <BaseAsyncNotice
        v-if="store.sections.plans !== 'ready'"
        :state="store.sections.plans"
        @retry="store.reload"
      />
      <div v-else class="preview-periods">
        <BaseRadio
          v-for="plan in store.plans"
          :key="plan.period"
          name="sample-period"
          :value="plan.period"
          v-model="store.choice.period"
        >
          <span v-if="plan.is_popular" class="preview-badge">{{
            t('common_popular')
          }}</span>
          <span>{{ periodLabel(plan) }}</span>
          <strong>{{ money(plan.price) }}</strong>
          <small v-if="plan.price_per_month"
            >{{ money(plan.price_per_month) }}
            {{ t('subscription_hero_per_month') }}</small
          >
        </BaseRadio>
      </div>
    </fieldset>
    <fieldset>
      <legend>{{ t('common_tier') }}</legend>
      <BaseAsyncNotice
        v-if="store.sections.options !== 'ready'"
        :state="store.sections.options"
        @retry="store.reload"
      />
      <div v-else class="preview-tiers">
        <BaseRadio
          v-for="tier in store.options.tiers"
          :key="tier.tier"
          name="sample-tier"
          :value="tier.tier"
          :model-value="store.choice.tier"
          @update:model-value="store.selectTier"
        >
          <strong>{{ tier.name }}</strong>
          <small
            ><b v-if="tier.price_per_month">{{
              tier.price_per_month.amount
                ? '+' + money(tier.price_per_month) + t('prices_per_month')
                : t('prices_included')
            }}</b>
            {{ tier.description || tier.features?.[0] }}</small
          >
        </BaseRadio>
      </div>
    </fieldset>
    <fieldset>
      <legend>
        {{ t('common_countries') }} · {{ store.selectedCountries.length }}
      </legend>
      <BaseAsyncNotice
        v-if="store.sections.locations !== 'ready'"
        :state="store.sections.locations"
        @retry="store.reload"
      />
      <div v-else class="preview-flags">
        <BaseButton
          variant="plain"
          v-for="row in store.locations"
          :key="row.id"
          type="button"
          :disabled="
            row.is_included || !row.available_tiers.includes(store.choice.tier)
          "
          :aria-pressed="
            row.is_included || store.choice.location_ids.includes(row.id)
          "
          @click="store.toggleLocation(row)"
        >
          <BaseCountryFlag :code="row.country_code" />{{ country(row) }}
          <small v-if="row.is_included">{{ t('prices_included') }}</small><span
            v-else-if="!row.available_tiers.includes(store.choice.tier)"
            class="tier-note"
            >Premium</span
          >
        </BaseButton>
      </div>
      <p v-if="store.removed.length" role="status" class="tier-feedback">
        {{ t('preview_options_unavailable') }}
        {{ store.removed.map(row => country(row)).join(', ') }}.
      </p>
    </fieldset>
    <div v-if="store.sections.options === 'ready'" class="preview-limits">
      <div>
        <span>{{ t('common_devices') }}</span>
        <BaseSelect
          v-if="devices.length"
          v-model="store.choice.device_limit"
          :options="devices"
          :label="t('common_devices')"
        >
          <b>{{ t('common_ticket_devices', store.choice.device_limit) }}</b>
        </BaseSelect>
      </div>
      <div>
        <span>{{ t('common_traffic') }}</span>
        <BaseSelect
          v-if="traffic.length"
          :model-value="store.choice.traffic_gb ?? ''"
          @update:model-value="store.choice.traffic_gb = $event"
          :options="traffic"
          :label="t('common_traffic')"
        >
          <b>{{
            store.choice.traffic_gb
              ? trafficLabel(store.choice.traffic_gb) + t('prices_per_month')
              : t('preview_options_select_volume')
          }}</b>
        </BaseSelect>
      </div>
    </div>
    <CustomTrafficInput v-if="store.sections.options === 'ready'" />
  </article>
</template>

<style scoped>
.preview-options {
  --desktop-fill: url('/art/v2/preview-options.webp');
  height: 100%;
  min-width: 0;
  padding: clamp(20px, 2.1vw, 30px);
  display: grid;
  align-content: space-between;
  gap: 24px;
}
fieldset {
  min-width: 0;
}
legend {
  font-size: 1.04rem;
  font-weight: 650;
  margin-bottom: 16px;
}
.preview-periods,
.preview-tiers,
.preview-limits {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 100px), 1fr));
  gap: 10px;
}
.preview-tiers,
.preview-limits {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.preview-periods label,
.preview-tiers label,
.preview-limits > div {
  position: relative;
  border: 1px solid var(--line);
  padding: 14px;
  border-radius: 16px;
  background: #ffffff0b;
  min-width: 0;
}
.preview-options label {
  cursor: pointer;
  display: grid;
  gap: 4px;
  align-content: start;
}
.preview-options label:hover {
  background: #ffffff14;
}
.preview-options label.chosen {
  border-color: #7498e3;
  background: linear-gradient(120deg, #24458899, #13535b66);
}
.preview-options label:has(input:focus-visible) {
  outline: 2px solid #a7c7ff;
  outline-offset: 3px;
}
.preview-periods label > span:not(.preview-badge, .selection-mark) {
  font-size: 0.86rem;
  font-weight: 600;
}
.preview-options strong {
  font-size: 1.3rem;
}
.preview-periods strong {
  margin-top: 12px;
}
.preview-options small {
  font-size: 0.77rem;
  color: var(--muted);
}
.preview-badge {
  position: absolute;
  left: 10px;
  top: -11px;
  background: #48ded3;
  color: #071827;
  border-radius: 20px;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 2px 8px;
}
.preview-options :deep(.selection-mark) {
  position: absolute;
  top: 8px;
  right: 6px;
  --selection-mark-size: 18px;
}
.preview-tiers :deep(.selection-mark) {
  --selection-mark-size: 26px;
  position: static;
  grid-area: 1 / 2;
  align-self: center;
}
.preview-periods .chosen {
  padding-inline-end: 28px;
}
.preview-tiers label {
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 8px;
  overflow-wrap: anywhere;
}
.preview-tiers label > strong {
  grid-area: 1 / 1;
}
.preview-tiers label > small {
  grid-column: 1 / -1;
}
.preview-flags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.preview-flags button {
  --selection-mark-size: 14px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 10px 4px 4px;
  border: 1px solid var(--line);
  border-radius: 24px;
  background: #ffffff09;
  font-size: 0.8rem;
}
.preview-flags button[aria-pressed='true'] {
  border-color: #6681b7;
  background: #23467c88;
}
.preview-flags button:disabled[aria-pressed='false'] {
  opacity: 0.62;
  border-style: dashed;
}
.preview-flags small {
  color: #57e7d8;
  font-size: 0.64rem;
}
.tier-note {
  color: var(--muted);
  font-size: 0.64rem;
}
.preview-flags :deep(.country-flag) {
  --flag-size: 24px;
}
.preview-limits > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 12px;
}
.preview-limits > div > span {
  color: var(--muted);
  font-size: 0.83rem;
}
.preview-limits :deep(.pill) {
  background: none;
  border: none;
  padding: 6px;
}
@media (max-width: 480px) {
  .preview-tiers :deep(.selection-mark) {
    --selection-mark-size: 18px;
  }
  .preview-periods {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .preview-limits {
    grid-template-columns: 1fr;
  }
}
.tier-feedback {
  font-size: 0.84rem;
  margin-top: 10px;
}
@media (max-width: 800px) {
  .preview-limits :deep(.base-select:has([aria-expanded='true'])) {
    flex-basis: 100%;
  }
  .preview-limits :deep(ul) {
    position: static;
    margin-top: 6px;
  }
}
</style>
