<script setup>
import { RouterLink } from 'vue-router'

defineProps({
  variant: { type: String, default: 'secondary' },
  type: { type: String, default: 'button' },
  to: [String, Object],
  href: String,
  small: Boolean,
  wide: Boolean,
})

const styles = {
  primary: 'button primary',
  secondary: 'button',
  pill: 'pill',
  text: 'text-btn',
  plain: '',
}
</script>
<template>
  <component
    :is="to != null ? RouterLink : href != null ? 'a' : 'button'"
    v-bind="to != null ? { to } : href != null ? { href } : { type }"
    :class="[styles[variant], { small, wide }]"
    ><slot
  /></component>
</template>
