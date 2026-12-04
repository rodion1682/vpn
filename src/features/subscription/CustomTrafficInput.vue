<script setup>
import BaseInput from '@/components/base/BaseInput.vue'
import { useBuilder } from '@/stores/subscriptionBuilder'

const store = useBuilder()

function changeTraffic(event) {
  const input = event.target

  store.choice.traffic_gb =
    input.value && input.validity.valid ? input.valueAsNumber / 1024 : null
}
</script>
<template>
  <BaseInput
    v-if="store.options.custom_traffic?.enabled"
    :label="$t('trafficUnits.customMegabytes')"
    type="number"
    inputmode="numeric"
    :min="store.options.custom_traffic.min_mb"
    :max="store.options.custom_traffic.max_mb"
    :step="store.options.custom_traffic.step_mb"
    :model-value="
      store.choice.traffic_gb == null ? '' : store.choice.traffic_gb * 1024
    "
    @input="changeTraffic"
  />
</template>
