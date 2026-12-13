import { adviceCard } from '../ui/imperium'
import { empire } from '../game/imperium'
import { unlocks } from '../ui/unlocks'
import '../ui/council.css'
import { factions, isActive } from '../data/factions'
import { heroById, shiftYear, yearsBetween } from '../data/heroes'
import { eraFactions, senateFactionNames } from '../data/politics'
import { t } from '../data/text'
import { regionName } from '../data/text-world'
import type { ArmyState, Force } from '../game/army'
import { hasBuilding, storageCaps } from '../game/city'
import { factionIds, type FactionId } from '../game/contracts'
import { atWar, commercialRightsYears, hasPact, relationOf, updateRelation, type DiplomacyState } from '../game/diplomacy'
import { assign, type HeroesState } from '../game/heroes'
import type { SiegeState } from '../game/sieges'
import type { SenateState } from '../game/senate'
import { fieldContacts, foreignYear, initialStrategy, levels, recordStrategy, strategyOf, underEmbargo, validStrategy, type Difficulty } from '../game/strategy'
import { romanizationOf, type SubjectsState } from '../game/subjects'
import { jointWorks, projects, projectIds, townOf } from '../game/towns'
import type { State } from '../game/types'
import { heldRegions, knownRegions } from '../game/world'
import { morale } from '../game/year'
import { esc } from '../ui/art/ornaments'
import { btn, num } from '../ui/format'
import {govern} from '../game/timeline'
import {councilSeason} from '../ui/season'
import { pendingDecisions, registerPage, registerSystem, seededRoll, withSlice } from './registry'
import { campaignStrength, worldOf } from './world'

const clamp = (n: number) => Math.max(0, Math.min(100, n))
const senators = (state: State) => state.systems.senate as SenateState
const diplomacy = (state: State) => state.systems.diplomacy as DiplomacyState
const heroes = (state: State) => state.systems.heroes as HeroesState
const provinces = (state: State) => (state.systems.subjects as SubjectsState).cities
const link = (label: string, page: string, value = '') => btn(label, page, value, 'quiet')
const yearName = (n: number) => t.monthless(n)
export function legacyTracks(state: State) {
  return [
    { id: 'territory', name: 'Dominio territorial', want: 18, count: heldRegions(worldOf(state)).length, unit: 'regiones', page: 'map' },
    { id: 'commerce', name: 'Potencia mercantil', want: 4, count: new Set(strategyOf(state).delivered.filter(id => !underEmbargo(state,id))).size, unit: 'destinos abastecidos en un año', page: 'trade' },
    { id: 'diplomacy', name: 'Concordia', want: 3, count: factionIds.filter(f => isActive(f, state.year) && hasPact(diplomacy(state), f)).length, unit: 'pueblos con pactos', page: 'diplomacy' },
    { id: 'culture', name: 'Integración', want: 6, count: provinces(state).filter(c => romanizationOf(c) >= 80).length, unit: 'ciudades al 80 %', page: 'provinces' },
  ]
}
export function loyalty(state: State, id: string) {
  const s = strategyOf(state)
  const wins = s.victories[id] ?? 0
  const trait = [...id].reduce((h,c) => h + c.charCodeAt(0), 0) % 3
  const rival = heroes(state).recruited.find(g => g.role === 'general' && g.id !== id && (s.victories[g.id] ?? 0) > wins)
  const honored = s.honors[id] !== undefined && yearsBetween(s.honors[id], state.year) < 8
  const value = clamp(35 + Math.round(s.popularity / 2) + [15, 0, -10][trait] - Math.min(35, wins * 3)
    - (rival ? 10 : 0) - (state.stock.coins <= 0 ? 15 : 0) + (honored ? 45 : 0))
  return { value, wins, trait: ['Leal', 'Prudente', 'Ambicioso'][trait], rival, honored }
}
registerSystem({
  key: 'strategy', order: 32, init: initialStrategy, validate: validStrategy,
  onBattle(state, result) {
    if (!result.general || !result.won) return state
    const s = strategyOf(state), id = result.general
    return withSlice(state, 'strategy', { ...s, victories: { ...s.victories, [id]: (s.victories[id] ?? 0) + 1 } })
  },
  year(state, ctx) {
    const s = structuredClone(strategyOf(state))
    const roll = seededRoll(state.seed ^ 0x7d4be921 ^ ctx.year).roll
    const { dip, world, lines } = foreignYear(state, { ...ctx, roll }, s)
    let next = { ...state, systems: { ...state.systems, diplomacy: dip, world, strategy: s } } as State
    const contacts = fieldContacts(next)
    for (const id of knownRegions(world)) {
      if (world.regions[id].owner !== 'rome' && (contacts.has(id) || !s.surveys[id])) {
        s.surveys[id] = { year: ctx.year, power: campaignStrength(next, id) }
      }
    }
    const tell = (text: string, tone: 'good' | 'bad') => {
      recordStrategy(s, ctx.year, text)
      lines.push({ text, tone })
    }
    s.popularity = clamp(Math.round(s.popularity * 0.85 + morale(state).score * 0.15))
    for (const g of heroes(next).recruited.filter(g => g.role === 'general')) {
      const { value } = loyalty(next, g.id)
      if (empire(next).rivalry===g.id || value >= 25 || senators(next).effects.some(e => e.flag === 'civilWar')) continue
      if (roll() >= (25 - value) / 100) {
        if (ctx.year % 3 === 0) tell(heroById[g.id].name + ' cuestiona al Senado. Puedes concederle honores.', 'bad')
        continue
      }
      const army = next.systems.army as ArmyState
      const resign = (f: Force) => f.general !== g.id ? f : { ...f, general: undefined, morale: Math.max(0, f.morale - 20) }
      next = withSlice(next, 'army', { ...army, armies: army.armies.map(resign), fleets: army.fleets.map(resign) })
      next = withSlice(next, 'heroes', assign(heroes(next), g.id, 'idle').slice)
      const senate = senators(next)
      next = withSlice(next, 'senate', { ...senate, effects: [...senate.effects, { flag: 'civilWar', years: 4, mods: { happiness: -8 } }] })
      tell(heroById[g.id].name + ' se subleva. Pierde el mando y estalla una guerra civil.', 'bad')
    }
    for (const goal of legacyTracks(next)) if (!s.milestones.includes(goal.id) && goal.count >= goal.want) {
      s.milestones.push(goal.id)
      next = { ...next, glory: next.glory + 100 }
      tell('Legado de Roma · ' + goal.name + ' · +100 de gloria.', 'good')
    }
    return { state: next, chronicle: lines }
  },
})

