<script setup>
import BaseInput from './BaseInput.vue'

const amount = defineModel({ type: String, default: '' })

const editing = /^\d*(?:[.,]\d{0,2})?$/

function beforeInput(event) {
  const input = event.target

  if (
    event.isComposing ||
    event.data == null ||
    !event.inputType.startsWith('insert')
  )
    return

  const next =
    input.value.slice(0, input.selectionStart) +
    event.data +
    input.value.slice(input.selectionEnd)

  if (!editing.test(next)) event.preventDefault()
}

function update(event) {
  if (editing.test(event.target.value)) amount.value = event.target.value
  else event.target.value = amount.value
}
</script>
<template>
  <BaseInput
    :model-value="amount"
    inputmode="decimal"
    pattern="[0-9]+([.,][0-9]{1,2})?"
    :format-message="$t('field_validation_amount')"
    @beforeinput="beforeInput"
    @input="update"
  >
    <template #control-end><slot name="control-end" /></template>
  </BaseInput>
</template>
