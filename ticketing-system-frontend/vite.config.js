import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Permite que la PWA se pueda probar mientras corre npm run dev
      devOptions: {
        enabled: true
      },
      manifest: {
        name: 'Sistema de Gestión TI',
        short_name: 'Tickets TI',
        description: 'Plataforma de soporte y mesa de ayuda',
        theme_color: '#4F46E5',
        background_color: '#f3f4f6',
        display: 'standalone',
        icons: [
          {
            src: '/logo192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/logo512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
})
