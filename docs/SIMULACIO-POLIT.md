# Simulació de campanyes del polit

Cada cas recorre els 1.229 torns de la campanya, sense any zero. Les dues versions sumen 36.870 torns. Es compara el ZIP 3D original amb el polit, augmentant només la instrumentació de l’original. Les polítiques també han canviat, de manera que la comparació mesura l’efecte conjunt.

Per reproduir un cas, executa `node scripts/sim-metriques.mjs --policy builder --seed 1`. Les altres polítiques són `balanced` i `warmonger`. Les llavors van de l’1 al 5. Afegir `--save prova.json` conserva l’historial per exportar-lo. Amb `--until 474` s’atura a l’inici del 475.

Ple significa blat ≥ capacitat al tancament. Quasi ple inclou els anys plens i compta des del 95 %. Sense acció vol dir que el bot no ha actuat, encara que pugui haver-hi alguna altra opció disponible. El tram inicial són els primers 60 anys. La fam compta els torns amb dèficit alimentari. El malbaratament és la mitjana de la mètrica anual arrodonida de cada partida.

| Política | Versió | Ple % | Quasi ple % | Sense acció % | Inici sense acció % | Fam | Blat perdut/any | Punts mitjans |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Constructor | 3D | 27,93 | 85,57 | 14,11 | 20,00 | 0 | 720,4 | 6389,6 |
| Constructor | Polit | 2,13 | 2,25 | 3,87 | 18,67 | 0 | 3,0 | 7483,0 |
| Equilibrat | 3D | 24,90 | 59,45 | 10,22 | 11,67 | 0 | 720,8 | 6934,8 |
| Equilibrat | Polit | 2,49 | 11,96 | 1,53 | 4,33 | 0 | 2,2 | 7716,2 |
| Militar | 3D | 13,80 | 48,40 | 8,59 | 3,33 | 0 | 383,0 | 6753,0 |
| Militar | Polit | 1,81 | 15,31 | 1,94 | 2,33 | 0 | 2,4 | 7415,4 |

## Resultats per llavor

Cada parella de valors mostra l’original i el polit en aquest ordre. Les quatre primeres mesures compten anys. Totes les partides han arribat al 476 sense caiguda de Roma ni dèficit alimentari.

| Política | Llavor | Ple | Quasi ple | Sense acció | Inici sense acció | Punts |
|---|---:|---:|---:|---:|---:|---:|
| Constructor | 1 | 254 → 13 | 1043 → 14 | 151 → 46 | 6 → 9 | 6805 → 7395 |
| Constructor | 2 | 386 → 13 | 1068 → 17 | 204 → 53 | 22 → 17 | 6216 → 7386 |
| Constructor | 3 | 389 → 12 | 1039 → 12 | 174 → 52 | 9 → 10 | 6401 → 7725 |
| Constructor | 4 | 281 → 13 | 1042 → 13 | 166 → 41 | 17 → 10 | 6084 → 7376 |
| Constructor | 5 | 406 → 80 | 1066 → 82 | 172 → 46 | 6 → 10 | 6442 → 7533 |
| Equilibrat | 1 | 216 → 8 | 705 → 95 | 116 → 20 | 4 → 2 | 6680 → 7744 |
| Equilibrat | 2 | 338 → 92 | 721 → 200 | 147 → 30 | 12 → 4 | 7051 → 7746 |
| Equilibrat | 3 | 327 → 18 | 727 → 185 | 105 → 14 | 7 → 2 | 6905 → 7438 |
| Equilibrat | 4 | 317 → 19 | 715 → 113 | 120 → 12 | 5 → 1 | 6993 → 7898 |
| Equilibrat | 5 | 332 → 16 | 785 → 142 | 140 → 18 | 7 → 4 | 7045 → 7755 |
| Militar | 1 | 197 → 52 | 586 → 269 | 93 → 24 | 2 → 1 | 6847 → 7501 |
| Militar | 2 | 190 → 12 | 533 → 158 | 102 → 14 | 2 → 1 | 6876 → 7157 |
| Militar | 3 | 158 → 19 | 594 → 164 | 132 → 38 | 1 → 2 | 6691 → 7594 |
| Militar | 4 | 199 → 14 | 681 → 182 | 88 → 16 | 3 → 2 | 6701 → 7488 |
| Militar | 5 | 104 → 14 | 580 → 168 | 113 → 27 | 2 → 1 | 6650 → 7337 |

## Ús de les opcions existents

Sumes dels comptadors finals per a les cinc llavors. El simulador original ja feia algunes d’aquestes accions però no publicava tots aquests comptadors. No se li atribueixen zeros.

| Política | Espionatge | Annona | Collegia | Guarnicions | Lleves | Acords | Transferències | Contraofertes acceptades | Projectes | Rutes | Contractes | Revoltes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Constructor | 1642 | 5 | 5 | 24 | 272 | 1027 | 94 | 117 | 1612 | 25 | 598 | 0 |
| Equilibrat | 1409 | 5 | 5 | 27 | 287 | 732 | 61 | 88 | 1690 | 25 | 558 | 5 |
| Militar | 1465 | 7 | 5 | 19 | 729 | 607 | 39 | 64 | 1739 | 25 | 536 | 7 |

Amb el ZIP de partida i aquestes definicions no es reprodueix el 99–100 % de graner ple ni el 28 % d’inactivitat de l’encàrrec. Cinc llavors per perfil permeten detectar regressions evidents, però altres decisions humanes poden produir fam o anys sense acció.
