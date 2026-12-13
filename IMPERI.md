# Roma Aeterna · Govern, combat i llegat

13 de desembre de 2026 · Revisió acumulativa sobre `roma-aeterna-4e8c22d-jugabilitat-final.zip`

El joc continua en castellà. Aquest informe i la [galeria de 29 captures](docs/IMPERI-CAPTURES.html) descriuen la nova revisió. El tancament de jugabilitat, els informes anteriors i les 44 captures de l’etapa anterior es conserven com a antecedents. Les xifres de les versions anteriors no s’han sobreescrit.

## Com provar-la en cinc minuts

1. Obre **Más → Gobierno de Roma**. Escull una mesura i una orientació. Revisa els efectes i el termini de la decisió.
2. Encarrega una pedrera. En tancar l’any, obre **Avanzar hasta… → Fin de obra**. Si apareix una urgència, la partida s’atura abans.
3. En una defensa terrestre, reforça una ala, flanqueja i observa la fatiga durant el xoc. Canvia de sector o compromet la reserva. **Resolución rápida** fa les tres fases amb ordres predeterminades.
4. A **Gobierno de Roma → Crónica de Roma**, mou el selector o reprodueix l’evolució. Per veure un territori extens des del primer torn, tria l’escenari del 49 aC. La reproducció necessita almenys dos registres.

## Les dotze prioritats

| Ordre | Canvi aplicat | Abast i límits |
|---|---|---|
| 1 | Rivals que recorden l’última tàctica victoriosa per facció durant dotze anys i reforcen la zona atacada i les veïnes. Els fronts simultanis i l’alarma exterior afavoreixen la coordinació contra places desprotegides. | Són regles deterministes i probabilitats de resposta. Amb més de cinc territoris, les ratxes atreuen més reserves. Una derrota talla la ratxa i una guerra civil atura aquest reforç. No s’aplica a la dificultat inicial. |
| 2 | Sis opcions d’avanç per obra, estudi, economia, política, perill o qualsevol novetat important. | Cada any passa pel motor normal. Les urgències i el màxim configurat tenen preferència. Els informes continuen al diari. |
| 3 | Sis orientacions excloents amb beneficis i renúncies. El compromís dura 25 anys i es manté fins que decideixes canviar-lo. | El joc conserva l’arbre tecnològic i els edificis anteriors. L’especialització modifica rendiments i riscos, sense eliminar contingut adquirit. |
| 4 | Despeses de conservació, distància, corrupció, desgast reparable i dependència del blat importat. En èpoques tardanes es pot devaluar la moneda. | La devaluació aporta 300 denaris si en queden menys de 500. Durant deu anys redueix els impostos un 12 % i la felicitat dos punts. És una representació simplificada de la inflació. |
| 5 | Els generals victoriosos acumulen suport. El jugador disposa de tres anys per concedir honors o rellevar el comandament. Hi ha rescat de captius i risc de secessió. | El conflicte intern dura vuit anys. Les ciutats antigues amb lleialtat inferior a 20, sense governador, milícia ni guarnició, poden separar-se després d’un desastre o durant la guerra civil. Les demandes de poder es resolen amb honors o relleu. |
| 6 | Dues mesures alternatives per a cadascuna de les set èpoques. | Les 14 mesures combinen producció, fiscalitat, comerç, lleialtat, exèrcit i control polític. Es pot tornar a triar en canviar d’època. |
| 7 | Conseller que explica la urgència i enllaça amb l’acció. El menú inicial agrupa temporalment les opcions menys necessàries. | Es pot desplegar tot des del primer torn. El menú complet reapareix durant els primers deu anys o abans si escau. |
| 8 | Desplegament per esquerra, centre i dreta. Moral i fatiga per sector, reserva d’un sol ús, retirada, persecució, estendards, captius i resolució ràpida. | Tres fases. Cada sector altera la força i les baixes. Es mantenen les tàctiques avançades i les ordres navals pròpies. No hi ha moviment lliure d’unitats dins del camp de batalla. |
| 9 | Al fòrum, estendards i espurnes després d’una victòria, senyals de fum en crisi greu. | S’afegeixen als habitants, vehicles, obres, monuments, meteorologia i nit de la ciutat anterior. No hi ha propagació física d’incendis. |
| 10 | Calçades progressives entre places romanes consolidades després de la Via Àpia, trànsit a les rutes, formacions ampliades, pols als setges, accés a govern i crònica. | Es reutilitzen el relleu, boscos, rius, ports i assentaments 3D. El tint estacional és un cicle visual de quatre torns. Es respecta el moviment reduït en les animacions noves del mapa. |
| 11 | Atles reproduïble amb màxim territorial, canvis de domini, comandaments, successions, obres, crisis i decisions. Accessible en qualsevol moment i als dos desenllaços. | Registre acotat a 128 instantànies, màxim separat i 64 esdeveniments, a més de l’historial del consell. El mapa és esquemàtic. Els desats antics comencen el registre amb els territoris disponibles. |
| 12 | Set notes històriques contextuals entre la monarquia i el baix imperi. | Contrasten la partida i els fets documentats a [Fonts de jugabilitat](docs/FONTS-JUGABILITAT.md). La cronologia dels reis s’identifica com a incerta. Les opcions, percentatges i conseqüències són regles de joc. |

