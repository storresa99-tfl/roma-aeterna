import './style.css'
import './systems'
import { eraIndex, pageById, pageForAction, pendingDecisions, type PageResult, type UiContext } from './systems/registry'
import { buildings, type BuildingKind } from './data/buildings'
import type { District } from './data/districts'
import { resources, rules } from './data/rules'
import { buildingText, districtText, eraText, errors, resourceText, t } from './data/text'
import { dispatch, GameError, startGame } from './game/city'
import { decode, encode, Saves, type StorageStatus } from './game/save'
import type { Action, Plot, Slot, State, Stop, Variant } from './game/types'
import { advanceYear, eraOf, fastStop, morale } from './game/year'
import type { cityView } from './scene/city-view'
import { btn, delta, num, percent } from './ui/format'
import { icon, type Icon } from './ui/icons'
import { buildingPanel, catalog, journal, metric, overview, plotsPanel, revolt, slotPanel, taxes, type Placement } from './ui/panels'

/* Secciones del menú «Más». `page` = hoja ya existente en renderSheet; sin `page` se muestra «Próximamente».
 * Para conectar una sección nueva basta con darle `page` (y añadir esa hoja en renderSheet). */
const sectionText = { map: 'Mapa', army: 'Ejército', more: 'Más', soon: 'Próximamente' }
const sections: Record<string, { label: string; icon: Icon; page?: string; note: string }> = {
  map: { label: sectionText.map, icon: 'map', page: 'plots', note: 'El mapa del mundo llegará pronto. Mientras tanto, gestiona tus solares.' },
  army: { label: sectionText.army, icon: 'army', note: 'Levas, legiones y campañas.' },
  academy: { label: 'Academia', icon: 'research', note: 'Investigación y sabiduría de Roma.' },
  senate: { label: 'Senado', icon: 'senate', note: 'Leyes, facciones e influencia.' },
  diplomacy: { label: 'Diplomacia', icon: 'diplomacy', note: 'Tratados, alianzas y embajadas.' },
  trade: { label: 'Comercio', icon: 'trade', note: 'Mercados, rutas y mercancías.' },
  provinces: { label: 'Provincias', icon: 'provinces', note: 'Gobierna los territorios conquistados.' },
  heroes: { label: 'Héroes', icon: 'hero', note: 'Cónsules y generales legendarios.' },
  journal: { label: t.journal, icon: 'journal', page: 'journal', note: '' },
  slots: { label: t.games, icon: 'save', page: 'slots', note: '' },
  settings: { label: t.settings, icon: 'settings', page: 'settings', note: '' },
}
const moreOrder = ['academy', 'senate', 'diplomacy', 'trade', 'provinces', 'heroes', 'journal', 'slots', 'settings']
const moreGrid = () => `<div class="more-grid">${moreOrder.map(id => {
  const s = sections[id]
  const live = !!(s.page || pageById(id))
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
  if (page === 'plots') return 'map'
  if (['more', 'journal', 'slots', 'settings'].includes(page)) return 'more'
  return 'overview'
}
const splashStart = performance.now()

const app = document.querySelector<HTMLElement>('#app')!
app.innerHTML = `<div class="game">
  <header class="masthead">
    <div class="brand"><span class="brand-mark">${icon('laurel')}</span><h1>${t.name}</h1></div>
    <div class="calendar"></div>
    <div class="resources"></div>
    <div class="tools">${btn(t.settings, 'settings', '', 'icon-button settings-button', 'settings')}</div>
  </header>
  <div class="workspace">
    <section class="stage" aria-label="${t.ariaCity}">
      <div id="scene"></div>
      <div class="stage-top"><div class="stage-label"><span>${icon('pin')}${t.season}</span>
      <h2 class="stage-title">${districtText.palatine}</h2></div>
      ${btn(t.focus, 'camera', '', 'icon-button camera-button', 'target')}</div>
      <div class="stage-bottom"><span class="gesture">${t.gestures}</span><div class="stage-actions"></div></div>
      <div class="placement-bar" hidden></div>
      <div class="fast-status" role="status" hidden></div>
    </section>
    <aside class="inspector"></aside>
  </div>
  <footer class="dock"><div class="dock-turns"></div><nav class="dock-nav" aria-label="${t.city}">
    ${btn(t.city, 'overview', '', 'nav-button active', 'city')}
    ${btn(t.build, 'catalog', '', 'nav-button', 'build')}
    ${btn(sectionText.map, 'map', '', 'nav-button', 'map')}
    ${btn(sectionText.army, 'army', '', 'nav-button', 'army')}
    ${btn(sectionText.more, 'more', '', 'nav-button', 'more')}
    </nav></footer>
  <dialog class="sheet"><header class="sheet-header"><h2 id="sheet-title"></h2>
    ${btn(t.close, 'close', '', 'icon-button close-button', 'close')}</header><div class="sheet-content"></div></dialog>
  <div class="toast" role="status" hidden></div>
