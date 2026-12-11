# Correccions de conquesta (11/12/2026)

Agent: fix-conquesta. Abast: conquesta, províncies, setges i moviment (QA `qa/test-guerra.md`, punts 1, 3, 4, 10, 11 i la troballa de l'annexió automàtica).
Mesures amb `node scripts/sim-conquesta.mjs --seeds 3` (política *warmonger* i *balanced*, llavors 1–3, 753 aC → 476 dC, motor real). Dades en brut al scratchpad de la sessió (`.../fix-conquesta/base/antes.json`, `despres/despres2.json`, `despres/neglect3.log`).

## Què s'ha canviat

1. **Opcions de sotmetre** (`src/game/settlement.ts`, `src/systems/conquest.ts`, pàgina `settle`). Vèncer ja no fa la regió província: la plaça queda «per decidir» (`world.settling`) i en tancar la batalla s'obre una fulla amb set sortides, cadascuna amb icona, cost i efecte: Província, Reino cliente, Aliado, Saquear, Arrasar, Declarar libre, Tomar rehenes. Vàlid també per a la rendició d'un setge. Si el jugador no decideix, a l'any següent passa a província amb avís a la crònica.
   Efectes: cliente i rehenes no ocupen la plaça (fuerza ×0,6 / ×0,7) i donen treva amb la potència (20 / 12 anys; `world.truce`, la IA no hi fa ejércitos); cliente paga indemnització; saquear dona botí (denaris, blat, ferro) i deixa la província ressentida (lleialtat 30); arrasar deixa la plaça lliure amb fuerza ×0,15 (Senat −5); declarar lliure dona glòria +3 i Senat +4. [VALIDAR: els valors són de joc, no de fonts històriques.]
2. **Bucle de revoltes.**
   - La guarnició d'una ciutat compta ara: soldats a la plaça + 50 % dels exèrcits de regions veïnes + una part (30 %, repartida entre ciutats, com a màxim la meitat del que demana cada una) de la guarnició de Roma.
   - Període de pacificació de 8 anys amb el càstig per guarnició curta al 35 %; fins al 60 % de la guarnició demanada no hi ha càstig (abans, qualsevol falta feia −8,5/any).
   - «Dejar guarnición» a la fulla de resultat, a la fitxa de la regió i a Províncies: deixar N soldats d'un exèrcit que ja és a la plaça, o enviar N des de Roma (es forma un destacament i marxa amb el seu ETA).
   - Avisos: «necesita N soldados» a cada opció del resultat, «Guarnición corta: faltan N soldados» a la fitxa de la regió i a Províncies, i línia de crònica quan la lleialtat creua 45 amb guarnició curta.
3. **Distància.** Només ataca qui és en una regió veïna de l'objectiu. La resta té els botons «Marchar a <frontera> · N años» i «Marcha forzada · M años» (amb les baixes i moral de la marxa forçada ja existent); avís si no tenen línia de subministraments. El botí arriba quan hi arriba l'exèrcit, perquè la batalla és després de la marxa. Si no hi ha cap plaça pròpia a tocar, el joc ho diu i no deixa atacar.
4. **Tope d'exèrcit.** La «Guarnición de Roma» ataca només com a destacament de com a màxim el tope d'un exèrcit sense general (400 × bonus); pot atacar directament només si l'objectiu és veí de Roma; si no, forma un destacament i marxa.
5. **Setges.** El ritme ja no és sempre 3 anys: es compara la força de l'exèrcit amb la de la plaça en la mateixa escala (fuerza × `campaignUnit` × terreny), entre ×0,4 i ×2,5. El cost de blat passa de 12 + 0,2/soldat a 15 + 0,5/soldat. La rendició ofereix el mateix menú de sortides (ja no és sempre «aliada»).

## Mesures (3 llavors)

### Abans (codi anterior)
| Política | Llavor | -700 | -500 | -300 | -100 | 0 | 200 | 476 | Màx. | Revoltes | Batalles d'atac (guanyades/perdudes) | Ràtio mitjana |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| warmonger | 1 | 1 | 7 | 9 | 9 | 7 | 7 | 6 | 13 | 1792 | 1796/7 | 22.16 |
| warmonger | 2 | 3 | 1 | 10 | 8 | 8 | 7 | 6 | 13 | 1852 | 1856/9 | 22.24 |
| warmonger | 3 | 1 | 1 | 8 | 8 | 10 | 8 | 8 | 12 | 1869 | 1875/3 | 22.13 |
| balanced | 1 | 1 | 2 | 2 | 2 | 1 | 2 | 2 | 4 | 351 | 351/1 | 36.84 |
| balanced | 2 | 2 | 2 | 3 | 1 | 2 | 2 | 2 | 4 | 383 | 383/1 | 34.78 |
| balanced | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 2 | 2/1 | 1.58 |

### Després (jugador prudent: tria Província i deixa la guarnició que es demana)
| Política | Llavor | -700 | -500 | -300 | -100 | 0 | 200 | 476 | Màx. | Revoltes | Batalles d'atac (guanyades/perdudes) | Ràtio mitjana |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| warmonger | 1 | 4 | 10 | 15 | 26 | 29 | 29 | 29 | 29 | 19 | 47/2 | 4.36 |
| warmonger | 2 | 4 | 9 | 15 | 26 | 29 | 29 | 29 | 29 | 20 | 49/4 | 4.48 |
| warmonger | 3 | 5 | 9 | 15 | 24 | 29 | 29 | 29 | 29 | 51 | 79/0 | 5.12 |
| balanced | 1 | 3 | 7 | 15 | 21 | 27 | 28 | 28 | 28 | 16 | 43/0 | 3.82 |
| balanced | 2 | 4 | 7 | 15 | 23 | 26 | 29 | 29 | 29 | 38 | 66/1 | 5.54 |
| balanced | 3 | 4 | 7 | 15 | 19 | 27 | 29 | 29 | 29 | 41 | 69/0 | 4.71 |

### Després, jugador descuidat (tria Província i no deixa mai guarnició)
| Política | Llavor | -700 | -500 | -300 | -100 | 0 | 200 | 476 | Màx. | Revoltes | Batalles d'atac (guanyades/perdudes) | Ràtio mitjana |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| warmonger | 1 | 4 | 8 | 15 | 26 | 29 | 29 | 29 | 29 | 54 | 82/1 | 6.75 |
| warmonger | 2 | 3 | 9 | 15 | 26 | 28 | 29 | 29 | 29 | 47 | 77/3 | 5.87 |
| warmonger | 3 | 4 | 9 | 15 | 26 | 29 | 29 | 29 | 29 | 51 | 79/4 | 6.32 |
| balanced | 1 | 4 | 7 | 15 | 22 | 26 | 29 | 29 | 29 | 76 | 104/0 | 4.8 |
| balanced | 2 | 3 | 7 | 15 | 24 | 28 | 29 | 29 | 29 | 48 | 77/0 | 5.28 |
| balanced | 3 | 4 | 7 | 14 | 23 | 27 | 29 | 29 | 29 | 61 | 89/1 | 5.43 |

Mitjanes (llavors 1–3):

| | Revoltes abans | Revoltes després | Revoltes descuidat | Regions finals abans | després |
|---|---|---|---|---|---|
| warmonger | 1838 | 30 | 51 | 6.7 | 29.0 |
| balanced | 245 | 32 | 62 | 1.3 | 28.7 |

## Com s'ha de llegir
- **Abans** el joc perdia i reconquistava la mateixa regió més de 1.800 vegades (warmonger) i mantenia 2–8 regions al final. **Després** la bola de neu s'acaba: es mantenen 28–29 de 29 regions.
- Les revoltes que queden (16–51 en 1.200 anys de joc) són esporàdiques i es reconquereixen, no un cicle anual. El jugador descuidat en té més, però la diferència és moderada perquè la guarnició de Roma en cobreix la meitat i el simulador reconquereix sense cost.
- **Alerta d'equilibri (no és de la meva àrea):** amb la conquesta sostenible, els dos jugadors simulats prenen tot el mapa terrestre abans de l'any 0. La ràtio mitjana de batalla és ara 3,5–5,5:1 (abans 22–37:1, perquè el simulador atacava amb tota la milícia). Qui toqui l'equilibri (`equilibri`/`fix-economia`) hauria de revisar-ho: ara cal fer més costosa la guerra (manteniment de legions fora de Roma, escassetat de regions atacables per època).
- Naval: les campanyes per mar no s'han tocat (les fa `fix-batalla`); el simulador no les juga.

## Proves
`src/game/settlement.test.ts`, `src/systems/conquest.test.ts` (noves) i ajustos a `world.test.ts`, `audit.test.ts`, `sieges.test.ts`, `trade.test.ts` (game), `battle-war.test.ts`.
