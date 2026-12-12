import { notices, unlocks } from './ui/unlocks'
import './style.css'
import './ui/audit.css'
import { protectPictures } from './ui/art/recovery'
import { installArtViewer, prepareArt } from './ui/art/viewer'
import './systems'
import { eraIndex, pageById, pageForAction, pendingDecisions, type PageResult, type UiContext } from './systems/registry'
import type { BuildingKind } from './data/buildings'
import { rules } from './data/rules'
import { eraText, errors, resourceText, t } from './data/text'
import { dispatch, GameError, startGame } from './game/city'
import { decode, encodePretty, Saves } from './game/save'
import type { Action, Plot, Slot, State } from './game/types'
import { advanceYear, eraOf } from './game/year'
import type { cityView } from './scene/city-view'
import { btn, num, yearSlug } from './ui/format'
import { dockInfo } from './ui/dock'
import { queueBar, queuesPanel } from './ui/queues'
import { icon, type Icon } from './ui/icons'
import { buildingPanel, catalog, journal, metric, overview, revolt, slotPanel, taxes } from './ui/panels'
import { handbook, handbookSystems } from './data/text-audit'
import { goalText } from './data/text-politics'
import type { SenateState } from './game/senate'
import { gameEnded, endFacts, pendingCampaign, timedPolicyNews } from './systems/world'
import { atTheGates, gameOverDock, threatChipHtml } from './ui/ending-ui'
import { endState } from './game/ending'
import { endingUi } from './data/text-ending'
import { newsList } from './ui/news'
import { honoursHtml } from './ui/campaign-chip'
import { floatHtml } from './ui/reports-float'
import { calendarHtml, resourcesHtml } from './ui/header'
import { syncReports } from './systems/reports'
import { tipText, tutorialUi } from './data/text-tutorial'
import { createTutorial } from './ui/tutorial'
import { browserStore, markTipSeen } from './ui/tutorial-state'
import { applyUpdate, onPwaChange, promptInstall, registerPwa } from './pwa'
import { settingsPanel } from './ui/settings'
import { chooseMap } from './ui/map-mode'
import { powerSaver } from './ui/settings-power'

/* Secciones del menú «Más». `page` = hoja ya existente en renderSheet; sin `page` se muestra «Próximamente».
 * Para conectar una sección nueva basta con darle `page` (y añadir esa hoja en renderSheet). */
const sectionText = { map: 'Mapa', army: 'Ejército', more: 'Más', soon: 'Próximamente' }
const sections: Record<string, { label: string; icon: Icon; page?: string; note: string }> = {
  map: { label: sectionText.map, icon: 'map', note: 'El mapa del mundo llegará pronto.' },
  army: { label: sectionText.army, icon: 'army', note: 'Levas, legiones y campañas.' },
  academy: { label: 'Academia', icon: 'research', note: 'Investigación y sabiduría de Roma.' },
  senate: { label: 'Senado', icon: 'senate', note: 'Leyes, facciones e influencia.' },
  diplomacy: { label: 'Diplomacia', icon: 'diplomacy', note: 'Tratados, alianzas y embajadas.' },
  trade: { label: 'Comercio', icon: 'trade', note: 'Mercados, rutas y mercancías.' },
  provinces: { label: 'Provincias', icon: 'provinces', note: 'Gobierna los territorios conquistados.' },
  heroes: { label: 'Héroes', icon: 'hero', note: 'Cónsules y generales legendarios.' },
  howto: { label: tutorialUi.howto, icon: 'help', note: tutorialUi.howtoNote },
  campaign: { label: 'Campaña', icon: 'campaign', note: 'Hitos por época y transiciones.' },
  reports: { label: 'Informes', icon: 'scroll', note: 'Batallas, obras y noticias.' },
  journal: { label: t.journal, icon: 'journal', page: 'journal', note: '' },
  slots: { label: t.games, icon: 'save', page: 'slots', note: '' },
  settings: { label: t.settings, icon: 'settings', page: 'settings', note: '' },
}
const moreOrder = ['howto', 'campaign', 'reports', 'academy', 'senate', 'diplomacy', 'trade', 'provinces', 'heroes', 'journal', 'slots', 'settings']
const councilButton = () => btn('Consejo de Roma', 'council-open', '', 'quiet council-link', 'council')
const moreGrid = () => councilButton() + `<div class="more-grid">${moreOrder.map(id => {
  const s = sections[id]
  const live = !!(s.page || pageById(id) || id === 'howto')
  return `<button type="button" class="tile${live ? '' : ' soon'}" data-action="${id}">
    <span class="tile-icon">${icon(s.icon)}</span><span class="tile-label">${s.label}</span>
    ${live ? '' : `<small class="tile-note">${icon('lock')}${sectionText.soon}</small>`}</button>`
}).join('')}</div>`
const soonPanel = (id: string) => {
  const s = sections[id] ?? sections.army
  return `<div class="soon-panel"><span class="soon-icon">${icon(s.icon)}</span>
    <span class="chip gold">${icon('hourglass')}${sectionText.soon}</span><p>${s.note}</p></div>`
}
const navOf = (page: string, value: string) => {
  if (page === 'map' || page === 'army') return page
  if (pageById(page)) return 'more'
  if (page === 'soon') return value === 'army' || value === 'map' ? value : 'more'
  if (page === 'catalog') return 'catalog'
  if (['more', 'journal', 'slots', 'settings'].includes(page)) return 'more'
  return 'overview'
}


