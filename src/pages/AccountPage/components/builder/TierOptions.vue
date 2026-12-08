<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import OptionBlock from './OptionBlock.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CheckIcon } from '@/components/icons/index.js'

const { t, money } = useDisplay()
const store = useBuilder()
</script>

<template>
  <OptionBlock
    id="tier"
    :title="t('common_tier')"
    :hint="t('common_tier_help')"
    art="tier"
    :step="2"
  >
    <template #hint
      ><span class="tier-hint">{{ t('common_tier_help') }}</span
      ><span class="phone-tier-detail">{{
        store.selectedTier?.description || t('common_tier_help')
      }}</span></template
    >
    <BaseAsyncNotice
      v-if="store.sections.options !== 'ready' || !store.options.tiers.length"
      :state="store.sections.options"
      @retry="store.reload"
    >
      <template #loading>
        <CabinetSkeleton
          layout="options"
          :count="2"
          :columns="2"
          class="tier-skeleton"
        />
      </template>
    </BaseAsyncNotice>
    <fieldset v-else class="tier-grid" :aria-label="t('common_tier')">
      <BaseRadio
        v-for="tier in store.options.tiers"
        :key="tier.tier"
        class="choice-card"
        name="tier"
        :show-selection="false"
        :model-value="store.choice.tier"
        :value="tier.tier"
        @update:model-value="store.selectTier"
      >
        <span class="tier-heading">
          <span class="tier-name">
            <strong>{{ tier.name }}</strong>
            <span v-if="tier.is_popular" class="popular">{{
              t('common_popular')
            }}</span>
          </span>
          <b v-if="tier.price_per_month.amount > 0" class="tier-price">{{
            t('common_monthly_surcharge', {
              price: money(tier.price_per_month),
            })
          }}</b><b
            v-else-if="tier.price_per_month.amount === 0"
            class="tier-price included-price"
            >{{ t('prices_included') }}</b
          >
        </span>
        <span v-if="tier.description" class="tier-description">{{
          tier.description
        }}</span>
        <ul class="features">
          <li v-for="line in tier.features" :key="line">
            <SvgIcon :icon="CheckIcon" /> {{ line }}
          </li>
        </ul>
      </BaseRadio>
    </fieldset>
  </OptionBlock>
</template>

<style scoped>
.tier-skeleton {
  --skeleton-option-height: 174px;
}
.tier-heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  width: 100%;
}
.tier-name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 7px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.tier-name strong {
  font-size: 1.25rem;
}
.tier-name .popular {
  position: static;
}
.tier-heading .tier-price {
  flex: none;
  white-space: nowrap;
  font-size: 0.8125rem;
}
.tier-description {
  color: var(--muted);
  font-size: 0.875rem;
}
.included-price {
  color: #40d9c9;
}
.phone-tier-detail {
  display: none;
}
@media (max-width: 820px) {
  .tier-skeleton {
    --skeleton-option-height: 52px;
  }
  .tier-hint {
    display: none;
  }
  .phone-tier-detail {
    display: inline;
  }
}
</style>
