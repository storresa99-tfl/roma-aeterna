# Calibratge de combat i economia (agent BALANCE, 11/12/2026)

Eina: `node scripts/sim.mjs [--seeds N] [--only politica] [--tag -x] [--set rules.growth=0.014,...]`. Juga campanyes senceres 753 aC → 476 dC amb el motor real, sense DOM, amb llavor. Tres polítiques (constructor, belicista, equilibrada) i l'equilibrada també amb «Avanzar ▸▸». Sortides: CSV i `RESUM-*.md` en aquesta carpeta. Les corbes «abans» (motor a HEAD, sense els meus canvis) són a `antes/`.

Avís: altres agents van canviar el motor mentre treballava (edificis, generals, campanya). Les comparacions «abans/després» són contra una instantània de HEAD feta a la mateixa hora, 2 llavors abans i 3 després (l'equilibrada en completa 2 de 3, vegeu més avall). Són mostres petites: indiquen ordre de magnitud, no mitjanes fiables.

## 1. Combat

| Milícia de 60 (640 pts) | Abans | Després |
| --- | --- | --- |
| contra 300 | 19 aplastants, 8 victòries | 8 aplastants, 19 victòries (raó mitjana 1,55) |
| contra ~410 | 17 victòries, 6 aplastants, 4 derrotes (raó 0,89–1,73, mitjana 1,25) | 14 victòries, 13 derrotes, 0 aplastants (raó 0,77–1,51, mitjana 1,09) |
| contra 600 | 8 victòries, 13 derrotes, 6 desastres | 2 victòries, 12 derrotes, 13 desastres |

Canvis: `combat.defender = 1.15` (el defensor juga a casa; `tactics.ts`, aplicat a `combat.ts`) i la banda «aplastant» comença a 1,8 (abans 1,5). `src/game/army.test.ts` adaptat.

## 2. Escala dels exèrcits estrangers (trobat)

`ForeignArmy.strength` era en unitats crues (45–130), mentre que les regions s'escalen ×6,5. Les invasions eren trivials: l'exèrcit hostil màxim era 78–1.214 punts contra 3.000–70.000 propis. Ara `newArmy` multiplica per `campaignUnit(any)` (`src/game/world.ts`: escala 6,5 × creixement `0,002`/any fins a ×3) i el càlcul d'amenaça relatiu s'hi ajusta. Resultat (equilibrada): exèrcit hostil màxim 8.000–25.000 contra força pròpia 13.000–50.000, o sigui entre un 30 % i un 60 %. Les derrotes continuen sent poques (1 sobre 420 batalles) però la política perd Roma en 1 de 3 llavors.

## 3. Economia

Abans, la política equilibrada arribava a 65.000 habitants i 2 milions de denaris, sense res per gastar. Constants canviades a `src/data/rules.ts`:

| Constant | Abans | Després |
| --- | --- | --- |
| `growth` | 0,02 | 0,014 |
| `costGrowth` | 1,35 | 1,42 |
| `maintenanceExponent` | 1,4 | 1,7 |
| `upkeepPerSoldier` | 0,22 | 0,3 |
| `baseTaxPerPerson` | 0,28 | 0,30 |
| `taxPerForumLevel` | 0,025 | 0,002 |
| `administrationScale` (nova, `year.ts`) | — (1e12, neutra) | 12.000 |
| bandes d'impost 3 i 4 (felicitat) | −8 / −18 | −12 / −28 |
| `deterrence`, agressivitat base (world.ts) | 0,4 / 0,06 | 0,85 / 0,12 |

| Equilibrada | Abans | Després |
| --- | --- | --- |
| Habitants finals | ~65.000 | ~45.000 |
| Habitants el 509 aC | ~21.000 | ~6.000 |
| Caixa mediana, Alt Imperi | 1,56 M | 0,82 M |
| Caixa al màxim (anys) | 99 % | 66–91 % per època |
| Primers 60 anys sense acció útil | 2–7 % | 9 % (ratxa màxima 1) |

**Encara no resolt:** la caixa continua plena al 83 % dels anys i el blat al 100 % (caixa mediana ≈ 40 anys d'ingressos nets). La causa és estructural: nivells màxims de 25 i pocs edificis, de manera que, passada la república primerança, no hi ha res més on gastar. Les constants rebaixen el ritme, no eliminen l'excedent. Proposta (no feta, fora d'abast): més sumideros (edificis nous, festes, subornar, comerç) o topall de nivells escalat per època.

## 4. «Avanzar ▸▸»

Mesura (equilibrada, 3 llavors, motor actual i motor HEAD):

- Pulsacions que avancen 1 any: 87–92 % a la monarquia i ≈100 % la resta. Mitjana 1,02–1,06 anys per pulsació, mediana 1. Motius de parada més freqüents al motor anterior: `zero:wheat` 475, `choice` 448, `hostileArmy` 145, `subjectRevolt` 103 (una llavor).
- Conclusió: com a «avançar diversos anys», el botó gairebé no fa res; el límit de 10 anys no s'arriba mai. Cada pulsació és, de fet, «un any», i només la monarquia en compta algunes de més llargues.

Decisió i canvi (petit): nova causa de parada `work` («Ya puedes construir o mejorar») quan abans no hi havia cap obra possible i ara sí. `fastStop` rep un quart paràmetre opcional `{reasons, before, after}`; per defecte el comportament és l'anterior (la resta de crides no canvien). El joc l'activa sempre (`defaultFastReasons = ['work']`) a `main.ts`. També hi ha parades opcionals `research`, `full` i `zero`, disponibles per a una pantalla d'ajustos futura. Text del dock: «hasta N años · pausa al poder construir o decidir».

Efecte mesurat: amb la parada `work` el jugador no se salta cap moment útil; sense ella, el bot de «Avanzar» passa un 24–30 % dels primers 60 anys sense fer res (contra 9 % per torn) i amb ella un 24 %. La millora és petita perquè en aquests anys ja hi ha parades per esdeveniments. No he implementat «Avanzar hasta…» amb motius triables en una interfície: queda pendent (només codi a `year.ts`, sense UI).

## 5. Tests

- `src/sim/calibration.test.ts`: milícia contra 300/410/600, defensor, `campaignUnit`, parada `work`.
- `src/sim/playtest.test.ts`: 50 anys amb l'equilibrada: sense excepcions, sense NaN ni negatius, desa i recarrega, determinisme, bandes econòmiques.
- `src/game/world.test.ts`, `army.test.ts`: adaptats al canvi d'escala i de bandes.

## 6. Límits del simulador

No simula comerç, diplomàcia, senat ni herois. Ataca des de Roma sense temps de viatge. Guarnició i milícia són un sol fons per atacar i defensar. Les regions conquerides es rebel·len i es tornen a conquerir (bucle: «regions perdides» alt). El belicista perd Roma molt aviat amb la llavor 2 (any −746): és un resultat vàlid d'una política temerària, però el resum del belicista només té 2 campanyes completes sobre 3.
