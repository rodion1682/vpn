<script setup>
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { platforms } from './platforms'

defineProps({
  available: { type: Array, required: true },
  modelValue: String,
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="filter-links">
    <BaseButton
      v-for="code in available"
      :key="code"
      variant="pill"
      :show-selection="false"
      :aria-pressed="code === modelValue"
      @click="emit('update:modelValue', code)"
    >
      <SvgIcon v-if="platforms[code]" :icon="platforms[code].icon" />{{
        platforms[code]?.name || code
      }}
    </BaseButton>
  </div>
</template>
