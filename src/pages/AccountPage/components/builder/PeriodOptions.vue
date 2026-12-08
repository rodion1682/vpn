<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { periodLabel } from '@/utils/subscriptionCatalog'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import OptionBlock from './OptionBlock.vue'

const { t, money } = useDisplay()
const store = useBuilder()
</script>

<template>
  <OptionBlock
    id="period"
    :title="t('common_term')"
    :hint="t('periods_choose')"
    art="period"
    :step="1"
  >
    <BaseAsyncNotice
      v-if="store.sections.plans !== 'ready' || !store.plans.length"
      :state="store.sections.plans"
      @retry="store.reload"
    >
      <template #loading>
        <CabinetSkeleton
          layout="options"
          :count="5"
          :columns="5"
          class="plan-skeleton"
        />
      </template>
    </BaseAsyncNotice>
    <fieldset v-else class="plan-grid" :aria-label="t('common_term')">
      <BaseRadio
        v-for="plan in store.plans"
        :key="plan.period"
        class="choice-card"
        name="period"
        v-model="store.choice.period"
        :value="plan.period"
      >
        <span v-if="plan.is_popular" class="popular">{{
          t('common_popular')
        }}</span>
        <span v-else-if="plan.is_new" class="popular new-term">{{
          t('periods_new_badge')
        }}</span>
        <strong>{{ periodLabel(plan) }}</strong>
        <b>{{ money(plan.price) }}</b>
        <small v-if="plan.price_per_month"
          >{{ money(plan.price_per_month) }}{{ t('prices_per_month') }}</small
        >
        <small
          v-else-if="
            plan.duration?.unit === 'week' && plan.duration.value === 1
          "
          >{{ t('periods_per_week') }}</small
        >
      </BaseRadio>
    </fieldset>
  </OptionBlock>
</template>

<style scoped>
.plan-skeleton {
  --skeleton-option-height: 102px;
}
.new-term {
  background: white;
  color: #0a1732;
}
</style>