const app = document.querySelector<HTMLElement>('#app')!
protectPictures(app)
app.innerHTML = `<div class="game">
  <header class="masthead">
    <div class="brand"><span class="brand-mark">${icon('laurel')}</span><h1>${t.name}</h1></div>
    <div class="tools">${btn(t.settings, 'settings', '', 'icon-button settings-button', 'settings')}</div>
    <div class="calendar"></div><div class="honours"></div>
    <div class="resources"></div><div class="objective"></div>
  </header>
  <div class="workspace">
    <section class="stage" aria-label="${t.ariaCity}">
      <div id="scene"></div>
      <div class="floaters"></div>
      <div class="photo-controls" hidden>${btn('Guardar captura', 'photo-capture', '', 'primary', 'download')}${btn('Salir del modo foto', 'photo-exit', '', 'quiet', 'close')}</div>
    </section>
    <aside class="inspector"></aside>
  </div>
  <footer class="dock"><div class="queue-bar"></div><div class="dock-turns"></div><nav class="dock-nav" aria-label="${t.city}">
    ${btn(t.city, 'overview', '', 'nav-button active', 'city')}
    ${btn(t.build, 'catalog', '', 'nav-button', 'build')}
    ${btn(sectionText.map, 'map', '', 'nav-button', 'map')}
    ${btn(sectionText.army, 'army', '', 'nav-button', 'army')}
    ${btn(sectionText.more, 'more', '', 'nav-button', 'more')}
    </nav></footer>
  <dialog class="sheet"><header class="sheet-header"><h2 id="sheet-title" tabindex="-1"></h2>
    ${btn(t.close, 'close', '', 'icon-button close-button', 'close')}</header><div class="sheet-scroll"><div class="sheet-tip" hidden></div><div class="sheet-content"></div></div></dialog>
  <div class="toast" role="status" hidden></div>
</div>`

const get = <E extends HTMLElement = HTMLElement>(selector: string) => app.querySelector<E>(selector)!
const dialog = get<HTMLDialogElement>('.sheet')
dialog.setAttribute('aria-labelledby', 'sheet-title')
const dialogBody = get('.sheet-content')
const sheetScroll = get('.sheet-scroll')
const saves = new Saves()
const slots = new Map<Slot, State>()
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
let slot = saves.selected
let state: State
let sheet: { page: string; value: string } | undefined
let newGameArmed = false
let running = false
let ready = false
let allYears = false
let confirm = false
let storageWarned = false
let saveRevision = 0
let toastTimer: ReturnType<typeof setTimeout>
let dark = false
const uiView: Record<string, unknown> = {}
let uiCounter = 0
const ui = (): UiContext => ({
  view: uiView, year: state.year, era: eraIndex(state.year),
  roll: () => { uiCounter = (Math.imul(uiCounter + state.seed, 1664525) + 1013904223) >>> 0; return uiCounter / 0x100000000 },
})
let unmount: (() => void) | void
try { dark = (localStorage.getItem('roma-aeterna:tema') ?? 'light') === 'dark' } catch { /* Optional preference. */ }
const game = get('.game')
game.dataset.theme = dark ? 'dark' : 'light'
installArtViewer(game, dialog)
const tipStore = browserStore()
const tipBox = get('.sheet-tip')
let tipPage: string | undefined
get('.toast').addEventListener('click', hideToast)
const tutorial = createTutorial({ root: game, before: () => { if (dialog.open) close() } })

