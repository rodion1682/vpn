<script setup>
import { nextTick } from 'vue'
import { fieldIssue } from '@/utils/fieldValidation'

const emit = defineEmits(['submit'])

async function submit(event) {
  const invalid = Array.from(event.currentTarget.elements).filter(fieldIssue)

  if (!invalid.length) {
    emit('submit', event)
    return
  }

  for (const field of invalid) field.dispatchEvent(new Event('invalid'))
  await nextTick()
  invalid[0].focus()
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <slot />
  </form>
</template>
