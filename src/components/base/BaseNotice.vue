<script setup>
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CheckIcon, InfoIcon, WarningIcon } from '@/components/icons'

defineProps({
  tone: {
    type: String,
    default: 'info',
    validator: value => ['info', 'success', 'error'].includes(value),
  },
  title: String,
  message: String,
})

const icons = {
  info: InfoIcon,
  success: CheckIcon,
  error: WarningIcon,
}
</script>

<template>
  <div
    class="base-notice"
    :class="'notice-' + tone"
    :role="tone === 'error' ? 'alert' : 'status'"
  >
    <span class="notice-symbol" aria-hidden="true">
      <SvgIcon :icon="icons[tone]" />
    </span>
    <div class="notice-content">
      <strong v-if="title" class="notice-title">{{ title }}</strong>
      <div v-if="message || $slots.default" class="notice-message">
        {{ message }}
        <slot />
      </div>
      <div v-if="$slots.actions" class="notice-actions">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.base-notice {
  --notice-background: #101d34;
  --notice-border: #344a70;
  --notice-icon-background: #1b2b47;
  --notice-icon: #9db8ff;
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px 16px;
  border: 1px solid var(--notice-border);
  border-radius: 16px;
  background: var(--notice-background);
  color: var(--ink);
  text-align: start;
  overflow-wrap: anywhere;
}
.notice-success {
  --notice-background: #0b202b;
  --notice-border: #18504f;
  --notice-icon-background: #12313b;
  --notice-icon: #51e4c4;
}
.notice-error {
  --notice-background: #241727;
  --notice-border: #65324a;
  --notice-icon-background: #332237;
  --notice-icon: #ff7597;
}
.notice-symbol {
  display: grid;
  place-items: center;
  width: 2.5rem;
  aspect-ratio: 1;
  border-radius: 11px;
  background: var(--notice-icon-background);
  color: var(--notice-icon);
}
.notice-symbol :deep(svg) {
  width: 18px;
  height: 18px;
}
.notice-content {
  min-width: 0;
  display: grid;
  gap: 3px;
  font-size: 0.875rem;
  line-height: 1.45;
}
.notice-title {
  color: var(--ink);
  font-size: 0.9375rem;
  font-weight: 650;
}
.notice-message {
  color: var(--ink);
}
.notice-title + .notice-message {
  color: var(--muted);
}
.notice-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
}
.notice-actions :deep(.button) {
  margin: 3px 0 0;
}
</style>