/** Consejo de primera visita: se pinta arriba de la hoja la primera vez que se abre cada página registrada. */
function paintTip() {
  tipBox.hidden = !tipPage
  tipBox.innerHTML = tipPage ? `<aside class="tip-card" role="note"><img src="${import.meta.env.BASE_URL}art/heroes/romulo.webp" alt="" width="40" height="40" loading="lazy" decoding="async">
    <strong>${tutorialUi.tip}</strong><p>${tipText[tipPage]}</p>${btn(tutorialUi.gotIt, 'tip-dismiss', tipPage, 'quiet')}</aside>` : ''
}
function showTip(page: string) {
  if (tipPage === page) return
  tipPage = tipText[page] && pageById(page) && markTipSeen(tipStore, page) ? page : undefined
  paintTip()
}
/** Ofrece el tutorial en una partida nueva cuando ya no hay pantalla de carga ni hojas abiertas. */
function offerTutorial() {
  if (state.journal.length) return
  if (!dialog.open && !running) tutorial.maybeStart(state.journal.length)
}

let scene: ReturnType<typeof cityView> | undefined
async function loadScene() {
  try {
    const { cityView: createView, setLowPower } = await import('./scene/city-view')
    setLowPower(powerSaver.get())
    powerSaver.listen(setLowPower)
    scene = createView(get('#scene'), selectPlot)
    scene.setNight(dark)
    scene.setObscured(dialog.open)
    if (ready) scene.update(state)
  } catch {
    get('#scene').innerHTML = `<p class="webgl-message">${t.webgl}</p>`
  }
}
void loadScene()

function hideToast() {
  clearTimeout(toastTimer)
  get('.toast').hidden = true
  dialog.classList.remove('has-toast')
}
function toast(message: string, kind: 'info' | 'ok' | 'error' = 'info') {
  const box = get('.toast')
  const host = dialog.open ? dialog : game
  if (box.parentElement !== host) host.append(box)
  box.innerHTML = `${icon(kind === 'ok' ? 'check' : kind === 'error' ? 'alert' : 'info')}<span></span>`
  box.querySelector('span')!.textContent = message
  box.dataset.kind = kind
  box.hidden = false
  box.classList.remove('in')
  void box.offsetWidth
  box.classList.add('in')
  // Dentro de una hoja el aviso no tapa el final del texto: la hoja reserva su altura mientras dura (y un toque lo cierra).
  dialog.classList.toggle('has-toast', host === dialog)
  clearTimeout(toastTimer)
  toastTimer = setTimeout(hideToast, kind === 'error' ? 6000 : 3600)
}

function updateNav() {
  const current = sheet && dialog.open ? navOf(sheet.page, sheet.value) : 'overview'
  for (const b of game.querySelectorAll<HTMLElement>('.dock-nav button')) {
    const on = b.dataset.action === current
    b.classList.toggle('active', on)
    if (on) b.setAttribute('aria-current', 'page')
    else b.removeAttribute('aria-current')
  }
}

function save() {
  const revision = ++saveRevision
  const destination = slot
  slots.set(slot, state)
  return saves.write(slot, state).then(status => {
    if (revision !== saveRevision || destination !== slot) return
    if (status === 'memory' && !storageWarned) toast(t.storageError, 'error')
    storageWarned = status === 'memory'
  })
}

