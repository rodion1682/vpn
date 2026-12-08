<script setup>
import { storeToRefs } from 'pinia'
import { computed, onWatcherCleanup, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseInput from '@/components/base/BaseInput.vue'
import { useBuilder } from '@/stores/subscriptionBuilder'

const { t, n } = useI18n()
const store = useBuilder()
const { choice, options, customTrafficDraft, customTrafficIssue } =
  storeToRefs(store)
const rangeId = useId()
const feedback = ref('')

const messages = {
  required: 'field_validation_required',
  format: 'traffic_custom_whole_number',
  range: 'field_validation_range',
  step: 'traffic_custom_step',
}

const limits = computed(() => options.value.custom_traffic)
const inputValue = computed(() => {
  const gb = choice.value.traffic_gb
  return customTrafficDraft.value ?? (gb == null ? '' : gb * 1024)
})
const error = computed(() => {
  const key = messages[feedback.value]
  return key ? t(key, { step: n(limits.value.step_mb) }) : undefined
})

watch([customTrafficDraft, customTrafficIssue], showFeedbackAfterTyping, {
  immediate: true,
})

function showFeedbackAfterTyping([draft, issue]) {
  feedback.value = ''
  if (draft === null) return

  const timer = setTimeout(() => {
    feedback.value = issue || 'valid'
  }, 300)

  onWatcherCleanup(() => clearTimeout(timer))
}
</script>

<template>
  <div v-if="limits?.enabled" class="custom-traffic-field">
    <BaseInput
      :label="t('traffic_units_custom_megabytes')"
      name="traffic_mb"
      inputmode="numeric"
      autocomplete="off"
      :aria-describedby="rangeId"
      :model-value="inputValue"
      :error="error"
      :success="feedback === 'valid'"
      :success-message="t('traffic_custom_valid')"
      @update:model-value="store.editCustomTraffic"
    />
    <small :id="rangeId" class="traffic-range">
      {{
        t('traffic_custom_range', {
          minimum: n(limits.min_mb),
          maximum: n(limits.max_mb),
        })
      }}
    </small>
  </div>
</template>

<style scoped>
.custom-traffic-field {
  display: grid;
  gap: 6px;
  margin-block-start: 12px;
}
.traffic-range {
  color: var(--muted);
  font-size: 0.8rem;
}
</style>
