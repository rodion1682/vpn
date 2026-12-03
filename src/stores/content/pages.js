import { computed } from 'vue'
import { defineStore } from 'pinia'
import { webUrl } from '@/api/publicContent'
import { usePublicList } from './usePublicList'

export const usePagesStore = defineStore('static-pages', () => {
  const { rows, status, load } = usePublicList('/static-pages')

  // The brief permits these configured destinations until the API publishes a list.
  const configuredLinks = [
    { titleKey: 'legal.offer', href: webUrl(import.meta.env.VITE_OFFER_URL) },
    {
      titleKey: 'legal.privacy',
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
