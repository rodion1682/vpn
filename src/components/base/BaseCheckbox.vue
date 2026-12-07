<script setup>
import SelectionMark from './SelectionMark.vue'

defineProps({ disabled: Boolean, name: String, required: Boolean })

const checked = defineModel({ type: Boolean })
</script>
<template>
  <label>
    <slot />
    <span class="checkbox-mark">
      <input
        v-model="checked"
        type="checkbox"
        :name="name"
        :required="required"
        :disabled="disabled"
      />
      <SelectionMark v-if="checked" />
    </span>
  </label>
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
  width: 20px;
  height: 20px;
  border: 1px solid #738aa7;
  border-radius: 6px;
  cursor: pointer;
}
label:has(input:enabled):hover input {
  outline: 1px solid #809bd2;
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
input:checked {
  border-radius: 50%;
  border-color: transparent;
}
</style>
