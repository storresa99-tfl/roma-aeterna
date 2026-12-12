# Inventari d’icones SVG

El catàleg de línia està a `src/ui/icons.ts`. Té una quadrícula de 24 × 24, traç de 1,75 i extrems i unions arrodonits; es dibuixa amb `currentColor`. La mida la fixen els tokens `--ic-*`. Una pintura donada d’alta al manifest té prioritat sobre l’SVG.

## Regla d’un concepte, una icona
Cada concepte té una sola icona a tota la interfície, i una icona no serveix per a dos conceptes. Resolt l’11/12/2026 (qa/test-ui.md, punt 14):
- **Bloquejat** = `lock` (cadenat); `close` només tanca. **Treure de la cua** = `trash`.
- **Any següent** = `nextYear`; **objectius de l’any** = `objective`; **fites de campanya** = `milestone`; **Campanya** = `campaign`; `flag` només és la capa política del mapa.
- **Construir** = `build`; **obrers** = `builders`; objectiu inicial = icona de l’edifici (`quarry`); **millorar** = `upgrade`; **nivell** = `tier`; **mida 1×1** = `footprint`.
- **Exèrcit** = `army`; **soldats / guarnició** = `soldiers`; ordre **reserva** = `reserve`.
- `laurel` només per a la marca i la victòria; **cultura** = `culture`; els luxes tenen un pictograma propi cadascun (`src/ui/trade-art.ts`).
- **Mode foto** = `camera`; **localitzar exèrcit** = `target`; **repetir tutorial** = `replay`; **com es juga** = `help`; `info` és només informació.
- **Recerca** = `research` (matràs); **diari** = `journal`; **biblioteca** = `library`; **capes** = `layers`; **llegenda** = `legend`; `more` = tres punts.
- Els botons del mapa «Capes» i «Leyenda» porten text; els comptadors de cues porten text («Obras», «Leva»).

El test (`src/ui/icons.test.ts`) falla si dos conceptes comparteixen SVG (també amb decimals o espais diferents), si un `icon('id')` del codi no existeix, si algun id no és aquí o si es torna a les assignacions anteriors.

