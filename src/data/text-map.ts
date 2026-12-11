// Textos del mapa vivo: fichas de ejército y flota, órdenes de movimiento y asedio. Todo en castellano.
export const mapUi = {
  unit: {
    army: 'Ejército', fleet: 'Flota', foe: 'Ejército enemigo', mine: 'Fuerza propia',
    strength: 'Fuerza', morale: 'Moral', general: 'General', noGeneral: 'Sin general', orders: 'Órdenes', place: 'Ubicación',
    estimate: 'Estimación', siege: 'Asedio', besieged: (region: string) => `${region} está sitiada`, sieging: (region: string) => `Asedia ${region}`,
    marching: (region: string) => `En marcha hacia ${region}`, camped: 'Acampado', origin: 'Salió de',
    moraleOf: (n: number) => `${n} %`,
  },
  act: {
    pickDest: 'Elegir destino', cancel: 'Cancelar', troops: 'Ejército', threat: 'Ver amenaza', attackHere: 'Atacar',
    attackWith: (name: string) => `Atacar con ${name}`, sendHere: (name: string) => `Mover ${name} aquí`,
    moving: (name: string) => `Elige el destino de ${name}`, movingHint: 'Toca una región del mapa.',
    stacked: (n: number) => `${n} fuerzas aquí`, closeUnit: 'Cerrar',
  },
  region: { status: 'Estado', defence: 'Defensa', soldiers: 'soldados' },
  err: {
    noForce: 'Esa fuerza ya no existe.', noRoute: 'No hay camino hasta allí.', unsafe: 'El camino cruza territorio que no es tuyo.',
    notCoast: 'Una flota solo puede fondear en una región con costa.', same: 'Ya está allí.', noArmy: 'No hay ejércitos disponibles.',
  },
  march: (name: string, region: string, years: number) => `${name} marcha a ${region} · ${years} ${years === 1 ? 'año' : 'años'}.`,
  aria: { unit: (kind: string, where: string) => `${kind} en ${where}` },
} as const
