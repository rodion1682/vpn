import {
  periodLabel,
  trafficLabel,
  trafficPayload,
} from '@/utils/subscriptionCatalog'
import { locationRegion } from './regions'

export function addOnOptions(context) {
  const { kind, catalog, subscription } = context
  if (!catalog || !subscription) return []
  switch (kind) {
    case 'add_locations':
      return locationOptions(context)
    case 'add_devices':
      return deviceOptions(context)
    case 'renewal':
      return renewalOptions(context)
    default:
      return trafficOptions(context)
  }
}

function locationOptions({ catalog, subscription, country }) {
  const active = new Set(subscription.locations?.map(l => l.id))
  return catalog
    .filter(l => !active.has(l.id))
    .map(row => ({
      key: row.id,
      label: country(row),
      note: row.city,
      flag: row.country_code,
      region: locationRegion(row),
      premium:
        row.available_tiers.length === 1 &&
        row.available_tiers[0] === 'premium',
      monthly: row.price_per_month,
      locked: !row.available_tiers.includes(subscription.tier),
      body: { location_ids: [row.id] },
    }))
}

function deviceOptions({ catalog, subscription, t }) {
  return catalog.device_limits
    .filter(row => row.limit > subscription.device_limit)
    .map(row => ({
      key: row.limit,
      label: t('common_ticket_devices', row.limit),
      monthly: row.price_per_month,
      body: { device_limit: row.limit },
    }))
}

function renewalOptions({ catalog, renewalChanges, money }) {
  return catalog.map(row => ({
    key: row.period,
    label: periodLabel(row),
    note: row.price ? money(row.price) : '',
    perMonth: row.price_per_month,
    popular: row.is_popular,
    body: { period: row.period, ...renewalChanges },
  }))
}

function trafficOptions({ catalog, kind, subscription, money }) {
  const packages = catalog.traffic_packages
  const isTopUp = kind === 'add_traffic'
  const hasTopUpPrices = isTopUp && packages.some(row => row.top_up_price)
  const available = isTopUp
    ? packages.filter(row => !hasTopUpPrices || row.top_up_price)
    : packages.filter(row => row.gb > subscription.traffic_package_gb)
  return available.map(row => ({
    key: row.gb,
    label: trafficLabel(row.gb),
    monthly: kind === 'change_traffic_package' ? row.price_per_month : null,
    note: isTopUp && row.top_up_price ? money(row.top_up_price) : '',
    body: trafficPayload(row.gb),
  }))
}

export function customTrafficUpgrade(rules, currentMb) {
  if (!rules?.enabled) return null

  const { min_mb, max_mb, step_mb } = rules
  if (
    ![min_mb, max_mb, step_mb].every(Number.isSafeInteger) ||
    min_mb < 1 ||
    step_mb < 1
  )
    return null

  const firstStep =
    Math.ceil(Math.max(min_mb, currentMb + 1) / step_mb) * step_mb
  const lastStep = Math.floor(max_mb / step_mb) * step_mb
  return firstStep <= lastStep ? { ...rules, firstStep, lastStep } : null
}
