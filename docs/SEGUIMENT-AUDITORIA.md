# Seguiment de les 49 incidències

La numeració correspon a l’informe del 12 de desembre sobre la versió 4630195. El codi de partida és el ZIP acumulatiu del mapa 3D sobre 4e8c22d. Les proves de l’informe i les d’aquesta ronda tenen mostres diferents. «Aplicat» indica un canvi de codi. La validació de cada recorregut es limita a les proves indicades.

## Equilibri, decisions i informació de combat

| Referència | Estat | Canvi i comprovació |
|---|---|---|
| P01 | Parcial | El motor escala la pressió quan Roma té més de cinc regions. El percentatge de victòries en combat baixa del 99,32 al 93,08 % a les sis [simulacions llargues](BALANC-JUGABILITAT.md). Totes sis sobreviuen. |
| P02 | Parcial | Manteniment dels fronts i administració provincial sobre l’excedent de caixa. La fusta i la pedra encara poden arribar al topall. |
| P03 | Provat | Un desat v5 generat amb la base, política equilibrada i llavor 3 fins al 520 aC, carrega al 519 aC amb 234 torns. El veto nul es repara, la llei del cens queda disponible i la nova partida desada es recarrega al 518 aC. |
| P04 | Aplicat | Cost anual de fronts, declaració abans de l’atac, vetos i estat de guerra visible. Després d’atacar, la pau sense concessions ha d’esperar al torn següent. Una pau negociada encara és possible. |
| P05–P07 | Aplicat | El resultat mostra les ordres executades i els factors importants. La fitxa de diplomàcia separa el poder global de la defensa local. Avís de risc quan la força pròpia queda per sota del 82 % del punt mitjà estimat. |
| P08 | Parcial | Sis campanyes curtes, crisis, fites i avanç prudent. La partida completa conserva els 1.229 anys. |
| P15 | Aplicat | Tipus màxim amb pèrdua addicional de felicitat per població, fins a 24 punts. Falta comparar l’elecció fiscal de persones. |
| P16 | Aplicat | L’emboscada contraresta l’encerclament. El llindar del setge per fam puja de 0,5 a 0,9. |
| P17 | Parcial | En dues proves sense recerca el bot perd. No s’han creat branques excloents. Encara pot acabar desenvolupant tot l’arbre. |
| P18 | Aplicat | Les fitxes consultades separen el relat i les notes de verificació. Es mantenen les marques de recerca als documents i als comentaris interns. |
| P19 | Aplicat | El bot pondera el risc de la tàctica segons la probabilitat i la penalització. Continua fent servir una estimació central per al soroll del combat. |

## Opcions i pantalles del mòbil

