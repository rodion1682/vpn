<script setup>
import { computed, ref, useId } from 'vue'
import { useFieldValidation } from '@/composables/useFieldValidation'
import BaseFieldFeedback from './BaseFieldFeedback.vue'
import SelectionMark from './SelectionMark.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  disabled: Boolean,
  name: String,
  required: Boolean,
  error: String,
  requiredMessage: String,
})

const checked = defineModel({ type: Boolean })
const input = ref(null)
const errorId = useId()
const { validationMessage, validate } = useFieldValidation(input, checked)
const feedback = computed(() => {
  if (props.error) return props.error
  return validationMessage.value
    ? props.requiredMessage || validationMessage.value
    : ''
})
</script>
<template>
  <label v-bind="$attrs">
    <slot />
    <span class="checkbox-mark">
      <input
        ref="input"
        v-model="checked"
        type="checkbox"
        :name="name"
        :required="required"
        :disabled="disabled"
        :aria-invalid="feedback ? true : undefined"
        :aria-describedby="feedback ? errorId : undefined"
        @invalid="validate"
      />
      <SelectionMark checkbox :selected="checked" />
    </span>
  </label>
  <BaseFieldFeedback v-if="feedback" :id="errorId" error>
    {{ feedback }}
  </BaseFieldFeedback>
</template>
<style scoped>
.checkbox-mark {
  --selection-mark-size: 20px;
  display: grid;
  place-items: center;
  flex: none;
}
.checkbox-mark > * {
  grid-area: 1 / 1;
}
input {
  appearance: none;
  position: relative;
  z-index: 1;
  width: var(--selection-mark-size);
  height: var(--selection-mark-size);
  border-radius: 30%;
  cursor: pointer;
}
label:hover input:enabled:not([aria-invalid='true']) + .selection-mark {
  --checkbox-border: #8ca2c8;
}
label:has(input:enabled):active .checkbox-mark {
  filter: brightness(0.8);
}
label:has(input:disabled) {
  cursor: default;
  opacity: 0.55;
}
input:disabled {
  cursor: default;
}
input[aria-invalid='true'] + .selection-mark {
  --checkbox-border: #ff688e;
}
</style>
