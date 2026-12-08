export function queuedUpgrades(items) {
  return {
    tier: items.find(item => item.type === 'upgrade_tier')?.tier,
    deviceLimit: items.find(item => item.type === 'add_devices')?.device_limit,
    trafficMb: items.find(item => item.type === 'change_traffic_package')
      ?.traffic_mb,
    locations: items.flatMap(item =>
      item.type === 'add_locations' ? (item.locations ?? []) : [],
    ),
  }
}

export function remainingUpgrades(items, cartItems) {
  const queued = queuedUpgrades(cartItems)
  const countryIds = new Set(queued.locations.map(row => row.id))
  const pending = []

  for (const item of items) {
    if (
      (item.type === 'upgrade_tier' && item.tier === queued.tier) ||
      (item.type === 'add_devices' &&
        item.device_limit === queued.deviceLimit) ||
      (item.type === 'change_traffic_package' &&
        item.traffic_mb === queued.trafficMb)
    )
      continue

    if (item.type === 'add_locations') {
      const ids = item.location_ids.filter(id => !countryIds.has(id))
      if (ids.length) pending.push({ ...item, location_ids: ids })
    } else {
      pending.push(item)
    }
  }

  return pending
}
