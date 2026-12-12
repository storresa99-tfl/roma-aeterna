import { describe, expect, it } from 'vitest'
import '../systems'
import { buildings, levelUnits, type BuildingKind } from '../data/buildings'
import { rules } from '../data/rules'
import { districts } from '../data/districts'
import { buildingPanel } from '../ui/panels'
import { catalog } from '../ui/panels'
import { dispatch, forumLevel, gate, requirements, startGame, storageCaps, workError } from './city'
import { hqEntries, hqEntry, reqsFor } from './headquarters'
import { decode, encode } from './save'
import { withBuildings } from './test-state'

const rich = (seed = 1) => { const s = startGame(seed); s.stock = storageCaps(s); return s }

describe('lista de obras: los requisitos salen de las reglas reales', () => {
  it('hay una fila por edificio y el Foro va primero', () => {
    const list = hqEntries(startGame(1))
    expect(list).toHaveLength(Object.keys(buildings).length)
    expect(list[0].kind).toBe('forum')
  })
  it('los requisitos de empezar un edificio coinciden con gate(): época, edificios previos y Foro', () => {
    const state = startGame(1)
    for (const kind of Object.keys(buildings) as BuildingKind[]) {
      if (kind === 'forum') continue
      const g = gate(state, kind)
      const reqs = reqsFor(state, kind, 1)
      for (const n of g.needs) expect(reqs).toContainEqual(expect.objectContaining({ type: 'building', building: n.kind, level: n.level, met: n.met }))
      if (g.forum.need > 1) expect(reqs).toContainEqual(expect.objectContaining({ type: 'building', building: 'forum', level: g.forum.need, met: g.forum.met }))
      if (buildings[kind].era > 0) expect(reqs).toContainEqual(expect.objectContaining({ type: 'era', era: g.era.need, met: g.era.met }))
    }
  })
  it('las Cuadras piden «Cuartel 2» y «Foro 2»: cada una se marca como falta hasta cumplirla', () => {
    const state = rich()
    const stables = hqEntry(state, 'stables')
    expect(stables.status).toBe('locked')
    expect(stables.reqs).toContainEqual({ type: 'building', building: 'barracks', level: 2, have: 0, met: false })
    expect(stables.reqs).toContainEqual({ type: 'building', building: 'forum', level: 2, have: 1, met: false })
    const ready = withBuildings(state, ['barracks', 2])
    ready.buildings.find(b => b.kind === 'forum')!.level = 2
    const now = hqEntry(ready, 'stables')
    expect(now.reqs.every(r => r.met)).toBe(true)
    expect(now.status).toBe('ready')
    expect(workError(ready, 'stables', 1)).toBeUndefined()
  })
  it('una fila es «bloqueada» si y solo si workError dice que falta un requisito de los que enseña', () => {
    const state = rich()
    state.year = 300
    for (const e of hqEntries(state)) {
      const unmet = e.reqs.some(r => !r.met)
      if (unmet) expect(e.status, e.kind).toBe('locked')
      if (e.status === 'ready') expect(e.error, e.kind).toBeUndefined()
    }
  })
  it('el Foro enseña habitantes y edificios previos de requirements()', () => {
    const state = startGame(1)
    const need = requirements(state, 2)
    const forum = hqEntry(state, 'forum')
    expect(forum.nextLevel).toBe(2)
    expect(forum.reqs).toContainEqual({ type: 'people', need: need.people, have: state.people, met: state.people >= need.people })
    for (const b of need.buildings) expect(forum.reqs).toContainEqual(expect.objectContaining({ type: 'building', building: b.kind, level: b.level, met: b.met }))
  })
  it('subir un edificio exige el nivel del Foro: «Foro 2» en una casa de nivel 1', () => {
    const state = rich()
    const house = hqEntry(state, 'house')
    expect(house.action).toBe('upgrade')
    expect(house.nextLevel).toBe(2)
    expect(forumLevel(state)).toBe(1)
    expect(house.reqs).toEqual([{ type: 'building', building: 'forum', level: 2, have: 1, met: false }])
    expect(house.status).toBe('locked')
  })
  it('el barrio bloqueado sale como requisito (Puerto en Ostia)', () => {
    const state = rich()
    state.buildings.find(b => b.kind === 'forum')!.level = 3
    const withMarket = withBuildings(state, 'market')
    const port = hqEntry(withMarket, 'port')
    expect(port.reqs.some(r => r.type === 'district' && !r.met)).toBe(true)
    expect(port.status).toBe('locked')
  })
})

