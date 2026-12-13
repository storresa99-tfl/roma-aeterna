# Prova de 20 minuts amb jugadors nous

Fer una sessió individual per persona, amb 2 o 3 participants que no coneguin el joc. Alternar tema clar i fosc. Utilitzar una ranura buida, desar abans qualsevol partida aliena i mantenir el mateix dispositiu si es comparen recorreguts. Identificar cada participant amb A, B o C.

Demanar permís per recollir comptadors locals, sense noms. Si hi consent, anar a «Ajustes» → «Prueba de juego», buidar el registre anterior i activar «Registro local». Si no, usar només el full. No enregistrar la pantalla sense consentiment. Llegir la tasca, no la solució. Esperar 30 segons si s’encalla i preguntar què buscava. Donar una pista al minut i marcar-la. Passar a la següent tasca al final del tram.

| Minuts | Tasca per al participant | Què cal observar |
|---|---|---|
| 0–2 | Comença «César y la República» en una ranura lliure. Explica què vols aconseguir i quant dura. | Troba els sis inicis, diferencia objectiu, fita i any límit. |
| 2–5 | Decideix com respondre a la crisi. Explica què sacrifiques. Tanca un any. | Llegeix la pressió, identifica recursos, resol pendents i torna al resum. |
| 5–8 | Consulta com ha variat el tresor i ordena una obra disponible. Desfés-la abans de tancar l’any. | Sap distingir producció de saldo, entén els topalls i localitza la cua. |
| 8–12 | Troba Roma, allunya’t fins veure el Mediterrani i torna a la legió. Ordena un moviment cap a una regió pròpia adjacent. Desfés-lo. | Tocs involuntaris, gestos amb dos dits, confusió entre bandera i ciutat, ordre encara reversible. |
| 12–15 | Consulta la lleialtat d’una regió. Prova d’obrir-hi una ruta i digues què falta si no pots. | Distingir port, recursos, importació i permisos. Anotar si la fitxa amaga el destí. |
| 15–17 | Prepara un atac o un tracte amb cessió sense confirmar-lo. Torna a la ciutat. | El jugador prediu el cost abans d’acceptar i pot fer marxa enrere. |
| 17–20 | Preguntes finals i exportació opcional. | Registrar les respostes literals i la primera cosa que canviaria. |

## Preguntes finals

- Què faries durant els propers tres anys i per què?
- Quina diferència hi ha entre perdre una fita i perdre la partida?
- Quina decisió t’ha costat més? Què t’ha faltat per triar?
- En quin moment has tocat dues vegades perquè no sabies si funcionava?
- Què trauries de la pantalla? Tornaries a jugar aquesta campanya?

## Full d’observació

Duplicar el full per participant. Marcar l’èxit sense ajuda, amb pista o incomplet. Anotar la pantalla de bloqueig i la frase exacta.

| Codi | Tasca | Temps | Tocs | Bloqueig o error | Pista | Resultat | Comentari |
|---|---|---:|---:|---|---|---|---|
| | Inici | | | | | | |
| | Crisi i any | | | | | | |
| | Tresor i obra | | | | | | |
| | Marxa | | | | | | |
| | Ruta | | | | | | |
| | Compromís | | | | | | |

Després, «Exportar JSON» descarrega roma-prueba.json. Desactivar «Registro local» i, amb l’arxiu comprovat, «Borrar registro». El joc no transmet el registre. Els camps són toques (cada contacte inicial, dos si es fa pinça), ms (temps visible), visitas i salidasSinCambios (retorns a la ciutat sense modificar l’estat). Un retorn de consulta també pot ser correcte. Creuar els comptadors amb el full abans d’interpretar-lo com un abandonament. Prioritzar un error irreversible o el mateix bloqueig observat en dues persones.
