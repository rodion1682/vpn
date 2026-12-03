<script setup>
import { periodLabel, trafficLabel } from '@/features/subscription/catalog'
import { computed } from 'vue'
import BaseAsyncValue from '@/components/base/BaseAsyncValue.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import { useDisplay } from '@/composables/useDisplay'
import { useBuilder } from '@/features/subscription/builder'

defineEmits(['edit'])
defineProps({ readonly: Boolean })
const store = useBuilder()
const { t, money, months, country } = useDisplay()

// Sum the amounts already quoted by the server, keeping each currency separate.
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

const rows = computed(() => {
  const { choice, options, selectedCountries, selectedTier, plan } = store
  const baseCodes = new Set(
    store.locations.filter(row => row.is_included).map(row => row.country_code),
  )
  const extraCountries = selectedCountries.filter(
    row => !baseCodes.has(row.country_code),
  )
  const countryDetail =
    baseCodes.size && extraCountries.length
      ? t('baseCountriesCount', { count: baseCodes.size }) +
        ' + ' +
        extraCountries.map(country).join(', ')
      : selectedCountries.map(country).join(', ')
  const device = options.device_limits.find(
    row => row.limit === choice.device_limit,
  )
  const traffic = options.traffic_packages.find(
    row => row.gb === choice.traffic_gb,
  )
  const selections = [
    {
      id: 'period',
      kind: 'plan',
      label: t('term'),
      detail: plan && periodLabel(plan),
    },
    {
      id: 'tier',
      kind: 'tier',
      label: t('tier'),
      value: selectedTier?.name,
      included: selectedTier?.price_per_month?.amount === 0,
    },
    {
      id: 'locations',
      kind: 'location',
      label: t('countries'),
      value: selectedCountries.length,
      detail: countryDetail || t('noSelection'),
      included: selectedCountries.length > 0 && !choice.location_ids.length,
    },
    {
      id: 'devices',
      kind: 'devices',
      label: t('devices'),
      value: device && t('ticketDevices', device.limit),
      included: device?.price_per_month?.amount === 0,
    },
    {
      id: 'traffic',
      kind: 'traffic',
      label: t('traffic'),
      value:
        choice.traffic_gb &&
        trafficLabel(choice.traffic_gb) + t('prices.perMonth'),
      included: traffic?.price_per_month?.amount === 0,
    },
  ]
  const lines = store.quote?.lines ?? []
  for (const row of selections) {
    const section =
      row.kind === 'plan'
        ? 'plans'
        : row.kind === 'location'
          ? 'locations'
          : 'options'
    if (store.sections[section] !== 'ready') {
      row.value = null
      row.detail = ''
    }
    const matching = lines.filter(line => line.kind === row.kind)
    row.price =
      lineTotal(matching) ||
      (store.quote && row.included ? t('locationIncluded') : '')
    const [line] = matching
    if (
      !row.detail &&
      matching.length === 1 &&
      line.unit_price &&
      line.quantity > 0
    ) {
      row.detail =
        money(line.unit_price) +
        ' × ' +
        (line.quantity === plan?.months ? months(line.quantity) : line.quantity)
    }
  }
  const additional = lines.filter(
    line => !selections.some(row => row.kind === line.kind),
  )
  return [
    ...selections,
    ...additional.map(line => ({
      label:
        line.kind === 'minimum_charge'
          ? t('line_minimum_charge')
          : line.kind === 'discount' || line.kind === 'promo_code'
            ? t('line_discount')
            : t('line_other'),
      price: money(line.amount),
    })),
  ]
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
          <span class="sr-only">{{ t('edit') }}: </span>{{ row.label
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
