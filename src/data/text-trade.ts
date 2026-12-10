// Textos en castellano del comercio, la moneda y las ciudades sometidas. Solo texto: sin lógica de juego.
import type { CollegiumId, MarketId } from './goods'
import type { RegionId } from '../game/contracts'

export const goodText: Record<MarketId, [string, string]> = {
  wheat: ['Trigo', 'Alimento de Roma y de sus legiones.'],
  wood: ['Madera', 'Para obras, barcos y máquinas de asedio.'],
  stone: ['Piedra', 'Para edificios y murallas.'],
  iron: ['Hierro', 'Para armas, herramientas y avances técnicos.'],
  wine: ['Vino', 'Alegra los banquetes y las tabernas. Da felicidad.'],
  oil: ['Aceite', 'Cocina, lámparas y termas. Da felicidad.'],
  garum: ['Garum', 'La salsa de pescado que adora toda mesa romana.'],
  marble: ['Mármol', 'Piedra de prestigio para templos y teatros. Da cultura.'],
  silk: ['Seda', 'Tejido de Oriente, carísimo. Da felicidad y cultura.'],
  spices: ['Especias', 'Pimienta y aromas de Oriente. Dan felicidad.'],
  tin: ['Estaño', 'Metal de Britania para el bronce.'],
  silver: ['Plata', 'De las minas de Hispania. Da prestigio.'],
}
export const collegiumText: Record<CollegiumId, [string, string]> = {
  merchants: ['Collegium de mercaderes', 'Más ingresos del comercio.'],
  shipowners: ['Collegium de navieros', 'Más capacidad y menos riesgo en el mar.'],
  builders: ['Collegium de constructores', 'Más piedra y obras más rápidas.'],
  smiths: ['Collegium de herreros', 'Más producción de hierro.'],
  bakers: ['Collegium de panaderos', 'Más producción de trigo.'],
}
export const statusText = {
  ally: ['Aliada (socii)', 'Poco tributo y pocos pasivos; aporta tropas aliadas.'],
  province: ['Provincia', 'Tributo y pasivo completos; más riesgo de revuelta.'],
  colony: ['Colonia', 'Lealtad alta, tributo menor; permite minas y puertos.'],
  municipium: ['Municipio con ciudadanía', 'Riesgo mínimo de revuelta, más pasivos y soldados.'],
} as const
export const tributeText = ['Tributo bajo', 'Tributo normal', 'Tributo alto'] as const
export const loyaltyText = {
  status: 'Estatus', garrison: 'Guarnición', time: 'Antigüedad', tribute: 'Tributo', governor: 'Gobernador',
  local: 'Templos y acueductos', overextended: 'Imperio sobreextendido', unrest: 'Propaganda enemiga',
} as const

export const regionNames: Record<RegionId, string> = {
  roma: 'Roma', latium: 'Lacio', sabina: 'Sabinia', veii: 'Veyes', etruria: 'Etruria', umbria: 'Umbría', picenum: 'Piceno',
  samnium: 'Samnio', campania: 'Campania', apulia: 'Apulia', lucania: 'Lucania', bruttium: 'Bruttium', tarentum: 'Tarento',
  cisalpina: 'Galia Cisalpina', liguria: 'Liguria', sicilia: 'Sicilia', sardinia: 'Cerdeña', illyria: 'Iliria',
  citerior: 'Hispania Citerior', ulterior: 'Hispania Ulterior', lusitania: 'Lusitania', africa: 'África', numidia: 'Numidia',
  mauretania: 'Mauritania', macedonia: 'Macedonia', achaea: 'Acaya', epirus: 'Epiro', asia: 'Asia', pontus: 'Ponto',
  cappadocia: 'Capadocia', cilicia: 'Cilicia', syria: 'Siria', judaea: 'Judea', aegyptus: 'Egipto', cyrenaica: 'Cirenaica',
  narbonensis: 'Galia Narbonense', gallia: 'Galia', germania: 'Germania', britannia: 'Britania', raetia: 'Recia',
  pannonia: 'Panonia', dacia: 'Dacia', thracia: 'Tracia', armenia: 'Armenia', mesopotamia: 'Mesopotamia', arabia: 'Arabia',
}
export const regionLabel = (id: RegionId) => regionNames[id] ?? id

