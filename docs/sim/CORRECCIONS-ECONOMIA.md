# Correccions d'economia i equilibri (11/12/2026)

Origen: `qa/test-inici.md` (secció ECONOMIA), `qa/test-ui.md` (punts 6, 7, 8) i `qa/test-guerra.md` (12, 13). Fitxers tocats: `src/data/rules.ts`, `src/game/year.ts`, `src/game/city.ts`, `src/game/trade.ts`, `src/data/goods.ts`, `src/ui/trade-panel.ts`, `src/systems/trade.ts`, `src/ui/trade.css`, `src/ui/panels.ts` (només el magatzem i el repartiment del manteniment), `src/game/ending.ts` (només les constants de puntuació), `src/data/buildings.ts` (només el magatzem de denaris del Fòrum) i `src/sim/**`.

## Què s'ha canviat, punt per punt

1. **Fòrum 2+ no ampliava el magatzem.** `Math.round(1,42^(nivell−1))` valia 1 al nivell 2 i el panell deia «135 → 135». Ara es multiplica la quantitat i s'arrodoneix al final (`storageBonus` a `city.ts`; el panell i `storageCaps` usen la mateixa funció): 135 → 192 → 272… El nivell 2 també puja l'etiqueta «×1,4» de la fitxa.
2. **Primers anys buits.** La ciutat petita creix més de pressa (`earlyGrowthBoost` 1,5 fins a 1.500 habitants: ×2,2 amb 300 hab., ×1 a partir de 1.500). Els 350 habitants del Fòrum 2 ara arriben en 4–6 anys en comptes de 10–12, i el Fòrum 3 i 4 també s'avancen. La porta (350 hab.) no s'ha tocat.
3. **El blat com a diners gratis.**
   - Botó **«Vender excedente»** al Mercado (un toc): ven tot el que passa de la reserva (blat per a dos anys de consum, mínim ¼ del magatzem; 40 % del magatzem per a la resta) i mostra l'import abans de prémer.
   - Interruptor **«Venta automática»**: al tancar l'any, el que no cap al magatzem es ven en comptes de perdre's (s'apunta a la crònica de l'any). És un camp opcional del slice `trade` (`autoSell`): les partides v5 existents es carreguen igual.
   - **El mercat es satura**: el preu base baixa el doble de pressa en vendre (blat 0,0025 → 0,005; fusta, pedra i ferro també) i es recupera més lentament (8 % de l'escreix a l'any, abans 10 %). Un cop el preu toca el terra (40 % del base) les unitats que sobren **no paguen res**; abans es pagaven al terra i el blat sobrant de cada any era una mina de denaris infinita. Les vendes automàtiques i «excedente» es limiten a `sellRoom` perquè no es destrueixi gènere.
   - Lots ×1 / ×10 / ×50 / **×200**.
   - **Menys avisos**: «Almacén lleno» només surt si es perd una mica (≥ 2 % del magatzem) i no s'ha avisat en els 4 anys anteriors. Abans sortia cada any.
