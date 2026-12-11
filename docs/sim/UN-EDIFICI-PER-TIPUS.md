# Un edifici de cada tipus (11/12/2026)

Decisió del propietari: **un sol edifici de cada tipus**. Abans les cases (3 + Fòrum/2), les granges (1 + Fòrum/3), els serradors, les pedreres (1 + Fòrum/4) i els graners (1 + Fòrum/5) podien tenir diverses còpies, i la llista «Construir» mostrava «2 edificis · nivells 1, 2» i «Construir un altre · 2 de 3». Això s'ha tret del joc, de la interfície i dels tests, i l'economia s'ha reequilibrat perquè un sol edifici doni el que donaven les còpies.

## 1. Regles

- Cada tipus, com a màxim una instància (`workError` torna `built`: «Ya lo tienes: solo hay uno de cada tipo. Mejóralo.»). S'ha eliminat `copies` de `src/data/buildings.ts`, `copyLimit` de `city.ts` i del `HqEntry` (`count`, `levels`, `limit`, `another`), el botó «Construir otro» i el text «N edificios · niveles…».
- Fundació: `forum, house, farm, sawmill, wall` (abans hi havia dues cases). La casa de nivell 1 ja dona 2 × 180 = 360 places, igual que les dues cases d'abans.
- El plànol 3D no canvia (`layout.ts` conserva tots els solars, que fixen l'anell de la muralla): l'edifici únic ocupa el seu primer solar lliure. L'escena només dibuixa l'estaca/solar buit del primer solar de cada tipus encara no construït (abans, de tots els buits).

## 2. Equilibri: la corba per nivell

Per als cinc tipus que tenien còpies (`scale: [start, perLevel]` a `buildings.ts`):

- **Còpies equivalents** `n(L) = start + perLevel · (L − 1)`; a nivell `L` l'edifici rendeix com `L · n(L)` edificis de nivell 1 (`levelUnits`). Això multiplica **producció, llocs de treball, habitatge, magatzem** i el **manteniment** (`m · L^1,7 · n(L)`).
- No és un multiplicador pla: creix amb el nivell, perquè el nivell màxim ja era el del Fòrum (≤ 25) i les còpies també creixien amb el Fòrum. No s'ha pujat el nivell màxim (25): amb `perLevel` ja se cobreix el màxim d'abans (taula).
- **Cost** `× min(n(L), 3)` (`costCopiesCap`). El cost d'una obra creix 1,42^nivell, igual que el magatzem del Fòrum; amb `n(L)` sencer (fins a 14) una sola obra costaria més que el magatzem i el Fòrum es bloquejava (vegeu les proves). Per això el multiplicador de cost es frena a 3 (un test comprova que cap obra supera el 90 % del magatzem a cap nivell).

| Tipus | `scale` (start, perLevel) | n(1) | n(22) | còpies d'abans amb Fòrum 22 | capacitat nivell 25 / màxim d'abans |
| --- | --- | --- | --- | --- | --- |
| Casa | 2, 0,5 | 2 | 12,5 | 14 | 350 / 375 (93 %) |
| Granja | 1, 0,3334 | 1 | 8,0 | 8 | 225 / 225 |
| Serrador | 1, 0,25 | 1 | 6,25 | 6 | 175 / 175 |
| Pedrera | 1, 0,25 | 1 | 6,25 | 6 | 175 / 175 |
| Graner | 1, 0,21 | 1 | 5,4 | 5 | 151 / 150 |

Caserna, Quadres, Farreria i Temple (segona còpia des del Fòrum 13): no escalen; el seu tope d'efectes per nivell passa de 10 a **20** (`effectCap: 20`), que és el que sumaven dues còpies.

### Iteracions (3 polítiques × 3–5 llavors)

| Prova | Resultat |
| --- | --- |
| Cost × n(L) complet (tope 4) | El Fòrum es queda al 14: la pedrera costa més fusta que el magatzem. Població final 19.200 de mitjana (23.700 en les que no es bloquegen). **Descartat** |
| Tope de cost 2, cases perLevel 0,571 | Població 53.300 (+9 %), any 0 +28 %, caixa final 16.400. Massa gran |
| Tope 2, cases 0,5 | Població 49.300, caixa 13.400 (la meitat d'abans) |
| **Tope 3, cases 0,5 (final)** | Població 48.500, caixa 20.300, puntuació 6.406 |

## 3. Abans / després (campanya completa 753 aC – 476 dC, 3 polítiques × 5 llavors)

Executat amb `node scripts/sim-metriques.mjs --policy <p> --seed <n>` (motor real, `src/sim`); totes 30 campanyes acaben l'any 476 sense errors.

**Nota sobre el bot.** La política «constructora» tenia un defecte previ: pot gastar tota la pedra abans de la pedrera (costa 12 de pedra i no hi ha altra font) i es queda sense sortida (el cas del «abans» original, llavor 5, cau l'any −502; amb l'economia nova ho feia a 3 de 5). He afegit a `planWorks` una reserva: mentre no hi ha pedrera, cap altra obra pot gastar la seva pedra. «Abans» i «després» de les taules usen aquest mateix bot. Amb el bot original, «abans» és: població 45.552, puntuació 6.106, territoris 21,0, 1 de 15 cau.

| Mètrica (mitjana) | Abans | Després |
| --- | --- | --- |
| Roma cau (de 15) | 0 | 0 |
| Habitants finals (mín–màx) | 49.008 (44.460–53.460) | 48.456 (41.400–53.820) |
| Habitants any −500 / −264 / 0 / 200 | 16.884 / 31.126 / 39.240 / 44.472 | 14.240 / 30.404 / 40.644 / 45.420 |
| Puntuació final (mín–màx) | 6.483 (6.206–6.729) | 6.406 (6.062–6.660) |
| Territoris | 22,3 | 21,9 |
| Caixa final (mitjana; mín any) | 28.850 (76) | 20.293 (57) |
| Anys de fam / revoltes | 0 / 0 | 0 / 0 |
| Nivell del Fòrum | 21 | 22 |
| Anys sense acció útil | 14 % | 21 % |
| Felicitat mitjana | 73 | 71 |

Per política (habitants · puntuació · territoris · caixa):

| Política | Abans | Després |
| --- | --- | --- |
| Constructora | 52.488 · 6.259 · 16,8 · 44.335 | 52.092 · 6.208 · 17,0 · 33.094 |
| Belicista | 45.684 · 6.674 · 26,6 · 5.729 | 43.776 · 6.503 · 25,6 · 4.549 |
| Equilibrada | 48.852 · 6.515 · 23,4 · 36.486 | 49.500 · 6.508 · 23,2 · 23.235 |

Lectura: població, puntuació i territoris dins de l'interval d'abans; sense fam ni revoltes; Roma no cau. La caixa final és ~30 % més baixa (obres més barates al final) i el bot té més anys «sense acció útil» (menys coses on gastar: no hi ha còpies noves). La belicista va un 33 % més lenta cap al −500 (10.200 contra 15.200 habitants) però arriba al mateix punt.

Dades brutes: carpeta de treball de la sessió (`un-per-tipus/before2.jsonl`, `after5.jsonl`, `before.jsonl`).

## 4. Migració de partides (v5 continua carregant)

`decode` (`src/game/save.ts`) crida `mergeCopies` (`src/game/single-building.ts`) després de validar la partida. Per a cada tipus amb més d'una instància:

- **Supervivent**: la còpia acabada del solar més baix del plànol (conserva `id`, `variant` i posició fixa al 3D). Les altres s'enderroquen.
- **Tipus que escalen** (casa, granja, serrador, pedrera, graner): `U` = suma dels nivells de les còpies acabades; el nivell resultant és el més baix `L` amb `L · n(L) ≥ U` (màxim 25). Mai es perd capacitat.
- **Tipus amb efecte per nivell** (caserna, quadres, farreria, temple): `E` = suma de `min(nivell, 10)`; nivell = el més baix, no inferior al de la millor còpia, amb `min(L, 20) ≥ E`.
- **Obres** d'un tipus fusionat (inclosa la còpia en construcció): es cancel·len i es retorna **sencer** el que s'havia pagat (limitat pel magatzem); les cues en espera s'arrenquen de nou. Les obres dels altres tipus no es toquen.
- Idempotent: una partida amb un sol edifici per tipus es carrega tal qual.

Provat amb dues partides reals de l'abans (llavor 2, polítiques constructora i equilibrada) carregades amb el codi nou:

| | Any | Habitatge | Blat/any | Feina | Manteniment | Cases | Granges |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Abans (era 3) | −99 | 36.180 | 43.440 | 20.650 | 26.532 | 12 cases (nivells 10–18) | 7 |
| Després | −99 | 37.620 | 46.139 | 21.352 | 26.726 | 1 casa nivell 19 | 1 granja nivell 18 |
| Abans (era 6) | 301 | 46.620 | 47.265 | 25.775 | 43.399 | 13 cases | 7 |
| Després | 301 | 49.500 | 51.742 | 27.319 | 43.801 | 1 casa nivell 22 | 1 granja nivell 20 |

Fusta i pedra per any idèntiques (serrador i pedrera surten exactes). Tests (`src/game/single-building.test.ts`): partida antiga amb 3 cases + 2 granges, fórmula de nivell mínim, obres cancel·lades i retornades, còpia en construcció, idempotència, i les migracions v3/v4 de `game.test.ts` (que ara acaben amb una còpia per tipus).

## 5. 3D

Captures a 375×812 (era 0, era 3 i era 6; les d'era 3 i 6 són les partides reals de l'«abans» carregades i fusionades; més una d'era 6 jugada amb les regles noves): una casa, una granja, un serrador, una pedrera i un graner al seu solar fix; cap forat ni model solapat; l'estaca de solar buit només surt on encara no hi ha l'edifici. Sense errors de consola. Les captures són a la carpeta de treball (`un-per-tipus/shots/`).

## 6. No confirmat

- Cap prova amb una persona real: l'equilibri només s'ha mesurat amb els tres bots (que no usen comerç ni annona).
- Les cases tenen un 7 % menys de capacitat al nivell 25 que el màxim teòric d'abans (15 còpies); cap campanya simulada no hi arriba.
- Amb un Fòrum baix, una partida antiga fusionada pot quedar amb l'edifici per sobre del nivell del Fòrum (p. ex. casa 2 amb Fòrum 1): funciona, però no es pot pujar fins que el Fòrum l'iguali.
- Els solars extra de `layout.ts` queden sense ús (es conserven perquè fixen la muralla i els tests d'espai); es podrien aprofitar com a decoració.
- Troballa fora d'abast: un jugador també pot quedar-se sense pedra abans de la pedrera (bloqueig); el tutorial hi guia, però el joc no ho impedeix.
