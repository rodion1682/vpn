<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CloseIcon } from '@/components/icons/index.js'
import { computed, ref, watch } from 'vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'
import BaseAsyncNotice from '@/components/base/BaseAsyncNotice.vue'
import OptionBlock from '../OptionBlock.vue'
import { locationRegion, regionName } from '@/pages/AccountPage/utils/regions'
import LocationChoice from './LocationChoice.vue'

const store = useBuilder()
const { t, country, locale } = useDisplay()
const query = ref('')
const region = ref('')
const expanded = ref(false)

watch([region, query], collapseLocations)

function collapseLocations() {
  expanded.value = false
}

const regions = computed(() => [
  ...new Set(store.locations.map(locationRegion).filter(Boolean)),
])

const included = computed(() => store.locations.filter(row => row.is_included))
const includedHint = computed(() => {
  if (store.sections.locations !== 'ready') return ''
  if (!included.value.length) return t('common_no_included_countries')
  const countries = new Set(included.value.map(country))
  return t('common_included_countries', {
    countries: new Intl.ListFormat(locale.value).format(countries),
  })
})
const selected = computed(() =>
  store.locations.filter(row => store.choice.location_ids.includes(row.id)),
)
const filtered = computed(() => {
  const term = query.value.trim().toLocaleLowerCase()
  const ordered = [
    ...included.value,
    ...store.locations.filter(row => !row.is_included),
  ]
  return ordered
    .filter(row => !region.value || locationRegion(row) === region.value)
    .filter(row =>
      [
        country(row),
        row.country_name,
        row.city,
        row.country_code,
        regionName(locationRegion(row), t),
      ].some(text => text?.toLocaleLowerCase().includes(term)),
    )
})

function chipName(row) {
  const multipleCities = store.locations.some(
    other => other.country_code === row.country_code && other.id !== row.id,
  )

  return multipleCities && row.city
    ? country(row) + ' · ' + row.city
    : country(row)
}
</script>
<template>
  <OptionBlock
    id="locations"
    :title="t('common_countries')"
    :hint="includedHint"
    art="locations"
    :step="3"
  >
    <template #heading
      >{{ t('common_countries')
      }}<span class="phone-country-count">
        · {{ store.selectedCountries.length }}</span
      ></template
    >
    <template #hint>
      <span class="desktop-country-hint">{{ includedHint }}</span>
      <span class="phone-country-count"
        >{{ t('country_picker_base_countries') }} {{ included.length }}</span
      >
    </template>
    <BaseAsyncNotice
      v-if="store.sections.locations !== 'ready' || !store.locations.length"
      :state="store.sections.locations"
      @retry="store.reload"
    >
      <template #loading>
        <CabinetSkeleton layout="fields" :count="1" />
        <CabinetSkeleton layout="options" :count="6" :columns="3" />
      </template>
    </BaseAsyncNotice>
    <template v-else>
      <div class="location-search">
        <BaseInput
          v-model="query"
          type="search"
          :aria-label="t('common_search')"
          :placeholder="t('common_search')"
        />
      </div>
      <div v-if="regions.length" class="filter-links">
        <BaseButton
          variant="pill"
          :show-selection="false"
          :aria-pressed="!region"
          @click="region = ''"
          >{{ t('site_filters_all') }}</BaseButton
        >
        <BaseButton
          v-for="code in regions"
          :key="code"
          variant="pill"
          :show-selection="false"
          :aria-pressed="region === code"
          @click="region = code"
          >{{ regionName(code, t) }}
          <small>{{
            store.locations.filter(row => locationRegion(row) === code).length
          }}</small></BaseButton
        >
      </div>
      <div v-if="selected.length" class="chips">
        <span>{{ t('common_selected') }}</span>
        <BaseButton
          variant="plain"
          v-for="row in selected"
          :key="row.id"
          type="button"
          :aria-label="t('common_remove_country', { country: chipName(row) })"
          @click="store.toggleLocation(row)"
        >
          <BaseCountryFlag :code="row.country_code" /> {{ chipName(row) }}
          <SvgIcon :icon="CloseIcon" />
        </BaseButton>
      </div>
      <div
        v-if="filtered.length"
        id="builder-locations-list"
        class="location-list"
        :class="{ compact: !expanded && !query.trim() }"
      >
        <LocationChoice v-for="row in filtered" :key="row.id" :row="row" />
      </div>
      <p v-else class="muted" role="status">{{ t('common_none') }}</p>
      <BaseButton
        v-if="filtered.length > 6 && !query.trim()"
        class="expand-countries"
        variant="text"
        aria-controls="builder-locations-list"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
        >{{
          expanded
            ? t('country_picker_collapse')
            : t('country_picker_show_more') +
              ' ' +
              t('site_country_count', filtered.length - 6)
        }}</BaseButton
      >
    </template>
  </OptionBlock>
</template>

<style scoped>
.location-search + .filter-links {
  margin-block-start: 12px;
}
.phone-country-count,
.expand-countries {
  display: none;
}
@media (max-width: 820px) {
  .phone-country-count {
    display: inline;
  }
  .desktop-country-hint {
    display: none;
  }
  .compact :deep(.location:nth-child(n + 7)) {
    display: none;
  }
  .expand-countries {
    display: inline-flex;
    margin-top: 12px;
  }
  .filter-links {
    display: flex;
    flex-wrap: nowrap;
    overflow-x: auto;
    min-width: 0;
    gap: 6px;
    padding: 2px 0 6px;
    scrollbar-width: thin;
  }
  .filter-links button {
    flex: none;
  }
  .chips {
    display: none;
  }
}
</style>
