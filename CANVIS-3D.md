# Roma Aeterna · Revisió dels renders 3D

Aquesta entrega acumula el contingut del ZIP `roma-aeterna-b1b0939-imperi.zip`. Es pot compilar directament. No cal aplicar una segona entrega al damunt. Les decisions visuals i els límits de la revisió es descriuen a [DECISIONES-3D.md](DECISIONES-3D.md).

## Canvis visibles

| Àmbit | Què canvia | Fitxers dins de src/scene |
|---|---|---|
| Ciutat | Contorn més fi segons el zoom, enquadrament de façanes, moll i monuments. Les bases dels edificis segueixen el relleu. | city-view.ts |
| Arquitectura | Materials diferenciats, acanalats de teula, palla i juntes de pedra. Frontó amb disc daurat i cornisa, basíliques amb motllures. Finestres il·luminades i ombra de contacte gradual. | models/materials.ts, models/kit.ts, models/props.ts, models/civic.ts |
| Terreny i camins | Colors interpolats sobre la malla indexada, taques de vegetació, roderes, lloses alternades, vores desgastades i paviment amb sanefa. | terrain.ts, city-view.ts |
| Barris | Pins pinyers, oliveres, xiprers, flors i petits grups de cases decoratives. Llums als accessos de nit. | gardens.ts, city-view.ts |
| Tíber i port | Més contrast entre profunditats, escuma de ribera, reflexos curts i moviment diferenciat quan plou. A la nit el riu segueix la llum de la resta del paisatge. | water.ts, terrain.ts, city-view.ts |
| Llum i clima | Ombres més definides, menys vel sèpia, reflex en superfícies molles, acumulació de neu i variació de la velocitat de precipitació. | atmosphere.ts, precipitation.ts, models/materials.ts |
| Batalla 3D | Formacions visibles, colors de bàndol, estendards ondulants, moviment dels braços i les cames, ombres sota els peus i retirada. Es conserven les alternatives pintades. | clash.ts |
| Control de qualitat | Proves de geometria, col·locació, llum i reutilització de les ombres. Script per reproduir les captures des del navegador. | finishes.test.ts, més scripts/render-check.mjs i README.md a l’arrel |

S’ha corregit un doble recompte dels polígons construïts amb el mateix material que altres peces. El recompte del model abans i després del muntatge coincideix amb el de la malla resultant. Es mantenen els límits de triangles anteriors.

## Comprovacions

- `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` i `npm run build` correctes. Han passat les 734 proves de 62 fitxers, incloses sis proves noves.
- El banc de proves de WebGL crea 21 vistes a 400 × 480 píxels CSS amb densitat 1,6, amb un enquadrament de 400 × 185 per a la batalla. Inclou el Palatí inicial, el Palatí imperial, nit, pluja, neu, estalvi de bateria, set barris més, el pont, sis dates addicionals i el combat. Les dates cobreixen les set èpoques.
- La fundació es crea amb el motor del joc. Les vistes avançades fan servir tots els barris oberts i els edificis al nivell 19 per facilitar la inspecció. Són escenaris sintètics. El moviment ambiental queda desactivat a les vistes fixes i s’activa per comprovar la precipitació.
- A la versió de producció, la prova visual recorre ciutat, construcció, ajustos, batalla, notícies, resultat, govern i final en 375 × 812 i 360 × 740 píxels CSS. Les 16 comprovacions automàtiques han passat. La comprovació de la pantalla de batalla és independent de la prova aïllada del diorama.

## Cost mesurat

Una passada de `scripts/perf-check.mjs` per versió, amb Chromium i SwiftShader, vista 375 × 812, CPU 1×, densitat 1 i xarxa 3G ràpida simulada amb la memòria cau buida. Són mostres puntuals i varien amb la càrrega de l’equip.

| Indicador | Imperi | Revisió 3D |
|---|---:|---:|
| JavaScript transferit a l’arrencada | 506 kB | 511 kB |
| Interfície disponible | 2,13 s | 2,15 s |
| Primera escena 3D disponible | 4,54 s | 4,68 s |
| Dibuixos/s amb la càmera quieta i vida ambiental | 14,0 | 11,0 |
| Dibuixos/s desplaçant la càmera | 11,0 | 11,3 |
| Dibuixos/s en estalvi amb la càmera quieta | 0 | 0 |
| Dibuixos/s en estalvi desplaçant la càmera | 16,3 | 18,0 |

La ciutat animada amb la càmera quieta té més cost. Amb l’estalvi activat, l’escena deixa de redibuixar-se quan no hi ha moviment. Les mesures no prediuen els fotogrames per segon en un dispositiu físic. No s’han comprovat totes les combinacions de càmera i partida, ni Safari iOS ni Android en maquinari real.
