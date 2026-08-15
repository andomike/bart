import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      // Browser cannot call CourtListener directly (no CORS). Proxy in dev.
      '/api/courtlistener': {
        target: 'https://www.courtlistener.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/courtlistener/, ''),
        secure: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
