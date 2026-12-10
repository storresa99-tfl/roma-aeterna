# TASKS · agente BALANCE (simulador y calibración)

- [x] Simulador sin DOM (`scripts/sim.mjs`, `scripts/sim-cli.ts`, `src/sim/**`), con semilla y 3 políticas
- [x] Curvas CSV y resumen Markdown en `docs/sim/`
- [x] Combate: defensor ×1,15 y banda «aplastante» desde 1,8 (milicia de 60 contra ~410 ya no aplasta)
- [x] Ejércitos extranjeros en puntos de ataque (antes eran unidades crudas: invasiones triviales)
- [x] Economía: crecimiento, impuestos, administración, costes y mantenimiento
- [x] «Avanzar ▸▸»: medido en el simulador; parada nueva «ya puedes construir»
- [x] Test de partida automática de 50 años (`src/sim/playtest.test.ts`) y de calibración (`src/sim/calibration.test.ts`)
- [x] Comprobación visual del dock a 375×812 y 360×740
- [ ] Revisar con diseño si «Avanzar hasta…» con motivos elegibles merece la pena (no hecho: ver CALIBRATGE.md)

## Descubierto por el camino
- Los ejércitos extranjeros nunca se escalaban a puntos de ataque.
- Las regiones conquistadas se rebelan y se vuelven a conquistar (bucle).
- El simulador ataca desde Roma sin tiempo de viaje.
- Comercio, diplomacia, senado y héroes no se simulan.
- Guarnición y milicia son un mismo fondo para atacar y defender.
- Reclutar exige cuartel/establo desde el cambio del agente de edificios.
- `src/scene/models.test.ts` (presupuesto de triángulos) falla por tiempo con la máquina cargada; no es mío.
