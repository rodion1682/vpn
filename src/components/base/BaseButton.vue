<script setup>
import { RouterLink } from 'vue-router'
import SelectionMark from './SelectionMark.vue'

defineProps({
  variant: { type: String, default: 'secondary' },
  tone: String,
  type: { type: String, default: 'button' },
  to: [String, Object],
  href: String,
  small: Boolean,
  wide: Boolean,
  showSelection: { type: Boolean, default: true },
})

const styles = {
  primary: 'button primary',
  secondary: 'button',
  pill: 'pill',
  text: 'text-btn',
  link: 'text-link',
  plain: '',
}
</script>
<template>
  <component
    :is="to != null ? RouterLink : href != null ? 'a' : 'button'"
    v-bind="to != null ? { to } : href != null ? { href } : { type }"
    :class="[
      styles[variant],
      'selection-control',
      {
        small,
        wide,
        'button-danger': tone === 'danger',
        'button-danger-solid': tone === 'danger-solid',
      },
    ]"
  >
    <slot />
    <SelectionMark
      v-if="
        showSelection &&
        ($attrs['aria-pressed'] === true || $attrs['aria-selected'] === true)
      "
    />
  </component>
</template>

<style scoped>
.text-link {
  justify-self: start;
  border-bottom: 1px solid transparent;
  color: #9db8ff;
  font-size: 0.85rem;
  text-decoration: none;
}
.text-link:not(:disabled):is(:hover, :focus-visible) {
  border-bottom-color: currentColor;
  color: #9db8ff;
}
@media (prefers-reduced-motion: no-preference) {
  .text-link {
    transition: border-bottom-color 0.3s ease;
  }
}

.button-danger {
  color: var(--danger-button-text, #ffafc4);
  border: 1px solid var(--danger-button-border, #87334f);
  background: var(--danger-button-fill, #29132988);
}
.button-danger-solid {
  color: #fff;
  border: 1px solid var(--danger-button-border, #ed577b);
  background: var(
    --danger-button-fill,
    linear-gradient(120deg, #de345f, #bc1e50)
  );
}
@media (hover: hover) {
  .button-danger:not(:disabled):hover {
    color: #ffd9e2;
    border-color: #db688d;
    background: #461e37;
    box-shadow: 0 0 15px rgb(232 73 127 / 24%);
  }
  .button-danger-solid:not(:disabled):hover {
    color: #fff;
    border-color: #ff9cb6;
    filter: brightness(1.12);
    box-shadow: 0 0 15px rgb(232 73 127 / 35%);
  }
}
@media (prefers-reduced-motion: no-preference) {
  .button-danger,
  .button-danger-solid {
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease,
      color 0.2s ease,
      box-shadow 0.2s ease,
      filter 0.2s ease;
  }
}
</style>
