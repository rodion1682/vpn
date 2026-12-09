<script setup>
defineProps({ open: Boolean })
</script>

<template>
  <div class="disclosure-panel" :class="{ 'is-open': open }" :inert="!open">
    <div class="disclosure-content"><slot /></div>
  </div>
</template>

<style scoped>
.disclosure-panel {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
}

.disclosure-panel.is-open {
  grid-template-rows: 1fr;
  visibility: visible;
}

.disclosure-content {
  min-height: 0;
  overflow: clip;
}

@media (prefers-reduced-motion: no-preference) {
  .disclosure-panel {
    transition:
      grid-template-rows 500ms ease,
      visibility 500ms;
  }
}
</style>
