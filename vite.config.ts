import { defineConfig } from 'vite'
import { serviceWorker } from './scripts/sw-plugin.mjs'

/* Base `/roma-aeterna/` (GitHub Pages). Trozos:
 *  · city-view (Three.js, ≈635 kB) y map-view (mapa + geografía, ≈230 kB) se cargan bajo demanda con import();
 *  · lo que queda de arranque se reparte en trozos cacheables (arte SVG de reserva, textos, datos) para que
 *    una actualización de reglas no invalide todo y el aviso de 500 kB desaparezca sin esconderlo;
 *  · city-view sigue siendo >500 kB por Three.js: es un trozo diferido y justificado (aviso subido a 700 kB). */

export default defineConfig({
  base: '/roma-aeterna/',
  plugins: [serviceWorker()],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/ui/art/')) return 'arte'
          if (id.includes('/src/data/text')) return 'textos'
        },
      },
    },
  },
})
