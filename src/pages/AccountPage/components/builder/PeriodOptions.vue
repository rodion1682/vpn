<script setup>
import { periodLabel } from '@/features/subscription/catalog'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/features/subscription/builder'
import OptionBlock from './OptionBlock.vue'

const { t, money } = useDisplay()
const store = useBuilder()
</script>

<template>
  <OptionBlock
    id="period"
    :title="t('term')"
    :hint="t('periods.choose')"
    art="period"
    :step="1"
  >
    <BaseAsyncNotice
      v-if="store.sections.plans !== 'ready' || !store.plans.length"
      :state="store.sections.plans"
      @retry="store.reload"
    />
    <fieldset v-else class="plan-grid" :aria-label="t('term')">
      <BaseRadio
        v-for="plan in store.plans"
        :key="plan.period"
        class="choice-card"
        show-check
        name="period"
        v-model="store.choice.period"
        :value="plan.period"
      >
        <span v-if="plan.is_popular" class="popular">{{ t('popular') }}</span>
        <span v-else-if="plan.is_new" class="popular new-term">{{
          t('periods.newBadge')
        }}</span>
        <strong>{{ periodLabel(plan) }}</strong>
        <b>{{ money(plan.price) }}</b>
        <small v-if="plan.price_per_month"
          >{{ money(plan.price_per_month) }}{{ t('prices.perMonth') }}</small
        >
        <small
          v-else-if="
            plan.duration?.unit === 'week' && plan.duration.value === 1
          "
          >{{ t('periods.perWeek') }}</small
        >
      </BaseRadio>
    </fieldset>
  </OptionBlock>
</template>

<style scoped>
.new-term {
  background: white;
  color: #0a1732;
}
</style>
