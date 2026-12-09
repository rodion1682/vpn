<script setup>
import CabinetSkeleton from '@/pages/AccountPage/components/CabinetSkeleton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseCountryFlag from '@/components/base/BaseCountryFlag.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseDisclosurePanel from '@/components/base/BaseDisclosurePanel.vue'
import SvgIcon from '@/components/icons/SvgIcon.vue'
import { CloseIcon } from '@/components/icons/index.js'
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue'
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
const phoneLayout = window.matchMedia('(max-width: 820px)')
const compact = ref(phoneLayout.matches)
const expandButton = useTemplateRef('expandButton')

function updateLayout(event) {
  compact.value = event.matches
}

function closeExtraLocations(event) {
  if (!compact.value || !expanded.value) return
  event.preventDefault()
  event.stopPropagation()
  expanded.value = false
  expandButton.value?.$el.focus()
}

onMounted(() => phoneLayout.addEventListener('change', updateLayout))
onUnmounted(() => phoneLayout.removeEventListener('change', updateLayout))

watch([region, query], collapseLocations)

function collapseLocations() {
  expanded.value = false
}

const regionCounts = computed(() => {
  const counts = new Map()
  for (const location of store.locations) {
    const code = locationRegion(location)
    counts.set(code, (counts.get(code) ?? 0) + 1)
  }
  return counts
})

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
const orderedLocations = computed(() => [
  ...included.value,
  ...store.locations.filter(row => !row.is_included),
])
const searchTerm = computed(() => query.value.trim().toLocaleLowerCase())
const filtered = computed(() => orderedLocations.value.filter(matchesFilters))

function matchesFilters(row) {
  const code = locationRegion(row)
  if (region.value && code !== region.value) return false
  if (!searchTerm.value) return true

  return [
    country(row),
    row.country_name,
    row.city,
    row.country_code,
    regionName(code, t),
  ].some(text => text?.toLocaleLowerCase().includes(searchTerm.value))
}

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
      <div v-if="regionCounts.size" class="filter-links">
        <BaseButton
          variant="pill"
          :show-selection="false"
          :aria-pressed="!region"
          @click="region = ''"
          >{{ t('site_filters_all') }}</BaseButton
        >
        <BaseButton
          v-for="[code, count] in regionCounts"
          :key="code"
          variant="pill"
          :show-selection="false"
          :aria-pressed="region === code"
          @click="region = code"
        >
          {{ regionName(code, t) }} <small>{{ count }}</small>
        </BaseButton>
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
        @keydown.esc="closeExtraLocations"
      >
        <LocationChoice
          v-for="row in filtered.slice(0, 6)"
          :key="row.id"
          :row="row"
        />
        <BaseDisclosurePanel
          v-if="filtered.length > 6"
          class="more-locations"
          :open="!compact || expanded || Boolean(searchTerm)"
        >
          <LocationChoice
            v-for="row in filtered.slice(6)"
            :key="row.id"
            :row="row"
          />
        </BaseDisclosurePanel>
      </div>
      <p v-else class="muted" role="status">{{ t('common_none') }}</p>
      <BaseButton
        v-if="filtered.length > 6 && !searchTerm"
        ref="expandButton"
        class="expand-countries"
        variant="text"
        aria-controls="builder-locations-list"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
        @keydown.esc="closeExtraLocations"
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
@media (min-width: 821px) {
  .more-locations,
  .more-locations :deep(.disclosure-content) {
    display: contents;
  }
}

@media (max-width: 820px) {
  .phone-country-count {
    display: inline;
  }
  .desktop-country-hint {
    display: none;
  }
  .more-locations {
    grid-column: 1 / -1;
  }
  .more-locations :deep(.disclosure-content) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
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
