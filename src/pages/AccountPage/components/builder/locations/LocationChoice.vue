<script setup>
import { computed } from 'vue'
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { LockIcon } from '@/components/icons/index.js'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'

const props = defineProps({ row: { type: Object, required: true } })

const store = useBuilder()
const { t, money, country } = useDisplay()

const locked = computed(
  () =>
    !props.row.is_included &&
    !props.row.available_tiers.includes(store.choice.tier),
)
const tierNames = computed(() =>
  props.row.available_tiers
    .map(
      code =>
        store.options.tiers.find(tier => tier.tier === code)?.name ?? code,
    )
    .join(', '),
)
</script>
<template>
  <BaseCheckbox
    class="location"
    :class="{ included: row.is_included, locked }"
    :model-value="row.is_included || store.choice.location_ids.includes(row.id)"
    :disabled="row.is_included || locked"
    @update:model-value="store.toggleLocation(row)"
  >
    <BaseCountryFlag :code="row.country_code" />
    <span class="location-name">
      <strong class="location-title" :title="country(row)">{{
        country(row)
      }}</strong>
      <span class="location-meta">
        <small class="location-city" :title="row.city">{{ row.city }}</small>
        <span v-if="!row.is_included" class="location-price">{{
          t('common_monthly_surcharge', { price: money(row.price_per_month) })
        }}</span>
        <span v-else class="location-price">{{
          t('common_location_included')
        }}</span>
      </span>
      <small v-if="locked" class="location-tier"
        ><SvgIcon :icon="LockIcon" />
        {{
          tierNames
            ? t('common_location_tiers', { tiers: tierNames })
            : t('common_location_unavailable')
        }}</small
      >
    </span>
  </BaseCheckbox>
</template>