4. **Diners: dèficit a mitja partida i desbordament al final.**
   - Impostos base 0,30 → 0,36 per habitant (el dèficit de les èpoques 0–1).
   - **Administració i despeses de l'Estat** creixen amb l'època (`lateAdministration`: 1 / 1,1 / 1,25 / 1,5 / 1,7 / 1,9 / 2,05; abans 1 → 1,61) i ja es veuen en una línia pròpia del detall de denaris.
   - **Soldats**: el cost per soldat puja amb l'època (`soldierUpkeepEra` 0,5: ×1 a la monarquia, ×4 al Baix Imperi). Els exèrcits grans ja són una decisió.
   - **Corrupció escalada amb la mida** (0,0005 % per habitant, màx. 25 %, a més del 12 % dels impostos al màxim).
   - **Descontentament per mida**: −1 de felicitat cada 6.000 habitants (màx. −10), perquè els impostos màxims ja no siguin «gratis» a la ciutat gran.
   - **Magatzem de denaris**: 9.500 → 5.000 de base i 2.100 → 400 per nivell de Fòrum (el cost màxim d'una obra a cada nivell és ~90 × 1,42^(nivell−1)); el tope deixa de ser 1,65 M.
5. **Ruta terrestre per defecte −28/any.** El formulari ja no comença amb «blat per vi» (1 unitat per arrodoniment); proposa el parell exportar/importar més rentable cap al primer destí amb el que hi ha al magatzem. **Annona**: 0,18 → 0,12 de blat per habitant i any (mateixa felicitat, +12).
6. **Puntuació.** Gloria 1 → 0,07 per punt, població 0,02 → 0,05, territori 12 → 20; rangs `[0, 500, 1.200, 2.200, 3.500, 5.000, 7.000]` (abans fins a 14.000). La glòria del belicista (13.000–16.000) ja no ho decideix tot.
7. **Col·lapse primerenc (llavor 3, any 11).** Cap constant tocada. Veure «No confirmat».

## Com s'ha validat

- Simulador de campanyes (motor real, `src/sim`): **3 polítiques × 3 llavors** (constructor, belicista, equilibrada; llavors 1–3), 753 aC → 476 dC. Cada campanya s'executa en un procés propi sobre una **còpia aïllada** del repositori (l'arbre compartit canviava mentre treballàvem) i el seu CSV és a la carpeta de treball (`curva-*`, `partida-*`).
- «Abans» = la mateixa còpia sense les meves modificacions; «després» = amb elles. Les mètriques surten de les files anuals del sim (`taxes − upkeep`, anys amb `coins` al 97 % del tope, etc.) i de `eraScore` aplicat a l'estat final.
- Els bots **no** fan servir el comerç (rutes, annona, collegia) i només activen la venda automàtica; la tresoreria de la partida real, amb aquestes eines, serà més ajustada que la que es veu aquí.

## Resultats (3 polítiques × 3 llavors, 753 aC → 476 dC)

