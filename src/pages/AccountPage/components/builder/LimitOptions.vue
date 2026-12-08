<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import { trafficLabel } from '@/utils/subscriptionCatalog'
import BaseRadio from '@/components/base/BaseRadio.vue'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import OptionBlock from './OptionBlock.vue'
import { useDisplay } from '@/composables/useDisplay'

defineProps({
  id: String,
  title: String,
  hint: String,
  step: Number,
  options: Array,
  valueKey: String,
  unit: String,
  state: String,
})
defineEmits(['retry'])

const selected = defineModel({ type: Number })

const { t, money } = useDisplay()
</script>

<template>
  <OptionBlock :id="id" :title="title" :hint="hint" :art="id" :step="step">
    <BaseAsyncNotice
      v-if="state !== 'ready' || !options.length"
      :state="state"
      @retry="$emit('retry')"
    >
      <template #loading>
        <CabinetSkeleton
          layout="options"
          :count="unit ? 8 : 4"
          :columns="unit ? 4 : 2"
        />
      </template>
    </BaseAsyncNotice>
    <fieldset v-else class="segmented" :aria-label="title">
      <BaseRadio
        v-for="option in options"
        :key="option[valueKey]"
        v-model="selected"
        :name="id"
        :show-selection="false"
        :value="option[valueKey]"
      >
        {{ unit ? trafficLabel(option[valueKey]) : option[valueKey] }}
        <small v-if="option.price_per_month?.amount">{{
          '+' + money(option.price_per_month)
        }}</small><small
          v-else-if="option.price_per_month?.amount === 0"
          class="included-rate"
          >{{ t('prices_included') }}</small
        >
      </BaseRadio>
    </fieldset>
    <slot />
  </OptionBlock>
</template>
