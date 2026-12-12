# Mapa de campanya · Rendiment i proves

La vista 3D es carrega sobre el mapa 2D funcional. El control de referència és el mode 2D del mateix paquet, amb l’SVG i la pintura de la versió publicada. Això permet fer les dues passades amb el mateix navegador i les mateixes dades. No és una compilació independent del commit anterior.

## Resultats abans i després

| Mesura | Abans · 2D | Després · 3D |
|---|---:|---:|
| Càrrega fins al mapa pintat o al primer renderitzat 3D | 992 ms | 2.679 ms |
| En repòs, ritme disponible del navegador | 60 fps | 60 fps |
| En repòs, actualitzacions del mapa | 0/s | 7,5/s |
| Zoom amb la càmera en moviment | 23,6 fps | 55,4 fps |
| Arrossegament | 25,4 fps | 58,4 fps |
| Memòria JS utilitzada per la pàgina al final | 8,4 MiB | 14,3 MiB |
| Triangles del mapa en repòs | 0 · SVG | 39.376 |
| Triangles al final del zoom | 0 · SVG | 31.428 |
| Triangles al final de l’arrossegament | 0 · SVG | 31.740 |
| Crides de dibuix WebGL del mapa en repòs | 0 | 10 |

**Lectura.** En aquesta passada, el 3D supera els 30 fps en els dos moviments. Tarda 1,69 s més a estar a punt i fa servir 5,9 MiB addicionals de memòria JavaScript en la mostra. El 2D es pot utilitzar mentre s'inicialitza el 3D. Quan la càmera està quieta, l’aigua s’actualitza a baixa freqüència per estalviar energia. Els 60 fps del navegador en repòs indiquen la disponibilitat de `requestAnimationFrame`.

**Mètode.** Una passada del paquet de producció amb Chromium 141 i SwiftShader a Linux, finestra mòbil de 375 × 812, DPR emulat 3 i alentiment de CPU ×4. Partida inicial al voltant de Roma. Servidor local de Vite, memòria cau desactivada i treballador de servei omès. Després d’obrir el mapa es mesura el temps fins a aparèixer la pintura del 2D o la primera crida de renderitzat completada del 3D. Es deixen 1,4 s d’estabilització. Cada mostra dura 3,2 s. El guió genera roda amb zoom oscil·lant i arrossegament amb esdeveniments de punter. Compta els canvis de transformació del SVG i els fotogrames de Three.js. Les xifres indiquen treball enviat pel navegador, sense cronòmetre de GPU ni mesura de latència tàctil.

El DPR del dispositiu s’emula a 3. La resolució interna del 3D s’adapta, amb un màxim d’1,63 en repòs, 1,04 en moviment i 0,78 si es detecta lentitud. Els textos tenen un límit de 2. La memòria prové de `JSHeapUsedSize` al final, sense forçar recollida de brossa. No inclou tota la memòria de textures, la GPU ni el procés del navegador. La mètrica de triangles és l’última lectura de `renderer.info.render` del mapa. El zero del 2D indica que el mapa SVG no té malla pròpia.

**Trànsit.** Durant la càrrega i el zoom, el registre de recursos va comptar quatre WebP de campanya, inclòs el relleu, amb 1.463.364 bytes transferits. La base comuna queda fora d’aquest comptador. La carpeta completa del mapa pesa 6.178.575 bytes, dels quals 6.178.394 corresponen a 26 WebP. Es distribueixen la base, el relleu i les 24 tessel·les. Amb la vista general es conserva la pintura base.

## Repetir les proves

Des de l’arrel del projecte, amb Node 22.12+ o 24 i Chrome o Chromium instal·lat. Si no es detecta l’executable, cal definir la variable d’entorn `CHROME` amb la seva ruta.

```sh
npm ci
npx tsc --noEmit
npx eslint src
npx vitest run
npm run build
node scripts/perf-map.mjs
node scripts/check-campaign.mjs /tmp/roma-captures
node scripts/audit-art.mjs
```

Per regenerar les textures després d’editar el relleu o la pintura, executar `node scripts/build-campaign.mjs`, després `node scripts/audit-art.mjs --write` i tornar a compilar. El generador substitueix els recursos de `public/art/map/campaign/`. Per jugar ja hi ha tots els fitxers.

## Captures

Cada enllaç obre el diàleg del mapa capturat dins de la pantalla emulada, a DPR 1,5. El guió comprova els WebP d’alçada als Alps, al Mediterrani i a Roma, el context WebGL, el límit del 52 % i el desbordament horitzontal del diàleg. Les 24 imatges inclouen les cinc dates i una segona vista del 44 aC amb la fitxa de ruta oberta. Són proves de presentació amb dades controlades. S’hi han afegit tropes i situacions per fer visibles les capes. Les dates no acrediten la precisió històrica de les posicions.


| Escena | 375 × 812 clar | 375 × 812 fosc | 360 × 740 clar | 360 × 740 fosc |
|---|---|---|---|---|
| 753 aC · Roma i la guarnició inicial | [Veure](mapa-3d/375-light--753.jpg) | [Veure](mapa-3d/375-dark--753.jpg) | [Veure](mapa-3d/360-light--753.jpg) | [Veure](mapa-3d/360-dark--753.jpg) |
| 264 aC · Sicília i la flota | [Veure](mapa-3d/375-light--264.jpg) | [Veure](mapa-3d/375-dark--264.jpg) | [Veure](mapa-3d/360-light--264.jpg) | [Veure](mapa-3d/360-dark--264.jpg) |
| 44 aC · La marxa de la legió | [Veure](mapa-3d/375-light--44.jpg) | [Veure](mapa-3d/375-dark--44.jpg) | [Veure](mapa-3d/360-light--44.jpg) | [Veure](mapa-3d/360-dark--44.jpg) |
| 44 aC · Etapes i subministraments | [Veure](mapa-3d/375-light--44-ruta.jpg) | [Veure](mapa-3d/375-dark--44-ruta.jpg) | [Veure](mapa-3d/360-light--44-ruta.jpg) | [Veure](mapa-3d/360-dark--44-ruta.jpg) |
| 117 dC · Rutes comercials | [Veure](mapa-3d/375-light-117.jpg) | [Veure](mapa-3d/375-dark-117.jpg) | [Veure](mapa-3d/360-light-117.jpg) | [Veure](mapa-3d/360-dark-117.jpg) |
| 400 dC · El relleu dels Alps | [Veure](mapa-3d/375-light-400.jpg) | [Veure](mapa-3d/375-dark-400.jpg) | [Veure](mapa-3d/360-light-400.jpg) | [Veure](mapa-3d/360-dark-400.jpg) |