export const tradeErrors = {
  amount: 'La cantidad no es válida.', coins: 'No hay denarios suficientes.', goods: 'No hay existencias suficientes.',
  shortage: 'El edicto de precios máximos ha vaciado los puestos: no queda género.',
  noMarket: 'Necesitas un Mercado.', noPort: 'Necesitas un Puerto.', unreachable: 'Ese destino no es alcanzable.',
  noCoast: 'El destino no tiene puerto.', sameGood: 'Exporta e importa bienes distintos.',
  capacity: 'Faltan caravanas, barcos o nivel de Mercado o Puerto.', routeLimit: 'Mercado o Puerto no admiten más rutas.',
  duplicate: 'Ya existe una ruta igual.', route: 'La ruta ya no existe.',
  annonaEra: 'La annona se reparte a partir de la República tardía.',
  collegiumEra: 'Los collegia aún no tienen peso político.', collegiumOwned: 'Ese collegium ya está fundado.',
  collegiumMissing: 'Ese collegium no existe.', influence: 'No hay influencia suficiente en el Senado.',
  currencyEra: 'La Casa de la Moneda aún no existe.', purity: 'El denario ya no tiene plata que quitar.',
  edictEra: 'El edicto de precios máximos llega con Diocleciano.', edictActive: 'El edicto ya está en vigor.',
  edictCooldown: 'Es pronto para otro edicto.', noEdict: 'No hay ningún edicto en vigor.',
} as const
export type TradeErrorCode = keyof typeof tradeErrors
export const subjectErrors = {
  coins: tradeErrors.coins, subjectRegion: 'Esa región no puede sometirse.', subjectOwned: 'Ya es una ciudad sometida.',
  subjectCap: 'Tu cultura no sostiene más ciudades. Sube de nivel de cultura.', subjectMissing: 'La ciudad ya no es tuya.',
  subjectMax: 'Ya no puede mejorar de estatus.', subjectUpgrading: 'Ya hay un cambio de estatus en curso.',
  subjectYears: 'Lleva poco tiempo con este estatus.', subjectLoyalty: 'La lealtad es demasiado baja.',
  subjectCitizenship: 'Investiga la Guerra Social o la Constitutio Antoniniana.',
  subjectPeople: 'Roma no tiene habitantes para tantos colonos.',
  governorBusy: 'Ese héroe ya gobierna otra ciudad.', governorMissing: 'Ese héroe no está disponible.',
} as const
export type SubjectErrorCode = keyof typeof subjectErrors

