// The cart returns location objects, while the quote endpoint accepts IDs and one item per type.
export function quoteItems(rows) {
  const result = []
  let locations
  for (const row of rows) {
    const item = { type: row.type }
    for (const field of [
      'period',
      'tier',
      'device_limit',
      'traffic_gb',
      'traffic_mb',
    ]) {
      if (row[field] != null) item[field] = row[field]
    }
    const ids =
      row.location_ids ??
      row.locations
        ?.filter(location => !location.is_included)
        .map(location => location.id)
    if (ids) item.location_ids = ids
    if (row.type === 'add_locations') {
      if (!locations) {
        locations = { type: row.type, location_ids: [] }
        result.push(locations)
      }
      locations.location_ids = [
        ...new Set([...locations.location_ids, ...(ids || [])]),
      ]
    } else result.push(item)
  }
  return result
}
