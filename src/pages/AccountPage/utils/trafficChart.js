export const bytesPerMegabyte = 1024 ** 2
export const bytesPerGigabyte = 1024 ** 3
export const trafficAxisIntervals = 3

const millisecondsPerDay = 86_400_000

export function trafficAxisStep(days) {
  const peak = Math.max(1, ...(days ?? []).map(day => day.bytes))
  const ideal = Math.max(1, peak / (trafficAxisIntervals * bytesPerMegabyte))
  const magnitude = 10 ** Math.floor(Math.log10(ideal))
  const step = [1, 2, 5, 10].find(value => value * magnitude >= ideal)

  return step * magnitude * bytesPerMegabyte
}

export function trafficSlots({ from, to, daily } = {}) {
  if (!daily?.length || !from || !to) return daily || []

  const start = Date.parse(from.slice(0, 10) + 'T00:00:00Z')
  const end = Date.parse(to.slice(0, 10) + 'T00:00:00Z')
  const count = (end - start) / millisecondsPerDay + 1
  if (!Number.isInteger(count) || count < 1 || count > 92) return daily

  const byDate = new Map(daily.map(row => [row.date.slice(0, 10), row]))
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start + index * millisecondsPerDay)
      .toISOString()
      .slice(0, 10)
    return byDate.get(date) || { date, bytes: null }
  })
}