| Id | On surt | Concepte |
| --- | --- | --- |
| `laurel` | main, campaign, ornaments, portraits, ending-buttons, news | Marca del joc i victòria (final) |
| `city` | map-sites, regions, contracts, news, sieges, main, army, reports, world, battle-art, map-view, panels, trade-panel | Fòrum / ciutat |
| `house` | buildings, news, city-view, indicators, models, signals, policies, panels | Habitatge |
| `wall` | buildings, campaign, politics, text-audit, city, city-view, civic, models, perimeter, signals, wall-ring, policies, army, sieges, map-view, page-audit, panels, reports-panel | Muralla |
| `market` | buildings, techs, text-audit, text-tutorial, city-view, signals, policies, trade, panels, trade-panel | Mercat |
| `temple` | buildings, techs, policies, panels | Temple |
| `pin` | army-panel | Destí / ubicació |
| `map` | news, main, army, attack-gate, sieges, world, battle-panel, map-view, panels | Mapa i terreny |
| `globe` | Disponible al catàleg | Món |
| `build` | events-night, events, politics, text-politics, text-tutorial, city, news, senate, types, main, harness, policies, reports, building-gate, panels | Construir (pestanya, obra en curs, botó «Construir») |
| `army` | events-night, text-army, army, events, news, main, harness, reports, sieges, trade, world, army-panel, diplo-art, map-view, queues | Exèrcit (pestanya, capa militar) |
| `council` | main | Consell de Roma |
| `town` | subjects-panel, world | Govern local |
| `spy` | world | Espionatge |
| `tactics` | battle-panel | Tàctiques avançades (dues maniobres) |
| `research` | contracts, news, research, types, year, main, harness, reports, research-panel | Recerca (matràs) |
| `senate` | events, heroes, news, senate, types, main, politics, campaign-chip, campaign-panel, trade-panel | Senat |
| `diplomacy` | contracts, diplomacy, news, subjects, main, attack-gate, politics, reports, trade, world, map-view | Diplomàcia |
| `trade` | events-night, techs, text-audit, news, main, policies, reports, trade, map-view, trade-panel | Comerç |
| `provinces` | campaign, news, main, trade | Províncies |
| `hero` | news, main, reports, campaign-panel | Heroi / general |
| `journal` | news, main, ending-buttons, panels | Diari de l’any (còdex) |
| `save` | main, ending-buttons | Desar |
| `settings` | text-audit, text-tutorial, main, panels | Ajustos |
| `more` | text-tutorial, main, news | Més (tres punts) |
| `trash` | research-panel, trade-panel | Treure de la cua / esborrar |
| `milestone` | campaign-panel | Fita (milliarium) de la campanya |
| `objective` | text-tutorial, main, campaign-chip | Objectius de l’any (tauleta amb marques) |
| `nextYear` | main | Any següent (calendari i fletxa) |
| `campaign` | news, main, campaign, reports, campaign-panel | Campanya (vexillum) |
| `builders` | goods, heroes-text, text-research, text-world, city, contracts, main, panels, queues, trade-panel | Obrers disponibles (casc d’obra) |
| `soldiers` | army-panel, map-view, queues | Soldats / guarnició (legionari) |
| `reserve` | events-night, battle-rounds, battle-panel | Ordre «Reserva» (escut de segona línia) |
| `camera` | settings | Mode foto |
| `replay` | main | Repetir (tutorial) |
| `help` | main, diplomacy-panel | Com es juga / ajuda |
| `layers` | map-view | Capes del mapa |
| `legend` | events, map-view | Llegenda del mapa |
| `footprint` | panels | Mida de la parcel·la (1×1) |
| `tier` | panels | Nivell de l’edifici |
| `upgrade` | city, types, main, harness, policies, panels | Millorar |
| `culture` | events-night, contracts, ending, units, trade-panel | Cultura (lira) |
| `weather` | events-night, battle-panel | Clima |
| `wheat` | buildings, goods, regions, rules, combat, news, trade, year, page-audit, panels, trade-panel | Blat |
| `wood` | buildings, goods, regions, rules, trade, page-audit, trade-panel | Fusta |
| `stone` | buildings, goods, regions, rules, bridge, indicators, actors, civic, harbour, houses, military, parts, props, public, rampart, works, yard, monuments, page-audit | Pedra |
| `iron` | goods, regions, rules, combat, trade, page-audit, trade-panel | Ferro |
| `coins` | goods, regions, rules, combat, diplomacy, subjects, trade, year, world, diplo-art, diplomacy-panel, news, page-audit, panels, reports-panel, subjects-panel, trade-panel | Denaris |
| `people` | army, ending, events, news, save, page-audit, panels | Població |
| `happy` | news, main, battle-panel, map-view, panels, trade-panel | Felicitat |
| `arrow` | map-view, reports-panel, trade-panel | Següent / flux |
| `chevron` | diplomacy-panel, news, reports-panel | Obrir |
| `fast` | main, campaign | Avanç ràpid |
| `play` | Disponible al catàleg | Començar |
| `close` | events-night, main, panels | Tancar (només X de tancar) |
| `check` | main, campaign-panel, research-panel | Fet / confirmat |
| `plus` | Disponible al catàleg | Augmentar |
| `minus` | Disponible al catàleg | Reduir |
| `target` | campaign, map-view | Localitzar el meu exèrcit |
| `lock` | main, format, panels, research-panel, trade-panel | Bloquejat |
| `info` | main, attack-gate, politics, registry, map-view, panels | Informació / fitxa |
| `alert` | news, main, diplo-art, ending-ui, panels, senate-panel, trade-panel | Avís |
| `time` | main, indicators, world, battle-panel, panels | Temps |
| `hourglass` | text-audit, text-tutorial, news, main | Espera |
| `star` | units, campaign-panel | Distinció |
| `shield` | battle-panel, diplo-art, diplomacy-panel, map-view, trade-panel | Defensa |
| `sword` | news, attack-gate, reports, sieges, army-panel, units, battle-panel, ending-ui, map-view | Espasa / atac |
| `crown` | news, diplo-art, diplomacy-panel | Corona |
| `flag` | text-audit, ending-ui, map-view | Capa política del mapa (territori) |
| `anvil` | panels | Farga |
| `column` | Disponible al catàleg | Columna |
| `scroll` | news, main, campaign-panel, reports-float, reports-panel, trade-panel | Pergamí / informes |
| `bell` | news | Notificació |
| `download` | main, settings | Exportar |
| `upload` | settings | Importar |
| `glory` | heroes, ending, save, campaign, campaign-chip, campaign-panel, page-audit | Glòria |
| `influence` | heroes-text, text-research, text-world, contracts, events, save, trade, campaign, campaign-chip, campaign-panel, page-audit, subjects-panel, trade-panel | Influència |
| `dagger` | diplo-art, diplo-traits, diplomacy-panel | Traïció |
| `bond` | diplo-art, diplo-traits | Lligam |
| `olive` | diplo-art, diplo-traits, news | Pau / any tranquil |
| `flame` | diplo-art, diplo-traits, diplomacy-panel | Foc / temperament |
| `dove` | diplo-art, diplomacy-panel | Pau (coloma) |
| `embassy` | events, text-audit, diplomacy, world, diplo-art, diplomacy-panel | Ambaixada |
| `pact` | events, politics, diplomacy, sieges, diplo-art, diplomacy-panel, trade-panel | Tractat |
| `hands` | diplo-art, diplomacy-panel | Aliança |
| `gift` | diplo-art, diplomacy-panel | Regal / tribut pagat |
| `ring` | diplo-art, diplomacy-panel | Matrimoni |
| `chain` | diplo-art, diplomacy-panel | Annexió |
| `eye` | diplo-art, diplomacy-panel, map-view | Espionatge |
| `back` | sieges, battle-panel, diplo-art, diplomacy-panel, tutorial | Tornar |
| `drop` | diplo-art | Desplegar |
| `heart` | diplo-art | Ajuda |
| `unrest` | diplo-art, diplomacy-panel, map-view | Revolta |
| `farm` | buildings, politics, models, signals, policies, panels | Granja |
| `sawmill` | buildings, models, signals, policies, panels | Serradora |
| `quarry` | buildings, main, civic, models, signals, policies, panels | Pedrera |
| `granary` | buildings, politics, news, year, models, signals, policies, panels | Graner |
| `barracks` | buildings, politics, text-audit, text-tutorial, units, army, city-view, signals, policies, panels | Caserna |
| `horse` | panels | Estables |
| `curia` | buildings, politics, techs, policies, panels | Cúria |
| `academy` | buildings, techs, text-audit, text-tutorial, armory, news, save, main, signals, policies, research, panels | Acadèmia |
| `library` | buildings, politics, techs, policies, research, panels | Biblioteca (scrinium amb rotlles) |
| `statue` | buildings, heroes, text-audit, text-tutorial, city, policies, politics, heroes-panel, panels | Estàtua |
| `ship` | trade, panels, trade-panel | Port / vaixell |
| `baths` | buildings, techs, policies, panels | Termes |
| `aqueduct` | buildings, politics, techs, city, policies, map-view, panels | Aqüeducte |
| `eagle` | events-night, army-panel, battle-panel, reports-panel | Àguila (general / triomf) |
| `pilum` | armory, techs, army-panel, units, battle-panel | Pilum / flanqueig |
| `amphora` | Disponible al catàleg | Àmfora |
| `ram` | tactics, techs, units, battle-rounds, sieges | Ariet |
| `mail` | army-panel, portraits, units | Correu |
| `lorica` | army-panel | Lorica |
| `scutum` | army-panel, units | Scutum |
| `training` | army-panel, battle-panel | Instrucció |
| `reportBattle` | text-audit, text-tutorial, reports, reports-panel | Informe de batalla (escut i espasa) |
| `reportEconomy` | trade, reports-panel | Informe d’economia |
| `reportEvent` | reports-panel | Informe d’esdeveniment |
| `reportThreat` | sieges | Informe d’amenaça |
| `reportTreaty` | reports-panel | Informe de tractat |
| `reportBuild` | reports-panel | Informe d’obres |
| `reportCity` | reports-panel | Informe de ciutat |
| `reportArmy` | reports-panel | Informe d’exèrcit |
| `reportResearch` | reports-panel | Informe de recerca |
| `reportCampaign` | reports-panel | Informe de campanya |

