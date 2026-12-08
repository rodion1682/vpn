<script setup>
import SvgIcon from '../icons/SvgIcon.vue'
import { CheckIcon, WarningIcon } from '../icons'

defineProps({ error: Boolean })
</script>

<template>
  <small class="field-feedback" :class="{ 'field-feedback-error': error }">
    <SvgIcon :icon="error ? WarningIcon : CheckIcon" />
    <span><slot /></span>
  </small>
</template>

<style scoped>
.field-feedback {
  display: flex;
  align-items: baseline;
  gap: 5px;
  min-width: 0;
  color: #51ddcb;
  overflow-wrap: anywhere;
}
.field-feedback-error {
  color: #ff95ae;
}
.field-feedback svg {
  flex: none;
  width: 1em;
  height: 1em;
  align-self: flex-start;
  margin-top: 0.18em;
}
</style>
