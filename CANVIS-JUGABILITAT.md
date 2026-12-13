# Roma Aeterna · Jugabilitat

13 de desembre de 2026 · Projecte acumulatiu a partir de `roma-aeterna-4e8c22d-mapa3d.zip`

[Informe de tancament](TANCAMENT-JUGABILITAT.md) · [44 captures](docs/CAPTURES-JUGABILITAT.html)

A «Ajustes» → «Nueva partida» es pot triar una de sis campanyes de 50 a 100 anys o continuar amb la partida de 1.229 torns. El resum anual permet respondre una decisió, consultar una fita i tornar directament a una cua buida. «Alta resolución 3D» millora la nitidesa de la ciutat i del mapa en pantalles d’alta densitat.

## Com llegir els resultats

«Base» identifica el ZIP del mapa. Les comparacions de campanyes curtes parteixen de la primera versió jugable d’aquesta ronda perquè la base només tenia la campanya completa. Les xifres de simulació corresponen a les passades d’equilibri documentades a [Balanç](docs/BALANC-JUGABILITAT.md). Cada passada agrupa diversos canvis. La política del bot també ha canviat, sobretot en triar objectius i forces navals. Els recomptes no permeten atribuir tota la diferència a una regla concreta.

## Ritme i objectius

### 1. Set opcions d’inici

| Inici | Torns | Objectiu central | Resultat de les tres polítiques |
|---|---:|---|---|
| República, 509 aC | 50 | Integrar el Laci | 3 victòries |
| Cartago, 264 aC | 75 | Controlar Sicília | 2 victòries i 1 empat |
| Gracs, 133 aC | 50 | Conservar Sicília i acabar amb 65 de felicitat | 2 victòries i 1 empat |
| Cèsar, 49 aC | 50 | Retenir la Gàl·lia i superar la crisi | 3 victòries |
| Crisi imperial, 235 dC | 50 | Defensar Síria i estabilitzar el govern | 2 victòries i 1 empat |
| Invasions, 376 dC | 100 | Conservar la Gàl·lia Cisalpina | 3 victòries |

Les [18 partides](docs/curtes.csv) amb la llavor 1 arriben al termini. La primera versió jugable donava 7 victòries, 9 empats i 2 derrotes. El primer ZIP de jugabilitat donava 12, 5 i 1. Al tancament són 15, 3 i 0. Les [45 partides addicionals](docs/contrast.csv) amb llavors 2–6 mostren que els Gracs continuen sent més fàcils, amb 12 victòries sobre 15, davant de 3 a Cartago i 4 a la crisi imperial.

`src/data/starts.ts`, `src/systems/timeline.ts` i `src/game/timeline.ts` preparen edificis, tecnologia, tractats, tropes, territori i terminis. `src/ui/season.ts`, `src/main.ts` i `src/systems/world.ts` gestionen la tria i el resultat amb punts. Les proves de `src/systems/gameplay.test.ts` recarreguen cada inici i comproven enemic, aliat i tropes. Les configuracions inicials són aproximacions de disseny.

### 2. Nou crisis amb conseqüències

Els episodis puntuals es complementen amb nou capítols, dels gals a les invasions del segle V. La campanya llarga permet preparar-los quatre anys abans. La pressió dura deu anys i el resultat deixa un punt permanent de felicitat a favor o en contra. Els inicis en plena crisi permeten actuar al primer torn.

Les proves comparen preparació i inacció a cada capítol. A la [sèrie per dècades](docs/decades.csv), la política equilibrada registra 6 → 7 presències hostils acumulades entre el 30 i el 39 dC i 5 → 1 entre el 300 i el 309. La força màxima de la segona dècada passa de 13.975 a 32.841. Una mateixa força pot aparèixer diversos anys. Fitxers principals a `src/game/timeline.ts`, `src/systems/timeline.ts` i `src/systems/council.ts`.

### 3. Fites i derrotes

Cada 25 anys es comprova el territori, el proveïment o la solvència. Un èxit dona 25 de glòria i un fracàs resta fins a 5 d’influència. A la pèrdua de Roma o de població s’hi afegeixen tres riscos consecutius, amb avís a partir del segon any i reinici del comptador en recuperar-se.

| Risc | Llindar de derrota |
|---|---:|
| Fam | 10 anys |
| Tresor buit | 12 anys |
| Revolta o felicitat inferior a 15 | 6 anys |

