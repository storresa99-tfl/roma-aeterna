# Excellentia · Proves i lectura dels resultats

## Escenaris curts

Cada cel·la indica victòries / empats / derrotes. Són 96 partides per escenari, amb 12 perfils automatitzats, les llavors 11 i 12 i quatre dificultats. Diversos perfils comparteixen regles. Els anys amb signe negatiu són anteriors a la nostra era. Les mostres coincideixen per identificador, perfil, llavor, inici i dificultat. El generador anual de la versió 16 separa les tirades per sistema. Per això, una mateixa llavor pot donar lloc a esdeveniments diferents entre versions.

| Inici | 08 Perfectio | 15 Historia | 16 Excellentia |
|---|---|---|---|
| -509 | 50 / 3 / 43 | 50 / 4 / 42 | 54 / 6 / 36 |
| -264 | 30 / 51 / 15 | 29 / 43 / 24 | 40 / 45 / 11 |
| -133 | 45 / 43 / 8 | 32 / 51 / 13 | 33 / 55 / 8 |
| -49 | 50 / 45 / 1 | 36 / 44 / 16 | 37 / 59 / 0 |
| 235 | 42 / 16 / 38 | 34 / 6 / 56 | 52 / 14 / 30 |
| 376 | 61 / 17 / 18 | 23 / 12 / 61 | 58 / 24 / 14 |
| Total | 278 / 175 / 123 | 204 / 160 / 212 | 274 / 203 / 99 |

Les fallides identificades han passat de 27 a 124 i després a 0. La versió final modera la despesa en temps de crisi, ajorna els cobraments sobre una reserva mínima i permet liquidar excedents en condicions concretes. Cal comprovar si això protegeix massa la caixa. Vuit derrotes finals porten la causa de fam. Per a les altres 91 no consta una causa explícita al camp del simulador.

En els quatre nivells es registren 90, 68, 55 i 61 victòries sobre 144. Els dos nivells superiors encara no estan ordenats. El perfil diplomàtic obté 9 victòries en 48 intents, davant les 13 de Perfectio. El passiu continua amb zero. La prioritat següent és repetir aquestes dades amb més llavors i jugadors humans, especialment per a la via pacífica.

Les 96 files de Sicília s’han recalculat després de limitar la guarnició terrestre de la campanya del 264 aC. Les altres 480 utilitzen el mateix motor i la mateixa seqüència anual. La diferència entre aquestes dues compilacions del motor només afecta aquell desembarcament. El recompte de batalles del simulador agrupa l’acció naval i la resolució terrestre automàtica en una entrada.

## Campanyes i expedicions

Les quatre campanyes del perfil equilibrat en dificultat normal, llavors 1–4, han completat 1.229 torns i han acabat amb victòria. La prova exporta i torna a llegir el desat. És una mostra petita d’una sola estratègia.

A Cartago, la Gàl·lia i Macedònia s’han jugat trenta torns per partida amb deu llavors, dues polítiques i recàrrega al torn 15. La política genèrica falla els 30 objectius i l’adaptada n’assoleix 30. El resultat mostra una diferència clara entre polítiques i poca variació dins de cadascuna.

## Proves de pantalla

Chromium amb entrada tàctil simulada i WebGL per programari. La columna inferior indica la coordenada vertical del final del botó de torn. En les dotze vistes inicials no hi ha desbordament horitzontal ni botons visibles per sota de 44 píxels CSS ni text mesurat per sota de 12 píxels. Les dues darreres mides utilitzen una densitat de 3,16. La resolució adaptativa pot variar segons la càrrega.

| Pantalla CSS | Escena CSS | Escena en píxels | Límit inferior del botó |
|---|---|---|---|
| 927 × 421 | 927 × 267 | 927 × 267 | 413 |
| 320 × 568 | 320 × 205 | 320 × 205 | 499 |
| 360 × 800 | 360 × 451 | 360 × 451 | 731 |
| 375 × 812 | 375 × 463 | 375 × 463 | 743 |
| 390 × 844 | 390 × 495 | 390 × 495 | 775 |
| 412 × 915 | 412 × 566 | 412 × 566 | 846 |
| 430 × 932 | 430 × 592 | 430 × 592 | 863 |
| 768 × 1024 | 768 × 691 | 768 × 691 | 955 |
| 1366 × 768 | 1025 × 573 | 1025 × 573 | 758 |
| 1920 × 1080 | 1552 × 885 | 1552 × 885 | 1070 |
| 400 × 880 | 400 × 531 | 1264 × 1677 | 811 |
| 880 × 400 | 880 × 246 | 1892 × 528 | 392 |

La prova complementària verifica el botó enrere, la pèrdua i recuperació del context WebGL, els tres apartats de Més i l’inici de reproducció de la pista original de 16 segons. No s’ha avaluat la qualitat auditiva en altaveus reals. Aquestes comprovacions no mesuren consum, temperatura ni rendiment sostingut en un Realme GT 7 físic. Tampoc cobreixen cada panell al 200 %.

## Fitxers per revisar

- [Escenaris finals](ESCENARIS.csv), [campanyes completes](CAMPANYES.csv) i [expedicions](REGIONALS.csv)
- [Escenaris d’Historia](../historia/ESCENARIS.csv) i [referència de Perfectio](../../revisions/perfectio/ESCENARIS.csv)
- [Proves de pantalla](ui.log), [interacció](INTERACCIO.log) i [estat de l’auditoria](AUDITORIA.md)
