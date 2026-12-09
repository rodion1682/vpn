<script setup>
import { computed, ref, useId, useTemplateRef } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import BaseDisclosurePanel from '@/components/base/BaseDisclosurePanel.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'

const props = defineProps({
  included: { type: Array, required: true },
  allowed: { type: Array, required: true },
})
const selected = defineModel({ type: Array, required: true })

const { t, country } = useDisplay()
const editorId = useId()
const trigger = useTemplateRef('trigger')
const expanded = ref(false)
const editorOpen = computed(() => expanded.value && props.allowed.length > 0)

const chosen = computed(() =>
  props.allowed.filter(row => selected.value.includes(row.id)),
)
const summary = computed(() =>
  chosen.value.length ? chosen.value : props.included,
)

const locationsByCountry = computed(() => {
  const counts = new Map()
  for (const { country_code: code } of [...props.included, ...props.allowed])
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
  if (!editorOpen.value) return
  expanded.value = false
  event.preventDefault()
  event.stopPropagation()
  trigger.value?.$el.focus()
}
</script>

<template>
  <div class="renewal-countries" @keydown.esc="closeEditor">
    <div class="country-summary">
      <span v-if="editorOpen && chosen.length" class="country-empty">{{
        t('site_country_count', chosen.length)
      }}</span>
      <span v-else-if="editorOpen" class="country-empty">{{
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
        v-if="allowed.length"
        ref="trigger"
        variant="link"
        :aria-label="
          t(expanded ? 'renewal_countries_hide' : 'renewal_countries_select')
        "
        :aria-expanded="expanded"
        :aria-controls="editorId"
        @click="expanded = !expanded"
        >{{
          t(expanded ? 'common_hide' : 'renewal_countries_select')
        }}</BaseButton
      >
    </div>

    <BaseDisclosurePanel
      v-if="allowed.length"
      :id="editorId"
      :open="editorOpen"
    >
      <fieldset class="country-editor">
        <legend class="sr-only">{{ t('renewal_countries_select') }}</legend>
        <BaseCheckbox
          v-for="row in allowed"
          :key="row.id"
          name="renew-location"
          class="country-option"
          :model-value="selected.includes(row.id)"
          @update:model-value="selectCountry(row.id, $event)"
        >
          <BaseCountryFlag :code="row.country_code" />
          <span class="country-option-copy">
            {{ countryLabel(row) }}
          </span>
        </BaseCheckbox>
      </fieldset>
    </BaseDisclosurePanel>
  </div>
</template>

<style scoped>
.renewal-countries,
.country-chips {
  min-width: 0;
}
.country-summary {
  display: grid;
  justify-items: start;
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
.country-editor :deep(.country-option:has(input:focus-visible)) {
  outline: 2px solid #a6c4ff;
  outline-offset: 2px;
}
</style>
