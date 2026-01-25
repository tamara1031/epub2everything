// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://astro.build/config
export default defineConfig({
  site: 'https://epub2everything.otama-playground.com',
  integrations: [],

  vite: {
    plugins: [
      tailwindcss(),
      {
        name: 'disable-rocket-loader',
        transformIndexHtml(html) {
          return html.replace(/<script /g, '<script data-cfasync="false" ');
        }
      },
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'epub2everything',
          short_name: 'epub2everything',
          description: 'Client-side EPUB to LLM context converter',
          theme_color: '#ffffff',
          icons: [
            {
              src: 'favicon.svg',
              sizes: '192x192',
              type: 'image/svg+xml'
            },
            {
              src: 'favicon.svg',
              sizes: '512x512',
              type: 'image/svg+xml'
            }
          ],
          background_color: '#ffffff',
          display: 'standalone'
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg}']
        }
      })
    ]
  }
});