describe('lista de obras: un solo edificio por tipo', () => {
  it('nunca ofrece «Construir otro» ni cuenta edificios: la casa construida solo ofrece mejorar', () => {
    const state = rich()
    state.buildings.find(b => b.kind === 'forum')!.level = 4
    const html = catalog(state)
    expect(html).not.toMatch(/Construir otro|edificios · niveles|copias/i)
    expect(html).not.toContain('hq-more')
    const house = hqEntry(state, 'house')
    expect(house.action).toBe('upgrade')
    expect(house.target!.kind).toBe('house')
    expect(workError(state, 'house', 1)).toBe('built')
    expect(() => dispatch(state, { kind: 'build', building: 'house' })).toThrow('built')
  })
  it('mejorar: la obra recae en el único edificio y la fila queda «en obra» hasta que termina', () => {
    let state = rich()
    state.buildings.find(b => b.kind === 'forum')!.level = 3
    const house = state.buildings.find(b => b.kind === 'house')!
    const e = hqEntry(state, 'house')
    expect(e.target!.id).toBe(house.id)
    expect(e.nextLevel).toBe(2)
    state = dispatch(state, { kind: 'upgrade', id: e.target!.id })
    expect(state.works.map(w => w.building)).toContain(house.id)
    expect(hqEntry(state, 'house')).toMatchObject({ action: 'none', status: 'busy' })
  })
  it('con todos los edificios del tipo en obra, la fila queda «en obra»', () => {
    let state = rich()
    state.buildings.find(b => b.kind === 'forum')!.level = 3
    for (const b of state.buildings.filter(b => b.kind === 'wall')) state = dispatch(state, { kind: 'upgrade', id: b.id })
    const wall = hqEntry(state, 'wall')
    expect(wall.status).toBe('busy')
    expect(wall.action).toBe('none')
  })
  it('al llegar al límite de nivel: «max»', () => {
    const state = rich()
    for (const b of state.buildings) b.level = rules.buildingLevelLimit
    expect(hqEntry(state, 'farm').status).toBe('max')
  })
  it('las partidas guardadas (v5) cargan y dan la misma lista', () => {
    const state = rich(5)
    const back = decode(encode(state))
    expect(hqEntries(back).map(e => [e.kind, e.status, e.nextLevel])).toEqual(hqEntries(state).map(e => [e.kind, e.status, e.nextLevel]))
  })
})

describe('ficha del edificio: una sola vista, sin pestañas', () => {
  it('imagen, nivel, ahora → siguiente, mejora con requisitos; sin «Gestión», «Ficha», solar ni pestañas', () => {
    const state = rich()
    const farm = state.buildings.find(b => b.kind === 'farm')!
    const html = buildingPanel(state, farm.id, false)
    expect(html).toContain('level-seal')
    expect(html).toMatch(/Mejorar a nivel 2/)
    expect(html).toContain('class="req no"')
    expect(html).toMatch(/Foro 2/)
    expect(html).toMatch(/→/)
    for (const word of [/Gestión/, /Ficha/, /Solar/, /tab-bar/, /type="radio"/]) expect(html).not.toMatch(word)
    expect(html).toContain('confirm-demolition')
  })
  it('la insignia de nivel solo lleva el número dentro del círculo', () => {
    const state = rich()
    const html = buildingPanel(state, state.buildings[0].id, false)
    expect(html).toMatch(/<b>\d+<\/b><small>Nivel<\/small>/)
  })
  it('la ficha del Foro enlaza con la lista de obras', () => {
    const state = rich()
    const html = buildingPanel(state, state.buildings.find(b => b.kind === 'forum')!.id, false)
    expect(html).toContain('data-action="catalog"')
  })
})

describe('progresión sin bloqueos circulares', () => {
  it('levanta la cantera con cero piedra y conserva la salida al cargar', () => {
    const state = rich()
    state.stock.stone = 0
    const order = dispatch(state, { kind: 'build', building: 'quarry' })
    expect(order.works.at(-1)?.paid?.stone).toBe(0)
    expect(decode(encode(order)).works).toEqual(order.works)
  })

  it('puede alcanzar los 25 niveles y todo el catálogo a lo largo de la campaña', () => {
    const state = startGame(10)
    const kinds = Object.keys(buildings) as BuildingKind[]
    for (const year of [-753, -509, -264, -133, -27, 235, 284, 476]) {
      state.year = year
      let action: Parameters<typeof dispatch>[1] | undefined
      do {
        const house = state.buildings.find(b => b.kind === 'house')!
        state.people = Math.round(buildings.house.housing! * levelUnits('house', house.level))
        state.districts = districts.filter(d => d.population <= state.people).map(d => d.id)
        state.stock = storageCaps(state)
        const candidate = hqEntries(state).find(entry => entry.status === 'ready')
        action = candidate?.action === 'build' && candidate.kind !== 'forum' ? { kind: 'build', building: candidate.kind }
          : candidate?.target ? { kind: 'upgrade', id: candidate.target.id } : undefined
        if (action) {
          const advanced = dispatch(state, action)
          for (const b of advanced.buildings) {
            const work = advanced.works.find(w => w.building === b.id)
            if (work) b.level = work.target
          }
          Object.assign(state, advanced, { works: [] })
        }
      } while (action)
    }
    for (const kind of kinds) expect(state.buildings.find(b => b.kind === kind)?.level, kind).toBe(25)
  })
})
