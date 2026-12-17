<script setup>
import BaseForm from '@/components/base/BaseForm.vue'
import { computed, ref, toRef, useId, watch } from 'vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseFormError from '@/components/base/BaseFormError.vue'

const props = defineProps({ currency: String, state: String, invalid: Boolean })
const active = defineModel({ type: String, default: '' })

const currency = toRef(props, 'currency')
const input = ref(active.value)
const field = ref(null)
const errorId = useId()

const enteredCode = computed(() => input.value.trim())
const canApply = computed(
  () => !!enteredCode.value && enteredCode.value !== active.value,
)
const rejected = computed(
  () => props.invalid && enteredCode.value === active.value,
)

watch(currency, reset)
watch(active, syncInput)

function syncInput(code) {
  input.value = code
}

function apply() {
  if (active.value && !props.invalid) return
  if (canApply.value) active.value = enteredCode.value
}

function reset() {
  active.value = ''
  input.value = ''
}

function remove() {
  reset()
  field.value?.focus()
}
</script>
<template>
  <BaseForm class="promo-field" @submit="apply">
    <BaseFormError
      v-if="active && state === 'rate-limited'"
      :id="errorId"
      class="promo-error"
      :title="$t('common_too_many_requests')"
      :message="$t('promo_remove_to_continue')"
    />
    <BaseFormError
      v-else-if="rejected"
      :id="errorId"
      class="promo-error"
      :message="$t('promo_failed')"
    />
    <BaseInput
      ref="field"
      v-model.trim="input"
      :label="$t('promo_label')"
      name="promo_code"
      :validate-success="false"
      :success-message="$t('promo_applied')"
      :error="rejected ? $t('promo_failed') : undefined"
      :success="!!active && state === 'ready' && !invalid"
      :readonly="!!active && !invalid"
      maxlength="32"
      :aria-invalid="rejected"
      :aria-describedby="
        rejected || state === 'rate-limited' ? errorId : undefined
      "
    />
    <BaseButton v-if="!active || invalid" type="submit" :disabled="!canApply">{{
      $t('promo_apply')
    }}</BaseButton>
    <BaseButton v-if="active" @click="remove">{{
      $t('promo_clear')
    }}</BaseButton>
  </BaseForm>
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
.promo-error {
  flex-basis: 100%;
}
</style>
