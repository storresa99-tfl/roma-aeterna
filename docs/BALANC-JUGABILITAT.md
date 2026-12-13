# Ritme, dificultat i simulació

## Campanya llarga

Sis campanyes amb les mateixes polítiques i llavors. Cada partida recorre els 1.229 anys. B indica victòries i derrotes en combat. La columna inicial correspon al ZIP del mapa, la intermèdia al primer ZIP de jugabilitat i la final a la [repetició de tancament](llargues.csv). Ordre emprada `node scripts/sim.mjs --seeds 2 --no-fast --out resultat`.

| Política i llavor | B inicial | B intermèdia | B final | Territoris abans → ara | Any final | Derrota |
|---|---:|---:|---:|---:|---:|---|
| builder 1 | 175/0 | 221/8 | 208/9 | 29 → 19 | 476 | Cap |
| builder 2 | 187/0 | 205/5 | 238/7 | 28 → 19 | 476 | Cap |
| warmonger 1 | 282/3 | 322/39 | 319/44 | 31 → 20 | 476 | Cap |
| warmonger 2 | 297/5 | 265/17 | 241/18 | 28 → 24 | 476 | Cap |
| balanced 1 | 239/1 | 242/14 | 287/20 | 30 → 18 | 476 | Cap |
| balanced 2 | 278/1 | 272/15 | 281/19 | 29 → 15 | 476 | Cap |

Abans, 1.458 victòries i 10 derrotes en combat (99,32 % de victòries).

Al tancament, 1.574 victòries i 117 derrotes en combat (93,08 % de victòries). La primera versió de jugabilitat en registrava un 93,97 %.

Les tres polítiques sobreviuen 2/2. Les batalles continuen afavorint qui rebutja enfrontaments de risc. En una prova intermèdia més cara, el bel·licista 2 acabava el 265 aC. En una altra, dues partides del 376 feien fallida. S’ha limitat el cost dels fronts a quatre, amb un llindar exempt de 4.000 denaris al recàrrec de caixa provincial. El cost fiscal addicional només s’aplica a l’impost màxim. L’escalat militar té topall i la reputació també pateix quan es perd.

## Què canvia entre dècades

Política equilibrada, llavor 1. Anys dC inclosos. Intervals mínim–màxim, suma d’exèrcits hostils observats cada any i força hostil màxima. Un mateix exèrcit pot comptar més d’un any. S’adjunta la [sèrie completa](decades.csv) agrupada en trams de deu anys de cada costat del canvi d’era.

| Mostra | Anys | Blat | Denaris | Hostils acumulats | Força màx. |
|---|---|---:|---:|---:|---:|
| Base | 30–39 | 4613–4659 | 152624–213363 | 6 | 10103 |
| Base | 230–239 | 3651–5840 | 3181–7864 | 3 | 14790 |
| Base | 300–309 | 6409–7255 | 5406–91583 | 5 | 13975 |
| Base | 400–409 | 11925–11963 | 4245–34727 | 3 | 12549 |
| Final | 30–39 | 16029–17823 | 7871–35505 | 7 | 23742 |
| Final | 230–239 | 6343–20061 | 6725–15451 | 3 | 34757 |
| Final | 300–309 | 27313–27322 | 6969–40328 | 1 | 32841 |
| Final | 400–409 | 21086–21641 | 12955–29657 | 5 | 61058 |

## Partides curtes

Amb `node scripts/playtest.mjs`, les [18 partides](curtes.csv) amb llavor 1 arriben al termini amb 15 victòries i 3 empats. Al [primer ZIP](anterior-curtes.csv) eren 12 victòries, 5 empats i una derrota. Amb `node scripts/playtest.mjs check`, les [45 partides de contrast](contrast.csv) combinen tres inicis, tres polítiques i cinc llavors (2–6). El primer informe en deia 30 per error. La columna «abans» correspon al [fitxer de la primera entrega](anterior-contrast.csv).

| Any | V / E / D abans | V / E / D ara |
|---|---:|---:|
| -264 | 2 / 13 / 0 | 3 / 9 / 3 |
| -133 | 15 / 0 / 0 | 12 / 3 / 0 |
| 235 | 2 / 11 / 2 | 4 / 5 / 6 |

