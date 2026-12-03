<script setup>
import BaseRadio from '@/components/base/BaseRadio.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { BoltIcon, CreditCardIcon } from '@/components/icons'

defineProps({ methods: { type: Array, required: true }, busy: Boolean })

const method = defineModel({ type: String, required: true })
</script>
<template>
  <fieldset class="method-list">
    <legend>{{ $t('paymentMethod.heading') }}</legend>
    <BaseRadio
      v-for="m in methods"
      :key="m.code"
      v-model="method"
      name="topup-method"
      :value="m.code"
      class="method-option"
      :disabled="busy"
    >
      <span class="radio-marker" aria-hidden="true"></span>
      <span class="method-icon"
        ><SvgIcon :icon="m.code === 'sbp' ? BoltIcon : CreditCardIcon"
      /></span>
      <span
        ><b>{{ m.code === 'card' ? $t('paymentMethod.card') : m.title }}</b
        ><small v-if="m.code === 'sbp'">{{ $t('paymentMethod.bankApp') }}</small
        ><small v-else-if="m.code === 'card'">{{
          $t('paymentMethod.gateway')
        }}</small></span
      >
    </BaseRadio>
  </fieldset>
</template>
<style scoped>
.method-list {
  min-width: 0;
  border: 0;
  padding: 0;
}

.method-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  color: inherit;
  background: #ffffff12;
  border-radius: 12px;
}
.method-list {
  display: grid;
  gap: 8px;
  font-size: 0.875rem;
}
.method-list legend {
  margin-bottom: 8px;
}
.method-option {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  min-height: 64px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #ffffff0b;
  cursor: pointer;
}
.method-option.chosen {
  border-color: #577fc1;
  background: linear-gradient(115deg, #182e56, #0a1f2c);
}
.method-option:focus-within {
  outline: 2px solid #82aaff;
  outline-offset: 2px;
}
.radio-marker {
  width: 22px;
  height: 22px;
  border: 2px solid #7d89a4;
  border-radius: 50%;
  flex: none;
}
.chosen .radio-marker {
  border-color: #8faeff;
  background: radial-gradient(circle, #82a6ff 0 42%, transparent 46%);
}
.method-option small {
  display: block;
  color: #a3b2ce;
  font-size: 0.76rem;
}
</style>
