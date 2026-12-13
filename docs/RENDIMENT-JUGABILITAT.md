# Mapa de campanya i alta resolució

## Mesura de tancament

**Set de vuit obertures locals del mapa 3D han quedat per sota d’1,5 s.** En una prova independent amb xarxa limitada, el relleu ha trigat 7,168 s. Totes les mesures corresponen a Chromium amb SwiftShader, pantalla de 375 × 812, densitat 3, sense memòria cau de xarxa ni servei PWA. La CPU ×4 representa alentiment artificial. No equival al processador d’un telèfon.

En la primera traça, la lectura dels píxels de relleu amb `getImageData` ha ocupat 4.007 ms. Ara el llenç auxiliar de `src/campaign/terrain.ts` usa `willReadFrequently` abans de dibuixar la imatge. Això permet al navegador triar una superfície adequada per llegir-la amb la CPU. El relleu, la malla i les textures conserven la resolució.

| CPU | Abans, una passada | Després, tres passades | Mediana | Pitjor cas de les tres |
|---|---:|---|---:|---:|
| ×1 | 5.075 ms | 548, 534, 452 ms | 534 ms | 548 ms |
| ×4 | 5.757 ms | 1.175, 1.100, 1.247 ms | 1.175 ms | 1.247 ms |

El comptador va del toc al primer dibuix del relleu més dos cicles de pantalla. El detall arriba progressivament. No s’ha mesurat el temps fins que la GPU presenta l’última tessel·la. En la prova amb 1,5 Mbit/s i 150 ms de latència simulada des del toc, la base ha aparegut als 4.081 ms. Vegeu [les passades](obertura.csv).

### Contrast independent amb el guió del projecte

| CPU | Mode | Obertura | Zoom, actualitzacions/s | Arrossegament, actualitzacions/s | P95 zoom i arrossegament |
|---|---|---:|---:|---:|---|
| ×1 | 2D | 164 ms | 60,0 | 51,7 | 17 i 33 ms |
| ×1 | 3D | 716 ms | 52,2 | 60,0 | 33 i 17 ms |
| ×4 | 2D | 389 ms | 52,2 | 59,7 | 33 i 17 ms |
| ×4 | 3D | 1.637 ms | 50,1 | 58,1 | 33 i 17 ms |

En aquesta segona sèrie amb `scripts/perf-map.mjs`, el 3D ha trigat més a obrir-se en tots dos perfils. La taxa de canvis de l’SVG i la de crides al motor 3D no mesuren el mateix treball. Amb moviment, el 3D també redueix la densitat del llenç. Els resultats no permeten predir els fps, la calor o el consum del Realme GT 7.

## Històric anterior a la correcció de lectura

Mesures recuperades del 13 de desembre de 2026, abans d’afegir el reintent en cas d’error de càrrega. Chromium en mode sense finestra, SwiftShader, pantalla de 375 × 812 píxels CSS amb densitat 3, qualitat habitual, estalvi desactivat i partida inicial. Una passada per mode en cada sèrie. CPU ×4 significa que DevTools alenteix la CPU quatre vegades.

| Sèrie | Mode | Base provisional (ms) | Obertura (ms) | Zoom (act./s) | Arrossegament (act./s) | P95 zoom / arrossegament (ms) | JS (MiB) |
|---|---|---:|---:|---:|---:|---:|---:|
| p1 · CPU ×1 | 2D | — | 336 | 58,4 | 60,0 | 17 / 17 | 8,6 |
| p1 · CPU ×1 | 3D | 62 | 3.653 | 52,5 | 60,0 | 33 / 17 | 13,2 |
| p4 · CPU ×4 | 2D | — | 485 | 31,6 | 22,5 | 33 / 150 | 8,5 |
| p4 · CPU ×4 | 3D | 274 | 9.873 | 50,7 | 56,9 | 33 / 17 | 9,1 |

«Base provisional» mesura l’aparició de la classe `.map-painted` mentre es prepara el 3D. S’activa en carregar la imatge de base. El navegador encara pot haver de presentar-la a la pantalla. «Obertura» afegeix dos cicles de `requestAnimationFrame` després de detectar aquesta classe en 2D o el primer dibuix WebGL en 3D. Les tessel·les de detall continuen arribant després. Els temps de la base i l’obertura es compten des del mateix toc.

En les altres dues sèries de la ronda, l’obertura 3D va oscil·lar entre 2.879 i 2.960 ms a ×1 i entre 5.467 i 7.479 ms a ×4. Amb aquesta dispersió convé repetir les proves en fred i indicar mediana i pitjor cas abans de fixar un pressupost de temps.

### Comparació amb el ZIP mapa3d

Primera parella de mesures amb el protocol anterior, sense separar la vista provisional. La nova càmera obre el pla per mostrar més territori. L’escena visible i la quantitat de textura necessària també canvien.

