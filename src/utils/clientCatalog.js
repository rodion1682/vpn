export function clientPlatforms(apps = []) {
  return [
    ...new Set(apps.flatMap(app => app.downloads.map(row => row.platform))),
  ]
}
