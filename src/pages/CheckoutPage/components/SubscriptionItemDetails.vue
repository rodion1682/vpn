<script setup>
import { computed, onWatcherCleanup, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { CartIcon, ChartIcon, LaptopIcon, StarIcon } from '@/components/icons'
import { useDisplay } from '@/composables/useDisplay'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from '@/stores/currency'
import {
  normalizeTrafficInput,
  periodLabel,
  trafficLabel,
} from '@/utils/subscriptionCatalog'
import CheckoutRow from './CheckoutRow.vue'

const props = defineProps({
  item: { type: Object, required: true },
  lines: Array,
  removeLabel: String,
  busy: Boolean,
})
const emit = defineEmits(['remove', 'change'])

const { t, country, money } = useDisplay()
const { selectedCode } = storeToRefs(useCurrencyStore())
const catalog = shallowRef(null)

const config = computed(() => {
  const {
    period,
    tier,
    device_limit,
    traffic_mb,
    traffic_gb,
    locations,
    location_ids,
  } = props.item
  return normalizeTrafficInput({
    period,
    tier,
    device_limit,
    traffic_mb,
    traffic_gb,
    location_ids:
      location_ids ??
      locations
        ?.filter(location => !location.is_included)
        .map(location => location.id),
  })
})

const locations = computed(() => {
  if (props.item.locations) return props.item.locations
  return (
    catalog.value?.locations?.filter(
      location =>
        location.is_included ||
        config.value.location_ids?.includes(location.id),
    ) ?? []
  )
})

const plan = computed(() =>
  catalog.value?.plans?.find(plan => plan.period === config.value.period),
)
const tier = computed(() =>
  catalog.value?.options?.tiers.find(tier => tier.tier === config.value.tier),
)
const canChange = computed(() =>
  Boolean(props.removeLabel && props.item.type === 'new_subscription'),
)

const optionRows = computed(() => {
  const { device_limit, traffic_mb } = config.value
  const options = catalog.value?.options
  const baseTier = includedOption(options?.tiers)
  const baseDevices = includedOption(options?.device_limits)
  const baseTraffic = includedOption(options?.traffic_packages)
  const hasTierUpgrade = baseTier && baseTier.tier !== config.value.tier
  const tierBlocked =
    hasTierUpgrade &&
    config.value.location_ids?.some(
      id =>
        !locations.value
          .find(location => location.id === id)
          ?.available_tiers?.includes(baseTier.tier),
    )

  return [
    {
      key: 'tier',
      title: t('tier'),
      detail: tier.value?.name || config.value.tier,
      note:
        canChange.value && tierBlocked
          ? t('checkoutScreen.tierBlocked')
          : undefined,
      icon: StarIcon,
      change: hasTierUpgrade && !tierBlocked ? { tier: baseTier.tier } : null,
      included: tier.value?.price_per_month?.amount === 0,
    },
    {
      key: 'devices',
      title:
        device_limit && t('cartLines.deviceLimit', { value: device_limit }),
      icon: LaptopIcon,
      change:
        baseDevices && baseDevices.limit !== device_limit
          ? { device_limit: baseDevices.limit }
          : null,
      included: device_limit === baseDevices?.limit,
    },
    {
      key: 'traffic',
      title:
        traffic_mb != null &&
        t('cartLines.traffic', { value: trafficLabel(traffic_mb / 1024) }),
      icon: ChartIcon,
      change:
        baseTraffic && trafficMb(baseTraffic) !== traffic_mb
          ? { traffic_mb: trafficMb(baseTraffic) }
          : null,
      included: traffic_mb === trafficMb(baseTraffic),
    },
  ].filter(row => row.title && (row.key !== 'tier' || row.detail))
})

watch(selectedCode, loadCatalog, { immediate: true })

async function loadCatalog(currency) {
  catalog.value = null
  if (!currency) return

  let stale = false
  onWatcherCleanup(() => {
    stale = true
  })

  const [plans, options, locations] = await Promise.all([
    referenceData('/catalog/plans', currency).catch(() => null),
    referenceData('/catalog/options', currency).catch(() => null),
    referenceData('/catalog/locations', currency).catch(() => null),
  ])
  if (!stale) catalog.value = { plans, options, locations }
}

function includedOption(options) {
  return (
    options?.find(
      option => option.is_default && option.price_per_month?.amount === 0,
    ) ?? options?.find(option => option.price_per_month?.amount === 0)
  )
}

function trafficMb(option) {
  if (option?.mb != null) return option.mb
  return option?.gb != null ? Math.round(option.gb * 1024) : null
}

function amountFor(kind, included = false) {
  if (included) return t('locationIncluded')
  const amount = props.lines?.find(line => line.kind === kind)?.amount
  return amount ? money(amount) : ''
}

function changeConfiguration(fields) {
  emit('change', { ...config.value, ...fields })
}

function removeCountry(location) {
  changeConfiguration({
    location_ids:
      config.value.location_ids?.filter(id => id !== location.id) ?? [],
  })
}
</script>

<template>
  <CheckoutRow
    :title="t('actions.' + item.type)"
    :detail="periodLabel(plan) || plan?.name || config.period"
    :icon="CartIcon"
    :amount="amountFor('plan')"
    :remove-label="removeLabel"
    :busy="busy"
    @remove="emit('remove')"
  />
  <CheckoutRow
    v-for="location in locations"
    :key="location.id"
    :title="t('cartLines.country', { names: country(location) })"
    :detail="location.city"
    :country-code="location.country_code"
    :amount="location.is_included ? t('locationIncluded') : undefined"
    :remove-label="
      canChange &&
      config.location_ids?.includes(location.id) &&
      !location.is_included
        ? t('checkoutScreen.removeOption', { option: country(location) })
        : undefined
    "
    :busy="busy"
    @remove="removeCountry(location)"
  />
  <CheckoutRow
    v-for="row in optionRows"
    :key="row.key"
    :title="row.title"
    :detail="row.detail"
    :note="row.note"
    :icon="row.icon"
    :amount="amountFor(row.key, row.included)"
    :remove-label="
      canChange && row.change
        ? t('checkoutScreen.resetOption', { option: row.title })
        : undefined
    "
    :busy="busy"
    @remove="changeConfiguration(row.change)"
  />
</template>
