# Equilibri de la conquesta (11/12/2026)

Agent: equilibri. Punt de partida: després de `CORRECCIONS-CONQUESTA.md` i `CORRECCIONS-ECONOMIA.md`, la política *warmonger* i la *balanced* conquerien tot el mapa terrestre (≈29 regions) abans de l'any 0, amb una ràtio mitjana d'atac de 3,5–5,5:1. Massa ràpid i massa fàcil.
Mesures: `node scripts/sim-equilibri.mjs --policy <warmonger|balanced|builder> --seeds 5 [--neglect]` (motor real, 753 aC → 476 dC, llavors 1–5). Dades en brut al scratchpad de la sessió (`.../equilibri/antes`, `t4`, `neglect2`). El nombre de regions inclou Roma.

## Objectius de disseny (no són fets històrics) [VALIDAR amb una font si es volen citar]
Referència: el Laci i el centre d'Itàlia cap al 350 aC, la península cap al 270 aC, les primeres províncies d'ultramar als segles III–II aC i la major part del Mediterrani cap al 30 aC.
Traduït a regions en mà (incloent-hi Roma) per a un jugador *equilibrat*:

| | −500 | −300 | −150 | −30 | 100 | 476 |
|---|---|---|---|---|---|---|
| objectiu *balanced* | 4–6 | 7–10 | 13–17 | 18–22 | 21–25 | 18–25 |
| objectiu *warmonger* (pot superar la història un xic) | 5–9 | 10–13 | 16–19 | 20–24 | 24–27 | 22–27 |
| objectiu *builder* (clarament més lent) | 3–5 | 4–6 | 8–12 | 10–15 | 12–17 | 12–17 |

A més: ràtio mitjana d'atac prop d'1,5–2,5; el *warmonger* ha de perdre batalles de tant en tant (objectiu 75–90 % de victòries); un jugador descuidós ha de perdre províncies (revoltes) i el que no cuida el poble, no avançar.

## Què s'ha canviat i per què

Tot és dades/constants a `src/game/expansion.ts` (`expansionRules`) i funcions pures; no es toca el que van arreglar `fix-conquesta` i `fix-economia` (opcions de sotmetre, pacificació, guarnició compartida, marxa per etapes, diners).

1. **Resistència de les regions** (`resistance()` → `campaignStrength` a `src/systems/world.ts`). La força de campanya d'una plaça es multiplica per quatre factors, visibles en una línia a la fulla d'atac («Resistencia del enemigo +N %…»):
   - **Distància** a Roma (passos per terra i mar): +10 % per pas a partir del primer, amb sostre +100 %.
   - **Potència**: Cartago ×1,5; Macedònia, selèucides, Egipte i Pàrtia/sassànides ×1,4; Pont ×1,3; samnites, gals, germans, gots i huns ×1,2.
   - **Època**: les corbes de força de les regions es van calibrar per a un exèrcit romà molt més petit que el que dóna l'economia (Roma té 15–30× la força «de dades»). La corba d'època (×1,8 al 753 aC, ×2,8 al 509 aC, ×2,2 al 380 aC, ×1,65 al 264 aC, ×1,2 al 133 aC, ×1 des del 27 aC) recupera la raó de forces prevista: Itàlia resisteix generacions (guerres samnites, Pirros) i després Roma s'imposa per organització.
   - **Coalició**: cada regió que Roma té per sobre de 4 alarma els veïns i suma +3,5 % (sostre +70 %). Fa que l'expansió es frenà a si mateixa i que qui corre es trobi amb més resistència.