`src/game/year.ts`, `src/game/timeline.ts`, `src/systems/world.ts` i `src/ui/ending-ui.ts` resolen el final i l’accés als desats. A la campanya llarga, les polítiques constructora, bel·licista i equilibrada perden 0 de 2 cadascuna tant a la base com a la passada ajustada. A les curtes, la llavor 1 no té derrotes. A la mostra de contrast, el bel·licista fa fallida tres vegades a Cartago. Les proves separen cadascun dels tres riscos i la caiguda de Roma.

## Mecàniques

### 4. Auditoria i simplificació

[Sistemes i decisions](docs/AUDITORIA-SISTEMES.md) compara 2 controls i 52 variants. A Cartago, suspendre la recerca fa passar de victòria al torn 75 a derrota al 23. En canvi, l’espionatge registra 3 i 2 usos sense canvi de punts. Les eines poc freqüents d’abastiment, col·legis i contractes es pleguen dins de comerç. El govern comparteix el Consell. No s’han eliminat les dades dels sistemes amb poc ús. Els jardins no tenen mòdul anual propi per aïllar-ne l’efecte. Vegeu `scripts/experiments.ts`, `src/ui/trade-panel.ts` i `src/systems/council.ts`.

### 5. Decisions amb contrapartides

`src/game/choices.ts`, `src/game/events.ts` i `src/systems/campaign.ts` ajusten els efectes d’opcions que donaven guanys sense sacrificis o que dominaven una alternativa. Les contrapartides temporals duren tres anys.

Hem aplicat la mateixa comparació als efectes de la base i als actuals. Són 117 grups amb dues opcions o més, set èpoques i tres nivells de tresor (0, 500 i 300.000 denaris), en total 2.457 casos. Els casos amb alguna opció igual o millor en tots els indicadors i superior en algun passen de 525 a 0. Els casos amb alguna opció sense guany o sense cost passen de 1.995 a 0. La prova automatitzada cobreix esdeveniments i cadenes. Queda oberta l’avaluació exhaustiva de totes les negociacions i de les conseqüències a llarg termini.

### 6. Combat i preparació

En 1.800 combinacions, la diferència mitjana de ràtio entre els extrems és de 0,4874 per tàctica, 0,2861 per ordres, 0,2810 per nivell del general, 0,1664 per tirada i 0,1457 per terreny. Són sensibilitats amb els altres factors fixos. L’encerclament ara és vulnerable a les emboscades. Es manté la retirada abans de l’última ordre.

La fitxa distingeix força i efectius, avisa del risc i mostra les ordres reals, les forces, les baixes i fins a dos factors destacats. Una derrota també resta fins a 2 de glòria i reputació, o 4 en un desastre. El resultat territorial depèn del combat. En sis campanyes llargues la taxa de victòries baixa del 99,32 % al 93,08 %. Els bots encara trien combats favorables.

Fitxers principals a `src/data/tactics.ts`, `src/game/world.ts`, `src/systems/army.ts`, `src/ui/battle-panel.ts`, `src/sim/harness.ts` i `scripts/experiments.ts`. La prova naval comprova desembarcament a Sicília i recàrrega de la conquesta.

### 7. Govern i cost d’expansió

El Consell ofereix dos mandats excloents de deu anys segons el règim. La via militar gasta 8 d’influència i reforça la defensa. La civil gasta blat, millora la lleialtat i redueix els impostos. A la República els tribuns poden vetar noves guerres. A l’Imperi una successió en crisi sense hereu també les bloqueja.

El cost anual considera fins a quatre fronts, les províncies i els impostos màxims. La mitjana de territoris finals de la política bel·licista passa de 29,5 a 17,5. El simulador pot entrar directament al combat i no reprodueix totes les votacions. Les proves específiques comproven el veto autèntic, el veto fantasma dels desats antics i els mandats. Vegeu `src/game/senate.ts`, `src/game/save.ts`, `src/game/diplomacy.ts`, `src/systems/attack-gate.ts` i `src/game/timeline.ts`.

## Ús al mòbil

### 8. Explicació del saldo

`src/game/ledger.ts`, `src/game/year.ts`, `src/systems/registry.ts` i `src/systems/world.ts` desglossen el darrer tancament per origen. Un toc mostra el saldo de recursos, glòria i influència. A la regió, la lleialtat mostra el canvi net i els factors previstos. El resum destaca caigudes del 20 % o més i pèrdues de 10 punts de lleialtat. La prova suma els moviments i els compara amb el saldo real. Alguns efectes, com el benestar, es presenten agrupats.

