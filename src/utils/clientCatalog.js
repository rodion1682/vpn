export function clientPlatforms(apps = []) {
  return [
    ...new Set(apps.flatMap(app => app.downloads.map(row => row.platform))),
  ]
}

export function clientDownloadsForPlatform(apps, platform) {
  return apps.map(({ client, name, downloads }) => ({
    client,
    name,
    downloads: downloads.filter(link => link.platform === platform),
  }))
}