| Mesura | Base (old) | Ronda de jugabilitat (new) |
|---|---:|---:|
| Obertura 2D | 325 ms | 366 ms |
| Obertura 3D | 4.878 ms | 4.504 ms |
| Zoom 2D / 3D | 49,8 / 56,9 act./s | 57,5 / 51,9 act./s |
| Arrossegament 2D / 3D | 49,5 / 58,8 act./s | 58,4 / 58,8 act./s |
| Triangles 3D al final del repòs | 39.376 | 29.792 |
| Crides de dibuix 3D al final del repòs | 10 | 12 |
| WebP del directori de campanya fins al zoom | 3 | 12 |
| Bytes transferits per aquests WebP | 1.248.886 | 3.243.854 |

La reducció de 374 ms en aquella parella és inferior a la variació entre passades. La càmera nova demana més imatges de detall. El comptador inclou el relleu i exclou la base compartida, el codi i la resta de la pàgina.

### Interpretació dels resultats

En 2D es compten canvis de transformació del grup SVG. En 3D es compten crides de renderització completades al costat de JavaScript. Durant un gest, el 3D redueix la densitat del llenç i pot simplificar el treball de dibuix. L’SVG pot haver de recalcular i pintar capes i textos. Són càrregues diferents. A ×1 el 2D va respondre més sovint durant el zoom i va empatar en arrossegament. A ×4 el 2D va tenir pauses de fins a 150 ms al percentil 95 d’arrossegament. Aquesta diferència és compatible amb un coll d’ampolla al fil principal, però falta un perfilador per atribuir-ne la causa.

El percentil 95 mesura l’interval entre callbacks. En repòs el navegador va oferir prop de 60 callbacks/s, amb zero canvis de transformació en 2D i entre 6,8 i 7,5 dibuixos/s en 3D per animar l’aigua. El recompte no informa dels fotogrames que realment ha presentat el dispositiu, ni de la latència del dit a la pantalla. La memòria correspon al munt de JavaScript al final de la passada, sense forçar cap recollida. Exclou la memòria de textures, la GPU i la resta del procés.

## Realme GT 7 i qualitat de dibuix

A «Ajustes» cal activar **«Alta resolución 3D»**. La preferència queda al dispositiu i desactiva l’estalvi. Si es torna a activar l’estalvi, té prioritat. Els botons i les lletres de la interfície mantenen la mida en píxels CSS.

| Prova en tema fosc | Espai CSS | Llenç intern observat |
|---|---:|---:|
| Ciutat inicial, qualitat habitual | 412 × 564 | 762 × 1.043 |
| Mateixa ciutat, alta resolució | 412 × 564 | 1.264 × 1.730 |
| Ciutat amb reducció adaptativa durant la tria | 412 × 564 | 885 × 1.212 |
| Mapa i fitxa de la legió, alta resolució | 410 × 576 | 1.257 × 1.767 |

La prova `high-log` va emular 412 × 906 píxels CSS amb densitat 1.264/412. La ciutat va passar de 0,79 a 2,19 milions de píxels interns. Els dos píxels CSS de marge expliquen l’amplada útil menor del mapa. La resolució real depèn de l’escala que publiqui el navegador i de la càrrega de l’escena.

- En alta, el límit per llenç és de 3,7 milions de píxels en repòs i densitat màxima 3,75. La ciutat pot reduir-la a 2,15 si detecta lentitud sostinguda.
- En moviment al mapa, el pressupost baixa a 2,1 milions de píxels amb densitat màxima 2,45 o 1,70 si va lent. El mapa pot tornar al 2D després de dues finestres de 24 intervals amb una mitjana superior a 108 ms. Es pot tornar a triar el 3D als ajustos.
- Les fitxes de legió van ocupar un 42,9 % de l’alçada del mapa a 360 × 740, un 39,1 % a 375 × 812 i un 31,8 % a 412 × 906. En les pantalles mostrejades el guió no va detectar desbordament horitzontal ni botons o resums visibles inferiors a 44 px. Queden per comprovar altres combinacions de text, zoom i accessibilitat.

### Incidència de càrrega

La sèrie `last-log` va completar les quatre combinacions petites en clar i fosc. En la següent prova a 412 × 906, la pàgina va mostrar un error d’obertura i el guió va exhaurir els 35 s d’espera. La repetició aïllada `high-log` va obrir el mapa i va seleccionar la legió correctament. El registre original no identifica la causa.

S’ha afegit «Reintentar» a la pantalla d’error i s’ha corregit el senyal de càrrega per a lectors de pantalla si falla el mòdul o es tanca la vista. Una tessel·la de detall fallida conserva la base i admet un segon intent després d’1,5 s si torna a ser visible. Aquestes mesures faciliten la recuperació. La fallada observada encara s’ha de contrastar amb una traça de xarxa.

## Repetició

Des de l’arrel del projecte, amb les dependències del projecte instal·lades i Chrome o Chromium disponibles. Si cal, definir `CHROME` amb la ruta de l’executable.

```sh
npm run build
CPU=1 node scripts/perf-map.mjs
CPU=4 node scripts/perf-map.mjs
```

El guió obre el 2D i després el 3D en pestanyes separades d’un mateix navegador, amb servidor local, la memòria cau desactivada i el treballador de servei omès. Espera 1,4 s abans dels mostrejos de 3,2 s. Les memòries internes del navegador poden afavorir la segona passada. Per a la comprovació tàctil, tèrmica i de bateria, seguir la [prova en mòbils físics](PROVA-MOBIL.md).
