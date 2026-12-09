import { i18n } from '@/i18n'

const { t, locale } = i18n.global

export function periodLabel(plan, unitDisplay = 'long') {
  const duration = plan?.duration
  const count =
    typeof duration === 'number'
      ? duration
      : (duration?.value ?? plan?.duration_value ?? plan?.months)
  const unit = duration?.unit ?? plan?.unit ?? plan?.duration_unit ?? 'month'

  if (
    !Number.isFinite(count) ||
    !['day', 'week', 'month', 'year'].includes(unit)
  )
    return ''
  return new Intl.NumberFormat(locale.value, {
    style: 'unit',
    unit,
    unitDisplay,
  }).format(count)
}

export function trafficLabel(gb) {
  if (gb == null) return ''

  const megabytes = gb < 1
  const amount = new Intl.NumberFormat(locale.value, {
    maximumFractionDigits: megabytes ? 3 : 4,
  }).format(megabytes ? gb * 1024 : gb)

  return t(megabytes ? 'traffic_units_megabytes' : 'traffic_units_gigabytes', {
    amount,
  })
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

export function parseTrafficMegabytes(value) {
  const text = value.trim()
  const mb = Number(text)
  return /^\d+$/.test(text) && Number.isSafeInteger(mb) ? mb : null
}

export function trafficPayload(gb) {
  return { traffic_mb: Math.round(gb * 1024) }
}

export function normalizeTrafficInput({ traffic_gb, traffic_mb, ...fields }) {
  if (traffic_mb != null) return { ...fields, traffic_mb }
  if (traffic_gb != null) return { ...fields, ...trafficPayload(traffic_gb) }
  return fields
}
