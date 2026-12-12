// Hoja «Ajustes»: tema, modo ahorro de batería e instalación como aplicación.
import { mapMode, slowMap } from './map-mode'
import { installState, installText, offlineReady, updateReady } from '../pwa'
import { btn } from './format'
import { icon } from './icons'

export const settingsText = {
  theme: 'Tema oscuro',
  saver: 'Modo ahorro de batería',
  saverNote: 'Máximo 30 imágenes por segundo, sin vida ambiental (pájaros, humo, nubes y agua animada) y menor resolución. Dura más la batería y va más fluido en móviles lentos.',
  app: 'Aplicación',
  install: 'Instalar',
  update: 'Actualizar a la versión nueva',
  updateNote: 'Hay una versión nueva lista. Al actualizar se recarga la página; tu partida está guardada.',
  offlineOn: 'Sin conexión: disponible. Puedes jugar sin internet.',
  offlineOff: 'Sin conexión: se activará tras la primera carga completa.',
}

export type SettingsView = { dark: boolean; saver: boolean; photo?: boolean }

/** HTML de la hoja. Las acciones `data-change="theme|saver"` y `data-action="install-app|update-app"` las atiende main.ts. */
export function settingsPanel(view: SettingsView): string {
  const state = installState()
  const canInstall = state === 'available'
  return `
    <label class="control check-control">${settingsText.theme} <input type="checkbox" data-change="theme" ${view.dark ? 'checked' : ''}></label>
    <label class="control check-control">${settingsText.saver} <input type="checkbox" data-change="saver" ${view.saver ? 'checked' : ''}></label>
    <p class="settings-note">${settingsText.saverNote}</p>
    <label class="control check-control">Mapa de campaña
      <select aria-label="Mapa de campaña" data-change="map-mode" style="width:auto;min-height:44px">
        <option value="3d" ${mapMode()==='3d'?'selected':''}>Mapa 3D</option>
        <option value="2d" ${mapMode()==='2d'?'selected':''}>Mapa 2D</option>
      </select>
    </label>
    <p class="settings-note" data-map-note>${slowMap()?'Se ha activado el mapa 2D por rendimiento. ':''}El ahorro de batería y los dispositivos sin WebGL usan el mapa 2D.</p>
    ${view.photo ? btn('Modo foto', 'photo-mode', '', 'quiet', 'camera') : ''}
    <section class="settings-app" aria-label="${settingsText.app}">
      <h3>${icon('download')}${settingsText.app}</h3>
      <p class="settings-note">${installText[state]}</p>
      ${canInstall ? btn(settingsText.install, 'install-app', '', 'primary', 'download') : ''}
      <p class="settings-note">${offlineReady() ? settingsText.offlineOn : settingsText.offlineOff}</p>
      ${updateReady() ? `<p class="settings-note">${settingsText.updateNote}</p>${btn(settingsText.update, 'update-app', '', 'quiet', 'upload')}` : ''}
    </section>`
}
