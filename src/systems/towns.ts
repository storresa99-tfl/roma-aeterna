import { regions } from '../data/regions'
import { resourceText } from '../data/text'
import { regionIds } from '../game/contracts'
import { romanizationOf } from '../game/subjects'
import { jointWorks, localBudget, projectIds, projectPrice, projects, townOf } from '../game/towns'
import { btn, breakdown, line, num } from '../ui/format'
import { registerPage, withSlice } from './registry'
import { syncSubjects } from './trade'

registerPage({
  id: 'town', prefixes: ['civic-'], title: () => 'Gobierno local',
  render(state, value) {
    const city = syncSubjects(state).cities.find(c => c.region === value)
    if (!city) return '<p>La ciudad ya no pertenece a Roma.</p>'
    const town = townOf(city)
    const region = regions[city.region]
    const budget = localBudget(city)
    const work = town.work
    const levySpace = town.buildings.barracks * 50 - town.militia
    const building = projectIds.map(k => {
      const level = town.buildings[k]
      const cost = projectPrice(town, k)
      const reason = level === 3 ? 'Nivel máximo' : work ? 'Hay una obra en curso' : cost > state.stock.coins ? 'Faltan denarios' : ''
      return `<article class="card"><h4>${projects[k][0]} · Nivel ${num(level)}</h4><p>${projects[k][1]}</p>
        ${reason ? `<small>${reason}</small>` : btn(`Construir · ${num(cost)} denarios · ${num(level + 2)} años`, 'civic-build', value + '/' + k, 'quiet')}</article>`
    }).join('')
    return `<section class="council"><h3>${region.name}</h3>
      ${breakdown([line('Habitantes', town.population), line('Lealtad', num(Math.floor(city.loyalty)) + ' %'), line('Romanización', num(Math.floor(romanizationOf(city))) + ' %'),
        line('Producción base', num(region.yield + budget.extra) + ' · ' + resourceText[region.resource]),
        line('Trigo de los silos', budget.wheat), line('Base fiscal adicional', budget.levy), line('Mantenimiento local', budget.upkeep),
        line('Milicia local', num(town.militia) + ' / ' + num(town.buildings.barracks * 50))])}
      <p>La milicia defiende la ciudad. Cada leva cuesta 40 denarios y moviliza a 10 habitantes.</p>
      ${levySpace >= 10 && town.lastLevy !== state.year && town.population >= 110 ? btn('Reclutar milicia', 'civic-levy', value, 'quiet') :
        '<small>Se necesita un cuartel con plazas, 110 habitantes y un año entre levas.</small>'}
      <article class="card"><h4>Culto ${town.cult === 'roman' ? 'romano' : 'local'}</h4>
        <p>El culto romano acelera la integración. Por debajo del 50 % de romanización cuesta un punto anual de lealtad.</p>
        ${btn(town.cult === 'local' ? 'Adoptar el culto romano' : 'Respetar el culto local', 'civic-cult', value, 'quiet')}</article>
      ${work ? `<p class="notice">${projects[work.kind][0]} en obras · ${num(work.turns)} años</p>` : ''}
      ${building}${btn('Ver en el mapa', 'map', value, 'quiet')}${btn('Tributo y gobernador', 'provinces', '', 'quiet')}</section>`
  },
  click(action, value, state) {
    const [region, project] = value.split('/')
    const slice = syncSubjects(state)
    if (action === 'civic-group') {
      const kind = projectIds.find(k => k === region)
      if (!kind) return
      const { planned, price } = jointWorks(slice.cities, kind, state.stock.coins)
      if (planned.length < 2 || value !== [kind, price, ...planned.map(p => p.region)].join('/')) return
      const cities = slice.cities.map(c => {
        if (!planned.some(p => p.region === c.region)) return c
        const town = townOf(c)
        return { ...c, town: { ...town, work: { kind, turns: 2 + town.buildings[kind] } } }
      })
      const next = withSlice(state, 'subjects', { ...slice, cities })
      return { state: { ...next, stock: { ...state.stock, coins: state.stock.coins - price } },
        toast: { message: 'Obras iniciadas en ' + planned.length + ' ciudades.', kind: 'ok' } }
    }
    const city = slice.cities.find(c => c.region === region)
    if (!city || !regionIds.includes(city.region)) return
    if (action === 'civic-open') return { open: { page: 'town', value: region } }
    const town = structuredClone(townOf(city))
    let price = 0
    if (action === 'civic-build') {
      const kind = projectIds.find(k => k === project)
      if (!kind || town.work || town.buildings[kind] >= 3) return
      price = projectPrice(town, kind)
      town.work = { kind, turns: 2 + town.buildings[kind] }
    } else if (action === 'civic-levy') {
      if (town.militia + 10 > town.buildings.barracks * 50 || town.population < 110 || town.lastLevy === state.year) return
      price = 40
      town.population -= 10
      town.militia += 10
      town.lastLevy = state.year
    } else if (action === 'civic-cult') town.cult = town.cult === 'local' ? 'roman' : 'local'
    else return
    if (state.stock.coins < price) return { toast: { message: 'Faltan denarios.', kind: 'error' } }
    const cities = slice.cities.map(c => c === city ? { ...c, town } : c)
    const next = withSlice(state, 'subjects', { ...slice, cities })
    return { state: { ...next, stock: { ...next.stock, coins: state.stock.coins - price } } }
  },
})
