<script setup>
import { periodLabel, trafficLabel } from '@/utils/subscriptionCatalog'
import { computed } from 'vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/stores/subscriptionBuilder'

defineEmits(['edit'])
defineProps({ readonly: Boolean })

const store = useBuilder()
const { t, money, months, country } = useDisplay()

function lineTotal(lines) {
  const amounts = new Map()

  for (const line of lines) {
    const { currency, amount } = line.amount
    amounts.set(currency, (amounts.get(currency) ?? 0) + amount)
  }
  return [...amounts]
    .map(([currency, amount]) => money({ currency, amount }))
    .join(' + ')
}

function describeCountries(selectedCountries) {
  const baseCodes = new Set(
    store.locations.filter(row => row.is_included).map(row => row.country_code),
  )
  const extraCountries = selectedCountries.filter(
    row => !baseCodes.has(row.country_code),
  )
  if (!baseCodes.size || !extraCountries.length)
    return selectedCountries.map(country).join(', ')
  return (
    t('common_base_countries_count', { count: baseCodes.size }) +
    ' + ' +
    extraCountries.map(country).join(', ')
  )
}

function selectionRows() {
  const { choice, options, selectedCountries, selectedTier, plan } = store
  const device = options.device_limits.find(
    row => row.limit === choice.device_limit,
  )
  const traffic = options.traffic_packages.find(
    row => row.gb === choice.traffic_gb,
  )
  return [
    {
      id: 'period',
      kind: 'plan',
      label: t('common_term'),
      detail: plan && periodLabel(plan),
    },
    {
      id: 'tier',
      kind: 'tier',
      label: t('common_tier'),
      value: selectedTier?.name,
      included: selectedTier?.price_per_month?.amount === 0,
    },
    {
      id: 'locations',
      kind: 'location',
      label: t('common_countries'),
      value: selectedCountries.length,
      detail: describeCountries(selectedCountries) || t('common_no_selection'),
      included: selectedCountries.length > 0 && !choice.location_ids.length,
    },
    {
      id: 'devices',
      kind: 'devices',
      label: t('common_devices'),
      value: device && t('common_ticket_devices', device.limit),
      included: device?.price_per_month?.amount === 0,
    },
    {
      id: 'traffic',
      kind: 'traffic',
      label: t('common_traffic'),
      value:
        choice.traffic_gb &&
        trafficLabel(choice.traffic_gb) + t('prices_per_month'),
      included: traffic?.price_per_month?.amount === 0,
    },
  ]
}

function sectionFor(kind) {
  if (kind === 'plan') return 'plans'
  if (kind === 'location') return 'locations'
  return 'options'
}

function applyQuoteLines(row, lines) {
  if (store.sections[sectionFor(row.kind)] !== 'ready') {
    row.value = null
    row.detail = ''
  }

  const matching = lines.filter(line => line.kind === row.kind)
  row.price =
    lineTotal(matching) ||
    (store.quote && row.included ? t('common_location_included') : '')
  if (row.detail || matching.length !== 1) return
  const [line] = matching
  if (line.unit_price && line.quantity > 0) {
    const quantity =
      line.quantity === store.plan?.months
        ? months(line.quantity)
        : line.quantity
    row.detail = money(line.unit_price) + ' × ' + quantity
  }
}

function extraLineLabel(kind) {
  if (kind === 'minimum_charge') return t('quote_line_minimum_charge')
  if (kind === 'discount' || kind === 'promo_code')
    return t('quote_line_discount')
  return t('quote_line_other')
}

const rows = computed(() => {
  const selections = selectionRows()
  const lines = store.quote?.lines ?? []
  for (const row of selections) applyQuoteLines(row, lines)
  const kinds = new Set(selections.map(row => row.kind))
  const additional = lines
    .filter(line => !kinds.has(line.kind))
    .map(line => ({
      label: extraLineLabel(line.kind),
      price: money(line.amount),
    }))
  return [...selections, ...additional]
})
</script>

<template>
  <dl class="summary-breakdown">
    <div v-for="(row, index) in rows" :key="row.id ?? index">
      <dt>
        <BaseButton
          v-if="row.id && !readonly"
          variant="plain"
          @click="$emit('edit', row.id)"
        >
          <span class="sr-only">{{ t('common_edit') }}: </span>{{ row.label
          }}<template v-if="row.value != null"> · {{ row.value }}</template>
        </BaseButton>
        <template v-else
          >{{ row.label
          }}<template v-if="row.value != null">
            · {{ row.value }}</template
          ></template
        >
      </dt>
      <dd class="row-price">
        <BaseAsyncValue
          v-if="row.price || store.quoteState === 'loading'"
          :state="store.quoteState"
          :value="row.price"
          width="5ch"
        />
      </dd>
      <dd v-if="row.detail" class="row-detail">{{ row.detail }}</dd>
    </div>
  </dl>
</template>
