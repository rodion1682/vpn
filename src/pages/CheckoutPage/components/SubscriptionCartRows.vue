<script setup>
import { computed, onWatcherCleanup, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { CartIcon, ChartIcon, LaptopIcon, StarIcon } from '@/components/icons'
import { useDisplay } from '@/composables/useDisplay'
import { referenceData } from '@/services/referenceData'
import { useCurrencyStore } from '@/stores/currency'
import {
  periodLabel,
  trafficLabel,
  trafficPayload,
} from '@/utils/subscriptionCatalog'
import CheckoutRow from './CheckoutRow.vue'
import { cartItemConfiguration } from '@/utils/orderItems'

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

const selection = computed(() => cartItemConfiguration(props.item))
const selectedLocationIds = computed(() => selection.value.location_ids ?? [])

const locations = computed(() => {
  if (props.item.locations) return props.item.locations
  return (
    catalog.value?.locations?.filter(
      location =>
        location.is_included || selectedLocationIds.value.includes(location.id),
    ) ?? []
  )
})

const plan = computed(() =>
  catalog.value?.plans?.find(plan => plan.period === selection.value.period),
)
const tier = computed(() =>
  catalog.value?.options?.tiers.find(
    tier => tier.tier === selection.value.tier,
  ),
)
const period = computed(
  () => periodLabel(plan.value) || plan.value?.name || selection.value.period,
)
const canChange = computed(() =>
  Boolean(props.removeLabel && props.item.type === 'new_subscription'),
)

const optionRows = computed(() => {
  const { device_limit, traffic_mb } = selection.value
  const options = catalog.value?.options
  const includedDeviceLimit = includedOption(options?.device_limits)?.limit
  const includedTraffic = includedOption(options?.traffic_packages)
  const includedTrafficMb = trafficMb(includedTraffic)

  return [
    tariffRow(includedOption(options?.tiers)?.tier),
    device_limit && {
      key: 'devices',
      title: t('cart_lines_device_limit', { value: device_limit }),
      icon: LaptopIcon,
      change:
        includedDeviceLimit != null && includedDeviceLimit !== device_limit
          ? { device_limit: includedDeviceLimit }
          : null,
      included: device_limit === includedDeviceLimit,
    },
    traffic_mb != null && {
      key: 'traffic',
      title: t('cart_lines_traffic', {
        value: trafficLabel(traffic_mb / 1024),
      }),
      icon: ChartIcon,
      change:
        includedTrafficMb != null && includedTrafficMb !== traffic_mb
          ? { traffic_mb: includedTrafficMb }
          : null,
      included: traffic_mb === includedTrafficMb,
    },
  ].filter(Boolean)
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
  return option?.gb != null ? trafficPayload(option.gb).traffic_mb : null
}

function tariffRow(includedTier) {
  const selectedTier = selection.value.tier
  if (!selectedTier) return null

  const canReset = includedTier && includedTier !== selectedTier
  const blocked = canReset && !locationsAllowTier(includedTier)
  return {
    key: 'tier',
    title: t('common_tier'),
    detail: tier.value?.name || selectedTier,
    note:
      canChange.value && blocked
        ? t('checkout_screen_tier_blocked')
        : undefined,
    icon: StarIcon,
    change: canReset && !blocked ? { tier: includedTier } : null,
    included: tier.value?.price_per_month?.amount === 0,
  }
}

function locationsAllowTier(tierCode) {
  return selectedLocationIds.value.every(id => {
    const location = locations.value.find(location => location.id === id)
    return location?.available_tiers?.includes(tierCode)
  })
}

function amountFor(kind, included = false) {
  if (included) return t('common_location_included')
  const amount = props.lines?.find(line => line.kind === kind)?.amount
  return amount ? money(amount) : ''
}

function changeConfiguration(fields) {
  emit('change', { ...selection.value, ...fields })
}

function countryRemovalLabel(location) {
  if (!canChange.value || location.is_included) return
  if (selectedLocationIds.value.includes(location.id))
    return t('checkout_screen_remove_option', { option: country(location) })
}

function removeCountry(location) {
  changeConfiguration({
    location_ids: selectedLocationIds.value.filter(id => id !== location.id),
  })
}
</script>

<template>
  <CheckoutRow
    :title="t('cart_action_' + item.type)"
    :detail="period"
    :icon="CartIcon"
    :amount="amountFor('plan')"
    :remove-label="removeLabel"
    :busy="busy"
    @remove="emit('remove')"
  />
  <CheckoutRow
    v-for="location in locations"
    :key="location.id"
    :title="t('cart_lines_country', { names: country(location) })"
    :detail="location.city"
    :country-code="location.country_code"
    :amount="location.is_included ? t('common_location_included') : undefined"
    :remove-label="countryRemovalLabel(location)"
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
        ? t('checkout_screen_reset_option', { option: row.title })
        : undefined
    "
    :busy="busy"
    @remove="changeConfiguration(row.change)"
  />
</template>