Totes les campanyes acaben l'any 476 (9/9 abans i 9/9 després). Els anys són els del joc (negatius = aC): el Fòrum 2 passa de l'any −741 (12 anys d'espera) a l'−747 (6), el Fòrum 3 de −725 a −740 i el 4 de −712 a −725 en el constructor.

### Abans (arbre abans de les correccions)

| Política | Punts (mitjana) | Habitants finals | Regions | Fòrum 2 / 3 / 4 (any) | Anys sense acció (primers 20) | Anys en dèficit | Anys de fam | Revoltes | Caixa final | Net mitjà (últims 20 anys) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 6.654 | 46.800 | 2.0 | -741 / -725 / -712 | 6.7 | 52 | 0.0 | 0.0 | 1.651.416 | 15.283 |
| Belicista | 17.605 | 25.200 | 2.0 | -721 / -656 / -616 | 0.0 | 6 | 2.7 | 0.0 | 208.489 | 12.185 |
| Equilibrada | 8.273 | 44.460 | 2.0 | -741 / -725 / -710 | 1.7 | 19 | 0.0 | 0.0 | 1.607.497 | 15.362 |

Ràtio entre la puntuació més alta i la més baixa: **2.65**.

| Política | Territori | Població | Cultura | Glòria | Felicitat | Objectius | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 24 | 936 | 376 | 3.212 | 156 | 1.950 | **6.654** |
| Belicista | 24 | 504 | 376 | 14.613 | 138 | 1.950 | **17.605** |
| Equilibrada | 24 | 889 | 376 | 4.882 | 152 | 1.950 | **8.273** |

### Després (amb les correccions)

| Política | Punts (mitjana) | Habitants finals | Regions | Fòrum 2 / 3 / 4 (any) | Anys sense acció (primers 20) | Anys en dèficit | Anys de fam | Revoltes | Caixa final | Net mitjà (últims 20 anys) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 5.192 | 48.720 | 2.0 | -747 / -740 / -725 | 5.3 | 62 | 0.0 | 0.0 | 1.621 | 430 |
| Belicista | 4.827 | 25.200 | 2.0 | -726 / -682 / -545 | 0.0 | 0 | 2.7 | 0.0 | 42.674 | 8.273 |
| Equilibrada | 5.188 | 46.380 | 2.0 | -747 / -735 / -717 | 1.3 | 33 | 0.0 | 0.0 | 2.700 | 1.973 |

Ràtio entre la puntuació més alta i la més baixa: **1.08**.

| Política | Territori | Població | Cultura | Glòria | Felicitat | Objectius | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 40 | 2.436 | 376 | 238 | 152 | 1.950 | **5.192** |
| Belicista | 40 | 1.260 | 376 | 1.064 | 137 | 1.950 | **4.827** |
| Equilibrada | 40 | 2.319 | 376 | 355 | 148 | 1.950 | **5.188** |

Lectura:

- **Puntuació**: la distància entre polítiques passa de 2,65× a 1,08×. La glòria deixa de ser el 83 % del total del belicista (14.613 de 17.605 punts) i passa a pesar-ne el 22 %.
- **Final de partida** (constructor i equilibrada): la caixa final passa d'1,65 M (el tope) a 1.600–2.700 denaris, amb entre 33 i 62 anys d'impostos nets negatius (la tresoreria es gasta de debò). El belicista acaba amb 43.000 denaris i +8.300/any (la seva ciutat és petita: 25.200 hab. i 2,7 anys de fam; això ve de la conquesta/població, no de l'economia).
- **Fam i revoltes**: 0 revoltes (com abans); el constructor i l'equilibrat segueixen sense anys de fam. Les revoltes només surten si el jugador deixa caure la felicitat: els bots mantenen la felicitat objectiu.
- **Principi**: el constructor té 5,3 anys sense acció útil en els 20 primers (abans 6,7); l'equilibrat 1,3 (abans 1,7); el belicista 0. El que queda al constructor és falta de fusta (32/any amb 1 serra), no de porta.

### Per època, abans

| Política | Època | Net anual mitjà | Anys en dèficit | Caixa al topall (% anys) | Caixa mitjana | Blat perdut/any |
| --- | --- | --- | --- | --- | --- | --- |
| Constructor | Monarquia | 237 | 52/244 | 0 % | 2.616 | 1.959 |
| Constructor | Rep. primerenca | 3.640 | 0/245 | 55 % | 146.431 | 8.904 |
| Constructor | Guerres Púniques | 8.352 | 0/131 | 85 % | 353.233 | 13.003 |
| Constructor | Rep. tardana | 10.921 | 0/106 | 78 % | 545.606 | 15.896 |
| Constructor | Alt Imperi | 12.391 | 0/261 | 78 % | 939.923 | 18.233 |
| Constructor | Crisi s. III | 15.210 | 0/49 | 73 % | 1.188.974 | 16.648 |
| Constructor | Baix Imperi | 15.967 | 0/193 | 89 % | 1.628.697 | 14.000 |
| Belicista | Monarquia | 112 | 5/244 | 0 % | 739 | 674 |
| Belicista | Rep. primerenca | 2.298 | 1/245 | 38 % | 41.854 | 3.815 |
| Belicista | Guerres Púniques | 5.485 | 0/131 | 92 % | 86.624 | 4.706 |
| Belicista | Rep. tardana | 8.777 | 0/106 | 91 % | 137.907 | 8.881 |
| Belicista | Alt Imperi | 10.314 | 0/261 | 99 % | 208.294 | 7.429 |
| Belicista | Crisi s. III | 9.642 | 0/49 | 100 % | 208.557 | 5.879 |
| Belicista | Baix Imperi | 11.921 | 0/193 | 100 % | 208.582 | 4.987 |
| Equilibrada | Monarquia | 149 | 19/244 | 0 % | 999 | 1.489 |
| Equilibrada | Rep. primerenca | 3.173 | 0/245 | 55 % | 99.639 | 6.364 |
| Equilibrada | Guerres Púniques | 7.765 | 0/131 | 83 % | 254.949 | 9.672 |
| Equilibrada | Rep. tardana | 10.944 | 0/106 | 83 % | 387.200 | 13.901 |
| Equilibrada | Alt Imperi | 11.885 | 0/261 | 79 % | 692.425 | 14.331 |
| Equilibrada | Crisi s. III | 13.716 | 0/49 | 38 % | 1.036.675 | 14.507 |
| Equilibrada | Baix Imperi | 15.421 | 0/193 | 80 % | 1.233.588 | 13.638 |

### Per època, després

| Política | Època | Net anual mitjà | Anys en dèficit | Caixa al topall (% anys) | Caixa mitjana | Blat perdut/any |
| --- | --- | --- | --- | --- | --- | --- |
| Constructor | Monarquia | 732 | 39/244 | 25 % | 5.869 | 3.543 |
| Constructor | Rep. primerenca | 3.622 | 0/245 | 81 % | 44.248 | 10.917 |
| Constructor | Guerres Púniques | 6.547 | 1/131 | 65 % | 87.218 | 12.297 |
| Constructor | Rep. tardana | 6.414 | 0/106 | 67 % | 125.558 | 17.241 |
| Constructor | Alt Imperi | 4.266 | 2/261 | 37 % | 169.757 | 18.865 |
| Constructor | Crisi s. III | 3.878 | 4/49 | 0 % | 125.671 | 15.300 |
| Constructor | Baix Imperi | 1.861 | 17/193 | 0 % | 60.964 | 13.586 |
| Belicista | Monarquia | 331 | 0/244 | 52 % | 4.984 | 741 |
| Belicista | Rep. primerenca | 2.956 | 0/245 | 65 % | 15.507 | 5.277 |
| Belicista | Guerres Púniques | 6.025 | 0/131 | 76 % | 21.487 | 6.326 |
| Belicista | Rep. tardana | 7.916 | 0/106 | 99 % | 28.716 | 8.361 |
| Belicista | Alt Imperi | 7.886 | 0/261 | 99 % | 42.541 | 7.176 |
| Belicista | Crisi s. III | 6.494 | 0/49 | 71 % | 41.334 | 5.625 |
| Belicista | Baix Imperi | 8.301 | 0/193 | 87 % | 41.920 | 4.934 |
| Equilibrada | Monarquia | 651 | 10/244 | 15 % | 6.057 | 2.451 |
| Equilibrada | Rep. primerenca | 3.762 | 0/245 | 74 % | 37.532 | 9.301 |
| Equilibrada | Guerres Púniques | 6.293 | 0/131 | 60 % | 63.743 | 11.251 |
| Equilibrada | Rep. tardana | 6.889 | 0/106 | 70 % | 93.421 | 14.264 |
| Equilibrada | Alt Imperi | 4.202 | 3/261 | 14 % | 94.379 | 15.297 |
| Equilibrada | Crisi s. III | 3.274 | 2/49 | 0 % | 20.940 | 12.887 |
| Equilibrada | Baix Imperi | 2.666 | 17/193 | 0 % | 3.621 | 9.745 |

Lectura: el net anual baixa de forma progressiva a partir de les Guerres Púniques (constructor: 8,4 k → 6,5 k i 10,9 k → 6,4 k a les èpoques 2–3; Alt Imperi 12,4 k → 4,3 k; Crisi del s. III 15,2 k → 3,9 k; Baix Imperi 16,0 k → 1,9 k. Equilibrada: Alt Imperi 11,9 k → 4,2 k; Crisi 13,7 k → 3,3 k; Baix Imperi 15,4 k → 2,7 k). Abans la caixa tocava el tope el 89 % dels anys del Baix Imperi (constructor); ara 0 %. A les èpoques 1–3 la caixa encara toca el tope un 60–80 % dels anys: els bots no hi tenen en què gastar (no fan festes, ni annona, ni collegia, ni rutes), però el tope és molt més baix (≈ 32–43 k denaris a l'any −400; abans 146 k de mitjana a l'època).

## Segon escenari: el simulador amb les ordres de conquesta noves

L'agent de conquesta ha canviat `src/sim/harness.ts` i `policies.ts` (ataquen amb exèrcit que marxa fins a la frontera, la guarnició sosté les províncies i es conserven ~28 regions en comptes de 2). Per no barrejar variables, la taula anterior usa el harness anterior; aquesta altra executa les **mateixes constants** amb el harness actual (llavors 1–3), com a prova de robustesa:

| Política | Punts (mitjana) | Habitants finals | Regions | Fòrum 2 / 3 / 4 (any) | Anys sense acció (primers 20) | Anys en dèficit | Anys de fam | Revoltes | Caixa final | Net mitjà (últims 20 anys) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 7.068 | 53.460 | 27.3 | -747 / -740 / -725 | 5.3 | 291 | 0.0 | 0.0 | 75.275 | -1.043 |
| Belicista | 6.437 | 41.760 | 29.0 | -733 / -717 / -697 | 0.3 | 451 | 0.0 | 0.0 | 10.343 | -1.492 |
| Equilibrada | 6.641 | 45.540 | 29.0 | -747 / -732 / -725 | 1.0 | 461 | 0.0 | 0.0 | 9.402 | -3.168 |

Ràtio entre la puntuació més alta i la més baixa: **1.10**.

| Política | Territori | Població | Cultura | Glòria | Felicitat | Objectius | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 547 | 2.673 | 376 | 171 | 151 | 3.150 | **7.068** |
| Belicista | 580 | 2.088 | 376 | 107 | 136 | 3.150 | **6.437** |
| Equilibrada | 580 | 2.277 | 376 | 112 | 146 | 3.150 | **6.641** |

| Política | Època | Net anual mitjà | Anys en dèficit | Caixa al topall (% anys) | Caixa mitjana | Blat perdut/any |
| --- | --- | --- | --- | --- | --- | --- |
| Constructor | Monarquia | 825 | 39/244 | 28 % | 7.042 | 3.497 |
| Constructor | Rep. primerenca | 3.144 | 1/245 | 80 % | 52.795 | 16.425 |
| Constructor | Guerres Púniques | 5.592 | 3/131 | 60 % | 109.353 | 20.400 |
| Constructor | Rep. tardana | 5.157 | 0/106 | 74 % | 169.090 | 29.838 |
| Constructor | Alt Imperi | 1.296 | 69/261 | 26 % | 180.858 | 26.021 |
| Constructor | Crisi s. III | 944 | 10/49 | 0 % | 27.944 | 21.549 |
| Constructor | Baix Imperi | -1.064 | 169/193 | 0 % | 56.515 | 18.666 |
| Belicista | Monarquia | 369 | 52/244 | 12 % | 5.280 | 1.750 |
| Belicista | Rep. primerenca | 2.574 | 1/245 | 39 % | 22.307 | 9.193 |
| Belicista | Guerres Púniques | 4.855 | 1/131 | 36 % | 64.450 | 10.576 |
| Belicista | Rep. tardana | 4.338 | 0/106 | 13 % | 88.785 | 16.071 |
| Belicista | Alt Imperi | -772 | 161/261 | 0 % | 16.531 | 14.592 |
| Belicista | Crisi s. III | -4.893 | 49/49 | 0 % | 2.750 | 14.192 |
| Belicista | Baix Imperi | -2.426 | 187/193 | 0 % | 7.738 | 11.694 |
| Equilibrada | Monarquia | 367 | 75/244 | 13 % | 5.154 | 2.842 |
| Equilibrada | Rep. primerenca | 3.006 | 1/245 | 70 % | 45.101 | 14.860 |
| Equilibrada | Guerres Púniques | 5.169 | 5/131 | 49 % | 91.915 | 17.647 |
| Equilibrada | Rep. tardana | 5.018 | 0/106 | 62 % | 151.459 | 27.069 |
| Equilibrada | Alt Imperi | -433 | 144/261 | 3 % | 107.265 | 23.098 |
| Equilibrada | Crisi s. III | -1.876 | 48/49 | 0 % | 10.675 | 18.757 |
| Equilibrada | Baix Imperi | -3.161 | 189/193 | 0 % | 8.272 | 17.224 |

Lectura: amb 28–29 províncies i 8.000–10.000 soldats, l'Alt i el Baix Imperi tenen **dèficit d'impostos** (−0,4 a −4,9 k/any) però no fam ni revoltes, i la caixa es manté entre 9.000 i 75.000 (el tribut de les províncies cobreix la resta). La tresoreria és una decisió constant sense arribar a la fallida; si el motor de conquesta canvia gaire, convé tornar a mirar `soldierUpkeepEra` (0,5 ara; amb 0,7 les dues polítiques militars es quedaven a ~3.000 denaris i en dèficit durant tot el Baix Imperi).

## Proves

- `src/game/economia.test.ts` (17): ampliació del Fòrum per nivell i fitxa («135 → 192», mai «135 → 135»), Fòrum 2 en ≤ 8 anys, el bonus petit s'apaga amb la ciutat gran, corrupció i descontentament amb la mida, cost del soldat per època, «vender excedente» (reserva, saturació del mercat, límits), venda automàtica (amb/sense Mercado, camp opcional i validació), avís d'almacén lleno cada 4 anys, puntuació dins del 15 % i rangs ordenats.
- `src/ui/trade-economia.test.ts` (5): botó i acció d'excedent, interruptor de venda automàtica, lot ×200, ruta per defecte rentable.
- Actualitzats: `src/game/trade.test.ts` (reversió i annona deriven de les constants), `src/game/world.test.ts` (puntuació i rang de l'epíleg).
- `npx vitest run src/sim` (12 proves) verd; `npx eslint` net en els fitxers tocats; `npx tsc --noEmit` només dóna els errors previs de `node:fs` als tests d'altres agents.

## No confirmat / pendent

- **Col·lapse de la llavor 3 (any 11).** No s'ha pogut reproduir: 36 campanyes (3 polítiques × 12 llavors) fins a l'any −600 amb l'arbre d'abans i amb les correccions: cap ha perdut Roma. Només he tocat constants del sistema (creixement més ràpid, porta de Fòrum igual); la xarxa de seguretat és de l'agent de flux de partida.
- **Rutes, annona, collegia i festes**: els bots no els fan servir; la rendibilitat de la ruta per defecte (el parell que tria `defaultDraft`) és la cotització del panell, no una mesura al llarg d'anys. L'annona a 0,12 de blat/hab. és una estimació; no se n'ha provat l'efecte en una partida llarga.
- **Qualsevol efecte d'«Alt Imperi» sobre les partides reals** depèn de com acabi l'agent de conquesta (vegeu el segon escenari).
- El panell de l'exèrcit (`src/ui/army-panel.ts`) encara calcula el cost de la milícia amb la tarifa plana del soldat: el resum «Mantenimiento» del panell d'exèrcit pot quedar per sota del real a les èpoques tardanes (el total del Mercado/Foro i els recursos sí són bons). No és meu; proposo canviar-ho a `soldierUpkeep(year)`.
- **Captures**: el panell de comerç (375×812 i 360×740) sense Mercado construït es veu bé; no he fet captura amb el Mercado construït (cal una partida guardada). El contingut del botó surt de les proves.
