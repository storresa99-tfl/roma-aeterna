import type { FactionId, RegionId, Stance } from '../game/contracts'

type Commander = { id: string; faction: FactionId; name: string; style: string; posture: Stance }
const commanders: readonly Commander[] = [
  { faction: 'gauls', id: 'breno', name: 'Breno', style: 'Asalto frontal', posture: 'charge' },
  { faction: 'epirus', id: 'pirro', name: 'Pirro', style: 'Formación cerrada', posture: 'phalanx' },
  { faction: 'carthage', id: 'anibal', name: 'Aníbal', style: 'Emboscadas y flancos', posture: 'ambush' },
  { faction: 'gauls', id: 'vercingetorix', name: 'Vercingétorix', style: 'Hostigamiento y emboscadas', posture: 'ambush' },
  { faction: 'goths', id: 'alarico', name: 'Alarico', style: 'Ataques rápidos', posture: 'charge' },
  { faction: 'huns', id: 'atila', name: 'Atila', style: 'Movimiento y hostigamiento', posture: 'ambush' },
]

export function enemyCommander(faction: FactionId | undefined, armyName: string | undefined, region: RegionId, year: number) {
  // El episodio galo se limita a su región y año. Alésia, 52 a. C. (MuséoParc, enlace en DECISIONES-NOCHE.md). Perfiles de juego.
  const atAlesia = faction === 'gauls' && region === 'gallia' && year === -52
  return commanders.find(commander => commander.faction === faction &&
    (armyName?.includes(commander.name) || atAlesia && commander.name === 'Vercingétorix'))
}
