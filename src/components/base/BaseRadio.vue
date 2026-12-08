<script setup>
import SelectionMark from './SelectionMark.vue'

defineProps({
  name: { type: String, required: true },
  value: { type: [String, Number], required: true },
  disabled: Boolean,
  showSelection: { type: Boolean, default: true },
})

const selected = defineModel({ type: [String, Number] })
</script>
<template>
  <label class="selection-control" :class="{ chosen: selected === value }">
    <input
      v-model="selected"
      type="radio"
      class="sr-only"
      :name="name"
      :value="value"
      :disabled="disabled"
    />
    <SelectionMark v-if="showSelection" :selected="selected === value" />
    <slot />
  </label>
</template>
<style scoped>
label:not(.chosen):has(input:enabled):hover {
  box-shadow: inset 0 0 0 1px #809bd2;
}
label:has(input:enabled):active {
  filter: brightness(0.88);
}
label:has(input:disabled) {
  cursor: default;
  opacity: 0.55;
}
</style>