let prior: ReturnType<typeof unlocks> | undefined
const announced = new Set<string>()
function render(paintSheet = true) {
  const next = unlocks(state)
  if (prior) for (const name of notices(prior,next)) announced.add(name)
  prior = next
  const mission = (state.systems.senate as SenateState | undefined)?.mission
  const quarry = state.buildings.find(b => b.kind === 'quarry')
  const forum = state.buildings.find(b => b.kind === 'forum')!
  // La misión del Senado se suma al objetivo principal; no lo sustituye.
  const missionChip = mission
    ? btn(`<strong>Misión del Senado</strong><span>${goalText(mission.goal)} · hasta ${t.monthless(mission.deadline)}</span>`, 'senate', 'state', 'objective-chip mission', 'senate')
    : ''
  get('.objective').innerHTML = (!quarry ? btn('<strong>Primer objetivo</strong><span>Construye una cantera</span>', 'catalog', 'quarry', 'objective-chip', 'quarry')
    : forum.level < 2 ? btn(`<strong>Próximo objetivo</strong><span>Mejora el Foro · ${num(state.people)} / ${num(rules.forumSecondLevelPopulation)} habitantes</span>`, 'building', String(forum.id), 'objective-chip', 'city')
    : btn('<strong>Objetivo de Roma</strong><span>Prospera y llega al 476 d. C.</span>', 'howto', '', 'objective-chip', 'objective')) + missionChip
  const report = state.journal.at(-1)
  get('.calendar').innerHTML = calendarHtml(state)
  get('.resources').innerHTML = resourcesHtml(state, report?.delta)
  get('.honours').innerHTML = honoursHtml(state)
  get('.floaters').innerHTML = floatHtml(state, !!uiView.chipOpen) + threatChipHtml(state)
  get('.inspector').innerHTML = overview(state)
  const info = dockInfo(state)
  get('.queue-bar').innerHTML = info.showQueue ? queueBar(state) : ''
  const over = gameEnded(state)
  get('.dock-turns').innerHTML = over ? gameOverDock(endState(endFacts(state)) === 'defeat') : state.revolt ?
    btn(t.revolt, 'revolt', '', 'primary', 'alert') :
    `${info.html}${btn(t.end, 'end', '', 'primary end-turn', 'nextYear')}`
  for (const button of get('.dock-turns').querySelectorAll('button')) button.disabled = running
  scene?.update(state)
  if (paintSheet && sheet && dialog.open) renderSheet()
  updateNav()
}

function open(page: string, value = '') {
  if (playbackActive()) return
  scene?.selectBuilding(page === 'building' ? Number(value) : undefined)
  if (page === 'ending') hideToast()
  newGameArmed = false
  dialog.dataset.page = page
  sheet = { page, value }
  confirm = false
  if (page === 'journal') allYears = false
  if (!dialog.open) { dialog.showModal(); scene?.setObscured(true) }
  if (page !== 'ending') showTip(page)
  else { tipPage = undefined; paintTip() }
  renderSheet()
  const notice = get('.toast')
  if (!notice.hidden) dialog.append(notice)
  sheetScroll.scrollTop = 0
  get('#sheet-title').focus({ preventScroll: true })
  updateNav()
}
const playbackActive = () => sheet?.page === 'battle' && (uiView.battle as { playbackUntil?: number } | undefined)?.playbackUntil !== undefined &&
  (uiView.battle as { playbackUntil: number }).playbackUntil > Date.now()
function close() {
  if (playbackActive()) return
  sheet = undefined
  scene?.selectBuilding()
  tipPage = undefined
  paintTip()
  if (unmount) { unmount(); unmount = undefined }
  if (dialog.open) { dialog.close(); scene?.setObscured(false) }
  const notice = get('.toast')
  if (notice.parentElement !== game) game.append(notice)
  updateNav()
}
dialog.addEventListener('cancel', event => { event.preventDefault(); close() })
dialog.addEventListener('click', event => { if (event.target === dialog) close() })

