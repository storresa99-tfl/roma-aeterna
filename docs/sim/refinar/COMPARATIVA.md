# Comparació de campanyes per grup de regles

Mateixes llavors (1–5), mateix motor i cadència d’un any. Cada variant reverteix el grup de regles indicat al valor o implementació del commit original i conserva la resta de la ronda. Les tres polítiques completes tenen 15 campanyes per variant i per referència. Les files són mitjanes excepte el recompte de campanyes.

Les negociacions combinades i les rutes amb permisos s’han verificat amb proves funcionals. Els bots del simulador no negocien aquests paquets. La simulació completa del lliurament ha repetit els resultats de la versió de refinament anterior a aquests controls. Les ordres de tres fases també tenen proves separades perquè la campanya simulada usa tàctiques avançades.

| Grup de regles revertit | Política | Completes | Punts | Territoris | Victòries–derrotes | Anys sense acció | Blat al topall | Blat malbaratat/any |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Base publicada | Constructor | 5/5 | 6208 | 17,0 | 308–0 | 27 % | 100 % | 26.073 |
| Base publicada | Equilibrada | 5/5 | 6508 | 23,2 | 323–1 | 20 % | 100 % | 24.783 |
| Base publicada | Bel·licista | 5/5 | 6503 | 25,6 | 326–5 | 18 % | 68 % | 16.917 |
| Lliurament | Constructor | 5/5 | 6073 | 16,2 | 226–0 | 28 % | 100 % | 10.626 |
| Lliurament | Equilibrada | 5/5 | 6501 | 22,8 | 275–2 | 20 % | 99 % | 8.875 |
| Lliurament | Bel·licista | 5/5 | 6335 | 25,2 | 297–4 | 14 % | 58 % | 4.067 |
| 1–2 · Port i Termes, cost inicial i corba d’efectes, costos de fusta i risc del Port | Constructor | 5/5 | 6265 | 17,2 | 249–0 | 28 % | 100 % | 10.388 |
| 1–2 · Port i Termes, cost inicial i corba d’efectes, costos de fusta i risc del Port | Equilibrada | 5/5 | 6453 | 21,6 | 282–1 | 21 % | 99 % | 8.671 |
| 1–2 · Port i Termes, cost inicial i corba d’efectes, costos de fusta i risc del Port | Bel·licista | 5/5 | 6463 | 26,6 | 302–6 | 12 % | 55 % | 4.483 |
| 9 · Data de la recerca i reclutament dels vèlits | Constructor | 5/5 | 6170 | 17,0 | 244–0 | 28 % | 100 % | 11.011 |
| 9 · Data de la recerca i reclutament dels vèlits | Equilibrada | 5/5 | 6429 | 22,2 | 273–1 | 21 % | 100 % | 9.637 |
| 9 · Data de la recerca i reclutament dels vèlits | Bel·licista | 5/5 | 6493 | 25,4 | 306–6 | 14 % | 50 % | 4.687 |
| 10 · Guarnició local, tria d’objectiu i respecte de pactes en ruta | Constructor | 5/5 | 6097 | 15,2 | 306–0 | 26 % | 100 % | 10.830 |
| 10 · Guarnició local, tria d’objectiu i respecte de pactes en ruta | Equilibrada | 5/5 | 6430 | 22,4 | 324–1 | 20 % | 99 % | 9.267 |
| 10 · Guarnició local, tria d’objectiu i respecte de pactes en ruta | Bel·licista | 5/5 | 6460 | 26,2 | 316–2 | 15 % | 57 % | 4.360 |
| 11–12 · Retirada de missions impossibles i tregua provincial | Constructor | 5/5 | 6073 | 16,2 | 226–0 | 28 % | 100 % | 10.626 |
| 11–12 · Retirada de missions impossibles i tregua provincial | Equilibrada | 5/5 | 6501 | 22,8 | 275–2 | 20 % | 99 % | 8.875 |
| 11–12 · Retirada de missions impossibles i tregua provincial | Bel·licista | 5/5 | 6335 | 25,2 | 297–4 | 14 % | 58 % | 4.067 |
| 13 · Eficiència agrícola de cada època | Constructor | 5/5 | 6073 | 16,2 | 226–0 | 28 % | 100 % | 25.781 |
| 13 · Eficiència agrícola de cada època | Equilibrada | 5/5 | 6490 | 22,2 | 277–2 | 21 % | 100 % | 23.095 |
| 13 · Eficiència agrícola de cada època | Bel·licista | 5/5 | 6459 | 25,8 | 299–4 | 13 % | 68 % | 15.869 |
| 14 · Espera quan totes les etiquetes són recents | Constructor | 5/5 | 6073 | 16,2 | 226–0 | 28 % | 100 % | 10.626 |
| 14 · Espera quan totes les etiquetes són recents | Equilibrada | 5/5 | 6501 | 22,8 | 275–2 | 20 % | 99 % | 8.875 |
| 14 · Espera quan totes les etiquetes són recents | Bel·licista | 5/5 | 6335 | 25,2 | 297–4 | 14 % | 58 % | 4.067 |

En conjunt, les variants cobreixen 90 campanyes addicionals. Construcció i corbes es comparen plegades. També es comparen juntes les interaccions de les treves locals amb la diplomàcia. El simulador comparteix un generador pseudoaleatori per a les decisions causals. La comparació per grup indica l’efecte de la intervenció en campanya, amb variacions posteriors en tota la seqüència.

## Combats aïllats

27 combats per cas amb les tres tàctiques, tres postures i tirades 0,1 / 0,5 / 0,9. La milícia inicial de 60 homes té 640 punts abans dels modificadors. Guanya 27 combats contra 300 punts, 14 contra 410, i 2 contra 600. El test de les ordres noves verifica contrarestos en cada postura i l’efecte trobant composicions diferents, terreny advers i condicions navals.
