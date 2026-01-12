import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    exclude: ['**/node_modules/**', '**/__tests__/e2e/**'],
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
})
