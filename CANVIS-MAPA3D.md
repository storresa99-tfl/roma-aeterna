# Roma Aeterna · Mapa de campanya en 3D

Projecte complet basat en el ZIP del commit `4e8c22d`. La vista nova s’obre des de «Mapa». A «Ajustes → Mapa de campaña» es pot tornar al 2D. La llengua del joc continua sent el castellà.

## Canvis per bloc

| Bloc | Què s’ha fet | Fitxers principals | Verificació i límits |
|---|---|---|---|
| 1. Terreny | Malla real amb quatre nivells de detall, valls fluvials, deu serralades, costa, mar amb escuma, gra i pintura d’alta resolució. | `src/campaign/relief.ts`, `terrain.ts`, `scripts/build-campaign.mjs`, `scripts/campaign-paint.mjs`, `public/art/map/campaign/` | Proves de cotes, Tíber i descodificació del WebP. Geografia aproximada [VALIDAR]. El detall de color és un mosaic 6 × 4 de 6.000 × 4.212 píxels en conjunt. |
| 2. Càmera | Angle de 46° a 60°, inèrcia, zoom, gir, brúixola, vista general, centrat de Roma, exèrcit i selecció. Teclat i gestos tàctils. | `src/campaign/camera.ts`, `view.ts`, `src/ui/map-view.ts` | Raig en quatre orientacions, ancoratge del gest, límits i prova amb dos punts de contacte al navegador. |
| 3. Regions | Vores i vel projectats a la malla, selecció il·luminada, boira i capes de política, exèrcit, comerç, diplomàcia, romanització i malestar. Vista alternativa de relleu. | `src/campaign/terrain.ts`, `src/ui/map-view.ts` | Canvis de capa, selecció després de girar i accés a la fitxa. Es mantenen els polígons, el coneixement i el desbloqueig per època. |
| 4. Peces | Sis famílies de ciutats, pobles, arbres, soldats, generals, banderes, campaments, naus i agrupacions. Recompte propi i estimació enemiga. | `src/campaign/pieces.ts`, `board.ts`, `orders.ts`, `src/systems/world.ts` | Geometria finita, límit de 52 triangles per arbre i 300 per altra peça, agrupació i recompte dels 60 membres de la milícia inicial. |
| 5. Marxes i accions | Rutes amb fletxes, anys, arribada, avisos de risc i abastiment. Connexions terrestres i navals, comerç, via Àpia, pactes, setges, amenaces i batalles recents. | `src/campaign/orders.ts`, `board.ts`, `src/systems/world.ts`, `src/ui/map-view.ts` | Etapes comprovades contra el motor. Proves de desviament marítim, objectiu de setge i notícies. Ordre de marxa en un desat v5 i entrada a la pantalla de batalla des del Laci. |
| 6. Rètols | Noms de regions, assentaments, passos, serralades, rius i mars orientats cap al lector. Prioritats i comprovació d’espai contra altres rètols i controls. | `src/campaign/board.ts`, `src/ui/map-view.ts` | Revisió en mòbil clar i fosc. En zones denses cal acostar la càmera per veure els rètols secundaris. |
| 7. Interfície | Fitxes, ordres i llegenda compartides amb el mapa anterior. Controls de 44 px o més i compensació de l’alçada de la fitxa. | `src/ui/map.css`, `map-view.ts`, `src/campaign/view.ts` | Límit del 52 % i amplada del diàleg comprovats a les 24 captures. El contingut llarg té desplaçament interior. |
| 8. Rendiment i reserva | Càrrega diferida, tessel·les visibles, geometries instanciades, resolució adaptable, mode estalvi, detecció de lentitud, reserva per pèrdua de WebGL i selector persistent. | `src/main.ts`, `src/ui/settings.ts`, `map-mode.ts`, `src/campaign/view.ts`, `scripts/perf-map.mjs` | 2D manual, estalvi, fallada d’inicialització i pèrdua de context forçats al navegador. El llindar de lentitud s’ha provat amb intervals simulats. |
| 9. Proves | 18 proves noves, guions de captura i mesura, taula comparativa i 24 captures de cinc dates. | `src/campaign/campaign.test.ts`, `scripts/check-campaign.mjs`, `docs/MAPA-3D.md`, `docs/mapa-3d/` | 375 × 812 i 360 × 740 en clar i fosc. 753 aC, 264 aC, 44 aC, 117 dC i 400 dC, amb una vista addicional de la ruta el 44 aC. |

També s’han actualitzat `README.md`, `ARTE-PENDIENTE.md` i `docs/INVENTARI-GRAFIC.csv`. Els WebP i el manifest estan inclosos. No cal encarregar pintura nova ni executar cap generador per jugar.

## Resultats de les comprovacions

| Ordre | Resultat |
|---|---|
| `npx tsc --noEmit` | Correcte |
| `npx eslint src` | Correcte |
| `npx vitest run` | 766 proves superades en 67 fitxers |
| `npm run build` | Correcte, Vite 7.3.8 |
| `node scripts/audit-art.mjs` | 136 imatges verificades, cap duplicat exacte |
| `node scripts/check-campaign.mjs` | 24 captures completades en Chromium amb WebGL 2 |

En la comprovació de producció vaig obrir dos desats de prova v5. Al primer vaig localitzar la força de Ròmul i vaig corregir l’avís de setge duplicat entre Roma i Veïs. Al segon, de l’any 475 dC, vaig ordenar el moviment de la guarnició del Laci a Roma. El mapa va mostrar l’arribada prevista el 476 dC. També vaig comprovar la selecció tàctil amb el mapa girat, els controls, la llegenda, la guarnició inicial i l’accés a la batalla. Les proves de navegador s’han fet en perfils locals de prova.

## Rendiment

En la passada final amb CPU ×4, DPR 3 i 375 × 812, el 3D ha donat **55,4 fps amb zoom** i **58,4 fps arrossegant**, davant de 23,6 i 25,4 en el mode 2D. El primer renderitzat 3D ha trigat 2.679 ms i la pintura 2D, 992 ms. Memòria JS al final de la prova, 14,3 MiB i 8,4 MiB respectivament. En repòs el 3D ha actualitzat l’aigua 7,5 vegades per segon. El conjunt del mapa ocupa 6,18 MB.

[Taula completa, mètode i captures](docs/MAPA-3D.md) · [Decisions i criteris gràfics](DECISIONES-MAPA3D.md)

## Límits de la verificació

- S’ha mesurat Chromium 141 amb SwiftShader sobre Linux. Queden per confirmar els fps, la memòria de GPU, l’autonomia i els gestos en un Android físic de gamma mitjana i a Safari d’iOS. La xarxa local tampoc reprodueix la latència de GitHub Pages. Google Fonts no ha respost en l’entorn de prova i el navegador ha usat tipografies de reserva.
- Els escenaris de les captures són simulacions visuals. No s’ha jugat manualment tota la cronologia ni s’han provat totes les combinacions de flotes, transport, pactes, exploració, setges i ordres. Alguns trajectes marítims llargs continuen sent esquemàtics. Una notícia que no segueixi el format de la crònica pot quedar sense marcador.
- La instal·lació neta amb `npm ci --offline` no s’ha pogut completar perquè faltava `yocto-queue` a la memòria cau. S’han fet les comprovacions amb Node 24 i els paquets locals d’una instal·lació amb un `package-lock.json` idèntic, verificat byte a byte. `npm ls --depth=0` ha validat les dependències directes.
- No s’ha publicat ni s’han modificat `.github/`, la base `/roma-aeterna/`, les dependències o la versió dels desats.
