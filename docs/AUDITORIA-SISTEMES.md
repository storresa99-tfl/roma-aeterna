# Auditoria de sistemes

Repetició amb `node scripts/playtest.mjs audit`. Són 54 partides, dues de control i 26 variants de dues èpoques. Política equilibrada, llavor 1, Cartago (75 torns) i crisi imperial (50). A cada cel·la doble hi ha primer Cartago i després la crisi. El control obté 4.328 i 7.068 punts amb dues victòries. [Mostra anterior](anterior-sistemes.json).

A les onze primeres files s’inhibeix la família d’accions indicada. A cessions només s’inhibeix la petició de territori. A la resta se suspenen els modificadors, la resolució anual i el retorn de batalla del mòdul, conservant els valors inicials, les regles del nucli i les crides directes. Cada prova es restaura abans de la següent. No són eliminacions físiques. Un zero pot significar falta d’ús, un efecte fora de la puntuació o que el bot no explota la informació.

Usos = ordres amb estat retornat al control o comptador específic indicat. Per als mòduls sense botó propi es compten les accions vinculades, no les consultes passives. La columna Δ és la puntuació sense menys la de control. Un Δ positiu pot provenir d'una partida més curta. V, E i D indiquen victòria, empat i derrota. Les durades, població, monedes, territoris i comptadors originals són a [sistemes.json](sistemes.json).

| Prova | Usos | Punts sense | Δ | Resultat sense | Decisió i motiu |
|---|---:|---:|---:|---|---|
| espionatge | 3 / 2 | 4328 / 7068 | +0 / +0 | V 75 / V 50 | Mantenir com a acció contextual. Millora la precisió dels informes, que el bot no valora a la puntuació. |
| annona | 0 / 1 | 4328 / 7058 | +0 / -10 | V 75 / V 50 | Agrupar sota política comercial. Compensa blat amb suport popular, amb una diferència de deu punts a Síria. |
| collegia | 0 / 1 | 4328 / 7068 | +0 / +0 | V 75 / V 50 | Plegar amb la política de comerç. Inversió especialitzada i poc freqüent. |
| pobles | 33 / 40 | 4343 / 6986 | +15 / -82 | V 75 / E 50 | Conservar. Les obres locals tenen cost i efectes diferents segons l’època. |
| lleves | 7 / 8 | 4290 / 6987 | -38 / -81 | V 75 / V 50 | Conservar. Mobilitzar la milícia consumeix població i afecta els punts de tots dos controls. |
| contractes | 17 / 16 | 4196 / 7068 | -132 / +0 | V 75 / V 50 | Plegar a Rutes. Triar entre lliurar, cobrar i reservar existències. |
| rutes | 5 / 5 | 4561 / 6988 | +233 / -80 | V 75 / V 50 | Conservar amb drecera de regió. Aporten recursos a canvi de capital i capacitat comercial. |
| consell | 2 / 1 | 4328 / 7068 | +0 / +0 | V 75 / V 50 | Integrar avisos i govern. Aquí només es mesura acceptar una oferta, no el mandat. |
| cessions | 0 / 1 | 4328 / 7008 | +0 / -60 | V 75 / V 50 | Mantenir dins del tracte i confirmar la pèrdua. Ús molt escàs, una sola petició. |
| festes | 9 / 0 | 4342 / 7068 | +14 / +0 | V 75 / V 50 | Conservar condicionades al malestar del bot. Convertir caixa en estabilitat. |
| diplomacia | 7 / 5 | 4328 / 7008 | +0 / -60 | V 75 / V 50 | Conservar la proposta editable. Un pacte pot canviar el risc sense alterar els punts. |
| strategy | 2 / 1 | 4380 / 7061 | +52 / -7 | V 75 / V 50 | Conservar. Inclou el cost estratègic i la protecció de fronteres. Usos del Consell. |
| heroes | 0 / 0 | 4328 / 7068 | +0 / +0 | V 75 / V 50 | Conservar el comandament dins de l’exèrcit. El bot no nomena herois. L’assaig de nivell mostra efecte en combat. |
| senate | 0 / 0 | 4345 / 6992 | +17 / -76 | V 75 / V 50 | Conservar amb veto explicat. Reaccions anuals tot i que el bot no vota lleis. |
| subjects | 40 / 48 | 4244 / 7016 | -84 / -52 | V 75 / D 49 | Conservar. Les ciutats afecten ingressos i supervivència. Usos de govern local. |
| trade | 23 / 24 | 4265 / 7018 | -63 / -50 | V 75 / V 50 | Conservar i plegar les eines secundàries. Usos de comerç. |
| research | 66 / 28 | 3811 / 6812 | -517 / -256 | D 23 / D 11 | Conservar. Sense efectes anuals la supervivència cau. Estudis en cua. |
| campaign | 0 / 3 | 2366 / 3743 | -1962 / -3325 | V 75 / V 50 | Conservar. Les fites base afecten molt la puntuació. Respostes de cadena. |
| timeline | 1 / 1 | 4326 / 7233 | -2 / +165 | E 75 / E 50 | Conservar. Sense actualització no hi ha èxits ni llegat. Comptem respostes de crisi directes. |
| cityBuildings | 7 / 2 | 4094 / 6926 | -234 / -142 | E 75 / E 50 | Conservar. Els edificis donen modificadors. Comptem construccions i millores. |
| sieges | 0 / 0 | 4328 / 7068 | +0 / +0 | V 75 / V 50 | Mantenir com a opció contextual en atacar. Cap setge ordenat pel bot, resultat no concloent. |
| reports | 0 / 0 | 4328 / 7068 | +0 / +0 | V 75 / V 50 | Mantenir com a arxiu voluntari. No atorga punts ni canvia el motor. |
| army | 100 / 6 | 4081 / 6737 | -247 / -331 | E 75 / E 50 | Conservar. Reclutament i manteniment. Comptem ordres a la pantalla militar. |
| events | 26 / 18 | 4189 / 7041 | -139 / -27 | V 75 / V 50 | Conservar amb resposta integrada. Decisions individuals fora de cadena. |
| world | 33 / 11 | 4007 / 6859 | -321 / -209 | E 75 / V 50 | Conservar. El domini territorial i els atacs canvien el resultat. Comptem batalles. |
| diplomacy | 7 / 5 | 4514 / 6984 | +186 / -84 | E 75 / V 50 | Conservar. Tractats i relacions anuals. Comptem ordres de negociació. |

## Límits de la simplificació

No hi ha un sistema independent de jardins al registre que es pugui desconnectar. No s’han suprimit les dades dels desats. El recompte manual de respostes de crisi del control correspon a Anníbal i al segle III. No s’han comptat les dècades de govern com a clics. L’auditoria no demostra l’equivalència de dues estratègies ni que tots els sistemes siguin necessaris. Cal observar si els jugadors troben la política comercial plegada i si fan servir l’espionatge i els herois.