export function initiatives(state: State, f?: FactionId) {
  const s = strategyOf(state)
  const offers = s.offers.filter(o => !f || o.from === f).map(o =>
    `<article class="card"><h4>Propuesta de ${factions[o.from].name}</h4>
    <p>Derechos comerciales durante ${commercialRightsYears} años a cambio de ${num(o.price)} denarios. Vence en ${yearName(o.expires)}.</p>
    ${btn('Aceptar', 'council-accept', o.from)}${link('Rechazar', 'council-reject', o.from)}</article>`).join('')
  if (!f) return offers
  const until = s.embargo[f] ?? -Infinity
  return offers + (until > state.year ? `<p>Roma ha suspendido el comercio hasta ${yearName(until)}. Años restantes: ${yearsBetween(state.year, until)}. Al imponer el embargo se pierden hasta 10 puntos de estima.</p>` : atWar(diplomacy(state), f) ?
    '<p>La guerra interrumpe el comercio.</p>' : link('Imponer embargo · 5 años sin comercio y −10 de estima', 'council-embargo', f))
}

export function politicalPanel(state: State) {
  if (!unlocks(state)['Audiencias del Senado']) return ''
  const s = strategyOf(state)
  const senate = senators(state)
  const ready = s.lastVote === undefined || yearsBetween(s.lastVote, state.year) >= 4
  return `<details class="council"><summary>Apoyo popular · ${num(s.popularity)} %</summary>
    <p>Apoya a un grupo por 4 de influencia. Gana 10 de simpatía, los demás pierden 4. Apoyar a plebe, plebeyos o populares suma 5 de apoyo popular. Otros grupos restan 1.</p>
    ${ready ? eraFactions[senate.era].map(({id}) => link(senateFactionNames[id][0], 'council-vote', id)).join('') :
      'Nueva audiencia en ' + yearName(shiftYear(s.lastVote!, 4))}</details>`
}

export function commandPanel(state: State) {
  const rows = heroes(state).recruited.filter(h => h.role === 'general' && strategyOf(state).victories[h.id]>0).map(h => {
    const a = loyalty(state, h.id)
    return `<p>${heroById[h.id].name} · ${a.trait} · ${num(a.wins)} victorias · Lealtad ${num(a.value)} %
      ${a.rival ? ' · Rival de ' + heroById[a.rival.id].name : ''}</p>
      ${a.honored ? 'Con honores' : link('Honores · 120 denarios · 8 años', 'council-honor', h.id)}`
  })
  return rows.length ? `<details class="council"><summary>Lealtad del mando</summary>
    El prestigio, la rivalidad y las arcas vacías aumentan el riesgo de rebelión por debajo de 25 de lealtad.${rows.join('')}</details>` : ''
}


