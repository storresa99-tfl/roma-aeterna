# Roma Aeterna · Decisions del mapa 3D

Base de treball · `4e8c22db42ca7d80fd4f365e833f75bbcd99bff5`

## Geografia i pintura

- Conservo la projecció cònica conforme de Lambert i el llenç de 1.000 × 702 unitats del joc. Les costes, les illes, els rius, els llacs i bona part dels massissos procedeixen de les dades de Natural Earth a escala 1:50 milions que ja conté `src/data/geo.ts`. [L’script d’origen](scripts/build-geo.mjs) identifica els conjunts de dades i les addicions manuals, entre elles el Tíber. Els territoris continuen sent els polígons jugables de `geo-borders.ts`.
- **[VALIDAR]** He traçat eixos aproximats per als Alps, els Apenins, els Pirineus, els Balcans, l’Atles, el Taure, els Zagros, els Carpats, els Alps Dinàrics i el Caucas a `src/campaign/relief.ts`. L’amplada, l’exageració vertical, els boscos i la neu són interpretacions gràfiques. Les altituds es mesuren en unitats del tauler. No serveixen per llegir cotes en metres.
- He rasteritzat les màscares dels traçats del joc amb Canvas, he mesurat la distància a la costa i als rius i he combinat les carenes amb soroll determinista a diverses escales. La vall rebaixa el relleu al voltant del riu. La franja submarina aclareix l’aigua. Al WebP de 2.000 × 1.404, els valors de 0 a 40 codifiquen profunditat relativa i l’alçada emergida és el màxim entre zero i (valor − 48) / 14. Es llegeix amb interpolació bilineal. La compressió pot arrodonir la línia de costa.
- He mantingut `world.webp` al fons i he creat una segona pintura de 6.000 × 4.212 amb pinzellades, gra, ocres, verds, llums de carena, ribes, platges i cintes fluvials. Les cintes estan pintades a la textura de la malla i segueixen el pendent. El material hi afegeix llum, vel polític, ombres suaus, escuma i ondulació. El vermell de Roma és `#a3262a`. Tots els models són geometries originals construïdes per codi.
- Lliuro els WebP ja generats. El procés de reconstrucció és a [la guia tècnica](docs/MAPA-3D.md). El detall es divideix en sis columnes i quatre files. La vista general utilitza la base. A partir de l’escala 1,65 es demanen les peces que intersequen el visor girat. Es retenen fins a set textures de detall o les necessàries per cobrir la vista. Si una peça falla, es conserva la base en aquell sector.

## Càmera i interacció

- L’ortogràfica conserva la mida de les peces entre la part superior i la inferior del mòbil. L’angle baixa de 60° a 46° en apropar-se. El zoom mínim depèn de l’espai disponible i el màxim és de 14 píxels CSS per unitat. La brúixola recupera el nord. La vista completa es troba dins de «Capas».
- La selecció primer comprova peces i plaques amb una zona mínima de 44 × 44 píxels CSS. Si hi ha més d’un candidat tria el centre més proper. Per al terra, cerca la primera intersecció del raig amb el camp d’alçades i comprova el polígon de regió. En espais densos, augmentar el zoom separa les peces. Els territoris petits també es poden seleccionar pel nom.
- Es reutilitzen el controlador, les accions i les fitxes del mapa publicat. Les línies, les fletxes i els textos es projecten en un llenç transparent a partir de punts del relleu. Queden llegibles per sobre de les peces. Els rètols de prioritat inferior s’ometen si no hi ha espai. La fitxa ocupa com a màxim el 52 % del mapa. La càmera compensa l’alçada real en seleccionar, plegar o redimensionar.
- Els centres costaners que cauen dins l’aigua es desplacen visualment cap a terra i les naus busquen aigua a la vora. Ni les coordenades ni les connexions del motor canvien. Un desviament gràfic curt pot evitar una illa. Si no en troba cap, es conserva la línia esquemàtica entre ports. En reobrir el mapa, el trajecte entre l’última posició coneguda i l’actual es reconstrueix amb el graf disponible.

## Informació de campanya

- Les sis famílies arquitectòniques són convencions visuals **[VALIDAR]**. La facció, el lloc, l’època, el propietari i la capital provenen del joc. No s’han creat escenaris històrics jugables ni s’ha modificat el calendari.
- Els efectius propis són el recompte d’unitats. La guarnició de Roma suma la milícia i la reserva terrestre. Per als rivals, es conserva la forquilla de força estimada que permet el reconeixement. Les agrupacions combinen peces del mateix bàndol i tipus de desplaçament. Una estrella distingeix els generals i el signe d’exclamació indica falta de subministraments.
- La previsió d’etapes consulta el mateix càlcul que la marxa, inclosa la via Àpia. Els avisos de batalla recent es dedueixen de les notícies en curs i les dues darreres entrades anuals del diari. Només s’identifiquen les línies amb el format de resultat i lloc conegut pel joc. El marcador de setge correspon a l’objectiu. La força manté la seva placa d’estat a la ubicació actual.
- Les captures utilitzen estats de prova amb `initWorld` i forces afegides per exercitar la interfície. Els exemples de comerç, combats, propietaris i tropes no constitueixen una reconstrucció històrica.

## Rendiment i compatibilitat

- El 2D queda operatiu mentre es prepara el 3D. Si falta WebGL 2, falla la inicialització o es perd el context, continua el mapa anterior. El mode estalvi prioritza sempre el 2D. La preferència només es desa a `roma-aeterna:mapa` al navegador. Si l’emmagatzematge està bloquejat, queda en memòria.
- Durant el moviment es redueix la resolució interna del terreny, amb un límit independent per als textos. Si un fotograma supera els 43 ms durant el mostreig, es baixa més la resolució. Després de l’escalfament, dues finestres consecutives de 24 intervals amb una mitjana superior a 108 ms activen la reserva 2D per a la sessió. És una protecció contra bloquejos sostinguts. La referència de fluïdesa continua sent 30 fps en moviment.
- En repòs es limita l’animació ambiental a unes vuit actualitzacions per segon. Amb moviment reduït la vista s’actualitza sota demanda. Els resultats d’emulació es documenten separats del rendiment en dispositius físics.
- No hi ha canvis en el format v5, les dependències, la base de Vite ni el flux de publicació. El navegador utilitzat per preparar els recursos i comprovar captures només cal per repetir aquestes tasques.
