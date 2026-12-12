# Roma Aeterna · Auditoria gràfica

12 de desembre de 2026 · Lliurament acumulatiu a partir de `roma-aeterna-b1b0939-polit.zip`

## Què es pot provar ara

1. Obre **Mapa → Capas → Relieve vectorial**. Apropa’t a Roma i torna a la pintura. El mapa conserva el punt central sempre que els límits del terreny ho permeten. La tria queda al navegador.
2. Entra a **Construir**. Toca la lupa d’una miniatura, prem **Ampliar al doble** i desplaça la làmina. Tanca-la per tornar a la fitxa. En un ordinador, també pots fer servir Esc.
3. Obre **Diplomacia**, **Comercio** i **Héroes**. Les capçaleres aprofiten la Cúria, el mercat i l’estàtua. Compara les miniatures amb les fitxes completes.
4. Consulta un combat terrestre. La fitxa rival distingeix la formació i la facció. Les escenes navals prescindeixen de les capes de xoc terrestre.
5. Fes una foto de Roma. L’augment de resolució només s’aplica a la captura. Activa l’estalvi de bateria per conservar la mida bàsica.

## Inventari i criteri artístic

Els 111 actius gràfics distribuïts a `public/` sumen 2.918.769 bytes. Hi ha 105 WebP, cinc PNG i un SVG. Cap parella de fitxers té la mateixa empremta SHA-256. El [registre complet](docs/INVENTARI-GRAFIC.csv) indica mida, dimensions i empremta. Per a l’SVG es mesura el viewBox. La detecció de duplicats és binària i no mesura la similitud visual.

| Grup | Fitxers | Revisió aplicada |
| --- | ---: | --- |
| Edificis | 19 | Registre dels originals de l’arrel, focus, miniatures, placa separada, textura SVG i visor |
| Batalla | 12 | Vuit paisatges i quatre capes de xoc. Contrast, degradat, escenes navals i recuperació del terreny si falla una capa |
| Esdeveniments | 1 | Pintura fundacional, visor i acabat de les escenes vectorials |
| Faccions i herois | 31 + 9 | Posició dels rostres, marcs, ampliació de fitxes i identificació de facció |
| Icones pintades | 9 | Espai reservat, contrast, llegibilitat en tema fosc i símbols vectorials alternatius |
| Mapa | 1 | Pintura original de 2.048 × 1.438, relleu vectorial, etiquetes i zoom |
| Resultats i tàctiques | 4 + 10 | Llegibilitat de les llegendes, textura de reserva i dimensions conegudes |
| Unitats | 9 | Enquadrament de les panoràmiques i profunditat de les formacions enemigues |
| Instal·lació | 6 | Integritat, dimensions i descodificació dels cinc PNG i el símbol SVG |

S’han conservat les pintures i les icones d’instal·lació originals. Les millores es fan als dibuixos vectorials, l’enquadrament, les escenes 3D i la manera de presentar i recuperar el material. La llista d’encàrrecs de pintura, incloses les 19 làmines opcionals del mapa a triple resolució, és a [Art pendent](ARTE-PENDIENTE.md). El visor amplia els originals amb la definició que tenen.

## Canvis tècnics per àmbit

| Àmbit | Fitxers principals | Decisió |
| --- | --- | --- |
| Mapa | `src/ui/map-view.ts`, `map.css`, `trade-art.ts` | L’atles reutilitza la geografia existent, amb tons de profunditat i relleu. Els rètols es mesuren en grup. Quan falta la pintura comercial es demana la geometria de la costa. |
| Fitxes i visor | `src/main.ts`, `src/ui/art/viewer.ts`, `gallery.css`, `painted.css`, `src/ui/building-art.ts`, `heroes-panel.ts`, `diplo-art.ts` | Diàleg independent amb retorn a la fitxa. Les imatges que ja formen part d’un botó mantenen la seva acció. Els SVG ampliats s’aïllen per evitar conflictes de gradients i màscares. |
| Batalles i èpoques | `src/ui/battle-panel.ts`, `src/ui/art/units.ts`, `eras.ts`, `ornaments.ts` | Formacions en diversos plans, vinyetes i textura lleugera. Els retrats identifiquen la facció quan manca una pintura específica. |
| Icones i errors | `src/ui/icons.ts`, `src/ui/art/painted.ts`, `dimensions.ts`, `recovery.ts`, `docs/ICONES.md` | Registre generat, mides intrínseques i càrrega diferida quan convé. Cada recurs fallit deixa de demanar-se durant els repintats. Després de recuperar la connexió es pot tornar a provar en obrir de nou la pantalla. |
| Escena | `src/scene/models/materials.ts`, `water.ts`, `atmosphere.ts`, `clash.ts` | Relleu de teules, transicions de llum més suaus, reflexos i escuma amb vores suavitzades, menys càlcul de gra per píxel, contrallum al diorama. |
| Resolució | `src/scene/city-view.ts`, `photo.ts`, `resolution.ts` | Si s’acumulen intervals lents, la ciutat baixa fins a una escala màxima d’1,28. Recupera la resolució quan el ritme es manté estable. La foto pot arribar a 3×, amb un límit de quatre megapíxels i de 4.096 píxels de costat per a l’ampliació. Es respecta el límit del dispositiu i no es redueix una superfície que ja sigui superior. |