| Referència | Estat | Canvi i comprovació |
|---|---|---|
| P09–P10 | Aplicat | L’avís d’habitatge explica el requisit del Fòrum. Costos amb nom i dèficit. Reclutament desactivat si falten recursos. |
| P11 | Aplicat | S’indica per què la decisió bloqueja el pas d’any i s’obre l’acció pendent. |
| P12 | Aplicat | La guia identifica els recursos, la consulta explica l’origen i els costos mostren el nom. La drecera del mercat consulta si és possible començar l’obra. |
| P13 | Provat | A 375 × 812, la missió del Senat ocupa el lloc de la marca. Amb una missió de prova i crisi simultànies, capçalera de 224 px. Els 297 px de l’informe corresponen a un altre estat. Un títol llarg es pot abreujar en pantalla. El botó obre el Senat. |
| P14 | Provat en local | Set de vuit obertures locals per sota d’1,5 s en programari. La més lenta triga 1,637 s i la xarxa limitada en necessita 7,168. Vegeu [rendiment](RENDIMENT-JUGABILITAT.md). |
| P20 | Aplicat | El botó indica que permet imposar un embargament. Quan és vigent mostra l’origen, l’efecte, el venciment i els anys que queden. |
| P21 | Aplicat | Milícia i tropes professionals diferenciades. La xifra de guarnició inclou suport. Separar un destacament sense moure la resta no altera el total local. La fitxa explica el càlcul. |
| P22–P23 | Aplicat | Novetats separades per línies i fita amb termini al resum anual. |
| P24 | Provat en emulació | En els 11 passos a 360 × 740 i a 375 × 812, el focus té mida positiva i el text queda dins la pantalla. Cal observar si els jugadors identifiquen la drecera al submenú correcte. |
| P25 | Sense reproduir | S’ha carregat el desat anterior al 519 aC. A la captura «Partida retomada» es veu la ciutat darrere el diàleg. |
| P26 | Provat | Estat de desat i còpia manual en ranura lliure. La còpia a la 2 conserva la partida activa a la 1. Copiar text pot continuar requerint permís del navegador. |
| P27–P28 | Aplicat | L’alerta identifica la plaça i diferencia marxa i setge. La vibració comprova si hi ha hagut interacció. |
| P29 | Provat | Amb llavor 7, després de tancar el primer any, «Avanzar hasta 5 años» resol dos torns i s’atura amb una decisió al 750 aC. A les crisis l’opció no apareix. |
| P30 | Provat | Sis branques de l’Acadèmia en una graella de dues files a 360 × 740, sense desplaçament lateral a la mostra. |

## Cronologia, coherència i simulador

| Referència | Estat | Canvi i comprovació |
|---|---|---|
| P31–P33 | Aplicat | Els rivals retirats deixen de generar amenaces. Es limita el veto al període actiu. Es filtren ofertes i actors fora d’època. Els terminis revisats salten l’any zero. [VALIDAR] cronologia concreta dels sabins. |
| P34–P38 | Aplicat | «Peste», concordança de faccions i tropes, «Lacio» i quatre il·lustracions vectorials per al somni, la guàrdia del foc, els dics i Alba Longa. |
| P39–P40 | Aplicat | Al final es retiren les missions actives de la capçalera. La fe del relat depèn del nivell dels temples. Les campanyes indiquen el territori i les condicions d’estabilitat que expliquen el resultat. |
| P41 | Provat | Amb una ranura malmesa s’obre una altra i es pot exportar el text original. Amb tres de malmeses, partida temporal exportable. No se sobreescriuen les ranures protegides. |
| P42–P43 | Aplicat | El tancament rebutja recursos no finits. Els tributs mostren separació de milers. |
| P44 | Provat en simulació | El perfil negligent perd per fam en dos inicis, per fallida en un i per objectius en dos. La política bel·licista registra 22 anys amb manca de menjar a la llavor 1. La campanya llarga permet recuperar-se. |
| P45 | Parcial | Es poden perdre territoris i recuperar-los. No hi ha secessió irreversible. Vegeu la prova de guarnicions al [balanç](BALANC-JUGABILITAT.md). |
| P46 | Aplicat | La primera protecció contra el saqueig continua sent excepcional. La pèrdua efectiva de Roma, la fam, la revolta o la fallida poden acabar la partida més tard. |
| P47–P48 | Provat | Festes comptades en executar-les i límit de rutes configurable amb `--route-limit` a `sim-metriques.mjs`. La caiguda de Roma depèn de qui controla la capital. Acabar una simulació abans de l’any 476 ja no la compta com a caiguda. |
| P49 | Provat amb reconstrucció | Llavor 2 equilibrada fins al 659 aC, amb una host etrusca introduïda per a la prova. «Defender» obre la resposta i en tornar es conserva l’any. «Pasar el año» arriba al 658 aC. Dues [captures](CAPTURES-JUGABILITAT.html). Sense el desat de l’incident no se’n pot atribuir la causa. |

Les proves de codi són a `src/systems/`, `src/game/`, `src/sim/` i `src/ui/`. El [registre de validació](VALIDACIO-JUGABILITAT.md) explica les mostres, l’emulació i els límits.
