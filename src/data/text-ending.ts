// Textos del final, la alerta de amenaza y la confirmación del turno (castellano).
export const endingUi = {
  over: { defeatTitle: 'Roma ha caído', victoryTitle: 'La historia ha terminado', defeatNote: 'La partida ha terminado. Ya no se puede avanzar de año.', victoryNote: 'Has llegado al año 476. Puedes empezar otra partida.' },
  load: 'Cargar partida', fresh: 'Nueva partida', chronicle: 'Ver crónica', epilogue: 'Ver epílogo',
  freshArmed: 'Pulsa otra vez «Nueva partida» para sustituir la partida terminada.', noSlot: 'No se pudo preparar la nueva partida.',
  weak: 'Guarnición insuficiente',
  weakDetail: (region: string, defense: number, lo: number, hi: number) =>
    `Tu guarnición en ${region} (≈ ${defense}) no alcanza la fuerza estimada del enemigo (${lo === hi ? lo : `${lo}–${hi}`}).`,
  chip: {
    siege: (region: string) => `Asedio de ${region}`,
    approach: (faction: string, region: string) => `El ejército de ${faction} avanza hacia ${region}`,
    open: 'Ver amenaza',
  },
  confirm: {
    title: 'Amenaza de asedio',
    text: (faction: string, region: string) => `Hay un ejército de ${faction} ante ${region}. Si pasas el año sin defender, la plaza se resolverá por su cuenta.`,
    defend: 'Defender', pass: 'Pasar el año',
  },
  sack: 'Roma ha sido saqueada pero resiste: es una red de seguridad de las primeras eras, solo una vez.',
} as const