2. **Administració** (`adminCost()`, `SubjectRegion.admin`, `resolveSubjectsYear`). Cada província costa cada any `3 + 2,5 × distància` denaris (×(1 + 3 % per província ja tinguda)), descomptats del tribut. Les províncies llunyanes poden costar més del que paguen (queden el rendiment en recursos i els passius). Apareix a la crònica («Administrar las provincias lejanas cuesta N denarios más…»).
3. **Cansament de guerra** (`weariness` a l'estat del món, opcional). Cada ofensiva suma 10 (+5 si es perd), baixa 2 cada any. Efecte: −1 de felicitat cada 12 punts (mod del sistema `world`), i amb ≥ 50 el Senat perd 1 d'influència l'any. Avís a la crònica en creuar 30 i línia a la fulla d'atac. Una defensa no cansa.
4. **Estació de campanya** (`offensives`, `seasonLimit`). Màxim d'ofensives obertes per any segons l'època: 1 (èpoques 0–1), 2 (2–3), 3 (4–6). Es rebutja a `battle-confirm` amb un avís («Ya has abierto N ofensiva(s) este año…») i es mostra a la fulla d'atac.
5. **Ja existents i no tocats**: el límit d'unitats per exèrcit (400 × bonus) fa de límit de mà d'obra al camp de batalla; el límit de ciutats per cultura (`maxCities`) i la pèrdua de lleialtat per sobreextensió; la lleialtat i la guarnició de `fix-conquesta`.

Descartat: subministrament en marxes llargues (la marxa per etapes ja hi és) i una caiguda d'estima automàtica (la coalició fa aquest paper sense tocar la diplomàcia, que és d'un altre agent).

## Abans / després (5 llavors, regions en mà)

Abans = codi de `eff1ba0`. Després = aquest canvi. «Roma cau» = llavors en què la partida acaba abans del 476 o es queda sense regions.

### Abans
| Política | −500 | −300 | −150 | −30 | 100 | 300 | 476 | Atacs guanyats/perduts (% victòries) | Ràtio | Revoltes | Denaris finals | Puntuació | Roma cau |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| warmonger | 9.2 | 15.0 | 19.0 | 25.8 | 29.0 | 28.6 | 29.0 | 58/2.2 (96 %) | 4.61 | 30 | 3028 | 6441 | 0/5 |
| balanced | 7.0 | 15.0 | 19.0 | 23.4 | 28.8 | 28.8 | 28.8 | 62/0.0 (100 %) | 4.66 | 34 | 15931 | 6762 | 0/5 |
| builder | 4.8 | 11.8 | 14.4 | 16.2 | 18.4 | 19.8 | 19.8 | 46/0.0 (100 %) | 3.86 | 26 | 46763 | 5703 | 1/5 |
| builder (sense les llavors on Roma cau) | 6.0 | 14.8 | 18.0 | 20.2 | 23.0 | 24.8 | 24.8 | 57/0.0 (100 %) | 4.83 | 33 | 58420 | 6940 | 1/5 |

### Després
| Política | −500 | −300 | −150 | −30 | 100 | 300 | 476 | Atacs guanyats/perduts (% victòries) | Ràtio | Revoltes | Denaris finals | Puntuació | Roma cau |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| warmonger | 9.2 | 12.8 | 17.4 | 21.2 | 25.4 | 25.6 | 26.6 | 43/4.0 (92 %) | 1.64 | 18 | 5729 | 6674 | 0/5 |
| balanced | 6.0 | 6.4 | 14.8 | 19.6 | 22.2 | 22.6 | 23.4 | 40/1.2 (97 %) | 2.43 | 17 | 36486 | 6515 | 0/5 |
| builder | 3.2 | 4.8 | 9.6 | 11.6 | 13.0 | 13.6 | 13.0 | 22/0.0 (100 %) | 2.42 | 10 | 34463 | 5129 | 1/5 |
| builder (sense les llavors on Roma cau) | 4.0 | 6.0 | 12.0 | 14.5 | 16.2 | 17.0 | 16.2 | 28/0.0 (100 %) | 3.03 | 12 | 43044 | 6222 | 1/5 |

### Després, jugador descuidat (tria Província i no deixa mai guarnició; 3 llavors, només warmonger i balanced)
| Política | −500 | −300 | −150 | −30 | 100 | 300 | 476 | Atacs guanyats/perduts (% victòries) | Ràtio | Revoltes | Denaris finals | Puntuació | Roma cau |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| warmonger | 9.0 | 12.7 | 17.7 | 21.3 | 25.7 | 26.0 | 26.3 | 76/4.0 (95 %) | 4.13 | 51 | 7635 | 6677 | 0/3 |
| balanced | 6.3 | 9.3 | 14.7 | 17.3 | 21.7 | 22.0 | 23.7 | 93/0.7 (99 %) | 3.54 | 70 | 20041 | 6548 | 0/3 |