function renderSheet() {
  if (!sheet) return
  const { page, value } = sheet
  const panels: Record<string, [string, () => string]> = {
    overview: [t.city, () => overview(state)],
    more: [sectionText.more, moreGrid],
    soon: [sections[value]?.label ?? sectionText.soon, () => soonPanel(value)],
    queues: ['Colas', () => queuesPanel(state)],
    catalog: [t.build, () => catalog(state, value)],
    howto: [tutorialUi.howto, () => `<section class="handbook">${handbookSystems.map(([glyph, title, detail]) => `<article class="card"><h3>${icon(glyph)}${title}</h3><p>${detail}</p></article>`).join('')}${handbook.map(([title, detail]) =>
      `<article class="card"><h3>${title}</h3><p>${detail}</p></article>`).join('')}${btn('Repetir el tutorial guiado', 'replay-tutorial', '', 'quiet', 'replay')}</section>`],
    building: [t.details, () => buildingPanel(state, Number(value), confirm)],
    taxes: [t.taxation, () => taxes(state)],
    journal: [t.journal, () => {
      const current = [...pendingCampaign(state), ...timedPolicyNews(state)]
      return journal(state, undefined, allYears, current.length ? `<section><h3>Efectos activos y novedades de este año</h3>${newsList(current)}</section>` : '')
    }],
    slots: [t.slots, () => slotPanel(slots, slot)],
    metric: [`${t.why} · ${value === 'year' ? t.calendar : value === 'population' ? t.population : value === 'happiness' ? t.happiness : value === 'builders' ? t.builders : resourceText[value as keyof typeof resourceText]}`, () => metric(state, value)],
    revolt: [t.revolt, () => revolt(state)],
    export: [`${t.export} · ${t.slot} ${value}`, () =>
      `<textarea aria-label="${t.export}" spellcheck="false" readonly></textarea>${btn(t.copy, 'copy', '', 'primary')}`],
    import: [`${t.import} · ${t.slot} ${value}`, () =>
      `<p>${t.importWarn}</p><textarea aria-label="${t.paste}" placeholder="${t.paste}" spellcheck="false"></textarea>
       ${btn(t.confirmImport, 'confirm-import', value, 'primary')}`],
    settings: [t.settings, () => councilButton() + settingsPanel({ dark, saver: powerSaver.get(), photo: !!scene })],
    resume: [t.resumed, () => `<div class="notice"><strong>${t.monthless(state.year)} · ${eraText[eraOf(state.year)]}</strong>
      <p>${num(state.people)} ${t.population.toLowerCase()} · ${state.works.length ? t.work : t.ready}</p></div>
      ${btn(t.journal, 'journal', '', 'quiet', 'journal')}`],
  }
  const registered = panels[page] ? undefined : pageById(page)
  if (!panels[page] && !registered) return
  const [title, body] = registered ? [registered.title(state, value), () => registered.render(state, value, ui())] : panels[page]
  const scroll = sheetScroll.scrollTop
  get('#sheet-title').textContent = title
  if (unmount) { unmount(); unmount = undefined }
  const expanded = dialogBody.dataset.sheet === page ? [...dialogBody.querySelectorAll('details[open]')].map(d => d.querySelector('summary')?.textContent?.split(' · ')[0]) : []
  const active = document.activeElement as HTMLElement | null
  const key = active && dialogBody.contains(active) && dialogBody.dataset.sheet === page ? active.dataset : undefined
  dialogBody.dataset.sheet = page
  dialogBody.innerHTML = body()
  prepareArt(dialogBody)
  if (announced.size && ['news','council','resume'].includes(page)) {
    const note = document.createElement('p')
    note.className = 'notice'
    note.setAttribute('role','status')
    note.textContent = 'Consejo de Roma · Disponible ahora · '+[...announced].join(' · ')
    dialogBody.prepend(note)
    announced.clear()
  }
  if (page === 'council' || page === 'heroes' || page === 'senate') {
    dialogBody.querySelectorAll('details').forEach(d => { if (expanded.includes(d.querySelector('summary')?.textContent?.split(' · ')[0])) d.open = true })
  }
  if (registered?.mount) unmount = registered.mount(dialogBody, state, value, ui(), applyPage)
  if (page === 'export') dialogBody.querySelector('textarea')!.value = encodePretty(slots.get(Number(value) as Slot)!)
  if (key) {
    const target = [...dialogBody.querySelectorAll<HTMLElement>('[data-action],[data-change]')].find(el =>
      el.dataset.action === key.action && el.dataset.change === key.change && el.dataset.value === key.value &&
      el.dataset.direction === key.direction && !el.matches(':disabled'))
    ;(target ?? get('#sheet-title')).focus({ preventScroll: true })
  }
  sheetScroll.scrollTop = scroll
  get<HTMLButtonElement>('.close-button').disabled = !!playbackActive()
}

function apply(action: Action) {
  try {
    state = dispatch(state, action)
    void save()
    render()
    return true
  } catch (error) {
    showError(error)
    return false
  }
}
/** Aplica el resultado de una página registrada (estado nuevo, aviso, navegación). */
function applyPage(result: PageResult | undefined) {
  if (!result) return
  if (result.state) { state = result.state; void save() }
  if (result.toast) toast(result.toast.message, result.toast.kind)
  if (result.close) close()
  if (result.open) {
    if (result.state) render(false)
    open(result.open.page, result.open.value ?? '')
  }
  else if (result.state || !result.close) render()
}
function showError(error: unknown) {
  if (error instanceof GameError) toast(errors[error.code], 'error')
  else {
    console.error(error)
    toast(t.storageError, 'error')
  }
}
/** Toque en la escena 3D: si hay un edificio en el solar se abre su ventana; el suelo vacío no hace nada. */
function selectPlot(plot: Plot) {
  if (game.classList.contains('photo-mode')) return
  if (!ready || running) return
  const b = state.buildings.find(b => b.district === plot.district && b.x === plot.x && b.z === plot.z)
  if (b) open('building', String(b.id))
}

