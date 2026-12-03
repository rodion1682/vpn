import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VPN_')
  const proxy = {
    '/api/v1': {
      target: env.VPN_API_ORIGIN || 'https://vpn-api.mightysolutions.biz',
      changeOrigin: true,
    },
  }

  return {
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    plugins: [vue(), tailwind()],
    server: { proxy },
    preview: { proxy },
  }
})
