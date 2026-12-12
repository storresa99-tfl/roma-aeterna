# Decisions del polit de Roma Aeterna

He treballat sobre el ZIP acumulatiu 3D de b1b0939. Es conserven les dependències, la base de Vite, el flux de publicació, la construcció per nivells i l’edifici únic per tipus. Cap sistema nou al registre. El joc continua en castellà.

1. **Torn.** «Año siguiente» és l’únic control per passar any. Mantinc `fastStop` i el camp `fastLimit` per al simulador i la compatibilitat de partides. La peça de presentació `src/ui/dock.ts` ordena amenaces i mancances de guarnició, decisions, missions a dos anys o menys, reserves al 95 %, terminis i consell. El segon rengle mostra el saldo base de blat i denaris. No anticipa preus, efectes aleatoris ni decisions futures. Si hi ha alerta, la cua conserva el seu accés separat.
2. **Mapa.** He prioritzat 19 caixes amb solapament al voltant del Mediterrani. Cada retall de 384 × 288 dona detall lineal ×3 amb l’original de 1.152 × 864. El manifest inicial només declara la base. Una capa augmenta el zoom disponible quan s’ha carregat i cobreix el centre. El factor de densitat és DPR elevat a 0,35 per mantenir marge de navegació. En mode pintat la costa i els rius provenen de la pintura. Hi ha traç vectorial complet de reserva. No he creat cap pintura ni cap ampliació artificial.
3. **Tutorial.** Comença amb la pedrera i explica quan tancar l’any. Els onze passos ressalten controls de la pantalla base. El tutorial no construeix ni altera l’estat per compte del jugador.
4. **Desbloqueig.** `src/ui/unlocks.ts` deriva la disponibilitat de dades existents. No hi ha banderes persistents noves. En carregar una partida la situació actual serveix de referència per no repetir anuncis. Les contraofertes i els intercanvis es presenten al lloc on es poden negociar. El detall és a [DESBLOQUEIG](docs/DESBLOQUEIG.md).
5. **Història.** Les fonts de cada correcció són al document de revisió i al de la ronda nocturna. He distingit entre la data d’un fet, l’avís que l’anticipa i l’efecte fictici del joc. Les situacions inventades o sense atribució prou precisa conserven la marca de validació. El recompte es fa per línia que conté la marca, incloses les notes, igual que al punt de partida.
6. **Escena.** He conservat el detall de prop, el material pintat i els grups instanciats. A distància superior a 62 unitats es redueixen elements petits i activitat ambiental. Límit de 24 fotogrames/s en repòs amb ambient, renderització sota demanda en estalvi i respecte a la preferència de moviment reduït. La prova de laboratori no demostra un augment general de velocitat.
7. **Simulació.** He mantingut les tres polítiques i la mateixa cadència anual. El simulador ja emprava part de les opcions. He ampliat les decisions i els comptadors, amb reserves econòmiques i fins a dos intents reeixits d’activar l’Annona. L’espionatge reutilitza l’acció del joc. Els comptadors d’ús s’interpreten com a accions, no com a anys en vigor.
8. **Equilibri.** A partir de la segona època o amb 500 habitants, si sobra blat s’ajusta la collita al consum, l’espai i la venda prevista. El marge lliure és el menor entre el 24 % del graner i tres vegades l’excedent que supera el 125 % del consum. Es pot consumir fins a un terç de la ració anual de les reserves en aquest cas. Es conserva la collita potencial per als càlculs de creixement. El multiplicador inicial passa d’1,5 a 2 i decau fins als 1.500 habitants. El bot militar anticipa el graner quan va curt de capacitat. Un primer assaig amb la llavor 4 havia donat tres torns amb dèficit. La sèrie final en dona zero.
9. **Diplomàcia.** Els quatre models s’ofereixen segons guerra, pau i regions disponibles. Cada model reinicia l’esborrany i permet editar-lo abans d’enviar. La cessió preselecciona la primera regió vàlida i en mostra el nom. S’ha de confirmar l’enviament.
10. **Batalles.** La pintura disponible conserva la prioritat. Les formacions comparteixen la paleta i «Tácticas avanzadas» té símbol propi. Els totals i els percentatges deriven de les baixes resoltes. Les pèrdues anteriors es tracten per separat.
11. **Final.** L’epíleg ofereix carregar i començar de nou també en victòria. Es netegen la vista anterior i les confirmacions pendents en canviar de partida. Es pot tornar a obrir l’epíleg. El missatge transitori no ha de tapar-lo.
12. **Límits.** La destinació d’una ciutat conquerida és obligatòria. Tancar el full la deixa pendent. Una missió es retira sense càstig si la finestra històrica o un impediment diplomàtic objectiu la fan inviable. La manca reversible de diners o soldats no la cancel·la. En una fusió es conserva el nivell més alt i es reutilitza la normalització del Fòrum. S’ha abreujat la capçalera anual.
13. **Interfície.** Es prioritzen xifres llegibles amb format comú, noms visibles de glòria i influència i icones diferents per concepte. Es mantenen les magnituds exactes als detalls quan la capçalera compacta els valors.
14. **Accessibilitat.** El focus comença al títol del full i es conserva quan el control segueix disponible en actualitzar el contingut. El guió `scripts/access-polit.mjs` amplia l’auditoria amb les set èpoques. Els generadors de prova de Consell i transport marítim només s’executen fora del joc.
15. **Desats.** Mantinc v5. Les notícies i els relats anuals ja eren opcionals i no cal transformar els fitxers en llegir-los. En desar o exportar, els 32 anys més recents conserven detall complet. Tots els anys mantenen el balanç, els senyals i les fites. La primera versió de 24 anys trencava la prova de retorn íntegre als 30 anys. S’ha ampliat el marge sense canviar la prova. En tornar a desar una partida antiga, el relat anterior al tall ja no es podrà recuperar d’aquella còpia. La partida en memòria no es modifica.

