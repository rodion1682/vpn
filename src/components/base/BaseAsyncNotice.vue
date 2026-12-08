<script setup>
import BaseLoadError from './BaseLoadError.vue'
import { useI18n } from 'vue-i18n'

defineProps({ state: { type: String, required: true } })
defineEmits(['retry'])

const { t } = useI18n()
</script>
<template>
  <div
    v-if="state === 'loading'"
    :class="{ skeleton: !$slots.loading }"
    role="status"
  >
    <span class="sr-only">{{ t('common_loading') }}</span>
    <slot name="loading">
      <i aria-hidden="true"></i>
      <i aria-hidden="true"></i>
    </slot>
  </div>
  <BaseLoadError v-else-if="state === 'error'" @retry="$emit('retry')" />
  <p v-else class="muted">{{ t('common_no_offers') }}</p>
</template>
