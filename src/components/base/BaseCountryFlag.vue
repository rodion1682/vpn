<script setup>
import { computed } from 'vue'

const props = defineProps({
  code: { type: String, required: true },
  label: { type: String, default: '' },
})

const flags = import.meta.glob('/node_modules/flag-icons/flags/4x3/*.svg', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})

const src = computed(
  () =>
    flags[
      '/node_modules/flag-icons/flags/4x3/' + props.code.toLowerCase() + '.svg'
    ],
)
</script>

<template>
  <img
    v-if="src"
    class="country-flag"
    :src="src"
    :alt="label"
    width="26"
    height="26"
    loading="lazy"
  />
  <span
    v-else
    class="country-flag"
    :aria-hidden="!label"
    :aria-label="label || undefined"
    :role="label ? 'img' : undefined"
    >{{ code }}</span
  >
</template>

<style scoped>
.country-flag {
  display: inline-grid;
  place-items: center;
  flex: none;
  aspect-ratio: 1;
  border-radius: 50%;
  object-fit: cover;
  width: var(--flag-size, 30px);
  height: var(--flag-size, 30px);
  background: #182440;
  font-size: 0.65rem;
}
</style>
