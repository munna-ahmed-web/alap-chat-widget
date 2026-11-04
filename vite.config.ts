import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.tsx'),
      name: 'AlapaiWidget',
      // v2: needs the loader that passes the appearance config. The old
      // widget-app.js stays on the CDN for browsers still caching the old loader.
      fileName: () => 'widget-app-v2.js',
      formats: ['iife'],
    },
    rollupOptions: {
      output: {
        extend: true,
      }
    }
  },
  define: {
    'process.env.NODE_ENV': '"production"'
  }
})