const name = (id: MarketId) => goodText[id][0].toLowerCase()
export const tt = {
  // Comercio
  trade: 'Comercio', denarii: 'denarios', market: 'Mercado', routes: 'Rutas', policy: 'Política', subjects: 'Ciudades sometidas',
  buy: 'Comprar', sell: 'Vender', buyOne: (n: number) => `Comprar ${n}`, sellOne: (n: number) => `Vender ${n}`,
  lot: 'Lote', price: 'Precio', stock: 'Existencias', spread: 'Diferencia compra/venta',
  up: 'Sube', down: 'Baja', flat: 'Estable', inflationLabel: 'Inflación', priceIndex: 'Índice de precios',
  luxuries: 'Bienes de lujo', basics: 'Recursos básicos', happiness: 'Felicidad', culture: 'Cultura',
  newRoute: 'Nueva ruta', destination: 'Destino', route: 'Ruta', land: 'Terrestre', sea: 'Marítima', kind: 'Tipo',
  exportLabel: 'Exportar', importLabel: 'Importar', capacity: 'Capacidad (unidades/año)', create: 'Crear ruta', remove: 'Cancelar ruta',
  profit: 'Beneficio anual', risk: 'Riesgo de pérdida', customs: 'Aranceles', portoria: 'Portoria', units: 'Unidades',
  receives: 'Recibes', noRoutes: 'Aún no tienes rutas comerciales.', idle: 'Sin existencias para exportar.',
  caravans: 'Caravanas', ships: 'Barcos mercantes', buyCaravan: 'Comprar caravana', buyShip: 'Comprar barco mercante',
  poolLand: 'Capacidad terrestre', poolSea: 'Capacidad marítima', upkeep: 'Mantenimiento de flota',
  chooseDestination: 'Elige destino', perYear: '/año', free: 'Libre',
  // Annona, collegia, moneda
  annona: 'Annona', annonaText: 'Reparto de grano a la plebe: muy popular y caro. Retirarlo provoca una revuelta segura.',
  annonaOn: 'Repartir grano', annonaOff: 'Retirar la annona', annonaCostLabel: 'Coste anual', annonaPayWheat: 'Pagar con trigo',
  annonaPayCoins: 'Pagar con denarios', annonaRevolt: 'Retirarla provocará una revuelta.',
  collegia: 'Collegia', collegiaText: 'Asociaciones de mercaderes y artesanos: dan producción a cambio de favores políticos.',
  found: 'Fundar', dissolve: 'Disolver', favors: 'Favores al año',
  currency: 'Moneda', debase: 'Rebajar la moneda', debaseText: 'Menos plata en el denario: denarios al instante, inflación después.',
  debaseGain: 'Obtienes', debaseInflation: 'Inflación añadida', purity: 'Ley de la plata',
  edict: 'Edicto de precios máximos', edictText: 'Congela los precios, pero el género escasea y el pueblo protesta.',
  edictOn: 'Promulgar el edicto', edictOff: 'Derogar el edicto', edictLeft: (y: number) => `Edicto en vigor: ${y} años`,
  frozen: 'Precios congelados',
  // Ciudades sometidas
  noSubjects: 'Aún no has sometido ninguna ciudad.', cultureLevel: 'Nivel de cultura', cultureProgress: 'Cultura',
  cities: 'Ciudades', cityLimit: 'Límite de ciudades', loyalty: 'Lealtad', garrison: 'Guarnición',
  garrisonNeed: (present: number, required: number) => `${present} / ${required} soldados`, tribute: 'Tributo',
  governor: 'Gobernador', noGovernor: 'Sin gobernador', upgrade: 'Mejorar estatus', upgrading: (y: number) => `Mejorando · ${y} años`,
  upgradeTo: (status: string) => `Pasar a ${status}`, cost: 'Coste', colonists: 'Colonos', rebels: 'Ciudades rebeldes',
  revoltRisk: 'Riesgo de revuelta', passive: 'Pasivo', yearsIn: (y: number) => y === 1 ? '1 año con este estatus' : `${y} años con este estatus`,
  corruptGovernor: 'Gobernador corrupto: se queda parte del tributo.', levies: 'Reclutas aliados', troops: 'tropas',
  // Crónica
  debased: (coins: number, pct: number) => `Se rebaja la plata del denario: entran ${coins} denarios y los precios suben un ${pct} %.`,
  drift: (pct: number) => `La moneda se degrada: los precios ya han subido un ${pct} %.`,
  edictEnded: (pct: number) => `Termina el edicto de precios máximos. Los precios retenidos reaparecen: inflación del ${pct} %.`,
  routeLost: (kind: 'land' | 'sea', to: RegionId, good: MarketId, sunk: boolean) => kind === 'sea'
    ? `${sunk ? 'Piratas hunden' : 'Piratas asaltan'} el barco mercante a ${regionLabel(to)}: se pierde el cargamento de ${name(good)}.`
    : `Bandidos asaltan la caravana a ${regionLabel(to)}: se pierde el cargamento de ${name(good)}.`,
  portoriaLine: (n: number) => `La portoria de las rutas comerciales aporta ${n} denarios.`,
  annonaRemoved: 'Se ha retirado la annona: la plebe se amotina.',
  annonaFailed: 'No hay con qué pagar la annona: se suspende el reparto y la plebe se amotina.',
  collegiumLapsed: (id: CollegiumId) => `${collegiumText[id][0]} se disuelve: no le has devuelto favores políticos.`,
  corrupt: (region: RegionId, n: number) => `El gobernador de ${regionLabel(region)} se queda ${n} denarios del tributo.`,
  upgraded: (region: RegionId, status: keyof typeof statusText) => `${regionLabel(region)} pasa a ser ${statusText[status][0].toLowerCase()}.`,
  revolt: (region: RegionId, troops: number) => `${regionLabel(region)} se rebela con ${troops} soldados y abandona Roma.`,
  unrest: (region: RegionId) => `La lealtad de ${regionLabel(region)} ha caído a niveles peligrosos.`,
  overextended: 'Roma gobierna más ciudades de las que su cultura sostiene: descontento en las provincias.',
  tributeLine: (n: number) => `Tributo de las ciudades sometidas: ${n} denarios.`,
}
