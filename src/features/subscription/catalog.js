export function periodLabel(plan) {
  const count = plan?.duration?.value ?? plan?.duration_value ?? plan?.months
  const unit = plan?.duration?.unit ?? plan?.duration_unit ?? 'month'
  if (
    !Number.isFinite(count) ||
    !['day', 'week', 'month', 'year'].includes(unit)
  )
    return ''
  return new Intl.NumberFormat('ru', {
    style: 'unit',
    unit,
    unitDisplay: 'long',
  }).format(count)
}
export function trafficLabel(gb) {
  if (gb == null) return ''
  return gb < 1
    ? new Intl.NumberFormat('ru').format(gb * 1024) + ' МБ'
    : new Intl.NumberFormat('ru', { maximumFractionDigits: 4 }).format(gb) +
        ' ГБ'
}
export function catalogOptions(data) {
  return {
    ...data,
    traffic_packages: data.traffic_packages.map(row => ({
      ...row,
      gb: row.mb != null ? row.mb / 1024 : row.gb,
    })),
  }
}
export function trafficPayload(gb, options) {
  return options.traffic_packages.some(row => row.mb != null) ||
    options.custom_traffic?.enabled
    ? { traffic_mb: Math.round(gb * 1024) }
    : { traffic_gb: gb }
}
