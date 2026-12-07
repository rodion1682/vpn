<script setup>
import { ref, watch } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

const props = defineProps({ currency: String, state: String, invalid: Boolean })
const active = defineModel({ type: String, default: '' })

const input = ref(active.value)
watch(() => props.currency, remove)

function apply() {
  const code = input.value.trim()
  if (!active.value && code) active.value = code
}

function remove() {
  active.value = ''
  input.value = ''
}
</script>
<template>
  <form class="promo-field" @submit.prevent="apply">
    <BaseInput
      v-model.trim="input"
      :label="$t('promo.label')"
      name="promo_code"
      :success="!!active && state === 'ready' && !invalid"
      :readonly="!!active"
      maxlength="32"
      :aria-invalid="invalid"
    />
    <BaseButton v-if="active" @click="remove">{{
      $t('promo.clear')
    }}</BaseButton>
    <BaseButton v-else type="submit" :disabled="!input">{{
      $t('promo.apply')
    }}</BaseButton>
    <small
      v-if="active && state === 'ready' && !invalid"
      role="status"
      class="promo-success"
      >{{ $t('promo.applied') }}</small
    >
    <small v-if="invalid" role="status">{{ $t('promo.failed') }}</small>
  </form>
</template>
<style scoped>
.promo-field {
  display: flex;
  align-items: end;
  gap: 8px;
  flex-wrap: wrap;
}
.promo-field .base-field {
  flex: 1 1 120px;
}
.promo-field small {
  flex-basis: 100%;
}
.promo-success {
  color: #51ddcb;
}
</style>
