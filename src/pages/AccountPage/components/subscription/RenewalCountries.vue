<script setup>
import { computed, ref, useId, useTemplateRef } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'

const props = defineProps({
  included: { type: Array, required: true },
  extras: { type: Array, required: true },
  allowed: { type: Array, required: true },
})
const selected = defineModel({ type: Array, required: true })

const { t, country } = useDisplay()
const editorId = useId()
const trigger = useTemplateRef('trigger')
const expanded = ref(false)

const chosen = computed(() =>
  props.allowed.filter(row => selected.value.includes(row.id)),
)
const summary = computed(() =>
  chosen.value.length ? chosen.value : props.included,
)

const locationsByCountry = computed(() => {
  const counts = new Map()
  for (const { country_code: code } of [...props.included, ...props.extras])
    counts.set(code, (counts.get(code) ?? 0) + 1)
  return counts
})

function countryLabel(row) {
  const name = country(row)
  return row.city && locationsByCountry.value.get(row.country_code) > 1
    ? name + ' · ' + row.city
    : name
}

function selectCountry(id, checked) {
  selected.value = checked
    ? [...selected.value, id]
    : selected.value.filter(selectedId => selectedId !== id)
}

function closeEditor(event) {
  if (!expanded.value) return
  expanded.value = false
  event.preventDefault()
  event.stopPropagation()
  trigger.value?.$el.focus()
}
</script>

<template>
  <div class="renewal-countries" @keydown.esc="closeEditor">
    <div class="country-summary">
      <span v-if="expanded && chosen.length" class="country-empty">{{
        t('site_country_count', chosen.length)
      }}</span>
      <span v-else-if="expanded" class="country-empty">{{
        t('renewal_countries_included_only')
      }}</span>
      <ul v-else-if="summary.length" class="country-chips">
        <li v-for="row in summary" :key="row.id" class="country-chip">
          <BaseCountryFlag :code="row.country_code" />
          <span>{{ countryLabel(row) }}</span>
        </li>
      </ul>
      <span v-else class="country-empty">{{
        t('renewal_countries_included_only')
      }}</span>
      <BaseButton
        v-if="extras.length"
        ref="trigger"
        variant="plain"
        class="country-edit"
        :aria-label="
          t(expanded ? 'renewal_countries_hide' : 'renewal_countries_edit')
        "
        :aria-expanded="expanded"
        :aria-controls="editorId"
        @click="expanded = !expanded"
        >{{ t(expanded ? 'common_hide' : 'common_edit') }}</BaseButton
      >
      <BaseButton
        v-else
        to="/account/countries"
        variant="plain"
        class="country-edit"
        :aria-label="t('renewal_countries_edit')"
        >{{ t('common_edit') }}</BaseButton
      >
    </div>

    <fieldset
      v-if="extras.length"
      v-show="expanded"
      :id="editorId"
      class="country-editor"
    >
      <legend class="sr-only">{{ t('renewal_countries_edit') }}</legend>
      <BaseCheckbox
        v-for="row in extras"
        :key="row.id"
        name="renew-location"
        class="country-option"
        :disabled="!allowed.includes(row)"
        :model-value="allowed.includes(row) && selected.includes(row.id)"
        @update:model-value="selectCountry(row.id, $event)"
      >
        <BaseCountryFlag :code="row.country_code" />
        <span class="country-option-copy">
          {{ countryLabel(row) }}
          <small v-if="!allowed.includes(row)">{{
            t('renewal_country_unavailable')
          }}</small>
        </span>
      </BaseCheckbox>
    </fieldset>
    <BaseButton
      v-if="expanded"
      to="/account/countries"
      variant="plain"
      class="country-edit"
      >{{ t('add_ons_countries') }}</BaseButton
    >
  </div>
</template>

<style scoped>
.renewal-countries,
.country-chips {
  min-width: 0;
}
.country-summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
}
.country-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.country-chip,
.country-editor :deep(.country-option) {
  --flag-size: 24px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.country-chip {
  border-radius: 20px;
  padding: 4px 9px 4px 4px;
  background: #ffffff0c;
  font-size: 0.81rem;
  color: #dce5f8;
}
.country-empty {
  font-size: 0.84rem;
  color: var(--muted);
}
.country-edit {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  min-height: 36px;
  padding-inline: 6px;
  color: #9db8ff;
  font-size: 0.84rem;
  white-space: nowrap;
}
.country-edit:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.country-editor {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(195px, 100%), 1fr));
  min-width: 0;
  gap: 6px;
  margin: 6px 0 0;
  padding: 8px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #ffffff08;
}
.country-editor :deep(.country-option) {
  min-height: 44px;
  padding: 6px 10px;
  border: 1px solid transparent;
  border-radius: 9px;
  cursor: pointer;
}
.country-editor :deep(.country-option:has(input:checked)) {
  border-color: #5273ab;
  background: #182b47;
}
.country-editor :deep(.country-option:hover:has(input:enabled)) {
  background: #213658;
}
.country-editor :deep(.checkbox-mark) {
  margin-inline-start: auto;
}
.country-option-copy {
  min-width: 0;
}
.country-option-copy small {
  display: block;
  color: var(--muted);
  font-size: 0.75rem;
}
.country-edit:focus-visible,
.country-editor :deep(.country-option:has(input:focus-visible)) {
  outline: 2px solid #a6c4ff;
  outline-offset: 2px;
}
@media (pointer: coarse) {
  .country-edit {
    min-height: 44px;
  }
}
</style>
