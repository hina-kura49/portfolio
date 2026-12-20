import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(() => ({
  // Served from the root of the custom domain (www.hkurashina.dev), so there is no sub-path.
  base: '/',
  plugins: [react()],
}))
