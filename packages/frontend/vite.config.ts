import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

// https://vitejs.dev/config/

// Kern-Bibliotheken, die jede Seite braucht, in einen eigenen Chunk: ihr Hash
// bleibt über Deploys stabil, solange sich die Versionen nicht ändern (Browser-Cache).
// Nur explizit gelistete Pakete – schwere Admin-Libs (recharts, @react-pdf …)
// dürfen hier nicht hinein, sonst landen sie im Chunk für /menu.
const VENDOR_PACKAGES = [
  'react',
  'react-dom',
  'scheduler',
  'react-router',
  'react-router-dom',
  '@remix-run/router',
  '@supabase',
  '@tanstack/query-core',
  '@tanstack/react-query',
]

const vendorRe = new RegExp(
  `/node_modules/(${VENDOR_PACKAGES.map((p) => p.replace('/', '\\/')).join('|')})/`,
)

export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH ?? '/cafe', // use environment variable BASE_PATH, fallback to '/cafe' if not set
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000, // or your preferred port
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (vendorRe.test(id)) return 'vendor'
        },
      },
    },
  },
})