## SVG fora del catàleg de línia

| Fitxer o grup | Ús | Estat |
| --- | --- | --- |
| `trade-art.ts` | Vi, oli, garum, marbre, seda, espècies, estany, plata, caravana i vaixell. | Els recursos són pictogrames de color. La caravana i el vaixell encara fan servir una família pictòrica separada. |
| `map-view.ts` | Assentaments, capitals, setges, marcadors de les tropes i contorns. | Els pictogrames del plànol segueixen el seu sistema. Hi ha conceptes que tenen més d’una representació, per exemple les tropes pròpies, els vaixells i els assentaments. |
| `army-panel.ts`, `battle-panel.ts` i `art/units.ts` | Categories de tropes, escenes, retrats i composició de combat. | Diverses unitats continuen compartint el glif de categoria. La pintura individual es pot donar d’alta per identificador. |
| `art/tactics.ts` | Art de tàctiques i resultats. | Les imatges són il·lustracions amb respatller SVG. Les ordres noves del combat usen la família del catàleg. |
| `diplo-traits.ts` i `diplo-art.ts` | Trets diplomàtics i ornamentació dels tractats. | Els glifs comuns de diplomàcia han passat al catàleg. Els marcs, les capçaleres i els escuts de bloc continuen sent composicions SVG. |
| `building-art.ts` i `art/events.ts` | Escenes d’edificis, d’èpoques i d’esdeveniments. | Els dibuixos són art de respatller, amb una escala i una retícula pròpies. |
| `art/portraits.ts`, `art/ornaments.ts` i `art/eras.ts` | Retrats, motius, escenes i bàners. | Motllures de la mateixa família gràfica emprades en més d’una escena. |