### 9. Recorreguts més curts

El [recompte de tocs](docs/USABILITAT.md) passa de 5 a 3 per obrir una ruta terrestre, de 4 a 3 per moure una sola legió i de 2 a 1 per respondre una decisió única. Construir des de la ciutat manté els 2 tocs i consultar una regió, 1. Són mínims deduïts dels controls. Les confirmacions condicionals poden afegir un toc. Fitxers a `src/ui/news.ts`, `src/ui/map-view.ts`, `src/ui/headquarters.ts` i `src/ui/trade-panel.ts`.

### 10. Confirmar i desfer

Les confirmacions de guerra, ruptura i enderroc es complementen amb avisos de cessió, canvi de comandament i despesa superior al 30 % del tresor. Les obres del mateix torn retornen el 100 % fins al límit del magatzem, davant del 80 % ordinari. Desfer una marxa recupera l’ordre anterior i conserva altres despeses. La prova comprova el límit de 30 i 31 denaris sobre 100, l’obra i la marxa després de recarregar. El tancament d’any extingeix l’opció de desfer. Vegeu `src/game/actions-review.ts`, `src/game/city.ts`, `src/ui/queues.ts` i `src/main.ts`.

### 11. Cues

`src/ui/season.ts` i `src/ui/news.ts` mostren els finals d’obra i d’estudi amb accés directe a la següent acció. Si no hi ha res en curs, apareix un avís discret. L’avís d’estudis exigeix una acadèmia construïda. El recorregut des del resum baixa de 3 a 2 tocs quan l’opció és visible. La prova construeix una pedrera i comprova l’avís de finalització.

## Mapa de campanya

| Punt | Canvi, verificació i límit |
|---|---|
| D1. Càmera | `src/campaign/camera.ts` i `view.ts` passen de projecció ortogràfica a perspectiva de 46°. L’escala inicial baixa de 6,25 a 3,35. La prova enquadra els quatre vèrtexs amb la vista general orientada al nord. L’horitzó llunyà és un fons gràfic. |
| D2. Ciutats | `src/campaign/board.ts` diferencia Roma amb una estrella i un edifici addicional. La població determina tres graus de volum per a les altres localitats conegudes. En absència de dades provincials s’utilitza la població de partida. Es reutilitzen els models culturals. |
| D3. Boira | `src/campaign/terrain.ts` substitueix el vel uniforme per un patró de pergamí de 256 × 256 sobre la terra. S’ha revisat el resultat als dos temes. |
| D4. Etiquetes | `src/campaign/board.ts` reserva l’espai de cada silueta abans de col·locar textos. Quan falta espai es prioritzen selecció i capital. Les captures de la legió permeten comprovar Roma, sense garantir totes les combinacions de zoom i tropes. |
| D5. Càrrega | `src/campaign/terrain.ts` inicia la malla amb 12 subdivisions i llegeix el relleu en un llenç preparat per a lectura. En local, el temps d’obertura passa de 5.075 ms a una mediana de 534 ms. Amb CPU ×4 passa de 5.757 a 1.175 ms. En una altra sèrie a ×4 s’han mesurat 1.637 ms. Amb xarxa limitada, una passada necessita 7.168 ms. |
| D6. Pes | S’han retirat les 24 captures antigues de `docs/mapa-3d/`, uns 2,7 MB. La carpeta queda sense imatges. |
| D7. Mesura | `scripts/perf-map.mjs` distingeix vista prèvia, dibuix, freqüència del navegador i interval del percentil 95. En la primera sèrie amb CPU ×4, el zoom donava 31,6 actualitzacions/s en 2D i 50,7 en 3D. Els comptadors SVG i WebGL mesuren feines diferents. Vegeu [mètode i límits](docs/RENDIMENT-JUGABILITAT.md). |
| D8. Mar | `src/campaign/orders.ts` cerca un camí sobre l’aigua amb preferència pel litoral. Refina la graella de 3 a 1 si cal. La prova travessa dos estrets artificials. Si no troba pas, interromp el traç. Les costes depenen de la precisió del relleu. |

A les captures de 360 × 740 i 375 × 812, la fitxa de la legió ocupa aproximadament el 43 % i el 39 % del mapa. El màxim definit a `src/ui/gameplay.css` és el 52 %. Els botons i desplegables mesurats en aquests recorreguts arriben als 44 píxels CSS. La comprovació es limita a les vistes visitades.

