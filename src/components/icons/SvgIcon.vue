<script setup>
defineProps({ icon: { type: String, required: true } })
</script>

<template>
  <svg
    class="svg-icon"
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path :d="icon" />
  </svg>
</template>

<style scoped>
.svg-icon {
  display: inline-block;
  flex: none;
  vertical-align: -0.125em;
}
</style>
