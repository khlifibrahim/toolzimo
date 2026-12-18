// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';

// `site` is the public URL. Astro uses it for canonical URLs and the sitemap.
// Change it to https://toolzimo.com once the domain is bought.
export default defineConfig({
  site: 'https://toolzimo.vercel.app',
  trailingSlash: 'never',
  integrations: [react(), sitemap()],

  vite: {
    plugins: [tailwindcss()],
  },
});