## Validació amb persones, dispositius i simulació

### 12. Prova amb jugadors

El [guió de 20 minuts](docs/PROVA-JUGADORS.md) inclou tasques, preguntes i full d’observació per a 2 o 3 persones. `src/ui/playlog.ts` incorpora un registre local opcional desactivat d’entrada. A «Ajustes» es pot activar, descarregar en JSON i esborrar. S’ha comprovat l’exportació en emulació. Una sortida sense canvis és un indici d’abandonament que cal interpretar amb l’observació. No hi ha resultats de persones.

### 13. Alta resolució i diagnòstic

A «Ajustes», cinc tocs seguits sobre «Aplicación» mostren els fotogrames dibuixats, la resolució interna i la memòria JS quan el navegador la facilita. A 412 × 906 píxels CSS i densitat emulada de 1.264/412, la ciutat passa de 762 a 1.264 píxels interns d’amplada. El mapa arriba a 1.257. La qualitat s’adapta al moviment i a la lentitud sostinguda.

`src/ui/pixels.ts`, `src/ui/settings.ts`, `src/scene/city-view.ts`, `src/scene/clash.ts` i `src/campaign/view.ts` comparteixen la preferència local. La [prova en mòbils](docs/PROVA-MOBIL.md) continua pendent al Realme GT 7, un altre Android i Safari a l’iPhone.

### 14. Revisió històrica

Als dos documents de la ronda POLIT, les línies amb marca de verificació passen de 76 a 64 i finalment a 5. La [taula històrica](docs/REVISIO-HISTORICA-REFINAR.md) en conserva 3, inclosa la llegenda, i `DECISIONES-NOCHE.md`, 2. El recompte no inclou altres fitxers. 47 files són guions de ficció amb enllaç al codi. La resta de canvis inclouen fonts noves, reformulacions i notes de criteri. Les [fonts de la ronda](docs/FONTS-JUGABILITAT.md) concreten la cronologia de vuit faccions. Vegeu `src/data/factions.ts`, `regions.ts`, `politics.ts`, `events-night.ts`, `text-world.ts` i `src/game/diplomacy.ts`.

### 15. Quatre perfils imperfectes

`scripts/experiments.ts` i `scripts/playtest.ts` simulen sis inicis per perfil. En les [24 partides](docs/perfils.json), el perfil auster no perd, l’impulsiu perd una vegada, el distret tres i el negligent cinc. En l’entrega anterior eren zero, una, zero i quatre derrotes. Una llavor per inici i perfil és insuficient per afirmar que el joc és just per a tothom.

Vegeu [decisions i límits](DECISIONES-JUGABILITAT.md) per interpretar les comparacions.

## Integració i comprovació final

Les quatre validacions han passat, amb **829 proves en 73 fitxers**. S’han conservat la versió v5, les dependències, la base i els fitxers de publicació. El projecte es lliura sense publicar.

- **Ritme i desenllaç.** `src/systems/quick-years.ts`, `src/main.ts` i `src/ui/news.ts` permeten avançar fins a cinc anys des del resum. La prova ha recorregut dos anys i s’ha aturat davant una decisió. `src/game/timeline.ts` i `src/systems/world.ts` expliquen victòria, empat o derrota a partir del control territorial i dels requisits pendents.
- **Partides.** `src/game/save.ts`, `src/main.ts` i `src/ui/panels.ts` mostren l’estat de desat, permeten copiar en una ranura lliure i protegeixen dades que no es poden llegir. S’ha validat la recàrrega v5 del ZIP anterior i el cas de tres ranures malmeses.
- **Interfície.** Capçalera compacta amb missió, guia de recursos, costos etiquetats, explicació del suport de guarnició, correcció de l’alerta militar i sis pestanyes visibles a l’Acadèmia. S’hi afegeixen quatre escenes d’esdeveniments i el reintent de càrrega del mapa.
- **Simulador i calendari.** S’han revisat els vetos, la vigència de les faccions, els terminis sense any zero, les festes, el límit de rutes i la detecció de la pèrdua de Roma.

[Validació](docs/VALIDACIO-JUGABILITAT.md) · [Seguiment P01–P49](docs/SEGUIMENT-AUDITORIA.md) · [44 captures](docs/CAPTURES-JUGABILITAT.html)