A Sicília el límit de defensa naval de l’objectiu baixa de 228 a 192 amb 24 trirrems inicials. Les tres fallides de Cartago afecten la política bel·licista. A Síria s’hi desplega la primera legió en lloc de deixar-la a Roma. Hi augmenten les victòries i les derrotes. Als Gracs el mínim passa de 50 a 65 per a noves partides. El bot comprova abans la guarnició i la milícia de l’objectiu. Els canvis de calendari també alteren quins rivals poden actuar. La comparació és del conjunt de canvis.

## Perfils imperfectes

`node scripts/playtest.mjs profiles` fa sis inicis per perfil, llavor 1. [Dades](perfils.json). El distret omet un de cada tres anys, l’impulsiu accepta una ràtio de 0,65 sense reserva i força impostos cada quatre anys, l’austera construeix ignorant la política exterior automatitzada i el negligent només atén obligacions i apuja impostos. No són persones.

| Perfil | V / E / D | Derrotes, inici i torn |
|---|---:|---|
| distret | 1 / 2 / 3 | Cèsar i Síria al torn 50 per objectiu. Invasions al 98 per fam |
| impulsiu | 5 / 0 / 1 | Cartago al 26 per fallida |
| austera | 3 / 3 / 0 | Cap |
| negligent | 0 / 1 / 5 | República al 13 i invasions al 64 per fam. Cartago al 36 per fallida. Gracs i Síria al 50 per objectiu |

## Combat

`node scripts/playtest.mjs duel` compara 1.800 combinacions a tropes constants, tres postures enemigues, tres tàctiques base, cinc terrenys, dos nivells, quatre ordres repetides tres rondes i cinc tirades. La diferència mitjana entre millor i pitjor ràtio, variant només un factor, és 0,4874 per tàctica, 0,2861 per ordres de formació i combat, 0,2810 per general (sense o nivell 5), 0,1664 per tirada i 0,1457 per terreny. És sensibilitat, no percentatge de variància. Les tàctiques base no s’han reponderat. Les especials d’encerclament i setge i la disposició del bot a assumir risc s’avaluen al conjunt de la campanya. No s’ha aïllat cada tret personal ni una formació independent de les ordres.

## Comprovacions finals de l’auditoria

Al [primer ZIP de jugabilitat](anterior-perfils.json), els perfils distret, impulsiu, auster i negligent perdien 0, 1, 0 i 4 vegades respectivament. La nova mostra dona 3, 1, 0 i 5. Una sola llavor per inici impedeix estimar la dificultat percebuda per persones.

Amb la llavor 1, es compten els anys amb almenys el 95 % del topall de denaris i els anys sense acció útil als CSV anuals del ZIP inicial i la passada final. Cada fila cobreix 1.229 anys. Els canvis del bot també afecten el recompte.

| Política | Caixa gairebé plena abans → ara | Anys sense acció abans → ara | Anyades de fam abans → ara |
|---|---:|---:|---:|
| Constructora | 221 → 80 | 46 → 29 | 0 → 0 |
| Bel·licista | 30 → 20 | 24 → 11 | 0 → 22 |
| Equilibrada | 136 → 67 | 20 → 17 | 0 → 0 |

### Guarnicions

Amb `node scripts/sim-equilibri.mjs --policy warmonger --seeds 3 --neglect` s’omet el destacament en resoldre l’ocupació. L’informe anterior registrava 31 territoris finals i zero defenses perdudes a cada llavor. Ara les tres partides arriben al 476, amb pèrdues defensives. [Dades de les tres partides](guarnicions.json).

| Llavor | Pic de territoris | Territoris al final | Defenses perdudes | Revoltes |
|---|---:|---:|---:|---:|
| 1 | 28 | 27 | 16 | 8 |
| 2 | 26 | 20 | 17 | 8 |
| 3 | 23 | 18 | 21 | 3 |

En la [passada anterior](anterior-guarnicions.json) el bot sense destacaments retenia 17, 21 i 21 territoris. El nou resultat continua mostrant pèrdues locals, amb recuperacions possibles. Les dues primeres llavors amb política bel·licista ordinària retenen 20 i 24 territoris. Aquesta mostra no demostra un avantatge universal de destacar tropes.
