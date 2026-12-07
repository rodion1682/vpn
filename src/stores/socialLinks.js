import { computed } from 'vue'
import { defineStore } from 'pinia'
import { assetUrl, webUrl } from '@/utils/webUrl'
import { usePublicList } from '@/composables/usePublicList'

export const useSocialLinksStore = defineStore('social-links', () => {
  const { rows, status, load } = usePublicList('/social-links')

  const links = computed(() =>
    (rows.value || [])
      .map(row => ({
        name: row.name || row.title,
        href: webUrl(row.url),
        icon: assetUrl(row.icon_url || row.icon),
      }))
      .filter(link => link.href && link.name),
  )

  return { links, status, load }
})
