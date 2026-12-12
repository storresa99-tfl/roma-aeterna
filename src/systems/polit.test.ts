import { describe, expect, it } from 'vitest'
import '../systems'
import { startGame, dispatch, storageCaps } from '../game/city'
import { advanceYear } from '../game/year'
import { decode, encode, encodePretty, detailedYears } from '../game/save'
import { dockInfo } from '../ui/dock'
import { unlocks, notices } from '../ui/unlocks'
import { endButtons } from '../ui/ending-buttons'
import type { DipView } from '../ui/diplomacy-panel'
import { pageById, type UiContext } from './registry'
import { missionPossible } from './politics'
import { worldOf } from './world'
import { queueRegion } from './conquest'
import { claimRegion } from '../game/world'
import { strategyOf } from '../game/strategy'
import { withBuildings } from '../game/test-state'
import { syncSubjects } from './trade'
import { initialTrade } from '../game/trade'

describe('decisiones del año', () => {
  it('ofrece consejo, plazo, aviso de almacén y destino pendiente por prioridad', () => {
    const s = startGame(7)
    expect(dockInfo(s).html).toContain('Saldo base')
    expect(dockInfo(s).action).toBe('council-open')
    const works = dispatch(s,{kind:'build',building:'quarry'})
    expect(dockInfo(works).action).toBe('queues')
    works.stock.wheat = storageCaps(works).wheat
    expect(dockInfo(works).action).toBe('overview')
    const pending = queueRegion(works,'latium','battle')
    expect(dockInfo(pending).html).toContain('settle/latium')
    expect(dockInfo(decode(encode(pending))).action).toBe('council-go')
  })
  it('solo anuncia las opciones recién disponibles', () => {
    const s = startGame(5)
    expect(Object.values(unlocks(s)).some(Boolean)).toBe(false)
    const next = advanceYear(s)
    next.buildings.find(b=>b.kind==='forum')!.level = 2
    expect(notices(unlocks(s),unlocks(next))).toEqual(['Espionaje en el mapa','Dificultad del Consejo'])
    expect(notices(unlocks(next),unlocks(next))).toEqual([])
  })
  it('descarta tratados fuera de la ventana histórica, sin confundir el plazo con el año actual', () => {
    const goal = {kind:'treaty',faction:'huns',treaty:'peace'} as const
    expect(missionPossible(startGame(5),goal,-700)).toBe(false)
    expect(missionPossible({...startGame(5),year:440},goal,445)).toBe(true)
  })
  it('rellena propuestas sin enviar ni arrastrar cláusulas del borrador anterior', () => {
    const s = startGame(3)
    const before = encode(s)
    const ui:UiContext = {view:{},year:s.year,era:0,roll:()=>.5}
    const page = pageById('diplomacy')!
    const click = (key:string,id:string) => page.click!(key,'latins/'+id,s,ui,{} as HTMLElement)
    click('diplo-negotiate','exchange')
    const v = ui.view.diplomacy as DipView
    click('diplo-preset','trade')
    expect(v.negotiation).toMatchObject({trade:true,access:true})
    expect(page.render(s,'latins',ui)).toContain('dip-chance')
    click('diplo-preset','alliance')
    expect(v.negotiation?.trade).toBeUndefined()
    expect(v.negotiation?.action).toBe('alliance')
    click('diplo-preset','peace')
    expect(v.negotiation?.condition).toBe('weTribute')
    expect(encode(s)).toBe(before)
  })
  it('ofrece cargar y empezar en ambos finales', () => {
    for (const defeat of [true,false]) {
      expect(endButtons(defeat)).toContain('ending-load')
      expect(endButtons(defeat)).toContain('ending-new')
    }
  })
})

it('mantiene los balances v5, el gobierno local y la memoria reciente sin agotar el respaldo', () => {
  const state = withBuildings(advanceYear(startGame(3)), 'market', 'curia')
  state.year = 476
  state.systems.world = claimRegion(worldOf(state),'latium')
  state.systems.subjects = syncSubjects(state)
  strategyOf(state).surveys.veii = {year:475,power:172}
  state.systems.trade = { ...state.systems.trade as object, ...initialTrade(), annona:{active:true,years:15,pay:'wheat',revolt:false}, collegia:['builders'] }
  const entry = state.journal[0]
  state.journal = Array.from({length:1229},(_,i)=>({...entry,year:i<753?i-753:i-752,chronicle:[{text:'Historia de Roma. '.repeat(130)}]}))
  const text = encode(state)
  const copy = decode(text)
  expect(text.length * 2 * 3).toBeLessThan(5*1024*1024)
  expect(JSON.parse(text).version).toBe(5)
  expect(copy.journal).toHaveLength(1229)
  expect(copy.journal.filter(e=>e.chronicle)).toHaveLength(detailedYears)
  expect(state.journal[0].chronicle).toBeDefined()
  expect(copy.journal[0].delta).toEqual(entry.delta)
  expect(encode(decode(encodePretty(state)))).toEqual(encode(copy))
  expect(copy.systems.trade).toMatchObject({annona:{active:true},collegia:['builders']})
  expect(strategyOf(copy).surveys.veii?.power).toBe(172)
})
