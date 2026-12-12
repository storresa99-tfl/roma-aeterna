# Roma Aeterna · Campanya i govern de l’imperi

Aquest ZIP és acumulatiu. La base és la darrera entrega `roma-aeterna-b1b0939-continuacio.zip`, que ja incloïa el refinament i els intercanvis territorials. Inclou el codi, els gràfics, la configuració, les proves i els documents previs. No cal combinar paquets.

Per començar, obre **Más → Consejo de Roma**. Les accions del joc continuen en castellà. El README explica com executar-lo.

## Lot 1 · Relacions exteriors i comerç

| Àmbit | Canvis | Fitxers principals | Comprovacions i límits |
| --- | --- | --- | --- |
| 1. Negociació | Fins a dues regions per banda en una oferta amb drets, pagaments, pas i mapes. Ajust del tribut a passos del 15 %. | `src/game/diplomacy.ts`, `src/systems/territory-deals.ts`, `src/ui/diplomacy-panel.ts` | Validació de duplicats i disponibilitat. La capital i les places ocupades no es poden cedir. |
| 2. Contraofertes | Davant un rebuig, el rival pot proposar un pagament o retirar el pas. El jugador revisa les noves condicions i decideix si les presenta. L’ultimàtum costa 6 de Fides. | `src/systems/politics.ts`, `src/game/diplomacy.ts`, `src/ui/diplomacy-panel.ts` | Proves de rebuig, contraproposta, acceptació i reputació. Una mateixa tirada evita obtenir un altre resultat reenviant la mateixa proposta. |
| 3. Altres faccions | Campanyes entre potències anunciades amb antelació, canvis de frontera, coalicions i independència de places perifèriques. Es pot negociar una mediació, la ruptura d’una aliança, l’entrada en guerra o la retirada. | `src/game/strategy.ts`, `src/game/world.ts`, `src/systems/politics.ts` | Prova de conquesta i cancel·lació per mediació. Els plans es resolen entre regions. Les altres potències no gestionen una ciutat 3D pròpia. |
| 4. Comerç | Propostes espontànies, embargaments de cinc anys, demanda canviant, efecte del volum de les rutes i risc en zones disputades. Els lliuraments efectius reforcen periòdicament el soci. | `src/game/trade.ts`, `src/systems/trade.ts`, `src/ui/trade-panel.ts`, `src/systems/council.ts` | Proves de pagament únic, embargament i caducitat. Els preus es calculen amb multiplicadors locals. |

## Lot 2 · Mapa i campanyes

| Àmbit | Canvis | Fitxers principals | Comprovacions i límits |
| --- | --- | --- | --- |
| 5. Mapa | Anells per a seus i regions disputades, informació d’aliats, reforços, previsió d’atacs i estat comercial. Accés directe al govern de la ciutat. | `src/ui/map-view.ts`, `src/systems/world.ts` | Mapa i fitxa en dos formats verticals. La seu és una referència de joc. |
| 6. Informació | Informe d’espionatge de pagament, estimació amb un marge del 5 % aquell any i informes antics que perden precisió quan es perd el contacte. | `src/game/strategy.ts`, `src/systems/world.ts`, `src/game/combat.ts`, `src/ui/battle-panel.ts` | Proves del cost únic i l’envelliment. La incertesa afecta la força estimada, no amaga tota la geografia. |
| 7. Exèrcits | Reforços veïns, suport dels aliats, recuperació amb subministraments i retirada dels supervivents quan hi ha una regió romana adjacent segura. | `src/game/army.ts`, `src/systems/army.ts`, `src/game/world.ts` | Proves de combat, marxa i conquesta i simulació completa. Les batalles continuen sent per torns. |
| 8. Setges | Bloqueig naval per patrulles, socors terrestre i rendició negociada quan queden entre l’1 i el 50 % dels queviures, després del primer any. | `src/game/sieges.ts`, `src/systems/sieges.ts` | Proves dels llindars, vista de setge amb un desat sintètic i circuit de resolució existent. |

## Lot 3 · Províncies i poder intern

| Àmbit | Canvis | Fitxers principals | Comprovacions i límits |
| --- | --- | --- | --- |
| 9. Govern local | Habitants, ingressos, manteniment, culte, milícies, sitges, mercat, caserna i temple de tres nivells. Obres conjuntes en un màxim de tres ciutats. | `src/game/towns.ts`, `src/game/subjects.ts`, `src/systems/towns.ts`, `src/ui/subjects-panel.ts` | Proves de costos, terminis, capacitat, lleva i obres simultànies. Gestió per fitxa. |
| 10. Economia | Collita adaptada al marge de producció i reserva provincial des de la República. Es poden suspendre els enviaments i recuperar gra. Les ciutats amb espai per créixer el consumeixen. | `src/game/year.ts`, `src/systems/trade.ts`, `src/systems/council.ts` | Proves de reserva, límits i restitució. L’excedent continua sent alt en campanyes constructores. |
| 11. Generals | Victòries, caràcter, rivalitats per prestigi, lleialtat i honors temporals. Un general descontent es pot revoltar, perdre el comandament i provocar guerra civil. | `src/systems/council.ts`, `src/systems/politics.ts`, `src/game/strategy.ts` | Proves d’honors i cost. El caràcter és un paràmetre lúdic, sense genealogia simulada. |
| 12. Senat | Audiències cada quatre anys amb els grups de cada època. Les decisions gasten influència, modifiquen simpaties i afecten el suport popular. | `src/systems/council.ts`, `src/systems/politics.ts` | Prova d’influència i bloqueig d’una segona audiència. Es mantenen les lleis i les missions existents. |

