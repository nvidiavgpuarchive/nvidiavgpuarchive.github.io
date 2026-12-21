import { statSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// scripts/prepare-data.ts writes this before Vite runs (see package.json).
const dataFile = 'src/generated/downloads.json'

// https://vite.dev/config/
export default defineConfig({
  build: {
    // Keep the data file a separate, cacheable asset however small it gets.
    assetsInlineLimit: (file) => (file.endsWith('.json') ? false : undefined),
  },
  define: {
    __DATA_FILE_BYTES__: statSync(dataFile).size,
  },
  plugins: [react()],
})
