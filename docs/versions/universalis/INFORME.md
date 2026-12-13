# Universalis · Roma Aeterna

Ves a Centro de mando → Universalis. El mapa reconstrueix fins a 84 estats de les fronteres. Els rivals gestionen recursos, cohesió i inversions. La història alternativa permet integrar territoris lliures. El mode lliure permet omplir magatzems, desactiva els èxits nous i és irreversible en aquest desat. Fes-ne una còpia abans d’activar-lo.

Sociedad incorpora crèdit de 300 amb retorn total de 360, decisions laborals i religioses, migració i registre de successions. Els èxits pertanyen a la partida. No hi ha un arbre genealògic complet.

A Gobernar otra potencia pots triar Cartago, els gals o Macedònia. Conserva vuit regions al final de 30 torns. El progrés es desa amb Roma. És una campanya regional independent. La campanya principal continua centrada en Roma.

## Equilibri

[222 simulacions](SIMULACIONS.csv) amb els mateixos perfils, anys i llavors que a Nexus. Les sis campanyes llargues arriben al 476 amb 1.663 combats guanyats i 167 perduts (90,9 % de victòries davant el 89,6 % de Nexus). Les 216 curtes sumen 89 victòries, 81 empats i 46 derrotes. Sicília el 264 aC continua sent difícil per als agents amb 2 victòries, 22 empats i 12 derrotes. Convé provar amb jugadors si el problema és l’objectiu o l’estratègia automàtica. No es pot inferir la dificultat humana d’aquests resultats.

Per reproduir la simulació, executa `node scripts/nexus.mjs` després d’instal·lar les dependències. La tanda es va executar abans del límit final de migració en reformes laborals, que els perfils automàtics no activen.

## Validació

TypeScript, ESLint, 862 proves Vitest i compilació correctes. Prova tàctil a Chromium amb SwiftShader a 375 × 812 en clar i 1.264 × 2.780 píxels en fosc per emular el Realme GT 7. El rendiment, el consum i els FPS al dispositiu físic queden pendents.

## Captures

- [375-light-campanya](375-light-campanya.jpg)
- [375-light-modalitat](375-light-modalitat.jpg)
- [375-light-mon](375-light-mon.jpg)
- [375-light-societat](375-light-societat.jpg)
- [400-dark-campanya](400-dark-campanya.jpg)
- [400-dark-modalitat](400-dark-modalitat.jpg)
- [400-dark-mon](400-dark-mon.jpg)
- [400-dark-roma](400-dark-roma.jpg)
- [400-dark-societat](400-dark-societat.jpg)
