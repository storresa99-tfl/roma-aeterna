# Mapa d'alta resolució: diagnosi, pipeline i encàrrec al Gemini

Creat l'11/12/2026. Queixa del Sergi des del mòbil: «El mapa té una resolució molt, molt baixa. Es veu borrós.»

## 1. Diagnosi (mesurada)

`public/art/map/world.webp` fa 2048×1438 px (303 KB, molt comprimit: es veuen blocs i esglaons a les bandes d'aigua) i cobreix tot el mapa de 1000×702 unitats, és a dir **2,048 px de pintura per unitat**.
La vista fa servir `s` píxels CSS per unitat; en un mòbil de 375 px i DPR 3 hi ha `3·s` píxels de pantalla per unitat.

| Cas (375×812, DPR 3) | s (px CSS/unitat) | px de pintura per px de pantalla | Cada px de pintura ocupa |
| --- | --- | --- | --- |
| Tot el mapa (zoom mínim) | 1,157 | 0,59 | 1,7 px de pantalla |
| **Zoom inicial (Roma i veïnes)** | 3,35 | **0,204** | **4,9 px** |
| Zoom màxim amb `world.webp` | 4,096 | 0,167 | 6,0 px |
| Zoom inicial amb 4096 px | 3,35 | 0,408 | 2,4 px |
| Zoom màxim amb 4096 px | 8,19 | 0,167 | 6,0 px |

Per veure's nítida, la pintura hauria de tenir ≥1 px per px de pantalla: al zoom inicial d'un mòbil 3× són 10 px/unitat (≈10 240 px d'ample per al mapa sencer). Cap sortida del Gemini (≈2 K) hi arriba d'una sola vegada: cal compondre làmines regionals.
El topall de zoom (`maxZoom`, `2·px/1000`) no té en compte el DPR; no s'ha baixat perquè al zoom inicial (3,35) ja se supera el que suportaria la imatge de 2048 px i el mapa seria inservible.

## 2. Què fa el codi ara

- **Vector nítid sobre la pintura** (`src/ui/map.css`, `.map-painted`): costes, llacs i rius (de `src/data/geo.ts`, Natural Earth) es dibuixen amb traç fi en píxels de pantalla (`stroke-width: calc(var(--inv) * 1,1px)`), a qualsevol zoom. Les fronteres de regió ja eren vectorials. S'ha provat de mostrar també muntanyes i arbres vectorials i es va descartar: brut i competeix amb la pintura.
- **Cost de rendiment:** repintar-los a cada fotograma triplica el cost del mapa (≈+70 ms/fotograma amb CPU 4× per la costa, ≈+40 ms per llacs i rius). Per això, mentre es mou la vista (arrossegar, zoom, inèrcia, animacions) i 160 ms després, tenen `visibility: hidden` (`.map-gesture`); en repòs es veuen. Mesurat: fotogrames pan/zoom igual que abans.
- **Teselles** (`src/ui/map-tiles.ts` + `map-view.ts`): si existeix `public/art/map/world-hi/manifest.json`, el mapa crea una `<image>` per tessel·la i només descarrega les visibles quan la base es queda curta (`wantsTiles`); entren amb fosa; el topall de zoom passa a `2·w/1000` (8,19 amb 4096 px). Sense manifest segueix amb `world.webp` (és el comportament actual). `container.dataset.artRatio` mostra els px de pintura per px de pantalla (per a QA).
- **Bug arreglat a `scripts/map-tiles.mjs`:** `sips` tracta un desplaçament 0 com «centrat», i les tessel·les de la primera fila/columna (t0-0 i veïnes) sortien del centre del mapa. Ara s'omple 1 px per cada costat i tots els desplaçaments van +1. Comprovat: t0-0 = cantonada NO (Irlanda), t3-3 = cantonada SE (mar Roig).

## 3. Pipeline (de làmines a tessel·les)

```
làmines del Gemini (~2048 px, 4:3)  →  node scripts/map-stitch.mjs  →  public/art/map/world-hi-src.png (4096×2876)
                                    →  node scripts/map-tiles.mjs public/art/map/world-hi-src.png --cols 4 --rows 4
                                    →  public/art/map/world-hi/{manifest.json, t0-0.webp … t3-3.webp}
```

1. `node scripts/map-stitch.mjs --refs` escriu a `public/art/map/world-hi-sheets/refs/<id>-ref.png` les plantilles (retall de `world.webp` a 2048×1536) que s'adjunten al Gemini.
2. Les làmines del Gemini es desen com `public/art/map/world-hi-sheets/<id>.png` (o `.webp`/`.jpg`). Poden tenir qualsevol mida: es reescalen a la caixa.
3. `node scripts/map-stitch.mjs [--width 4096] [--feather 64] [--no-match] [--tiles]` compon en un canvas de Chrome sense finestra (cap dependència nova): base `world.webp` ampliada, i a sobre cada làmina al seu `box`, amb vora difuminada de 64 px (de `world.webp`) pels costats que toquen una altra làmina i amb ajust de brillantor per canal respecte de `world.webp` (guany 0,85–1,18). Les làmines que falten es queden amb `world.webp` ampliada: es pot lliurar per parts, la d'Itàlia primer. Escriu `world-hi-src.png.json` amb el guany aplicat.
4. `map-tiles.mjs` talla en 4×4 (1024×719). Requereix `cwebp` (`brew install webp`; ja instal·lat al Mac). **Pes:** qualitat 80–85; estimació 4–8 MB en total [VALIDAR amb l'art real]; només es descarreguen les visibles.
5. Prova feta amb una imatge sintètica (`world.webp` ampliada ×2, tallada en làmines, recomposta): diferència mitjana 0,7/255 respecte de l'original, cap píxel amb diferència >60; al navegador al zoom inicial carreguen 2 de 16 tessel·les i queden alineades. No s'ha desat cap art fals al repositori.

`world-hi-src.*`, `world-hi-sheets/` i `world-hi/` són fitxers pesats: segons les normes del repositori, van al Drive «Claude · Fitxers» (la còpia que va al joc és la de `public/art/map/world-hi/`).

## 4. Pla de làmines (coordenades en píxels de `world.webp`, 2048×1438)

Quadrícula 3×3 de **768×576 px** (4:3) amb solapament de 128 px en horitzontal i ~145 px en vertical. Cada làmina de 2048×1536 dóna 2,67 px de pintura per px de `world.webp` (5,46 px/unitat; mapa sencer = 5461 px; es composa a 4096 per defecte i es pot pujar amb `--width 5461`). Fitxer `scripts/map-sheets.json`.

| Prioritat | id | Caixa [x0, y0, x1, y1] | Què cobreix |
| --- | --- | --- | --- |
| 1 | `italia-adriatico-egeo` | 640, 431, 1408, 1007 | Itàlia, Sicília, Sardenya, Còrsega, Adriàtic, Balcans, Grècia, Egeu, Cartago. Roma és a (811, 732) |
| 2 | `iberia-mediterraneo-oeste` | 0, 431, 768, 1007 | Hispània, Balears, Mauritània, mar d'Alboran |
| 3 | `anatolia-levante` | 1280, 431, 2048, 1007 | Àsia Menor, Síria, Mesopotàmia, Armènia, Xipre |
| 4 | `galia-britania` | 0, 0, 768, 576 | Galia, Britània, Irlanda, Rin |
| 5 | `germania-danubio` | 640, 0, 1408, 576 | Germània, Alps, Danubi, Dàcia |
| 6 | `africa-central-cirenaica` | 640, 862, 1408, 1438 | Líbia, Cirenaica, Sàhara central, delta del Nil (oest) |
| 7 | `ponto-caucaso` | 1280, 0, 2048, 576 | Mar Negre nord, Crimea, Caucas, Caspi |
| 8 | `africa-oeste` | 0, 862, 768, 1438 | Atles, Sàhara occidental |
| 9 | `egipto-arabia` | 1280, 862, 2048, 1438 | Egipte, Mar Roig, Aràbia |

Les cinc primeres cobreixen les regions on es juga fins a Aug; les altres són desert i mar i es poden deixar amb la base.

**Fase 2 (opcional, no implementada):** per arribar a ≥1 px de pintura per px de pantalla al zoom inicial d'un mòbil 3× (10 px/unitat) caldria una làmina de detall de ~384×288 px de `world.webp` centrada a Roma/Laci i Campània (10,9 px/unitat), tractada com a «inset» amb el seu propi manifest. El codi actual només té una quadrícula; afegir-hi insets és feina de codi petita, però no s'ha fet perquè no hi ha l'art.

## 5. Encàrrec exacte al Gemini (una conversa nova per làmina; cada enviament necessita «ENVIA-HO»)

Adjunta: (a) la plantilla `<id>-ref.png` de la làmina; (b) la imatge de referència d'estil que ja es fa servir per al mapa (`world.webp` sencera). Demana sortida **horitzontal 4:3, la mida més gran possible (2048×1536)**.

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Te adjunto dos imágenes. La primera es una plantilla rígida: un recorte de un mapa del Mediterráneo pintado (región: **{REGIÓN}**). La segunda es el mapa completo, solo como referencia de estilo y paleta. Repinta la plantilla en alta resolución (formato horizontal 4:3, 2048 × 1536 px, el máximo que puedas), conservando exactamente encuadre, proyección, escala, contornos de costa, posición de islas, ríos, lagos, montañas y desiertos: cada trazo de la plantilla debe caer en el mismo sitio. Añade detalle pictórico local (relieve, pinceladas, vegetación, oleaje y bandas de aguas someras) sin desplazar ni inventar elementos geográficos. No pintes nombres, ciudades, fronteras, cuadrícula, rosa de los vientos, marco, margen ni sombras de borde: la pintura debe llegar hasta los cuatro bordes porque se funde con las láminas vecinas. Mantén los colores y el tono de la plantilla en los bordes (franja de unos 130 píxeles a cada lado) para que las uniones no se noten. Entrega una sola imagen, sin texto.

Sustituye `{REGIÓN}` y repite con cada fila de la tabla anterior:

| id | `{REGIÓN}` |
| --- | --- |
| `italia-adriatico-egeo` | Italia, Sicilia, Cerdeña, Córcega, el Adriático, los Balcanes, Grecia y el Egeo |
| `iberia-mediterraneo-oeste` | Hispania, las Baleares, Mauritania y el Mediterráneo occidental |
| `anatolia-levante` | Asia Menor, Siria, Mesopotamia, Armenia y Chipre |
| `galia-britania` | la Galia, Britania, Irlanda y el Rin |
| `germania-danubio` | Germania, los Alpes, el Danubio y Dacia |
| `africa-central-cirenaica` | Libia, Cirenaica, el Sáhara central y el oeste del delta del Nilo |
| `ponto-caucaso` | el norte del Mar Negro, Crimea, el Cáucaso y el Caspio |
| `africa-oeste` | el Atlas y el Sáhara occidental |
| `egipto-arabia` | Egipto, el Mar Rojo y Arabia |

Revisió de cada làmina abans de desar-la: (1) superposar-la sobre la plantilla al 50 % de transparència: les costes han de coincidir (tolerància ≈4 px de 2048); (2) cap text, marc ni vora; (3) el to dels marges coincideix amb el de la plantilla. Si una costa es desplaça, es torna a demanar: el vector (costes, rius, llacs) del joc es dibuixa a la posició exacta i es notaria el doble traç.

## 6. Comprovació final (quan hi hagi art)

`node scripts/map-stitch.mjs --tiles` → `npm run build` → obrir el mapa al mòbil o amb `scripts/visual-check.mjs --only mapa`; mirar `data-art-ratio` al `.map` (ha de pujar de 0,20 a 0,41 al zoom inicial) i que la xarxa només demani les tessel·les visibles. Si les costes pintades no coincideixen amb el vector, abaixar `opacity` de `.map-coast` o treure el vector de costa a `map.css`.
