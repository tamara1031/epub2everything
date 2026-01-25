// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://astro.build/config
export default defineConfig({
  site: 'https://epub2everything.otama-playground.com',
  integrations: [
    {
      name: 'disable-rocket-loader',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const fs = await import('node:fs/promises');
          const path = await import('node:path');
          const { fileURLToPath } = await import('node:url');

          const distDir = fileURLToPath(dir);
          const indexPath = path.join(distDir, 'index.html');

          try {
            let html = await fs.readFile(indexPath, 'utf-8');
            // Add data-cfasync="false" to all script tags
            html = html.replace(/<script /g, '<script data-cfasync="false" ');
            await fs.writeFile(indexPath, html);
            console.log('Successfully added data-cfasync="false" to scripts in index.html');
          } catch (e) {
            console.error('Failed to modify index.html:', e);
          }
        }
      }
    }
  ],

  vite: {
    plugins: [
      tailwindcss(),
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