async function turn(confirmed = false) {
  if (!ready || running) return
  if (gameEnded(state)) { open('ending'); return }
  if (state.revolt) { open('revolt'); return }
  const unresolvedEvent = pendingDecisions(state).find(decision => decision.page === 'settle' || decision.page === 'event' || decision.page === 'campaign-step')
  if (unresolvedEvent) { open(unresolvedEvent.page, unresolvedEvent.value); return }
  if (!confirmed && atTheGates(state).length) { open('year-confirm', 'end'); return }
  close()
  running = true
  let count = 0
  try {
    state = syncReports(advanceYear(state))
    count = 1
    const pending = save()
    render()
    await pending
  } catch (error) { showError(error) }
  finally {
    running = false
    render()
  }
  // Novedades del año: la hoja de avisos sustituye al diario; las decisiones pendientes salen arriba (src/ui/news.ts).
  if (gameEnded(state)) open('ending')
  else if (count) { uiView.news = { stops: [] }; open('news', String(count)) }
  else if (state.revolt) open('revolt')
  else { const decision = pendingDecisions(state)[0]; if (decision) open(decision.page, decision.value ?? '') }
}

function useSlot(target: Slot, next: State, saveNow: boolean) {
  prior = undefined
  announced.clear()
  slot = target
  state = next
  slots.set(slot, state)
  saves.select(slot)
  for (const id of Object.keys(uiView)) delete uiView[id]
  newGameArmed = false
  hideToast()
  storageWarned = false
  close()
  scene?.center()
  if (saveNow) void save()
  render()
  if (gameEnded(state)) open('ending')
  else if (state.revolt) open('revolt')
  else if (!saveNow && state.journal.length) open('resume')
  offerTutorial()
}

function togglePhoto(enabled: boolean) {
  game.classList.toggle('photo-mode', enabled)
  const controls = get('.photo-controls')
  controls.hidden = !enabled
  if (enabled) controls.querySelector('button')?.focus()
  else get('.settings-button').focus()
}
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && game.classList.contains('photo-mode')) togglePhoto(false)
})

