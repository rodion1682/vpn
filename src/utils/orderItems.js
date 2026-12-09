import { normalizeTrafficInput } from '@/utils/subscriptionCatalog'

export function isSubscriptionItem(item) {
  return item.type === 'new_subscription' || item.type === 'renewal'
}

export function cartItemConfiguration(row) {
  const config = normalizeTrafficInput({
    traffic_gb: row.traffic_gb,
    traffic_mb: row.traffic_mb,
  })

  for (const field of ['period', 'tier', 'device_limit']) {
    if (row[field] != null) config[field] = row[field]
  }

  const ids =
    row.location_ids ??
    row.locations
      ?.filter(location => !location.is_included)
      .map(location => location.id)

  if (ids) config.location_ids = ids
  return config
}

export function quoteItems(rows) {
  const result = []
  const locationIds = new Set()
  let locations

  for (const row of rows) {
    const item = { type: row.type, ...cartItemConfiguration(row) }
    if (item.type !== 'add_locations') {
      result.push(item)
      continue
    }

    if (!locations) {
      locations = { type: item.type, location_ids: [] }
      result.push(locations)
    }
    for (const id of item.location_ids ?? []) locationIds.add(id)
  }

  if (locations) locations.location_ids = [...locationIds]
  return result
}