## Lot 4 · Ritme, objectius i comprovació

| Àmbit | Canvis | Fitxers principals | Comprovacions i límits |
| --- | --- | --- | --- |
| 13. Consell | Prioritats, primers passos, setges, decisions, risc de deslleialtat, advertiments de venciment i memòria de les 30 últimes entrades estratègiques. | `src/main.ts`, `src/game/news.ts`, `src/systems/council.ts`, `src/ui/council.css` | Navegació en mòbil emulat. És un resum amb accessos directes a la gestió. |
| 14. Ritme i dificultat | Quatre nivells i pauses opcionals per obres, recerca, magatzems, recursos, arribada de tropes i diplomàcia. | `src/main.ts`, `src/game/world.ts`, `src/game/strategy.ts` | Prova de persistència i avís únic. La comparativa completa s’ha fet en el nivell Cónsul. |
| 15. Llegats i continuïtat | Quatre objectius de territori, comerç, diplomàcia i integració. Cadascun atorga 100 de glòria un cop. Recompte a l’epíleg. Migració additiva del desat v5. | `src/systems/council.ts`, `src/systems/world.ts`, `src/systems/index.ts`, `src/game/save.ts`, `src/systems/council.test.ts` | Proves de persistència, dades incorrectes i recompensa única. El final de campanya continua sent el 476 dC. |

## Comparativa de campanyes

S’han fet tres sèries de 15 campanyes amb les llavors 1–5, del 753 aC al 476 dC. Totes 45 han arribat al darrer any. Arribar-hi no equival a guanyar. Cada cel·la segueix l’ordre **versió anterior → versió nova amb les polítiques anteriors → versió nova amb les polítiques ampliades**.

| Política | Punts mitjans | Regions finals | Anys sense acció comptada | Anys amb el graner al 90 % o més |
| --- | --- | --- | --- | --- |
| Constructora | 6.073 → 6.138 → 6.390 | 16,2 → 16,4 → 18,2 | 28 % → 28 % → 14 % | 100 % → 26 % → 85 % |
| Equilibrada | 6.501 → 6.413 → 6.935 | 22,8 → 20,8 → 25,6 | 20 % → 21 % → 10 % | 99 % → 23 % → 54 % |
| Bel·licista | 6.335 → 6.576 → 6.753 | 25,2 → 25,6 → 27,2 | 14 % → 16 % → 9 % | 58 % → 3 % → 46 % |

La segona sèrie permet aïllar els canvis de regles. La reducció de torns sense acció apareix quan el simulador negocia, accepta encàrrecs, obre rutes i construeix a les províncies. La millora de puntuació també inclou els nous premis de glòria. La saturació es calcula des de la República. Les noves sitges contribueixen a augmentar la producció.

En les 15 campanyes ampliades s’han comptat 2.234 acords, 256 contraofertes acceptades, 172 adquisicions territorials, 6.045 obres locals, 75 rutes creades i 1.726 contractes lliurats. El detall per llavor és a `docs/sim/IMPERI.csv`. Les columnes buides corresponen als comptadors que el paquet anterior no tenia.

La freqüència de victòries militars continua sent alta. En les polítiques ampliades, les mitjanes de victòries i derrotes són 195 i 0, 236 i 2, i 257 i 3. El simulador tria combats favorables. Cal contrastar la dificultat amb jugadors humans abans de considerar-la definitiva.

## Reproducció

```bash
node scripts/sim.mjs --seeds 5 --no-fast --classic --out /tmp/roma-classic
node scripts/sim.mjs --seeds 5 --no-fast --out /tmp/roma-ampliada
```

El primer comandament desactiva les accions noves del simulador i manté el motor actual. La primera columna de referència es va obtenir amb el paquet anterior. El simulador usa `src/sim/harness.ts`, `src/sim/policies.ts`, `src/sim/campaign.ts` i `scripts/sim-cli.ts`.

## Verificació tècnica

- TypeScript, ESLint, Vitest i compilació de producció. 728 proves en 61 fitxers, incloses 17 proves noves a `src/systems/council.test.ts`. Es conserven les expectatives anteriors.
- Desats v5 sense Consell, amb dades parcials i amb la campanya en curs. S’han exportat i tornat a carregar una partida simulada a mitja campanya i una del 476.
- 35 pantalles a cada mida amb Chromium emulat en vertical a 375 × 812 i 360 × 740. Comprovacions de desbordament, icones, errors de consola i àrees tàctils de 44 px. Els controls automàtics només cobreixen els elements visibles en els itineraris provats.
- Per reproduir les pantalles especials, genera un desat amb `node scripts/council-fixture.mjs /tmp/roma-council.json`. Amb la previsualització en marxa, executa `node scripts/visual-check.mjs --province-save /tmp/roma-council.json --council-save /tmp/roma-council.json --out /tmp/roma-visual`. Les pantalles de blat i epíleg requereixen també els seus desats amb `--wheat-save` i `--ending-save`.
- Fora de la verificació queden el rendiment en dispositius físics, una campanya humana completa, totes les combinacions diplomàtiques possibles i el desplegament públic.

