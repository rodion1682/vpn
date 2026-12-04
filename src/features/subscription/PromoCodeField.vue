<script setup>
import { ref, watch, onScopeDispose } from 'vue'
import { api } from '@/services/apiClient'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'

const props = defineProps({ currency: String, invalid: Boolean })
const active = defineModel({ type: String, default: '' })

const input = ref(active.value)
const busy = ref(false)
const failed = ref(false)
let controller

watch(() => props.currency, resetPromoCode)

function resetPromoCode() {
  controller?.abort()
  busy.value = false
  active.value = ''
  input.value = ''
  failed.value = false
}

onScopeDispose(() => controller?.abort())

async function apply() {
  if (busy.value || !input.value) return

  const code = input.value.trim()

  busy.value = true
  failed.value = false

  const request = new AbortController()

  controller = request
  try {
    const result = await api(
      '/promocode/check?' + new URLSearchParams({ promo_code: code }),
      { currency: props.currency, signal: request.signal },
    )
    if (result?.valid === false) throw new Error('Invalid code')
    if (!request.signal.aborted) active.value = code
  } catch {
    if (!request.signal.aborted) failed.value = true
  } finally {
    if (!request.signal.aborted) busy.value = false
  }
}

function remove() {
  active.value = ''
  input.value = ''
  failed.value = false
}
</script>
<template>
  <form class="promo-field" @submit.prevent="apply">
    <BaseInput
      v-model.trim="input"
      :label="$t('promo.label')"
      name="promo_code"
      :success="!!active && !failed && !invalid"
      :readonly="!!active || busy"
      maxlength="64"
      :aria-invalid="failed || invalid"
    />
    <BaseButton v-if="active" @click="remove">{{
      $t('promo.clear')
    }}</BaseButton>
    <BaseButton v-else type="submit" :disabled="busy || !input">{{
      $t('promo.apply')
    }}</BaseButton>
    <small
      v-if="active && !failed && !invalid"
      role="status"
      class="promo-success"
      >{{ $t('promo.applied') }}</small
    >
    <small v-if="failed || invalid" role="status">{{
      $t('promo.failed')
    }}</small>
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
