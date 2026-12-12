# Mapa d'alta resolució: diagnosi, pipeline i encàrrec al Gemini

Creat l'11/12/2026. Queixa del Sergi des del mòbil: «El mapa té una resolució molt, molt baixa. Es veu borrós.»

## 1. Diagnosi de la versió base, abans dels canvis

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
El topall anterior ignorava la densitat del dispositiu. Ara maxZoom escala amb la resolució local i el DPR.

## 2. Flux vigent després del polit

La quadrícula global anterior continua sent opcional. Si ja hi ha tessel·les, conserva el manifest i genera els detalls després de generar la quadrícula. Sense tessel·les, el manifest indica `baseOnly: true` i la pintura base és world.webp.

1. Executa `node scripts/map-stitch.mjs --refs`. Les caixes de scripts/map-sheets.json fan 384 × 288. El primer retall inclou Roma. Els encàrrecs complets són a ARTE-PENDIENTE.md. L’objectiu és cobrir la zona jugable i mantenir la resta de la pintura original.
2. Desa les respostes de 1152 × 864 a public/art/map/world-hi-sheets amb l’identificador corresponent. No es considera vàlida una imatge ampliada artificialment.
3. Executa `node scripts/map-stitch.mjs --insets`. Recalcula la llista a partir de totes les làmines disponibles. Conserva la quadrícula si n’hi havia. El script valida les dimensions, ajusta el color i fon 24 píxels de la base al marge. La variant antiga de composició global queda disponible amb --width o --tiles.
4. Cada entrada d’insets conté file, box en píxels de world.webp, w, h i minScale en píxels CSS per unitat. Els detalls es demanen només a la zona visible i a prou zoom. El centre de la vista, la densitat del dispositiu i els recursos carregats determinen el límit de zoom. Si falta una làmina, queda la base. Els traços hidrogràfics duplicats s’oculten en mode pintat i es conserven en mode vectorial.
5. Cada detall proporciona 6,144 píxels per unitat. A escala 3,35 i DPR 3 la relació és 0,61, tres vegades la base però encara inferior a 1. Comprova data-art-ratio i la xarxa en obrir i moure el mapa. No hi ha cap detall real instal·lat en aquest lliurament.
