<script setup>
import SvgIcon from '../icons/SvgIcon.vue'
import { CheckIcon } from '../icons'

defineProps({
  selected: { type: Boolean, default: true },
  checkbox: Boolean,
})
</script>
<template>
  <span
    class="selection-mark"
    :class="{ 'is-selected': selected, 'is-checkbox': checkbox }"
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
.is-checkbox {
  border-radius: 30%;
  border-color: var(--checkbox-border, #687285);
}
.is-checkbox.is-selected {
  border-color: transparent;
  background: linear-gradient(135deg, #4580ff, #19c5c6);
  color: #fff;
  box-shadow:
    inset 0 1px rgb(255 255 255 / 24%),
    0 4px 12px rgb(54 116 255 / 48%);
}
.svg-icon {
  width: 76%;
  height: 76%;
  stroke-width: 3;
}
.is-checkbox .svg-icon {
  width: 58%;
  height: 58%;
}
@media (forced-colors: active) {
  .is-checkbox {
    forced-color-adjust: none;
    border-color: ButtonText;
  }
  .is-selected,
  .is-checkbox.is-selected {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
    box-shadow: none;
    border-color: HighlightText;
  }
}
</style>