També queden varietats molt semblants visualment dins del catàleg (documents `report*`). Les col·lisions de concepte de la revisió del 11/12/2026 estan resoltes: vegeu «Regla d’un concepte, una icona». La distinció perceptiva a 16 px es comprova amb la fulla de contactes (`scripts/icon-sheet.mjs`).

## Unitats i tàctiques

La fitxa de la unitat, les baixes i la selecció de tàctiques fan servir els glifs de `src/ui/military-icons.ts`. Es dibuixen a 24 × 24 amb el mateix traç del catàleg general. La pintura de la fitxa de tropa continua a la capçalera. El test compara geometries dins els dos catàlegs i comprova que cobreixin totes les unitats i tàctiques.

| Id | On surt | Concepte | Duplicat exacte |
| --- | --- | --- | --- |
| `unit:curiaWarrior` | Exèrcit i batalla | Guerreros de las curias | Cap al registre militar |
| `unit:celeres` | Exèrcit i batalla | Jinetes céleres | Cap al registre militar |
| `unit:slinger` | Exèrcit i batalla | Honderos | Cap al registre militar |
| `unit:phalanxServian` | Exèrcit i batalla | Falange serviana | Cap al registre militar |
| `unit:manipularLegion` | Exèrcit i batalla | Legión manipular | Cap al registre militar |
| `unit:equites` | Exèrcit i batalla | Équites | Cap al registre militar |
| `unit:velites` | Exèrcit i batalla | Vélites | Cap al registre militar |
| `unit:ram` | Exèrcit i batalla | Ariete | Cap al registre militar |
| `unit:servianLevy` | Exèrcit i batalla | Leva censitaria | Cap al registre militar |
| `unit:hastati` | Exèrcit i batalla | Hastados | Cap al registre militar |
| `unit:principes` | Exèrcit i batalla | Príncipes | Cap al registre militar |
| `unit:triarii` | Exèrcit i batalla | Triarios | Cap al registre militar |
| `unit:socii` | Exèrcit i batalla | Aliados itálicos | Cap al registre militar |
| `unit:veteranManiple` | Exèrcit i batalla | Legión manipular veterana | Cap al registre militar |
| `unit:numidianCavalry` | Exèrcit i batalla | Jinetes númidas aliados | Cap al registre militar |
| `unit:cretanArchers` | Exèrcit i batalla | Arqueros cretenses | Cap al registre militar |
| `unit:ballista` | Exèrcit i batalla | Balista | Cap al registre militar |
| `unit:siegeTower` | Exèrcit i batalla | Torre de asedio | Cap al registre militar |
| `unit:cohortLegionary` | Exèrcit i batalla | Legionarios de cohorte | Cap al registre militar |
| `unit:balearicSlingers` | Exèrcit i batalla | Honderos baleares | Cap al registre militar |
| `unit:gallicAuxCavalry` | Exèrcit i batalla | Caballería auxiliar gala | Cap al registre militar |
| `unit:sagittarii` | Exèrcit i batalla | Sagitarios | Cap al registre militar |
| `unit:scorpion` | Exèrcit i batalla | Escorpión | Cap al registre militar |
| `unit:onager` | Exèrcit i batalla | Onagro | Cap al registre militar |
| `unit:imperialLegionary` | Exèrcit i batalla | Legionarios imperiales | Cap al registre militar |
| `unit:praetorian` | Exèrcit i batalla | Pretorianos | Cap al registre militar |
| `unit:auxiliaryCohort` | Exèrcit i batalla | Cohorte auxiliar | Cap al registre militar |
| `unit:alaeAuxiliary` | Exèrcit i batalla | Alas auxiliares | Cap al registre militar |
| `unit:syrianArcher` | Exèrcit i batalla | Arqueros auxiliares sirios | Cap al registre militar |
| `unit:vexillation` | Exèrcit i batalla | Vexilaciones legionarias | Cap al registre militar |
| `unit:mobileCavalry` | Exèrcit i batalla | Caballería móvil | Cap al registre militar |
| `unit:horseArcher` | Exèrcit i batalla | Arqueros a caballo | Cap al registre militar |
| `unit:comitatensis` | Exèrcit i batalla | Comitatenses | Cap al registre militar |
| `unit:limitaneus` | Exèrcit i batalla | Limitanei | Cap al registre militar |
| `unit:cataphract` | Exèrcit i batalla | Catafractos | Cap al registre militar |
| `unit:lateArcher` | Exèrcit i batalla | Arqueros del Bajo Imperio | Cap al registre militar |
| `unit:clibanarius` | Exèrcit i batalla | Clibanarios | Cap al registre militar |
| `unit:foederati` | Exèrcit i batalla | Foederati | Cap al registre militar |
| `unit:bireme` | Exèrcit i batalla | Birreme | Cap al registre militar |
| `unit:trireme` | Exèrcit i batalla | Trirreme | Cap al registre militar |
| `unit:quinquereme` | Exèrcit i batalla | Quinquerreme | Cap al registre militar |
| `unit:liburna` | Exèrcit i batalla | Liburna | Cap al registre militar |
| `unit:phalangites` | Exèrcit i batalla | Falangitas | Cap al registre militar |
| `unit:warElephants` | Exèrcit i batalla | Elefantes de guerra | Cap al registre militar |
| `unit:britishChariots` | Exèrcit i batalla | Carros britanos | Cap al registre militar |
| `unit:parthianCataphracts` | Exèrcit i batalla | Catafractos partos | Cap al registre militar |
| `unit:parthianArchers` | Exèrcit i batalla | Arqueros partos a caballo | Cap al registre militar |
| `unit:gallicWarband` | Exèrcit i batalla | Guerreros galos | Cap al registre militar |
| `unit:germanFramea` | Exèrcit i batalla | Lanceros de framea | Cap al registre militar |
| `unit:hunnicArchers` | Exèrcit i batalla | Arqueros hunos | Cap al registre militar |
| `unit:scythedChariots` | Exèrcit i batalla | Carros falcados | Cap al registre militar |
| `unit:punicInfantry` | Exèrcit i batalla | Infantería púnica | Cap al registre militar |
| `unit:numidianHorsemen` | Exèrcit i batalla | Jinetes númidas | Cap al registre militar |
| `unit:dacianFalx` | Exèrcit i batalla | Portadores de falx | Cap al registre militar |
| `unit:iberianScutarii` | Exèrcit i batalla | Escutarios íberos | Cap al registre militar |
| `unit:sassanidClibanarii` | Exèrcit i batalla | Clibanarios sasánidas | Cap al registre militar |
| `unit:gothicSpears` | Exèrcit i batalla | Lanceros godos | Cap al registre militar |
| `tactic:testudo` | Consell de guerra | Testudo (línea firme) | Cap al registre militar |
| `tactic:triplexAcies` | Consell de guerra | Triplex acies (reserva) | Cap al registre militar |
| `tactic:cavalryFlank` | Consell de guerra | Flanqueo de caballería | Cap al registre militar |
| `tactic:feignedRetreat` | Consell de guerra | Retirada fingida | Cap al registre militar |
| `tactic:starvationSiege` | Consell de guerra | Asedio por hambre | Cap al registre militar |
| `tactic:nightAssault` | Consell de guerra | Asalto nocturno | Cap al registre militar |
| `tactic:encirclement` | Consell de guerra | Encerramiento | Cap al registre militar |
| `tactic:ram` | Consell de guerra | Ariete | Cap al registre militar |
| `tactic:boarding` | Consell de guerra | Abordaje | Cap al registre militar |
| `tactic:maneuver` | Consell de guerra | Maniobra | Cap al registre militar |

## Revisió visual

- `inspectArt` obre la il·lustració completa.
- `atlas` canvia entre la pintura i el relleu vectorial.

