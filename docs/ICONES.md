# Inventari d’icones SVG

El catàleg de línia està a `src/ui/icons.ts`. Té una quadrícula de 24 × 24, traç de 1,75 i extrems i unions arrodonits. La mida la fixen els tokens `--ic-*`. Una pintura donada d’alta al manifest té prioritat sobre l’SVG. «Ús compartit» indica que la mateixa figura representa un mateix concepte en més d’una vista. El test detecta geometries exactament idèntiques al catàleg i comprova les assignacions dels edificis i els informes.

| Id | On surt | Concepte | Duplicat exacte |
| --- | --- | --- | --- |
| `laurel` | main, research-panel, trade-panel, news, portraits | Llorer i cultura | Cap al registre |
| `city` | panels | Fòrum de la ciutat | Cap al registre |
| `house` | panels | Habitatge | Cap al registre |
| `wall` | panels | Muralla | Cap al registre |
| `market` | panels, trade-panel | Mercat | Cap al registre |
| `temple` | panels | Temple | Cap al registre |
| `pin` | Disponible al catàleg | Ubicació | Cap al registre |
| `map` | main, panels, battle-panel | Mapa | Cap al registre |
| `globe` | Disponible al catàleg | Món | Cap al registre |
| `build` | main, queues, panels, trade-panel | Construcció | Cap al registre |
| `army` | main, queues, battle-panel, army-panel, map-view, diplo-art | Exèrcit | Cap al registre |
| `research` | main | Recerca | Cap al registre |
| `senate` | main, campaign-chip, trade-panel, news | Senat | Cap al registre |
| `diplomacy` | main, map-view, news | Diplomàcia | Cap al registre |
| `trade` | main, trade-panel, map-view | Comerç | Cap al registre |
| `provinces` | main | Províncies | Cap al registre |
| `hero` | main, news | Heroi | Cap al registre |
| `journal` | main, panels, news | Diari | Cap al registre |
| `save` | main | Desar | Cap al registre |
| `settings` | main, panels | Ajustos | Cap al registre |
| `more` | map-view | Més opcions | Cap al registre |
| `wheat` | trade-panel, news | Blat | Cap al registre |
| `wood` | trade-panel | Fusta | Cap al registre |
| `stone` | Disponible al catàleg | Pedra | Cap al registre |
| `iron` | trade-panel | Ferro | Cap al registre |
| `coins` | subjects-panel, trade-panel, diplomacy-panel, news, diplo-art | Denaris | Cap al registre |
| `people` | news | Població | Cap al registre |
| `happy` | battle-panel, trade-panel, map-view | Felicitat | Cap al registre |
| `arrow` | panels, reports-panel, trade-panel | Avançar | Cap al registre |
| `chevron` | reports-panel, diplomacy-panel, news | Obrir o avançar | Cap al registre |
| `fast` | Disponible al catàleg | Avanç ràpid | Cap al registre |
| `play` | Disponible al catàleg | Començar | Cap al registre |
| `close` | research-panel, panels, trade-panel | Tancar | Cap al registre |
| `check` | Disponible al catàleg | Confirmació | Cap al registre |
| `plus` | Disponible al catàleg | Augmentar | Cap al registre |
| `minus` | Disponible al catàleg | Reduir | Cap al registre |
| `target` | map-view | Localitzar | Cap al registre |
| `lock` | main, trade-panel | Bloqueig | Cap al registre |
| `info` | main, map-view | Informació | Cap al registre |
| `alert` | trade-panel, news, diplo-art | Avís | Cap al registre |
| `time` | panels, battle-panel | Temps | Cap al registre |
| `hourglass` | main | Espera | Cap al registre |
| `star` | units | Distinció | Cap al registre |
| `shield` | battle-panel, trade-panel, diplomacy-panel, map-view, diplo-art | Defensa | Cap al registre |
| `sword` | battle-panel, army-panel, map-view, news, units | Espasa | Cap al registre |
| `crown` | diplomacy-panel, diplo-art | Corona | Cap al registre |
| `flag` | battle-panel, campaign-chip, map-view | Estandard | Cap al registre |
| `anvil` | panels | Enclusa de la ferreria | Cap al registre |
| `column` | Disponible al catàleg | Columna | Cap al registre |
| `scroll` | main, reports-float, reports-panel, trade-panel, news | Pergamí | Cap al registre |
| `bell` | Disponible al catàleg | Notificació | Cap al registre |
| `download` | settings | Exportar | Cap al registre |
| `upload` | Disponible al catàleg | Importar | Cap al registre |
| `glory` | campaign-panel | Glòria | Cap al registre |
| `influence` | Disponible al catàleg | Influència | Cap al registre |
| `dagger` | diplomacy-panel, diplo-art | Traïció | Cap al registre |
| `bond` | diplo-art | Lligam | Cap al registre |
| `olive` | diplo-art | Pau | Cap al registre |
| `flame` | diplomacy-panel, diplo-art | Temperament | Cap al registre |
| `dove` | diplomacy-panel, diplo-art | Treva | Cap al registre |
| `embassy` | diplomacy-panel, diplo-art, events | Ambaixada | Cap al registre |
| `pact` | diplomacy-panel, diplo-art | Pacte | Cap al registre |
| `hands` | diplomacy-panel, diplo-art | Aliança | Cap al registre |
| `gift` | diplomacy-panel, diplo-art | Present | Cap al registre |
| `ring` | diplomacy-panel, diplo-art | Matrimoni | Cap al registre |
| `chain` | diplomacy-panel, diplo-art | Cadena | Cap al registre |
| `eye` | diplomacy-panel, diplo-art | Vigilància | Cap al registre |
| `back` | battle-panel, diplomacy-panel, diplo-art | Tornar | Cap al registre |
| `drop` | diplo-art | Desplegar | Cap al registre |
| `heart` | diplo-art | Petició d’ajuda | Cap al registre |
| `unrest` | diplomacy-panel, map-view, diplo-art | Desordre | Cap al registre |
| `farm` | panels | Granja | Cap al registre |
| `sawmill` | panels | Serradora | Cap al registre |
| `quarry` | panels | Pedrera | Cap al registre |
| `granary` | panels | Graner | Cap al registre |
| `barracks` | panels | Caserna | Cap al registre |
| `horse` | panels | Quadres | Cap al registre |
| `curia` | panels | Cúria | Cap al registre |
| `academy` | panels | Acadèmia | Cap al registre |
| `library` | panels | Biblioteca | Cap al registre |
| `statue` | panels | Estàtua | Cap al registre |
| `ship` | panels | Port i nau | Cap al registre |
| `baths` | panels | Termes | Cap al registre |
| `aqueduct` | panels, map-view | Aqüeducte | Cap al registre |
| `eagle` | army-panel | Àguila legionària | Cap al registre |
| `pilum` | battle-panel, army-panel, units | Javelina de l’exèrcit | Cap al registre |
| `amphora` | Disponible al catàleg | Àmfora | Cap al registre |
| `ram` | Disponible al catàleg | Ariet | Cap al registre |
| `mail` | army-panel, portraits, units | mail | Cap al registre |
| `lorica` | army-panel | lorica | Cap al registre |
| `scutum` | army-panel, units | scutum | Cap al registre |
| `training` | army-panel | training | Cap al registre |
| `reportBattle` | reports-panel | Informe de batalla | Cap al registre |
| `reportEconomy` | reports-panel | Informe comercial | Cap al registre |
| `reportEvent` | reports-panel | Informe d’esdeveniment | Cap al registre |
| `reportThreat` | Disponible al catàleg | Informe d’amenaça | Cap al registre |
| `reportTreaty` | reports-panel | Informe diplomàtic | Cap al registre |
| `reportBuild` | reports-panel | Informe d’obres | Cap al registre |
| `reportCity` | reports-panel | Informe de ciutat | Cap al registre |
| `reportArmy` | reports-panel | Informe de tropes | Cap al registre |
| `reportResearch` | reports-panel | Informe de recerca | Cap al registre |
| `reportCampaign` | reports-panel | Informe de campanya | Cap al registre |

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

També queden varietats molt semblants visualment dins del catàleg, com els diversos documents, banderes i escuts. La comprovació automatitzada compara geometries exactes i l’existència dels identificadors. La distinció perceptiva a 16 px i la substitució dels glifs duplicats entre famílies queden pendents.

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