function agenda(state: State) {
  const s = strategyOf(state)
  const world = worldOf(state)
  const rows = pendingDecisions(state).slice(0, 4).map(d => link(esc(d.label), 'council-go', d.page + '/' + (d.value ?? '')))
  for (const siege of (state.systems.sieges as SiegeState).active) {
    rows.push(link('Asedio de ' + regionName(siege.target) + ' · Víveres ' + num(siege.supplies) + ' %', 'siege-open', siege.target))
  }
  if (state.foodDeficit) rows.push(link('Escasez de trigo · Revisar cosechas', 'overview'))
  if (world.armies.length) rows.push(link('Ejércitos extranjeros · ' + num(world.armies.length), 'map', world.armies[0].at))
  for (const p of s.plans) if (knownRegions(world).has(p.to)) rows.push(link('El ejército de '+factions[p.leader].name + ' amenaza ' + regionName(p.to) + ' · Mediar', 'diplomacy', p.leader))
  const endangered = provinces(state).filter(c => c.loyalty < 40).sort((a,b) => a.loyalty - b.loyalty)[0]
  if (endangered) rows.push(link('Lealtad baja · ' + regionName(endangered.region), 'civic-open', endangered.region))
  for (const f of factionIds) {
    const r = relationOf(diplomacy(state), f)
    const expires = [r.accessUntil, r.tradeUntil, ...r.treaties.map(t => t.until)].some(y => y && y > state.year && y <= shiftYear(state.year, 3))
    if (expires) rows.push(link('Acuerdo próximo a vencer · ' + factions[f].name, 'diplomacy', f))
  }
  const guide = [['quarry','Abre una cantera para disponer de piedra'], ['granary','Amplía la reserva de trigo'], ['barracks','Prepara la defensa de Roma'], ['market','Abre el mercado de la ciudad']]
    .find(([id]) => !hasBuilding(state, id))
  return `<h3>${yearName(state.year)} · Prioridades</h3>${initiatives(state)}
    ${rows.join('') || '<p>Sin asuntos urgentes.</p>'}
    ${guide && state.year < -733 ? '<h4>Primeros pasos</h4>' + link(guide[1], 'catalog') : ''}
    ${link('Mapa de campaña', 'map')}${link('Ejércitos', 'army')}${link('Balance anual', 'overview')}`
}
registerPage({
  id: 'council', title: () => 'Consejo de Roma', prefixes: ['council-'],
  render(state) {
    const s = strategyOf(state)
    const investments = projectIds.flatMap(kind => {
      const { planned, price } = jointWorks(provinces(state), kind, state.stock.coins)
      if (planned.length < 2) return []
      const label = projects[kind][0] + ' · ' + planned.map(p => regionName(p.region)).join(', ') + ' · ' + num(price) + ' denarios'
      return [link(label, 'civic-group', [kind, price, ...planned.map(p => p.region)].join('/'))]
    })
    return `<section class="council">${councilSeason(state)}${link('Gobierno · orientación y hacienda','imp-open')}${adviceCard(state)}${agenda(state)}
      ${investments.length ? '<details><summary>Obras en varias ciudades</summary><p>Inicia hasta tres obras a la vez. Tienen prioridad las ciudades con menor lealtad.</p>' + investments.join('') + '</details>' : ''}
      ${provinces(state).length || s.reserve ? `<details><summary>Reserva provincial · ${num(s.reserve)} de trigo</summary>
      <p>Desde la República, distribuye lo que supere el 88 % del granero entre las ciudades. Capacidad actual · ${num(provinces(state).reduce((n,c) => n + Math.floor(townOf(c).population / 2), 0))}. Si Roma baja del 25 %, recibe trigo al cierre del año. Con los envíos activos, las ciudades con espacio para crecer consumen un trigo por cada 25 habitantes al año.</p>
      ${link(s.saveGrain ? 'Suspender envíos' : 'Reanudar envíos', 'council-grain')}
      ${s.reserve ? link('Traer trigo a Roma', 'council-return') : ''}</details>` : ''}
      ${unlocks(state)['Legados de Roma'] ? `<h3>Legados de Roma</h3><p>Cada logro aporta 100 de gloria una sola vez. El plazo depende de la campaña elegida.</p>
      ${legacyTracks(state).map(g => link((s.milestones.includes(g.id) ? '✓ ' : '') + g.name + ' · ' + num(g.count) + '/' + g.want + ' ' + g.unit, g.page)).join('')}
      ` : ''}
      ${unlocks(state)['Dificultad del Consejo'] ? `<details><summary>Dificultad · ${levels[s.difficulty]}</summary>
      <p>La dificultad modifica las ofensivas y los refuerzos enemigos. Se aplica a las siguientes acciones.</p>
      ${levels.map((name,i) => link((s.difficulty === i ? '✓ ' : '') + name, 'council-level', String(i))).join('')}</details>
      ` : ''}
      <details><summary>Memoria del Consejo</summary>${s.history.slice().reverse().map(h => '<p>' + yearName(h.year) + ' · ' + esc(h.text) + '</p>').join('') || 'Aún no hay noticias.'}</details>
      </section>`
  },
  click(action, value, state) {
    if(action==='council-policy'){
      const next=govern(state,Number(value))
      return next?{state:next,toast:{message:'Decisión aplicada.',kind:'ok'}}:{toast:{message:'Faltan recursos o ya hay un mandato vigente.',kind:'error'}}
    }
    if (action === 'council-open') return { open: { page: 'council' } }
    if (action === 'council-go') {
      const d = pendingDecisions(state).find(d => d.page + '/' + (d.value ?? '') === value)
      return d ? { open: { page: d.page, value: d.value } } : {}
    }
    const s = structuredClone(strategyOf(state))
    let next = state
    const year = state.year
    const fail = (message: string) => ({ toast: { message, kind: 'error' as const } })
    if (action === 'council-level' && /^[0-3]$/.test(value)) s.difficulty = Number(value) as Difficulty
    else if (action === 'council-grain') s.saveGrain = !s.saveGrain
    else if (action === 'council-return') {
      const quantity = Math.min(storageCaps(state).wheat - state.stock.wheat, s.reserve)
      if (quantity <= 0) return fail('El granero está lleno o no hay reservas.')
      next = { ...state, stock: { ...state.stock, wheat: state.stock.wheat + quantity } }
      s.reserve -= quantity
    }
    else if (action === 'council-vote') {
      const senate = senators(state)
      const blocs = eraFactions[senate.era]
      if (!blocs.some(b => b.id === value) || (s.lastVote !== undefined && yearsBetween(s.lastVote, year) < 4)) return
      if (state.influence < 4) return fail('Se necesitan 4 puntos de influencia.')
      const sympathy = { ...senate.sympathy }
      for (const { id } of blocs) sympathy[id] = Math.max(-100, Math.min(100, (sympathy[id] ?? 0) + (id === value ? 10 : -4)))
      const influence = state.influence - 4
      next = { ...withSlice(state, 'senate', { ...senate, influence, sympathy }), influence }
      s.popularity = clamp(s.popularity + (['plebe','plebeyos','populares'].includes(value) ? 5 : -1))
      s.lastVote = year
    } else if (action === 'council-honor') {
      if (!heroes(state).recruited.some(g => g.role === 'general' && g.id === value) || loyalty(state, value).honored) return
      if (state.stock.coins < 120) return fail('Faltan denarios.')
      s.honors[value] = year
      next = { ...state, stock: { ...state.stock, coins: state.stock.coins - 120 } }
    } else {
      const f = factionIds.find(f => f === value)
      if (!f || !isActive(f, year)) return
      const dip = diplomacy(state), r = relationOf(dip, f)
      if (action === 'council-embargo') {
        if ((s.embargo[f] ?? -Infinity) > year || r.war) return
        s.embargo[f] = shiftYear(year, 5)
        next = withSlice(state, 'diplomacy', updateRelation(dip, f, { attitude: Math.max(-100, r.attitude - 10), events: [...r.events, { kind: 'demanded', year }], tradeUntil: undefined }))
        recordStrategy(s, year, 'Embargo contra ' + factions[f].name + '.')
      } else {
        const offer = s.offers.find(o => o.from === f && o.expires > year)
        if (!offer) return
        if (action === 'council-accept') {
          if (state.stock.coins < offer.price) return fail('Faltan denarios.')
          if (s.signed[f] === year || r.war || (s.embargo[f] ?? -Infinity) > year || (r.tradeUntil ?? -Infinity) > year) return fail('Acuerdo no disponible.')
          next = withSlice(state, 'diplomacy', updateRelation(dip, f, { tradeUntil: shiftYear(year, commercialRightsYears) }))
          next = { ...next, stock: { ...state.stock, coins: state.stock.coins - offer.price } }
          recordStrategy(s, year, 'Derechos comerciales con ' + factions[f].name + '.')
          s.signed[f] = year
        } else if (action !== 'council-reject') return
      }
      s.offers = s.offers.filter(o => o.from !== f)
    }
    return { state: withSlice(next, 'strategy', s) }
  },
})