</div>`

const get = <E extends HTMLElement = HTMLElement>(selector: string) => app.querySelector<E>(selector)!
const dialog = get<HTMLDialogElement>('.sheet')
dialog.setAttribute('aria-labelledby', 'sheet-title')
const dialogBody = get('.sheet-content')
const saves = new Saves()
const slots = new Map<Slot, State>()
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
let slot = saves.selected
let state: State
let placement: Placement | undefined
let district: District = 'palatine'
let sheet: { page: string; value: string } | undefined
let advance: { count: number; stops: Stop[] } | undefined
let running = false
let ready = false
let cancelFast = false
let allYears = false
let confirm = false
let saveStatus: StorageStatus | 'saving' = 'saving'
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
try { dark = (localStorage.getItem('roma-aeterna:tema') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark' } catch { /* Optional preference. */ }
const game = get('.game')
game.dataset.theme = dark ? 'dark' : 'light'

let scene: ReturnType<typeof cityView> | undefined
async function loadScene() {
  try {
    const { cityView: createView } = await import('./scene/city-view')
    scene = createView(get('#scene'), selectPlot)
    if (ready) scene.update(state, placement)
  } catch {
    get('#scene').innerHTML = `<p class="webgl-message">${t.webgl}</p>`
  }
}
void loadScene()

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
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { box.hidden = true }, 4300)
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
  saveStatus = 'saving'
  slots.set(slot, state)
  return saves.write(slot, state).then(status => {
    if (revision !== saveRevision || destination !== slot) return
    saveStatus = status
    updateStatus()
  })
}
function updateStatus() {
  const label = get<HTMLElement>('.save-indicator')
  label.textContent = t[saveStatus]
  label.dataset.status = saveStatus
}

function render() {
  const report = state.journal.at(-1)
  get('.calendar').innerHTML = btn(`<strong>${t.monthless(state.year)}</strong><small>${eraText[eraOf(state.year)]}</small>`, 'metric', 'year', 'calendar-button', 'time')
  get('.resources').innerHTML = resources.map(r => btn(
    `<small class="sr">${resourceText[r]}</small><strong>${num(state.stock[r])}</strong><em class="${(report?.delta[r] ?? 0) < 0 ? 'negative' : 'positive'}">${report ? delta(report.delta[r]) : t.none}</em>`,
    'metric', r, 'resource', r)).join('') + btn(
      `<small class="sr">${t.happiness}</small><strong>${percent(morale(state).score)}</strong>`,
      'metric', 'happiness', 'resource', 'happy')
  get('.inspector').innerHTML = overview(state)
  get('.stage-actions').innerHTML = `${btn(t.map, 'plots', '', 'quiet map-button', 'map')}<span class="save-indicator"></span>`
  updateStatus()
  get('.stage-title').textContent = districtText[district]
  const end = report?.year === rules.lastYear
  get('.dock-turns').innerHTML = end ? `<div class="notice">${t.finished}</div>` : state.revolt ?
    btn(t.revolt, 'revolt', '', 'primary', 'alert') :
    `${btn(t.fast, 'fast', '', 'fast-turn', 'fast')}${btn(t.end, 'end', '', 'primary end-turn', 'flag')}`
  for (const button of get('.dock-turns').querySelectorAll('button')) button.disabled = running
  const bar = get('.placement-bar')
  bar.hidden = !placement
  if (placement) {
    bar.innerHTML = `<div><strong>${buildingText[placement.kind][0]}</strong><p>${placement.id ? t.movePlot : t.choosePlot}</p></div>
      <div class="button-row">${btn(t.map, 'plots', '', 'quiet', 'map')}${btn(t.cancel, 'cancel', '', 'quiet')}</div>`
  }
  scene?.update(state, placement)
  if (sheet && dialog.open) renderSheet()
  updateNav()
}

function open(page: string, value = '') {
  sheet = { page, value }
  confirm = false
  if (page === 'journal') allYears = false
  if (!dialog.open) dialog.showModal()
  renderSheet()
  const notice = get('.toast')
  if (!notice.hidden) dialog.append(notice)
  dialogBody.scrollTop = 0
  updateNav()
}
function close() {
  sheet = undefined
  if (unmount) { unmount(); unmount = undefined }
  if (dialog.open) dialog.close()
  const notice = get('.toast')
  if (notice.parentElement !== game) game.append(notice)
  updateNav()
}
dialog.addEventListener('cancel', close)
dialog.addEventListener('click', event => { if (event.target === dialog) close() })

function renderSheet() {
  if (!sheet) return
  const { page, value } = sheet
  const panels: Record<string, [string, () => string]> = {
    overview: [t.city, () => overview(state)],
    more: [sectionText.more, moreGrid],
    soon: [sections[value]?.label ?? sectionText.soon, () => soonPanel(value)],
    catalog: [t.buildings, () => catalog(state)],
    plots: [t.map, () => plotsPanel(state, district, placement)],
    building: [t.details, () => buildingPanel(state, Number(value), confirm)],
    taxes: [t.taxation, () => taxes(state)],
    journal: [t.journal, () => journal(state, advance, allYears)],
    slots: [t.slots, () => slotPanel(slots, slot)],
    metric: [`${t.why} · ${value === 'year' ? t.calendar : value === 'population' ? t.population : value === 'happiness' ? t.happiness : value === 'builders' ? t.builders : resourceText[value as keyof typeof resourceText]}`, () => metric(state, value)],
    revolt: [t.revolt, () => revolt(state)],
    export: [`${t.export} · ${t.slot} ${value}`, () =>
      `<textarea aria-label="${t.export}" spellcheck="false" readonly></textarea>${btn(t.copy, 'copy', '', 'primary')}`],
    import: [`${t.import} · ${t.slot} ${value}`, () =>
      `<p>${t.importWarn}</p><textarea aria-label="${t.paste}" placeholder="${t.paste}" spellcheck="false"></textarea>
       ${btn(t.confirmImport, 'confirm-import', value, 'primary')}`],
    settings: [t.settings, () => `
      <label class="control check-control">${t.theme} <input type="checkbox" data-change="theme" ${dark ? 'checked' : ''}></label>
      <label class="control">${t.fastLimit} <input type="number" inputmode="numeric" min="1" max="${rules.fastYears}" value="${state.fastLimit}" data-change="limit"></label>
      ${btn(t.map, 'plots', '', 'quiet', 'map')}`],
    resume: [t.resumed, () => `<div class="notice"><strong>${t.monthless(state.year)} · ${eraText[eraOf(state.year)]}</strong>
      <p>${num(state.people)} ${t.population.toLowerCase()} · ${state.works.length ? t.work : t.ready}</p></div>
      ${btn(t.journal, 'journal', '', 'quiet', 'journal')}`],
  }
  const registered = panels[page] ? undefined : pageById(page)
  if (!panels[page] && !registered) return
  const [title, body] = registered ? [registered.title(state, value), () => registered.render(state, value, ui())] : panels[page]
  const scroll = dialogBody.scrollTop
  get('#sheet-title').textContent = title
  if (unmount) { unmount(); unmount = undefined }
  dialogBody.innerHTML = body()
  if (registered?.mount) unmount = registered.mount(dialogBody, state, value, ui(), applyPage)
  if (page === 'export') dialogBody.querySelector('textarea')!.value = encode(slots.get(Number(value) as Slot)!)
  dialogBody.scrollTop = scroll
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
  if (result.open) open(result.open.page, result.open.value ?? '')
  else if (result.state || !result.close) render()
}
function showError(error: unknown) {
  if (error instanceof GameError) toast(errors[error.code], 'error')
  else {
    console.error(error)
    toast(t.storageError, 'error')
  }
}
function selectPlot(plot: Plot) {
  if (!ready || running) return
  district = plot.district
  if (placement) {
    const ok = placement.id ? apply({ kind: 'move', id: placement.id, plot }) :
      apply({ kind: 'build', building: placement.kind as Exclude<BuildingKind, 'forum'>, plot, variant: 0 })
    if (ok) {
      const wasMove = !!placement.id
      placement = undefined
      close()
      render()
      if (!wasMove) toast(t.workQueued, 'ok')
    }
    return
  }
  const b = state.buildings.find(b => b.district === plot.district && plot.x >= b.x && plot.z >= b.z &&
    plot.x < b.x + buildings[b.kind].size && plot.z < b.z + buildings[b.kind].size)
  if (b) open('building', String(b.id))
  else open('catalog')
}

async function turn(fast: boolean) {
  if (!ready || running) return
  if (state.revolt) { open('revolt'); return }
  advance = undefined
  placement = undefined
  close()
  running = true
  cancelFast = false
  const progress = get('.fast-status')
  const before = { people: state.people, coins: state.stock.coins }
  let count = 0
  try {
    do {
      state = advanceYear(state)
      count++
      const pending = save()
      render()
      if (fast) {
        progress.hidden = false
        progress.innerHTML = `<span><strong>${t.progress}</strong> ${t.monthless(state.year)} · ${count}/${state.fastLimit}<br>${t.population} ${delta(state.people - before.people)} · ${resourceText.coins} ${delta(state.stock.coins - before.coins)}</span>${btn(t.stop, 'stop', '', 'quiet')}`
      }
      await pending
      if (!fast) break
      const stops = fastStop(state.journal.at(-1)!, count, state.fastLimit)
      if (stops.length) { advance = { count, stops }; break }
      await new Promise(resolve => setTimeout(resolve, 210))
      if (cancelFast) advance = { count, stops: [{ kind: 'manual' }] }
    } while (!cancelFast)
  } catch (error) { showError(error) }
  finally {
    progress.hidden = true
    running = false
    render()
  }
  const decision = pendingDecisions(state)[0]
  if (state.revolt) open('revolt')
  else if (decision) open(decision.page, decision.value ?? '')
  else if (count && (fast || state.journal.at(-1)!.stops.length || state.journal.at(-1)!.unlocked.length)) open('journal')
}

function useSlot(target: Slot, next: State, saveNow: boolean) {
  slot = target
  state = next
  slots.set(slot, state)
  saves.select(slot)
  placement = undefined
  advance = undefined
  district = 'palatine'
  close()
  scene?.center()
  if (saveNow) void save()
  else saveStatus = saves.status(slot)
  render()
  if (state.revolt) open('revolt')
  else if (!saveNow && state.journal.length) open('resume')
}

const placementStart = (kind: BuildingKind, id?: number) => {
  placement = { kind, id }
  close()
  render()
}
app.addEventListener('click', async event => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!node || !ready) return
  const { action, value = '' } = node.dataset
  if (action === 'stop') { cancelFast = true; return }
  if (running) return
  switch (action) {
    case 'overview': case 'catalog': case 'journal': case 'slots': case 'taxes': case 'settings':
    case 'plots': case 'metric': case 'building': case 'revolt': case 'export': case 'import':
      open(action, value)
      break
    case 'more': open('more'); break
    case 'map': case 'army': case 'academy': case 'senate': case 'diplomacy': case 'trade': case 'provinces': case 'heroes': {
      const target = sections[action]
      if (pageById(action)) open(action, value)
      else if (target.page) open(target.page, value)
      else open('soon', action)
      break
    }
    case 'close': close(); break
    case 'end': void turn(false); break
    case 'fast': void turn(true); break
    case 'camera': scene?.center(district); break
    case 'center-district': scene?.center(value as District); close(); render(); break
    case 'place': placementStart(value as BuildingKind); break
    case 'move': {
      const b = state.buildings.find(b => b.id === Number(value))!
      placementStart(b.kind, b.id)
      break
    }
    case 'plot': {
      const [id, x, z] = value.split('/')
      selectPlot({ district: id as District, x: Number(x), z: Number(z) })
      break
    }
    case 'cancel': placement = undefined; close(); render(); break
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
    case 'limit': apply({ kind: 'limit', value: Number(node.value) }); break
    case 'variant': apply({ kind: 'variant', id: Number(node.dataset.id), variant: Number(node.value) as Variant }); break
    case 'district': district = node.value as District; render(); break
    case 'theme':
      dark = node.checked
      game.dataset.theme = dark ? 'dark' : 'light'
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

// Keyboard/click placement shares the same map rules as mouse and touch dragging.
let dragKind: BuildingKind | undefined
let touchDrag: { id: number; x: number; y: number; kind: BuildingKind } | undefined
app.addEventListener('dragstart', event => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('[draggable=true]')
  if (!node || !event.dataTransfer || running) return
  dragKind = node.dataset.value as BuildingKind
  event.dataTransfer.setData('text/plain', buildingText[dragKind][0])
  setTimeout(() => { if (dragKind) placementStart(dragKind) }, 0)
})
document.addEventListener('dragend', () => { dragKind = undefined })
get('.stage').addEventListener('dragover', event => { if (dragKind) event.preventDefault() })
get('.stage').addEventListener('drop', event => {
  if (!dragKind) return
  event.preventDefault()
  const plot = scene?.pick(event.clientX, event.clientY)
  if (plot) selectPlot(plot)
})
app.addEventListener('pointerdown', event => {
  const node = (event.target as HTMLElement).closest<HTMLElement>('[draggable=true]')
  if (event.pointerType === 'touch' && node && !running) {
    touchDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, kind: node.dataset.value as BuildingKind }
  }
})
document.addEventListener('pointermove', event => {
  if (!touchDrag || touchDrag.id !== event.pointerId || placement) return
  if (Math.hypot(event.clientX - touchDrag.x, event.clientY - touchDrag.y) > 16) placementStart(touchDrag.kind)
})
document.addEventListener('pointerup', event => {
  if (touchDrag?.id !== event.pointerId) return
  const plot = placement ? scene?.pick(event.clientX, event.clientY) : undefined
  touchDrag = undefined
  if (plot) selectPlot(plot)
})
document.addEventListener('pointercancel', () => { touchDrag = undefined })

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
  setTimeout(() => {
    const splash = document.getElementById('splash')
    splash?.classList.add('done')
    setTimeout(() => splash?.remove(), 700)
  }, Math.max(0, 900 - (performance.now() - splashStart)))
  if (existing || slots.has(slot)) useSlot(slot, slots.get(slot)!, false)
  else if (loaded[rules.slots.indexOf(slot)].status === 'fulfilled') useSlot(slot, startGame(seed()), true)
  else {
    state = startGame(seed())
    saveStatus = 'memory'
    render()
    open('slots')
  }
}
void init()
