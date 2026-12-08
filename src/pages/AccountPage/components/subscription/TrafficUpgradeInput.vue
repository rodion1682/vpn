<script setup>
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'

const props = defineProps({
  limits: { type: Object, required: true },
  current: { type: Number, required: true },
  packages: { type: Array, required: true },
  selected: Boolean,
  disabled: Boolean,
})
const emit = defineEmits(['choose'])

const { t, n } = useI18n()
const limitsId = useId()
const draft = ref('')
const edited = ref(false)

const amount = computed(() => {
  const text = draft.value.trim()
  const mb = Number(text)
  return /^\d+$/.test(text) && Number.isSafeInteger(mb) ? mb : null
})

const issue = computed(() => {
  const mb = amount.value
  const { min_mb, max_mb, step_mb } = props.limits

  if (!draft.value.trim()) return 'field_validation_required'
  if (mb === null) return 'traffic_custom_whole_number'
  if (mb < min_mb || mb > max_mb) return 'field_validation_range'
  if (mb <= props.current) return 'traffic_upgrade_above_current'
  if (mb % step_mb !== 0 && !props.packages.includes(mb))
    return 'traffic_custom_step'
  return ''
})

const lower = computed(() => {
  const mb = amount.value
  const step = props.limits.step_mb
  if (mb === null || mb <= props.limits.firstStep) return null
  return Math.min(props.limits.lastStep, (Math.ceil(mb / step) - 1) * step)
})
const higher = computed(() => {
  const mb = amount.value
  const step = props.limits.step_mb
  if (mb === null || mb < props.limits.firstStep) return props.limits.firstStep
  if (mb >= props.limits.lastStep) return null
  return (Math.floor(mb / step) + 1) * step
})

function edit(value) {
  draft.value = String(value)
  edited.value = true
  emit('choose', issue.value ? null : amount.value)
}

function move(value) {
  if (!props.disabled && value !== null) edit(value)
}
</script>

<template>
  <div class="traffic-upgrade-input">
    <div class="upgrade-volume" :class="{ 'is-chosen': selected }">
      <BaseInput
        type="text"
        inputmode="numeric"
        name="traffic_mb"
        autocomplete="off"
        :label="t('traffic_units_custom_megabytes')"
        :model-value="draft"
        :disabled="disabled"
        :aria-describedby="limitsId"
        :error="
          selected && edited && issue
            ? t(issue, { step: n(limits.step_mb) })
            : undefined
        "
        :success="selected && edited && !issue"
        :success-message="t('traffic_custom_valid')"
        @update:model-value="edit"
      />
      <div class="volume-actions">
        <BaseButton
          variant="plain"
          :aria-label="t('traffic_upgrade_decrease')"
          :disabled="disabled || lower === null"
          @click="move(lower)"
          >−</BaseButton
        >
        <BaseButton
          variant="plain"
          :aria-label="t('traffic_upgrade_increase')"
          :disabled="disabled || higher === null"
          @click="move(higher)"
          >+</BaseButton
        >
      </div>
    </div>
    <small :id="limitsId" class="volume-limits">
      {{
        t('traffic_upgrade_limits', {
          step: n(limits.step_mb),
          minimum: n(limits.min_mb),
          maximum: n(limits.max_mb),
        })
      }}
    </small>
  </div>
</template>

<style scoped>
.traffic-upgrade-input {
  display: grid;
  align-content: start;
  gap: 8px;
  min-width: 0;
}
.upgrade-volume {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--option-line);
  border-radius: 16px;
  background: var(--option-fill);
}
.upgrade-volume.is-chosen {
  border-color: var(--selected-line);
  background: var(--selected-fill);
}
.upgrade-volume :deep(input) {
  min-height: 36px;
  padding: 6px 9px;
  font-weight: 650;
}
.volume-actions {
  display: flex;
  gap: 6px;
  padding-top: 21px;
}
.volume-actions button {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #ffffff10;
  font-size: 1.2rem;
}
.volume-actions button:hover:enabled {
  background: #ffffff25;
}
.volume-limits {
  font-size: 0.78rem;
  color: var(--muted);
}
</style>
