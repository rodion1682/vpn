<script setup>
import { computed, onUpdated, ref, useAttrs, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFieldValidation } from '@/composables/useFieldValidation'
import BaseFieldFeedback from './BaseFieldFeedback.vue'
import SvgIcon from '../icons/SvgIcon.vue'
import {
  EyeIcon,
  EyeOffIcon,
  MailIcon,
  UserIcon,
  SearchIcon,
  LockIcon,
  LinkIcon,
  GiftIcon,
  TagIcon,
  PhoneIcon,
} from '../icons'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  icon: String,
  success: Boolean,
  successMessage: String,
  validateSuccess: { type: Boolean, default: true },
  formatMessage: String,
  rangeMessage: String,
  multiline: Boolean,
  id: String,
  label: String,
  hint: String,
  error: String,
  type: { type: String, default: 'text' },
})
const value = defineModel({ type: [String, Number] })

const { t } = useI18n()
const input = ref(null)
const generatedId = useId()
const attrs = useAttrs()
const passwordVisible = ref(false)

const iconsByType = {
  email: MailIcon,
  search: SearchIcon,
  password: LockIcon,
  url: LinkIcon,
  tel: PhoneIcon,
}
const iconsByName = {
  given_name: UserIcon,
  first_name: UserIcon,
  last_name: UserIcon,
  referral_code: GiftIcon,
  promo_code: TagIcon,
}

const icon = computed(
  () =>
    props.icon ||
    iconsByType[props.type] ||
    iconsByName[attrs.name] ||
    (['given-name', 'family-name', 'name'].includes(attrs.autocomplete)
      ? UserIcon
      : null),
)

const fieldId = computed(() => props.id || generatedId)
const inputType = computed(() =>
  props.type === 'password' && passwordVisible.value ? 'text' : props.type,
)

const { touched, validationMessage, validate, refresh } = useFieldValidation(
  input,
  value,
  () => ({ format: props.formatMessage, range: props.rangeMessage }),
)

function fieldError() {
  if (validationMessage.value) return validationMessage.value
  if (props.error) return props.error
  if (attrs['aria-invalid'] === true || attrs['aria-invalid'] === 'true')
    return t('field_validation_server')
  return ''
}

function hasSuccess(error = fieldError()) {
  if (error) return false
  if (props.success) return true
  if (!props.validateSuccess || !touched.value) return false

  const field = input.value
  return (
    Boolean(String(value.value ?? '').trim()) &&
    !field?.readOnly &&
    !field?.disabled
  )
}

function fieldAttributes() {
  const id = fieldId.value
  const error = fieldError()
  const descriptions = [
    attrs['aria-describedby'],
    props.hint && !value.value && !error && id + '-hint',
    error && id + '-error',
    hasSuccess(error) && id + '-success',
  ]

  return {
    ...attrs,
    id,
    'aria-invalid': error ? true : attrs['aria-invalid'],
    'aria-describedby': descriptions.filter(Boolean).join(' ') || undefined,
  }
}

function togglePasswordVisibility() {
  passwordVisible.value = !passwordVisible.value
}

onUpdated(refresh)

defineExpose({
  focus: options => input.value?.focus(options),
  select: () => input.value?.select(),
})
</script>

<template>
  <div class="base-field">
    <div v-if="label" class="field-heading">
      <label :for="fieldId">{{ label }}</label>
      <slot name="label-action" />
    </div>
    <div
      class="field-control"
      :class="{ leading: icon, secret: type === 'password' }"
    >
      <SvgIcon v-if="icon" class="leading-icon" :icon="icon" />
      <textarea
        v-if="multiline"
        ref="input"
        v-model="value"
        v-bind="fieldAttributes()"
        class="base-input field-textarea"
        :class="{ success: hasSuccess() }"
        @blur="validate"
        @invalid="validate"
        @input="refresh"
      />
      <input
        v-else
        ref="input"
        v-model="value"
        v-bind="fieldAttributes()"
        :type="inputType"
        class="base-input"
        :class="{ success: hasSuccess() }"
        @blur="validate"
        @invalid="validate"
        @input="refresh"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="eye"
        :disabled="$attrs.disabled"
        :aria-label="
          passwordVisible
            ? $t('password_visibility_hide')
            : $t('password_visibility_show')
        "
        :aria-controls="fieldId"
        @click="togglePasswordVisibility"
      >
        <SvgIcon :icon="passwordVisible ? EyeOffIcon : EyeIcon" />
      </button>
      <slot name="control-end" />
    </div>
    <BaseFieldFeedback v-if="fieldError()" :id="fieldId + '-error'" error>
      {{ fieldError() }}
    </BaseFieldFeedback>
    <BaseFieldFeedback v-else-if="hasSuccess()" :id="fieldId + '-success'">
      {{ successMessage || $t('field_validation_valid') }}
    </BaseFieldFeedback>
    <small v-else-if="hint && !value" :id="fieldId + '-hint'">{{ hint }}</small>
  </div>
</template>
<style scoped>
.base-field {
  display: grid;
  gap: 8px;
  min-width: 0;
  font-size: 0.9rem;
}
.base-input {
  width: 100%;
  min-height: 45px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--field-fill, #0c1525);
  padding: 12px 15px;
}
.base-input:enabled:where(:not([aria-invalid='true'], .success)):hover {
  border-color: #617593;
}
.base-input:disabled {
  color: var(--muted);
  opacity: 0.56;
  cursor: default;
}
.base-input[aria-invalid='true'] {
  border-color: #ff688e;
  background-color: #241424;
}
.base-input.success {
  border-color: #159e99;
}
.field-textarea {
  display: block;
  font: inherit;
}
.field-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.field-control {
  position: relative;
  min-width: 0;
}
.field-control.leading input {
  padding-inline-start: 44px;
}
.field-control.secret input {
  padding-inline-end: 46px;
}
.leading-icon,
.eye {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted);
}
.leading-icon {
  inset-inline-start: 15px;
  pointer-events: none;
}
.eye {
  inset-inline-end: 3px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  background: none;
  border: none;
  border-radius: 10px;
}
.eye:enabled:hover {
  color: var(--text);
  background: #ffffff0b;
}
.base-input::placeholder {
  color: #91a2c6;
  opacity: 1;
}
.base-input:focus:where(:not([aria-invalid='true'])) {
  background-color: var(--field-focus-fill);
}
.base-input:focus {
  outline: 2px solid #6f9cff;
  outline-offset: 1px;
}
.base-input[aria-invalid='true']:focus {
  outline-color: #ff688e;
}
.base-input.success:focus {
  outline-color: #159e99;
}
@media (forced-colors: active) {
  .leading-icon,
  .eye {
    color: ButtonText;
  }
}
</style>
