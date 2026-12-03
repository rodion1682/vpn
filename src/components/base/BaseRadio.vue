<script setup>
import SvgIcon from '../icons/SvgIcon.vue'
import { CheckIcon } from '../icons/index.js'

defineProps({
  name: { type: String, required: true },
  value: { type: [String, Number], required: true },
  disabled: Boolean,
  showCheck: Boolean,
})

const selected = defineModel({ type: [String, Number] })
</script>
<template>
  <label :class="{ chosen: selected === value }">
    <input
      v-model="selected"
      type="radio"
      class="sr-only"
      :name="name"
      :value="value"
      :disabled="disabled"
    />
    <span
      v-if="showCheck && selected === value"
      class="selection-mark"
      aria-hidden="true"
      ><SvgIcon :icon="CheckIcon"
    /></span>
    <slot />
  </label>
</template>
