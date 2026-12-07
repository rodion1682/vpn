<script setup>
import SvgIcon from '../icons/SvgIcon.vue'
import { CheckIcon } from '../icons'

defineProps({ selected: { type: Boolean, default: true } })
</script>
<template>
  <span
    class="selection-mark"
    :class="{ 'is-selected': selected }"
    aria-hidden="true"
  >
    <SvgIcon v-if="selected" :icon="CheckIcon" />
  </span>
</template>
<style scoped>
.selection-mark {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: var(--selection-mark-size, 16px);
  aspect-ratio: 1;
  border: 1px solid transparent;
  border-radius: 50%;
  vertical-align: middle;
  pointer-events: none;
}
.is-selected {
  background: #fff;
  color: #2350e0;
  box-shadow: var(--selected-mark-shadow);
}
.svg-icon {
  width: 76%;
  height: 76%;
  stroke-width: 3;
}
@media (forced-colors: active) {
  .is-selected {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
    box-shadow: none;
    border-color: HighlightText;
  }
}
</style>
