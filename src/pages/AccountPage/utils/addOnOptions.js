import {
  periodLabel,
  trafficLabel,
  trafficPayload,
} from '@/utils/subscriptionCatalog'
import { locationRegion } from './regions'

export function addOnOptions({
  kind,
  catalog,
  subscription,
  renewalChanges,
  t,
  money,
  country,
}) {
  if (!catalog || !subscription) return []
  if (kind === 'add_locations') {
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
  if (kind === 'add_devices')
    return catalog.device_limits
      .filter(row => row.limit > subscription.device_limit)
      .map(row => ({
        key: row.limit,
        label: t('ticketDevices', row.limit),
        monthly: row.price_per_month,
        body: { device_limit: row.limit },
      }))
  if (kind === 'renewal')
    return catalog.map(row => ({
      key: row.period,
      label: periodLabel(row),
      note: row.price ? money(row.price) : '',
      perMonth: row.price_per_month,
      popular: row.is_popular,
      body: { period: row.period, ...renewalChanges },
    }))
  if (kind === 'upgrade_tier')
    return catalog.tiers
      .filter(row => row.tier === 'premium' && subscription.tier === 'simple')
      .map(row => ({
        key: row.tier,
        label: row.name,
        body: { tier: row.tier },
      }))

  const catalogPackages = catalog.traffic_packages

  return catalogPackages
    .filter(row =>
      kind === 'add_traffic'
        ? !catalogPackages.some(candidate => candidate.top_up_price) ||
          row.top_up_price
        : row.gb > subscription.traffic_package_gb,
    )
    .map(row => ({
      key: row.gb,
      label: trafficLabel(row.gb),
      monthly: kind === 'change_traffic_package' ? row.price_per_month : null,
      note:
        kind === 'add_traffic' && row.top_up_price
          ? money(row.top_up_price)
          : '',
      body: trafficPayload(row.gb, catalog),
    }))
}
