import { defineConfig, loadEnv } from 'vite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'VPN_'])
  const apiBase = (env.VITE_API_BASE || env.VITE_API)?.replace(/\/$/, '')
  const target = env.VPN_API_ORIGIN || env.VITE_PROXY_TARGET

  if (!apiBase) throw new Error('Set VITE_API in the environment')

  const useProxy =
    target && apiBase.startsWith('/') && !apiBase.startsWith('//')
  const proxy = useProxy
    ? {
        [apiBase]: {
          target,
          changeOrigin: true,
          cookieDomainRewrite: env.VITE_PROXY_COOKIE_DOMAIN || env.VITE_DOMAIN,
        },
      }
    : undefined

  return {
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    plugins: [
      vue(),
      tailwind(),
      {
        name: 'localized-page-description',
        transformIndexHtml() {
          const localePath = new URL('./src/locales/ru.json', import.meta.url)
          const messages = JSON.parse(readFileSync(localePath, 'utf8'))

          return [
            {
              tag: 'meta',
              attrs: {
                name: 'description',
                content: messages.site_meta_description,
              },
              injectTo: 'head',
            },
          ]
        },
      },
    ],
    server: { host: env.VITE_DOMAIN, proxy, hmr: false },
    preview: { host: env.VITE_DOMAIN, proxy },
  }
})
