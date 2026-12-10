// Plugin de Vite: rellena `sw.js` en la carpeta de salida con la versión (hash de los trozos) y la lista de precarga.
// Va en .mjs porque el proyecto no tiene @types/node (vite.config.ts se comprueba con tsc).
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function serviceWorker() {
  return {
    name: 'roma-aeterna-sw',
    apply: 'build',
    writeBundle(options, bundle) {
      const dir = options.dir ?? 'dist'
      const built = Object.keys(bundle).filter(file => !file.endsWith('.map') && file !== 'index.html')
      let icons = []
      try { icons = readdirSync(join('public', 'art', 'icons')).map(file => `art/icons/${file}`) } catch { /* sin iconos pintados */ }
      const list = ['', 'manifest.webmanifest', 'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', ...icons, ...built]
      const version = createHash('sha1').update(built.join('|')).digest('hex').slice(0, 10)
      const target = join(dir, 'sw.js')
      const source = readFileSync(target, 'utf8')
      writeFileSync(target, source.replace("'__VERSION__'", `'${version}'`).replace('/*__PRECACHE__*/[]', JSON.stringify(list)))
    },
  }
}
