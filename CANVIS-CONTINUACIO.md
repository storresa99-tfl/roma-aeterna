# Continuació de Roma Aeterna · b1b0939 refinat

El paquet parteix del ZIP `roma-aeterna-b1b0939-refinat.zip`. Inclou el projecte complet, els canvis previs i les dues tasques pendents que es detallen a continuació.

| Canvi | Què es pot fer | Fitxers | Verificació |
| --- | --- | --- | --- |
| Cessions territorials | En una negociació pots oferir una regió, demanar-ne una o intercanviar-les i combinar-ho amb altres clàusules. La fitxa mostra la probabilitat d’acceptació i explica quines places són elegibles. L’acord canvia el propietari de les regions, actualitza les províncies i genera un informe amb accés al mapa. | `src/game/diplomacy.ts`, `src/systems/politics.ts`, `src/systems/territory-deals.ts`, `src/ui/diplomacy-panel.ts`, `src/ui/diplo.css` | Proves de cessió bilateral amb pagament, oferta unilateral, rebuig, indisponibilitat, canvi de torn i desat v5 a `src/systems/territory-deals.test.ts`. |
| Excedent de blat | Des de la República es recull el blat que servirà per alimentar Roma, omplir el graner o vendre l’excedent que pugui absorbir el mercat. La fitxa distingeix la collita prevista de la potencial. | `src/game/year.ts`, `src/ui/panels.ts`, `src/sim/policies.ts` | Proves de mercat, manca de collita i creixement amb graner ple a `src/game/economia.test.ts` i `src/game/game.test.ts`. Comparació de les tres polítiques fins al 476. |

`scripts/visual-check.mjs` comprova la selecció de Veyes en una proposta i permet revisar la fitxa del blat amb un desat de prova. S’han revisat cinc pantalles a 375 × 812 i a 360 × 740 amb Chromium emulat. Les comprovacions de desbordament i d’objectius tàctils de 44 px han passat.

Verificació del projecte amb `npx tsc --noEmit`, `npx eslint src`, `npx vitest run` (709 proves) i `npm run build`.

## Simulació de l’economia

Mateixes cinc llavors per política, del 753 aC al 476 dC. La mitjana de blat malbaratat i la saturació del graner es calculen des de la República. El llindar de saturació del simulador és el 90 % del graner.

| Política | Campanyes completes abans → després | Blat malbaratat per any abans → després | Anys amb graner ≥90 % | Puntuació mitjana abans → després |
| --- | ---: | ---: | ---: | ---: |
| Constructora | 5/5 → 5/5 | 10.626 → 0 | 100 % | 6.073 → 6.073 |
| Equilibrada | 5/5 → 5/5 | 8.875 → 0 | 99 % | 6.501 → 6.501 |
| Bel·licista | 5/5 → 5/5 | 4.067 → 0 | 58 % | 6.335 → 6.335 |

En les corbes del simulador, l’única sèrie que ha canviat és la de blat malbaratat. Això manté la població, les reserves de blat, els episodis de fam, la caixa i el desenvolupament militar de la versió refinada per a les llavors provades.

```bash
node scripts/sim.mjs --seeds 5 --no-fast --out /tmp/roma-aeterna-sim
```

La negociació territorial es cobreix amb proves d’integració i una comprovació del selector al navegador. El simulador de campanya conserva les mateixes polítiques i no proposa paquets territorials. Queda pendent comprovar l’ús d’aquests acords en campanyes humanes completes i provar la interfície en un telèfon físic.
