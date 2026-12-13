# Roma Aeterna · El destí de Roma

13 de desembre de 2026 · Versió acumulativa sobre `roma-aeterna-4e8c22d-imperi.zip`

El joc continua en castellà. S’han conservat les entregues anteriors amb els seus informes i captures. [Galeria d’aquesta revisió](docs/NEXUS-CAPTURES.html) · [Dades finals](docs/NEXUS-SIMULACIONS.csv) · [Primera tanda abans d’ajustar els tres escenaris](docs/NEXUS-ABANS-AJUST.csv).

## Què es pot provar ara

Entra a **Más → El destino de Roma**. En una partida nova de l’any 49 aC, tria **Hegemonía militar**, obre **Casa y sucesión** i escull un llinatge. Especialitza una província i comprova el seu efecte a la fitxa. La mateixa pantalla permet activar la música, l’estalvi de bateria i ajustar la pressió exterior i fiscal. En una batalla terrestre, prova de reforçar una ala, avançar i carregar. Al torn següent es pot canviar de sector i replegar la línia.

## 1. Jugabilitat i equilibri

- Els rivals poden preparar fins a tres campanyes i revisen les oportunitats cada tres anys. Prioritzen els territoris d’origen i les fronteres amb suport d’altres places pròpies. Les aliances, la mediació i les places ocupades segueixen limitant les conquestes.
- Les ratxes de victòries romanes poden mobilitzar més reserves. Es manté la protecció de la dificultat inicial davant el reforç per ratxa.
- Quan hi ha més de cinc ciutats subjectes, el tresor paga un recàrrec progressiu sobre la part que supera els 10.000 denaris. En el nivell normal, el màxim és el 2,4 % de l’excés. La pantalla mostra l’estimació i el balanç anual n’identifica el càrrec.
- Les fires premien les entregues comercials. Les demandes de frontera depenen del veïnatge i de la relació entre pobles. Un conflicte pendent frena l’avanç automàtic.
- A les noves partides de Cèsar cal conservar almenys 20 territoris al final, a més de les altres condicions. Les antigues mantenen l’objectiu amb què es van crear. El 264 aC s’ha reduït un 22 % la força inicial de Sicília. El 376 la primera legió comença a la Gàl·lia Cisalpina.

## 2. Profunditat estratègica

| Sistema | Benefici i cost |
|---|---|
| Objectius | Escull entre 22 territoris, 4 destins comercials amb 3.000 denaris, 4 pactes amb popularitat de 65 o 8 ciutats amb integració mínima del 80 %. Cal mantenir la meta durant 12 tancaments seguits sense guerra civil. La victòria d’objectiu dona 100 de glòria una vegada i queda a la crònica. La campanya continua i el resultat final de l’escenari és independent. |
| Diplomàcia | Davant un ultimàtum, pots compensar el veí o assumir un embargament de vuit anys. La relació immediata canvia i es torna a calcular al tancament. Es mantenen els avisos de traïció previs. |
| Família | El matrimoni costa 150 denaris. La casa mercantil afavoreix el comerç, la senatorial la felicitat i la provincial la lleialtat. Un fill o hereu adoptat conserva el pacte. Un general o l’absència d’hereu el trenquen. |
| Guerra civil | Una secessió crea una força rebel territorial. Durant el conflicte pot arrossegar una plaça veïna amb lleialtat baixa, sense govern, milícia ni forces que la protegeixin. |
| Ciutats | Graner, port sec o escola. Cada especialització costa 100 denaris i 3 de manteniment anual. El benefici d’un mateix ofici s’acumula fins a cinc vegades. Perdre el territori extingeix el benefici. |
| Batalles | Avançar millora la càrrega i exposa a més baixes. Replegar afavoreix la resistència. La posició central conserva els valors de referència. Es pot combinar la profunditat amb els tres sectors. |

## 3. Imatge, ciutat i so

Les obres mostren bastides i, quan hi ha prou torns, fases de construcció. Alguns edificis públics incorporen pòrtics segons l’època. Les crisis mostren flames i fum al fòrum. Les successions familiars activen estendards. Al mapa s’han reforçat els contorns romans, les files de tropes i el moviment de les formacions. La música sintetitzada és opcional, canvia amb la crisi i se suspèn quan s’oculta la pestanya.