## Com s'ha de llegir
- **Ritme**: el *warmonger* passa de 9/15/19/26/29 regions (−500/−300/−150/−30/100) a 9/13/17/21/25; el *balanced* de 7/15/19/23/29 a 6/6/15/20/22; el *builder* de 5/12/14/16/18 a 3/5/10/12/13. L'ordre warmonger ≥ balanced ≥ builder es manté a cada data. Cap política arriba ja a les 29 regions: les més llunyanes (est, nord) queden fora d'abast. Itàlia ja no cau sencera en 40 anys: el *balanced* es queda a 6 regions fins al voltant del −300, quan la corba d'època baixa prou perquè ataqui.
- **Ràtio**: 4,6 → 1,6 (warmonger), 4,7 → 2,4 (balanced), 3,9 → 2,4 (builder). Ara el warmonger ataca a ràtios d'1,1–2 i hi ha derrotes (≈ 4 per partida).
- **Victòries**: warmonger ≈ 92 % (objectiu 75–90 %: una mica per sobre). El simulador veu la força exacta de l'enemic i escull la millor tàctica; un jugador real, amb la forquilla ±30 % dels exploradors, en perdrà més. No s'ha forçat més: [no confirmat amb una persona jugant].
- **Revoltes**: 30/34/26 → 18/17/10 de mitjana (menys regions, menys revoltes). El jugador descuidat en té 51 (warmonger) i 70 (balanced) en 3 llavors, 3–4 vegades més que el prudent; el simulador reconquereix sense cost, així que el nombre de regions no s'enfonsa.
- **Caixa i puntuació**: sense col·lapse (mínim de denaris ≥ 28 mitjà en el *builder*, ≥ 91 en els altres); puntuació final: warmonger 6441 → 6674, balanced 6762 → 6515, builder 5703 → 5129 (sense la llavor perduda 6940 → 6222).
- **Roma cau**: només la llavor 5 del *builder* (any −502), igual abans que després: és una derrota defensiva (1 defensa perduda), que no s'ha tocat. Sense aquesta llavor el *builder* queda a 4/6/12/15/16 (abans 6/15/18/20/23).
- **Cansament**: a les polítiques del simulador gairebé no passa de 10–20 perquè ataquen poc i amb temps; és sobretot una regla per al jugador humà que encadena ofensives. **Estació**: tampoc no talla el simulador (mai obre dues ofensives el mateix any a les èpoques 0–1). Els dos tenen proves, però no han mogut els números de la taula.

## Proves
- `src/game/expansion.test.ts` (resistència: distància, potències, època, coalició; administració i tribut net; cansament, estació i validació de partides v5 sense camps nous).
- `src/systems/expansion.test.ts` (força de campanya amb coalició, ofensiva suma cansament i avisa, defensa no cansa, mod de felicitat i descans anual, Senat, estació rebutja `battle-confirm`, avisos de la fulla).
- Ajust a `src/systems/audit.test.ts`: l'exèrcit de prova passa de 55 a 120 homes perquè el Laci és més dur.
- `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` (651 proves, 56 fitxers) en verd el 11/12/2026.

## Revisió visual
Fulla «Elegir fuerza de ataque» a 375×812 i 360×740 (Chrome headless sobre `vite preview`, port 5251): el text real de resistència («Resistencia del enemigo +80 %…») cap sense desbordament; els avisos d'estació i de cansament s'han comprovat injectant les mateixes cadenes al DOM (no s'ha forçat un estat de partida): cap desbordament horitzontal.

## No confirmat / pendent
- Els objectius de la taula són de disseny, no de fonts històriques [VALIDAR].
- Victòries del *warmonger* 92 % (objectiu 75–90 %).
- Cap prova amb una persona jugant: tot el ritme surt del simulador (el *builder* i el *balanced* tenen un efecte de llindar: el *balanced* salta de 6 a 15 regions quan la corba d'època baixa del llindar d'atac d'1,3).
- La caiguda de Roma de la llavor 5 del *builder* (−502) ve d'abans; només s'ha vist que perd 1 defensa (`defLost`), no la causa.
- Línia de base «descuidat» no repetida: la de `CORRECCIONS-CONQUESTA.md` (51/62 revoltes, 3 llavors) és amb el codi anterior.
