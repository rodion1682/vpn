const bytesPerMiB = 1024 ** 2
const windowDays = 30
const limitMiB = 200
const dailyUsageMiB = [3, 5, 15, 9, 22, 8, 24, 11, 17, 26, 19, 31]

export function createDebugTrafficData(now = new Date()) {
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  const periodStart = addDays(today, 1 - dailyUsageMiB.length)
  const daily = Array.from({ length: windowDays }, (_, index) => {
    const date = addDays(today, index + 1 - windowDays)
    const usage = dailyUsageMiB[index + dailyUsageMiB.length - windowDays] ?? 0
    return { date: date.toISOString().slice(0, 10), bytes: usage * bytesPerMiB }
  })
  const used = daily.reduce((total, day) => total + day.bytes, 0)
  const limit = limitMiB * bytesPerMiB

  return {
    from: daily[0].date,
    to: daily.at(-1).date,
    daily,
    summary: {
      used_bytes: used,
      limit_bytes: limit,
      remaining_bytes: limit - used,
      period_started_at: periodStart.toISOString(),
      resets_at: addDays(periodStart, windowDays).toISOString(),
    },
  }
}

function addDays(date, days) {
  const shifted = new Date(date)
  shifted.setUTCDate(shifted.getUTCDate() + days)
  return shifted
}