## 4. Ús en mòbil

Un consell contextual acompanya l’elecció d’objectiu, l’orientació i el seguiment. Els controls agrupen les decisions per tema. L’estalvi de bateria atura la música quan s’activa i utilitza el mode gràfic reduït del joc. Les 26 captures mostren proves tàctils amb Chromium i SwiftShader en temes clar i fosc. El perfil d’alta resolució emula el Realme GT 7 a 1.264 × 2.780 píxels. Les captures corresponen a la revisió funcional prèvia al darrer ajust de tres escenaris. Els marcadors, els textos dels objectius o les posicions inicials poden variar en la compilació final.

## 5. Validació i límits

TypeScript i ESLint han passat, inclosos els scripts. Vitest ha superat 853 proves en 75 fitxers i la compilació de producció ha acabat correctament. S’ha corregit la recuperació del valor que indica que mai s’ha enviat una ambaixada. Cinc desats anteriors han superat el cicle de lectura, escriptura i nova càrrega.

En cada tanda s’han simulat 216 partides d’escenari i sis campanyes llargues. La segona repeteix les mateixes llavors i estratègies. Les dues tandes no són 444 casos independents. Cada simulació ha inclòs la càrrega del desat final.

| Inici | Abans de l’ajust · victòries / empats / derrotes | Versió final · victòries / empats / derrotes |
|---|---|---|
| 509 aC | 30 / 5 / 1 | 30 / 5 / 1 |
| 264 aC | 2 / 22 / 12 | 2 / 22 / 12 |
| 133 aC | 16 / 19 / 1 | 16 / 19 / 1 |
| 49 aC | 36 / 0 / 0 | 22 / 14 / 0 |
| 235 | 10 / 13 / 13 | 10 / 13 / 13 |
| 376 | 9 / 5 / 22 | 9 / 8 / 19 |
| **Total** | 103 / 64 / 49 | 89 / 81 / 46 |

En les sis campanyes llargues, tots els perfils arriben al 476. Guanyen 1.758 combats i en perden 204. La taxa de victòries dels combats acceptats baixa del 91,23 % de la versió anterior al 89,60 %. Continua sent elevada. Els jugadors automàtics trien quins combats accepten i la mostra no representa totes les decisions humanes.

L’ajust de Cèsar evita la victòria automàtica de tota la mostra i el del 376 redueix les derrotes de 22 a 19. A Sicília, reduir la força inicial no canvia el repartiment final. Caldria observar per separat la decisió de desembarcar, el manteniment del territori i la solvència després de la conquesta. El balanç de Cartago continua pendent. Les simulacions són una prova de regressió, no una mesura directa de diversió.

S’han comprovat les 47 referències a escenes del guió de la revisió històrica anterior. Llinatges, especialitzacions, objectius i avantatges són alternatives de joc. No s’ha fet una verificació historiogràfica independent de totes les dates. No s’han fet sessions amb jugadors humans ni mesures de bateria o temperatura en un telèfon físic.

**Abast de l’esforç mitjà.** Les cases familiars es representen amb pactes i successions, sense un arbre genealògic complet. Els rebels tenen força i territori locals, sense una IA diplomàtica separada. El combat té sectors i profunditat, sense desplaçament lliure. Les flames i la reconstrucció són efectes visuals, sense simulació de propagació ni destrucció física. Els contorns del mapa reutilitzen la cartografia existent. La guia contextual complementa el tutorial. La música és una peça procedural de dues variants. L’auditoria d’exploits cobreix els casos provats, sense garantir que no hi hagi altres estratègies dominants.

## Reproducció local

Descomprimeix el ZIP i executa les ordres a l’arrel del projecte amb Node 24. Per jugar, utilitza la ruta local de Vite acabada en `/roma-aeterna/`. La simulació escriu sense capçalera les columnes de l’arxiu de resultats. Cada fila es pot identificar per l’any inicial, el perfil i la llavor.

```bash
npm ci
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
node scripts/nexus.mjs > repeticio.csv
npm run dev
```

El paquet conserva les dependències, la configuració de compilació i els fluxos de treball anteriors. No conté les dependències instal·lades ni la compilació local. No s’ha publicat el joc.
