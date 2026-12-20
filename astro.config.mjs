import { defineConfig } from 'astro/config'
import react from '@astrojs/react'

// Served from the root of the custom domain, so there is no sub-path.
export default defineConfig({
  site: 'https://www.hkurashina.dev',
  integrations: [react()],
  devToolbar: { enabled: false },
})