## Validació tècnica

La revisió manté el format v5. La càrrega inicialitza el registre si falta i rebutja les dades noves invàlides. Els tests cobreixen migració, compatibilitat, combat manual i ràpid, els límits d’avanç, coalicions, rivalitat, successió, rescats, secessió, decadència i reparació. També s’han eliminat tres importacions sense ús de l’script de simulació per validar tot el projecte amb ESLint.

| Comprovació | Resultat |
|---|---|
| TypeScript · `npx tsc --noEmit` | Correcte |
| ESLint · `npm run lint` | Correcte, inclosos els scripts |
| Vitest · `npx vitest run` | 843 proves superades en 74 fitxers |
| Compilació · `npm run build` | Correcta |
| Navegador | Chromium amb SwiftShader, controls tàctils, 360 × 740 fosc, 375 × 812 clar i fosc i 412 × 906 fosc amb escala 1264/412 |
| Realme GT 7 emulat | Captures de 1.264 × 2.780 píxels. Llenç 3D de ciutat de 1.264 × 1.730 i de mapa de 1.257 × 1.767 en les vistes mesurades. La interfície ocupa part de la pantalla. |
| Desats anteriors | Càrrega de partida v5, amenaça etrusca, missió, victòria i derrota. Crònica accessible als dos finals. |

Les proves de navegador han fet servir un servidor local i han omès el treballador de servei. No s’han mesurat temperatura, bateria ni fluïdesa en un Realme físic. No s’ha publicat ni desplegat el joc.

## Equilibri

| Mostra | ZIP anterior · victòries / empats / derrotes | Revisió actual |
|---|---|---|
| [18 escenaris curts](docs/imperi-curtes.csv) | 15 / 3 / 0 | 9 / 6 / 3 |
| [45 partides de contrast](docs/imperi-contrast.csv) | 19 / 17 / 9 | 12 / 19 / 14 |
| [24 partides de perfils alternatius](docs/imperi-perfils.json) | 9 / 6 / 9 | 7 / 7 / 10 |

Els resultats curts són més exigents. A l’escenari del 235 cap de les tres polítiques de la primera mostra no aconsegueix la victòria. Convé observar si la pressió fiscal i els objectius de frontera s’entenen prou aviat. La comparació inclou els canvis en les decisions dels jugadors automàtics. No permet aïllar l’efecte d’una sola regla ni saber si un jugador humà ho trobarà divertit.

A les [sis campanyes llargues](docs/imperi-llargues.csv), tres polítiques amb dues llavors cadascuna, totes sis arriben al 476. Els jugadors automàtics guanyen 1.686 combats i en perden 162. La taxa de victòries baixa del 93,08 % del [lliurament anterior](docs/llargues.csv) al 91,23 %. Encara és alta. Els jugadors automàtics calculen les probabilitats, escullen tàctiques i poden evitar combats desfavorables. Aquesta taxa mesura els combats que han acceptat, no tots els enfrontaments possibles.

## Reproducció

Descomprimeix el projecte i obre una terminal a l’arrel, al costat de `package.json`. Entorn utilitzat amb Node 24 i les dependències del projecte.

```bash
npm ci
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
npm run dev
```

Per repetir les simulacions, fes servir una còpia del projecte. Els tres primers scripts escriuen als fitxers històrics `docs/curtes.csv`, `docs/contrast.csv` i `docs/perfils.json`. Els resultats d’aquesta revisió s’han separat amb el prefix `imperi-`.

```bash
node scripts/playtest.mjs
node scripts/playtest.mjs check
node scripts/playtest.mjs profiles
node scripts/sim.mjs --seeds 2 --no-fast --out docs/repeticio
```

El ZIP conté el codi font, els recursos, la documentació i les proves del projecte. No inclou dependències instal·lades ni el directori de compilació. Es conserven la configuració de Vite, el fitxer de bloqueig, les dependències i els fluxos de treball anteriors.
