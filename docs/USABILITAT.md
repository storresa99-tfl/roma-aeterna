# Recorreguts de joc al mòbil

Recompte de tocs mínims sobre els controls del ZIP de partida i els de la ronda actual. Són recorreguts de referència llegits al codi, no mitjanes de persones. Sense comptar desplaçaments, gestos de càmera, tutorial, eleccions opcionals ni avisos condicionals. Una confirmació de risc afegeix un toc si escau.

| Acció i punt de partida | Abans | Ara | Recorregut actual |
|---|---:|---:|---|
| Obra o nivell des de la ciutat | 2 | 2 | «Construir» i botó de la fila. |
| Obra següent des del resum, sense drecera a l’obra concreta | 3 | 2 | «Construir» i nivell. S’estalvia tancar el resum. |
| Estudi amb la cua buida, des del resum | 3 | 2 | «Academia» i estudi si ja és visible. |
| Moure una legió amb el mapa obert i una sola força terrestre lliure | 4 | 3 | «Mover ejército», regió pròpia i ordre. Amb diverses forces es tria la peça. |
| Obrir atac des del mapa contra un veí | 2 | 2 | Regió i «Atacar». Cal continuar amb l’elecció de força, la tàctica i la resolució. |
| Moure i obrir atac quan ja s’ha arribat a la frontera | 6 | 5 | Suma de les dues seqüències, sense anys ni reobertura del mapa. |
| Obrir una ruta terrestre vàlida des del mapa polític | 5 | 3 | Regió, «Ver rutas», crear. Abans es passava per «Capas» i comerç. Canviar mercaderia, capacitat o via marítima requereix controls addicionals. |
| Una decisió d’esdeveniment o de cadena al resum | 2 | 1 | La resposta es tria a la mateixa pantalla. Si n’hi ha diverses es conserva la llista. |
| Estat d’una regió amb el mapa obert | 1 | 1 | Tocar la plaça. Un segon toc a la lleialtat desplega els factors. |

El catàleg ja permetia actuar des de cada fila. No s’ha tret l’elecció de força ni la revisió d’una guerra per estalviar un toc. Les ordres de marxa pendents es poden desfer a la fitxa. Les obres del mateix torn es poden desfer des de la cua. L’avís de despesa s’activa per sobre del 30 % dels denaris disponibles.

## Contrast

Els recorreguts són a `src/ui/headquarters.ts`, `news.ts`, `season.ts`, `map-view.ts`, `trade-panel.ts`, `queues.ts`, `src/systems/trade.ts` i `src/main.ts`. S’han provat amb entrada tàctil simulada la tria d’època, resposta de crisi, tancament d’any, accés al mapa i selecció de legió. Les proves de lògica cobreixen reemborsament, marxes, resultats i cues. El registre de la prova amb persones permetrà comparar el mínim amb els tocs reals, també si el jugador s’equivoca de pestanya.

### Comprovacions afegides

- A 375 × 812 amb llavor 7, un toc a «Avanzar hasta 5 años» resol dos anys i mostra l’esdeveniment que obliga a parar. El mateix recorregut manual des del resum hauria requerit tancar-lo, avançar, tornar a tancar i avançar una altra vegada. La drecera queda amagada si s’ha de prendre una decisió.
- A «Más» → «Partidas», un toc a «Guardar copia aquí» en una ranura buida crea una còpia i manté l’original actiu. Una ranura il·legible no es tracta com a buida.
- A 375 × 812, amb una missió de prova i una crisi simultànies, la capçalera ocupa 224 px. La missió agafa l’espai de la marca. Les sis branques de l’Acadèmia caben en dues files a 360 × 740.
