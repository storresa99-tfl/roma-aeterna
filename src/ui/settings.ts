import {volume} from './music'
import {detail,scaling,graphicOption} from './pixels'
// Hoja «Ajustes»: tema, modo ahorro de batería e instalación como aplicación.
import {highQuality} from './pixels'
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
    <button class="quiet" data-action="theme-auto">Usar el tema del sistema</button>
    <label class="control check-control">${settingsText.theme} <input type="checkbox" data-change="theme" ${view.dark ? 'checked' : ''}></label>
    <label class="control check-control">${settingsText.saver} <input type="checkbox" data-change="saver" ${view.saver ? 'checked' : ''}></label>
    <p class="settings-note">${settingsText.saverNote}</p>
    <details class="imp"><summary>Imagen y sonido · Splendor</summary>
    <label class="control">Luz de la ciudad<select data-change="sun">${['Según tema','Día','Noche','Alternar cada año'].map((v,i)=>`<option value="${i}" ${String(i)===graphicOption('sun','0')?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="control">Detalle 3D<select data-change="detail">${['Bajo','Medio','Alto','Ultra'].map((v,i)=>`<option value="${i}" ${String(i)===detail()?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="control">Escala dinámica<input type="checkbox" data-change="scaling" ${scaling()?'checked':''}></label>
    <button class="quiet" data-action="panorama">Panorámica de Roma</button>
    <button class="quiet" data-action="nx-music">Música · Foro romano · activar o silenciar</button>
    ${['Música','Ambiente','Efectos'].map((name,i)=>`<label class="control">${name}<input type="range" min="0" max="100" data-change="mixer" data-voice="${i}" value="${volume(i)}"></label>`).join('')}</details>
    <label class="control check-control">Alta resolución 3D · atajo a Ultra<input type="checkbox" data-change="quality" ${highQuality()&&!view.saver?'checked':''}></label>
    <p class="settings-note">El ahorro limita la resolución y la animación. Al desmarcar Ultra se recupera Alto. Ciudad, mapa y batallas. Usa la densidad de la pantalla hasta 3,7 millones de píxeles. Puede consumir más batería. Al activarla se desactiva el ahorro.</p>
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
