import { computed } from 'vue'
import { defineStore } from 'pinia'
import { webUrl } from '@/utils/webUrl'
import { usePublicList } from '@/composables/usePublicList'

export const usePagesStore = defineStore('static-pages', () => {
  const { rows, status, load } = usePublicList('/static-pages')

  const configuredLinks = [
    { titleKey: 'legal_offer', href: webUrl(import.meta.env.VITE_OFFER_URL) },
    {
      titleKey: 'legal_privacy',
      href: webUrl(import.meta.env.VITE_PRIVACY_URL),
    },
  ].filter(link => link.href)

  const links = computed(() => {
    if (!rows.value) return configuredLinks
    return rows.value
      .filter(
        page => page?.title && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug),
      )
      .map(page => ({
        title: page.title,
        href: '/' + encodeURIComponent(page.slug),
      }))
  })

  return { links, status, load }
})