app.addEventListener('click', async event => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!node || !ready) return
  const { action, value = '' } = node.dataset
  if (running || (playbackActive() && action !== 'battle-skip')) return
  if (action !== 'ending-new') newGameArmed = false
  switch (action) {
    case 'queues': case 'overview': case 'catalog': case 'journal': case 'slots': case 'taxes': case 'settings':
    case 'metric': case 'building': case 'revolt': case 'export': case 'import':
      open(action, value)
      break
    case 'more': open('more'); break
    case 'map': case 'army': case 'academy': case 'senate': case 'diplomacy': case 'trade': case 'provinces': case 'heroes': case 'campaign': case 'reports': {
      const target = sections[action]
      if (pageById(action)) open(action, value)
      else if (target.page) open(target.page, value)
      else open('soon', action)
      break
    }
    case 'chip-toggle': uiView.chipOpen = !uiView.chipOpen; get('.floaters').innerHTML = floatHtml(state, !!uiView.chipOpen); break
    case 'close': close(); break
    case 'photo-mode': {
      if (scene) { close(); togglePhoto(true) }
      break
    }
    case 'photo-exit': togglePhoto(false); break
    case 'photo-capture': {
      const file = await scene?.capture()
      if (!file) { toast('No se pudo guardar la captura.', 'error'); break }
      const url = URL.createObjectURL(file)
      const download = document.createElement('a')
      download.href = url
      download.download = `roma-aeterna-${yearSlug(state.year)}.png`
      download.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      break
    }
    case 'howto': open('howto'); break
    case 'replay-tutorial': close(); tutorial.start(0); break
    case 'install-app': void promptInstall().then(() => { if (sheet?.page === 'settings') renderSheet() }); break
    case 'update-app': applyUpdate(); break
    case 'tip-dismiss': tipPage = undefined; paintTip(); break
    case 'end': void turn(); break
    case 'yearc-pass': void turn(true); break
    case 'alert-threat': open('threat', value); break
    case 'alert-map': open('map', value); break
    case 'ending-load': open('slots'); break
    case 'ending-view': open('ending'); break
    case 'ending-chronicle': open('journal'); break
    case 'ending-new': {
      const free = rules.slots.find(s => !slots.has(s))
      if (free !== undefined) { useSlot(free, startGame(seed()), true); break }
      if (newGameArmed) { newGameArmed = false; useSlot(slot, startGame(seed()), true); break }
      newGameArmed = true
      toast(endingUi.freshArmed)
      break
    }
    case 'work-cancel': apply({ kind: 'cancel-work', id: Number(value) }); break
    case 'work-reorder': {
      const [id, direction] = value.split('/').map(Number)
      if (direction === -1 || direction === 1) apply({ kind: 'reorder-work', id, direction })
      break
    }
    case 'build':
      if (apply({ kind: 'build', building: value as Exclude<BuildingKind, 'forum'> })) {
        close()
        toast(t.workQueued, 'ok')
      }
      break
    case 'tax': apply({ kind: 'tax', value: Number(value) }); break
    case 'upgrade': if (apply({ kind: 'upgrade', id: Number(value) })) toast(t.workQueued, 'ok'); break
    case 'confirm-demolition': confirm = true; renderSheet(); break
    case 'demolish': if (apply({ kind: 'demolish', id: Number(value) })) close(); break
    case 'resolve':
      if (apply({ kind: 'resolve', choice: value as 'negotiate' | 'repress' | 'concede' })) {
        toast(t.revoltResolved, 'ok')
        open('journal')
      }
      break
    case 'all-years': allYears = true; renderSheet(); break
    case 'new-slot': useSlot(Number(value) as Slot, startGame(seed()), true); break
    case 'load-slot': useSlot(Number(value) as Slot, slots.get(Number(value) as Slot)!, false); break
    case 'confirm-import':
      try { useSlot(Number(value) as Slot, decode(dialogBody.querySelector('textarea')!.value), true) }
      catch (error) { showError(error) }
      break
    case 'copy': {
      const area = dialogBody.querySelector('textarea')!
      try { await navigator.clipboard.writeText(area.value); toast(t.copied, 'ok') }
      catch { area.select(); toast(t.oldBrowser) }
      break
    }
    default: {
      const page = pageForAction(action ?? '')
      if (!page?.click) break
      try { applyPage(page.click(action!, value, state, ui(), node)) } catch (error) { showError(error) }
    }
  }
})

app.addEventListener('change', event => {
  const node = event.target as HTMLInputElement
  if (running || !ready) return
  switch (node.dataset.change) {
    case 'tax': apply({ kind: 'tax', value: Number(node.value) }); break
    case 'map-mode':
      chooseMap(node.value==='2d'?'2d':'3d')
      break
    case 'saver': powerSaver.set(node.checked); break
    case 'theme':
      dark = node.checked
      game.dataset.theme = dark ? 'dark' : 'light'
      scene?.setNight(dark)
      try { localStorage.setItem('roma-aeterna:tema', dark ? 'dark' : 'light') } catch { /* Retain for session. */ }
      break
    default: {
      const action = node.dataset.change ?? ''
      const page = pageForAction(action)
      if (!page?.change) break
      try { applyPage(page.change(action, node, state, ui())) } catch (error) { showError(error) }
    }
  }
})

async function init() {
  const loaded = await Promise.allSettled(rules.slots.map(s => saves.read(s)))
  loaded.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value) slots.set(rules.slots[index], result.value)
    if (result.status === 'rejected') showError(result.reason)
  })
  const existing = slots.get(slot)
  if (!existing && loaded[rules.slots.indexOf(slot)].status === 'rejected') {
    const empty = rules.slots.find((s, i) => loaded[i].status === 'fulfilled' && !slots.has(s))
    const intact = rules.slots.find(s => slots.has(s))
    if (intact || empty) slot = intact ?? empty!
  }
  ready = true
  document.getElementById('splash')?.remove()
  if (existing || slots.has(slot)) useSlot(slot, slots.get(slot)!, false)
  else if (loaded[rules.slots.indexOf(slot)].status === 'fulfilled') useSlot(slot, startGame(seed()), true)
  else {
    state = startGame(seed())
    render()
    open('slots')
  }
}
registerPwa()
onPwaChange(() => { if (dialog.open && sheet?.page === 'settings') renderSheet() })
void init()
