<script setup>
import { computed, ref } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import BaseCheckbox from '@/components/base/BaseCheckbox.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import BaseInput from '@/components/base/BaseInput.vue'

const props = defineProps({
  options: { type: Array, required: true },
  disabled: Boolean,
})
const selected = defineModel({ type: Array, required: true })

const { t, money } = useDisplay()
const search = ref('')
const visible = computed(() => {
  const keyword = search.value.trim().toLocaleLowerCase()
  return props.options.filter(row =>
    [row.label, row.note].some(value =>
      value?.toLocaleLowerCase().includes(keyword),
    ),
  )
})

function selectCountry(id, checked) {
  selected.value = checked
    ? [...selected.value, id]
    : selected.value.filter(selectedId => selectedId !== id)
}
</script>

<template>
  <div class="upgrade-country-picker">
    <BaseInput
      v-if="options.length"
      v-model="search"
      type="search"
      :aria-label="t('add_ons_search')"
      :placeholder="t('add_ons_search')"
    />
    <ul
      v-if="visible.length"
      class="country-list"
      :aria-label="t('account_countries')"
    >
      <li v-for="row in visible" :key="row.key">
        <BaseCheckbox
          class="country-option"
          :class="{ queued: row.queued }"
          :disabled="disabled || row.locked || row.queued"
          :model-value="row.queued || selected.includes(row.key)"
          @update:model-value="selectCountry(row.key, $event)"
        >
          <BaseCountryFlag :code="row.flag" />
          <span class="country-name">
            <b>{{ row.label }}</b>
            <small v-if="row.note">{{ row.note }}</small>
            <small v-if="row.queued" class="queued-note">{{
              t('account_upgrade_in_cart')
            }}</small>
            <small v-else-if="row.locked">{{
              t('account_upgrade_country_premium')
            }}</small>
          </span>
          <small v-if="row.monthly?.amount" class="country-price">
            {{ money(row.monthly) }}{{ t('prices_per_month') }}
          </small>
        </BaseCheckbox>
      </li>
    </ul>
    <p v-else>
      {{ t(options.length ? 'common_none' : 'add_ons_no_countries') }}
    </p>
  </div>
</template>

<style scoped>
.upgrade-country-picker {
  min-width: 0;
}
.country-list {
  display: grid;
  gap: 6px;
  max-height: 23rem;
  margin: 10px 0 0;
  padding: 2px 6px 2px 2px;
  overflow-y: auto;
  list-style: none;
}
.country-list :deep(.country-option) {
  --flag-size: 24px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 7px 9px;
  border: 1px solid var(--line);
  border-radius: 12px;
}
.country-list :deep(.country-option:has(input:checked)) {
  border-color: #759aff;
  background: #20386b;
}
.country-list :deep(.country-option.queued) {
  border-color: #427c7b;
  background: #142a3b;
  opacity: 1;
}
.country-list :deep(.country-option:has(input:focus-visible)) {
  outline: 2px solid #a6c4ff;
}
.country-name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.country-name small {
  display: block;
}
.country-name .queued-note {
  color: #58dfd0;
}
.country-name small,
.country-price {
  color: var(--muted);
  font-size: 0.76rem;
}
</style>
