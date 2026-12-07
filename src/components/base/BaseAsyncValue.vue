<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  state: { type: String, required: true },
  value: [String, Number],
  width: { type: String, default: '6ch' },
})

const { t } = useI18n()
</script>

<template>
  <span v-if="state === 'loading'" class="pending-value" aria-busy="true">
    <i class="skeleton-line" :style="{ width }" aria-hidden="true"></i>
    <span class="sr-only">{{ t('common_loading') }}</span>
  </span>
  <span v-else-if="state === 'ready' && value != null && value !== ''">{{
    value
  }}</span>
  <small v-else class="value-unavailable">{{ t('common_empty') }}</small>
</template>