Es mantenen el castellà del joc, els desats v5, les regles de campanya, les dependències i la configuració de GitHub Pages. No s’ha publicat el projecte.

## Proves i límits

- `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` i `npm run build` correctes. Han passat 748 proves en 66 fitxers. Cobertura nova a `src/ui/art/coverage.test.ts`, `src/scene/photo.test.ts` i `src/scene/resolution.test.ts`.
- `node scripts/audit-art.mjs` verifica el CSV i les dimensions. `node scripts/check-pictures.mjs` obre Chromium sobre la compilació local, descodifica els 111 fitxers i prova el visor i el mapa amb les pintures disponibles i bloquejades. L’ampliació ha funcionat en tots dos casos. També s’ha verificat la persistència de la vista després de recarregar.
- `scripts/visual-check.mjs` ha registrat 34 pantalles en dues mides, 360 × 740 i 375 × 812, amb els temes clar i fosc. Les 136 combinacions han superat les comprovacions automàtiques. S’han revisat visualment captures representatives. Les proves de campanya avançada fan servir partides locals de prova.
- `scripts/render-check.mjs` ha comprovat 20 escenes de ciutat i un diorama. Amb una finestra de 400 × 480 i densitat 1,6, la foto fa 1.200 × 1.440 i el llenç torna a 640 × 768. En estalvi, foto i llenç fan 400 × 480.
- S’ha simulat la fallada de les il·lustracions amb l’aplicació carregada. L’inici completament sense xarxa, Safari, les GPU de mòbils físics i la publicació a producció queden fora de les comprovacions.

## Rendiment observat

Mostres de laboratori de `scripts/perf-check.mjs` amb Chromium, renderització per programari, CPU alentida 4×, DPR 3, 3G ràpida simulada i memòria cau buida. Es compara una execució de Polit amb una d’aquesta revisió.

| Mesura | Polit | Revisió visual |
| --- | ---: | ---: |
| Primer dibuix | 1.208 ms | 1.120 ms |
| Interfície jugable | 2.478 ms | 2.307 ms |
| Escena preparada | 5.827 ms | 5.350 ms |
| JavaScript transferit | 511 kB | 513 kB |
| Imatges inicials | 43 kB | 43 kB |
| Ciutat en repòs amb ambient | 8,0 fotogrames/s | 11,3 fotogrames/s |
| Ciutat amb càmera en moviment | 7,7 fotogrames/s | 7,7 fotogrames/s |
| Estalvi en repòs | 0 fotogrames/s | 0 fotogrames/s |
| Estalvi amb moviment | 16,0 fotogrames/s | 16,7 fotogrames/s |
| Zoom del mapa | 7,6 fotogrames/s | 14,0 fotogrames/s |
| Memòria JS al mapa | 7,9 MiB | 13,0 MiB |

La mostra confirma el canvi automàtic d’escala d’1,85 a 1,28. La càmera en moviment continua sent el punt feble del renderitzador de programari. La memòria del mapa ha estat superior en aquesta lectura. El moment de la recollida de memòria i la càrrega de l’equip poden variar els resultats. Caldria mesurar sessions llargues en dispositius reals per quantificar el guany i descartar creixements sostinguts.
