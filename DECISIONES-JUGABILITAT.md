# Decisions de disseny · Jugabilitat

13 de desembre de 2026

## Durada i dificultat

- Conservar la partida completa i oferir sis inicis opcionals. Els terminis de 50, 75 o 100 torns permeten encaixar fites de 25 anys. El primer i l’últim any compten i el calendari salta de l’1 aC a l’1 dC.
- Preparar economia i edificis a partir de la simulació equilibrada amb llavor 1. Adaptar tecnologia, territori, enemic, aliat i forces a cada època. Les xifres són paràmetres jugables. [VALIDAR] fronteres, ubicació de tropes, aliances concretes i càrrecs a l’inici de cada escenari.
- Permetre un empat si es conserva el territori o l’estabilitat sense assolir totes les condicions. Perdre Roma té prioritat. La fam, la manca de diners i el malestar han de ser continuats per donar temps a reaccionar.
- Reservar quatre anys d’avís i deu de pressió per capítol. Els períodes són finestres de joc. Els avisos ficticis i les dates convencionals s’identifiquen a les [fonts](docs/FONTS-JUGABILITAT.md).

## Decisions, economia i combat

- Integrar els mandats al Consell. Cada mandat dura deu anys perquè escollir entre defensa i proveïment tingui conseqüències més enllà d’un torn. No s’ha simulat una elecció completa de magistrats romans.
- Aplicar un cost de fronts oberts limitat a quatre i preservar els primers 4.000 denaris del recàrrec provincial. L’assaig amb més cost enfonsava una partida bel·licista el 265 aC. Els impostos màxims penalitzen més les grans poblacions.
- Mantenir les tàctiques base perquè l’experiment de combat mostra més sensibilitat a l’elecció tàctica que a la tirada. Introduir una debilitat de l’encerclament i ajustar els setges. Limitar a 192 la defensa naval quan Sicília és l’objectiu i permetre al bot embarcar tropes. El [balanç](docs/BALANC-JUGABILITAT.md) recull la dificultat restant.
- Compensar opcions desequilibrades amb efectes de tres anys en recaptació i felicitat. Un cost diferit permet respondre quan el tresor és buit. Les preferències reals dels jugadors continuen pendents de prova.
- Plegar opcions comercials secundàries i conservar la informació contextual. Un efecte nul en dues simulacions pot reflectir que el bot no utilitza aquella eina.

## Control i compatibilitat

- Mantenir el format v5. Els desats antics sense cronologia es tracten com a partida completa. Un veto nul heretat es converteix en un valor anterior al primer any. Els vetos legítims es conserven.
- Demanar confirmació quan la despesa supera el 30 % dels denaris disponibles. Limitar la devolució íntegra a obres del mateix torn i recuperar només l’ordre anterior en desfer una marxa. Així es conserven operacions posteriors.
- Desactivar el registre de prova per defecte. Conservar al navegador només comptadors per pantalla i permetre exportar-los o esborrar-los. Una consulta que s’acaba sense canvis també pot ser deliberada.
- Reservar el límit del 52 % a les fitxes que se superposen al mapa. Els diàlegs de lectura extensa poden ocupar més espai i permeten desplaçar el contingut.

## Mapa i resolució

- Mantenir la vista 2D durant la càrrega i com a alternativa si el dispositiu no admet el 3D. Prioritzar la capital i la selecció si coincideixen etiquetes. Tallar una ruta sense pas navegable abans de dibuixar-la travessant terra.
- Oferir alta resolució com a preferència local. Respectar la densitat comunicada pel navegador i limitar el pressupost a 3,7 milions de píxels en repòs i 2,1 en moviment. L’estalvi de bateria té prioritat. Els píxels CSS determinen la mida dels controls, independentment de la resolució interna.
- Separar les mesures de navegador de les comprovacions físiques. El temps de la primera vista provisional no equival a tenir el relleu complet. Queden pendents bateria, temperatura i resposta tàctil al Realme GT 7 i a l’iPhone.

## Tancament de l’auditoria

- Limitar l’avanç al menor valor entre cinc anys i el límit del desat. Mantenir cada tancament anual i aturar el lot quan calgui l’atenció del jugador. Desar el lot en acabar.
- Reservar la còpia manual a ranures buides. Si fallen totes, conservar les dades, explicar el mode temporal i facilitar l’exportació.
- Reutilitzar l’espai de la marca per a la missió del Senat en pantalles petites. Mantenir el text complet a la fitxa. Mostrar les branques de recerca sense haver d’endevinar que hi ha més pestanyes.
- Permetre un reintent manual si falla l’obertura del mapa. Limitar a un reintent automàtic les textures de detall que no s’han carregat.
- Explicar el final amb les mateixes condicions que determinen el veredicte. La puntuació pot ser alta i la partida perduda si fallen el control territorial i l’estabilitat.

## Decisions del tancament

- Preservar el repte anunciat a les partides dels Gracs. Les noves porten el camp opcional `happinessGoal` amb valor 65. L’absència del camp manté el llindar de 50 i no exigeix migrar les ranures v5.
- Situar la legió inicial del 235 a Síria amb els mateixos 100 efectius. Descartar duplicar la legió i augmentar la flota de Cartago de 24 a 30 trirrems. A la prova intermèdia amb més tropes encara es perdia Síria en 11 de 15 partides i només es guanyaven 2 de 15 a Cartago.
- Fer que el simulador prioritzi els serveis locals de l’objectiu. El límit de 192 punts navals s’aplica a Sicília com a objectiu i equival a 16 trirrems. Es conserva el límit anterior de 228 en altres objectius. Els resultats depenen també de les faccions i les accions del bot.
- Mantenir el calendari d’episodis quan la font només documenta un període. Indicar que el torn és una decisió de disseny i separar explícitament ficció, avís, tradició i context històric. Fer coincidir la diplomàcia i el mapa amb els períodes documentats sense reassignar conquestes del jugador.
- Llegir les alçades de la imatge en un llenç auxiliar amb `willReadFrequently`. No es redueix la resolució del mapa. Conservar les textures consultades localment mentre hi hagi espai, sense descarregar totes les tessel·les per avançat.
