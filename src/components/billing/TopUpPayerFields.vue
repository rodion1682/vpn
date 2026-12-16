<script setup>
import BaseInput from '@/components/base/BaseInput.vue'
import { useDisplay } from '@/composables/useDisplay'

defineProps({
  values: { type: Object, required: true },
  invalid: { type: Array, required: true },
  requiredFields: { type: Array, required: true },
})
const emit = defineEmits(['edit'])

const { t } = useDisplay()

const fields = [
  {
    name: 'first_name',
    label: 'payer_first_name',
    autocomplete: 'given-name',
    maxLength: 64,
  },
  {
    name: 'last_name',
    label: 'payer_last_name',
    autocomplete: 'family-name',
    maxLength: 64,
  },
  {
    name: 'address',
    label: 'payer_address',
    autocomplete: 'address-line1',
    maxLength: 255,
    wide: true,
  },
  {
    name: 'city',
    label: 'payer_city',
    autocomplete: 'address-level2',
    maxLength: 64,
  },
  {
    name: 'zip_code',
    label: 'payer_zip_code',
    autocomplete: 'postal-code',
    maxLength: 16,
  },
  {
    name: 'country',
    label: 'payer_country',
    autocomplete: 'country',
    pattern: '[A-Za-z]{2}',
    maxLength: 2,
    format: 'payer_country_format',
  },
  {
    name: 'phone',
    label: 'payer_phone',
    autocomplete: 'tel',
    type: 'tel',
    pattern: String.raw`\+?[0-9 \(\)\-]{5,31}`,
    maxLength: 32,
    format: 'payer_phone_format',
  },
]
</script>

<template>
  <fieldset class="payer-fields">
    <legend>{{ t('payer_details') }}</legend>
    <div class="payer-grid">
      <div
        v-for="field in fields"
        :key="field.name"
        :class="{ 'wide-field': field.wide }"
      >
        <BaseInput
          :name="field.name"
          :label="t(field.label)"
          :type="field.type"
          :autocomplete="'billing ' + field.autocomplete"
          :maxlength="field.maxLength"
          :pattern="field.pattern"
          :format-message="field.format ? t(field.format) : undefined"
          :model-value="values[field.name] || ''"
          :aria-invalid="invalid.includes(field.name)"
          :required="requiredFields.includes(field.name)"
          :error="
            invalid.includes(field.name) &&
            requiredFields.includes(field.name) &&
            !values[field.name]?.trim()
              ? t('field_validation_required')
              : undefined
          "
          @update:model-value="emit('edit', field.name, $event)"
        />
      </div>
    </div>
  </fieldset>
</template>

<style scoped>
.payer-fields {
  min-width: 0;
  border: 0;
  padding: 0;
}
.payer-fields legend {
  margin-bottom: 10px;
  font-size: 0.9rem;
  font-weight: 600;
}
.payer-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 12px;
}
.payer-grid > div {
  min-width: 0;
}
.wide-field {
  grid-column: 1 / -1;
}
@media (max-width: 440px) {
  .payer-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
