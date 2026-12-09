<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'

const props = defineProps({
  options: { type: Array, required: true },
  queued: [String, Number],
  pending: { type: Array, required: true },
  blocked: Boolean,
})
const emit = defineEmits(['choose'])

const { monthlyOptionPrice } = useDisplay()

function unavailable(value) {
  return (
    props.blocked || props.queued === value || props.pending.includes(value)
  )
}

function choose(option) {
  if (!unavailable(option.value)) emit('choose', option.item)
}
</script>

<template>
  <BaseButton
    v-for="option in options"
    :key="option.value"
    type="button"
    variant="plain"
    class="direct-option"
    :aria-pressed="queued === option.value"
    :aria-disabled="unavailable(option.value)"
    :aria-busy="pending.includes(option.value)"
    :show-selection="false"
    @click="choose(option)"
  >
    <b>{{ option.label }}</b>
    <small v-if="option.price">{{ monthlyOptionPrice(option.price) }}</small>
  </BaseButton>
</template>

<style scoped>
.direct-option {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 0;
  min-width: 0;
  min-height: 44px;
  padding: 4px;
  border: 1px solid transparent;
  border-radius: 10px;
  text-align: center;
  overflow-wrap: anywhere;
}

.direct-option[aria-pressed='true'] {
  background: #20386b;
  border-color: #759aff;
}

.direct-option[aria-busy='true'] {
  opacity: 0.65;
}

.direct-option[aria-disabled='true'] {
  cursor: default;
}

.direct-option[aria-disabled='false']:hover {
  background: #202b44;
}
</style>