## Reproducció dels casos llargs

Amb les dependències del projecte instal·lades, es poden crear els mateixos casos fora del repositori.

```sh
node scripts/sim-metriques.mjs --policy builder --seed 1 --until 474 --save /tmp/roma-475.json
node scripts/sim-metriques.mjs --policy balanced --seed 2 --save /tmp/roma-476.json
node scripts/sea-fixture.mjs /tmp/roma-mar.json
node scripts/council-fixture.mjs /tmp/roma-consell.json
```

| Cas | Anys al diari | JSON íntegre en bytes | JSON v5 compacte en bytes | Bytes UTF-16 del valor |
|---|---:|---:|---:|---:|
| Constructor 1, any 475 | 1.227 | 2.847.821 | 718.190 | 1.435.014 |
| Equilibrat 2, final | 1.229 | 3.506.761 | 762.208 | 1.522.364 |

S’ha comparat el mateix estat abans i després del tall. Un cop retirats del control els dos camps opcionals antics, no hi ha diferències. Cada cas té 28 ciutats, cinc rutes, 44 exploracions registrades i 100 informes. Les dues polítiques han utilitzat Annona, collegia, lleves, guarnicions, transferències i obres locals. No coincideixen totes les accions possibles en el mateix torn.

L’exportació llegible del final ocupa 1.575.215 bytes UTF-8. S’ha exportat des de la ranura 1 i importat a la 2 amb IndexedDB i amb IndexedDB desactivat. Després de recarregar, l’estat coincideix amb l’exportat. Amb tres còpies finals a localStorage s’han mesurat 4.567.356 bytes comptant claus i valors UTF-16, aproximadament 4,36 MiB. Si es prenen 5 MiB com a referència, queda un marge d’uns 660 KiB. La quota efectiva varia entre navegadors i es comparteix amb altres dades de l’origen.
