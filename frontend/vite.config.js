import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const apiTarget = process.env.VITE_PROXY_TARGET ?? 'http://localhost:3001'

/** HTTPS tunnel has an empty URL port; Vite would open `wss://host:/` and hang. */
function orkaPhoneHmr() {
  return {
    name: 'orka-phone-hmr',
    enforce: 'post',
    transform(code) {
      if (!code.includes('hmrPort || importMetaUrl.port')) return null
      return {
        code: code.replaceAll(
          'hmrPort || importMetaUrl.port',
          '(hmrPort || importMetaUrl.port || (socketProtocol === "wss" ? "443" : "80"))',
        ),
        map: null,
      }
    },
  }
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), orkaPhoneHmr()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/health': { target: apiTarget, changeOrigin: true },
    },
  },
  preview: {
    port: 5173,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/health': { target: apiTarget, changeOrigin: true },
    },
  },
})
