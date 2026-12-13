# Decisions de la ronda nocturna

La base és el ZIP del commit `08c64cb`. Els textos nous del joc són en castellà. S’han conservat la paleta i els fitxers artístics, el format de desat v5, les dependències, el workflow i la base `/roma-aeterna/`.

## Regles de joc

- **Obres.** Les dues places inicials es mantenen. He conservat la tercera plaça per població que ja existia i he afegit una plaça per cada sis nivells del Fòrum, fins a set. El pagament es reserva en donar l’ordre. Cancel·lar retorna el 80 % dels recursos realment pagats, arrodonit a la baixa i dins del topall del magatzem. El desat antic recupera el cost de catàleg quan no conserva el rebut.
- **Reclutament.** Cada edifici té una cua de fins a cinc lots i instrueix un lot alhora. Les màquines s’assignen a la Herrería i les naus al Puerto. Els lots anteriors a la ronda conserven els anys restants i s’assignen a l’edifici pel tipus d’unitat. L’estimació d’obres i entrenament es recalcula amb les places i els lots presents.
- **Herois.** Servi abarateix les muralles i Agripa els aqüeductes mentre l’efecte és actiu. Camilo acaba una obra ordinària pagada, o activa un ajut temporal si no n’hi ha cap. Apio accelera l’intercanvi per terra i en redueix el risc. Aurelià recupera l’última província registrada com a perduda. Els desats antics comencen aquest historial en blanc. L’Acadèmia recuperada en importar un desat amb recerca encallada reutilitza un solar vàlid o en completa l’obra.
- **Figures militars.** Les unitats estrangeres s’escullen segons la composició i l’època de la facció. Les entrades noves són models de joc. Equip, cronologia i atribució cultural [VALIDAR]. La lleva censitària és una sola unitat de moment. Les casernes i els edificis conserven els requisits del motor. El corvus s’explica a la descripció del Quinquerreme i fa servir el desbloqueig naval existent. Les millores de la Herrería es paguen una sola vegada, necessiten recerca prèvia i s’apliquen a la categoria de tropa indicada. Una armadura millora la defensa quan la tropa rep l’atac.
- **Combat.** El consell permet prendre tres decisions amb resposta enemiga. La tercera aplica el motor de combat, les tres ordres ajusten força o pèrdues i l’ordre central escull la tàctica. El mode de tàctiques avançades continua disponible per a l’assetjament, l’assalt nocturn i les altres tàctiques especials. La retirada tanca el combat voluntari i una amenaça defensiva continua al món. Les ordres especials de Fabio, Escipió i Cèsar consumeixen la recàrrega compartida de l’heroi si es resol el combat.
- **Mapa.** He prioritzat les sis capes funcionals sobre la subdivisió geogràfica. Les marxes són segures només entre territoris propis, amb tempestes i avituallament avançat pendents. Una columna lenta avança una etapa per any. Cavalleria i flota arriben a dues, amb penalització als passos difícils, sobrecost i interrupció davant d’una posició enemiga activa. Les flotes poden passar per enllaços marítims i fondegen en regions costaneres pròpies. El termini visible és estimat i pot canviar.
- **Romanització.** He afegit un percentatge opcional i una estimació inicial per a desats anteriors basada en anys i estatus. Un governador, el comerç amb Roma, la ciutadania i els colons n’afavoreixen la pujada. El grau afecta tributs, revolta i guarnició necessària.
- **Amenaces.** Els avisos són esdeveniments d’un any abans. Els rebels d’Espàrtac i els marcomans tenen nom propi al mapa i fan servir els tipus de tropa i retrats de faccions existents com a respatller. Aquestes assignacions tècniques no són atribucions històriques. El perill guionat és condicional a les decisions i a l’estat de la partida.

## Noms en castellà

| Concepte | Nom visible acordat |
| --- | --- |
| Edifici de reclutament d’infanteria | Cuartel |
| Edifici de cavalleria | Cuadras |
| Edifici d’equip i reentrenament | Herrería |
| Vaixell de cinc ordres de rems | Quinquerreme |
| Reserva política | Influencia |
| Prestigi del jugador | Gloria |
| Govern de territoris | Provincias |
| Bústia de resultats | Informes |
| Registre de successos | Diario |
| Relació amb una facció | Estima |
| Reputació diplomàtica de Roma | Fides |

He conservat els noms històrics en la forma castellana de les taules del joc, com Servio Tulio, Camilo, Apio Claudio, Aureliano, Breno, Pirro, Aníbal, Espartaco, Alarico i Atila. L’excepció de l’Acadèmia que detectava el test es resol amb «hastados» i «Quinquerreme».

## Reducció d’elements decoratius

| Element revisat | Decisió |
| --- | --- |
| Indicador de desat i confirmació automàtica | Retirats. L’avís que queda correspon a una fallada que només permet desar en memòria. |
| Xips dels turons, accés al pont, centrat de barri i rètol de situació | Retirats de la ciutat. La càmera encara respon a gestos i teclat. |
| Indicador redundant d’estat sobre la ciutat i botó flotant de càmera | Retirats. El mode foto s’obre a Ajustes i només mostra els seus dos controls. |
| Fletxes de millora repetides sobre edificis | Limitades a tres, prioritzant Fòrum, producció de blat, habitatge i capacitat d’emmagatzematge. |
| Punts decoratius del tutorial | Retirats. El número del pas cobreix aquesta informació. |
| Subtítols repetits després d’icona i valor | S’han escurçat als nous controls i a l’ajuda. Queda una revisió de les fitxes antigues. |
| Filets de capçaleres i emmarcats de retrats | Proposo provar-ne la retirada en una revisió visual conjunta. Formen part de la composició actual. |
| Segells de cera i cercles del mapa | Es mantenen quan identifiquen tractats o advertiments. Queda per revisar els segells repetits del mateix tractat. |
| Obertura, espurnes i animació de números del combat | Conserven els estats i els valors de la repetició. Queda per reduir les animacions intermèdies quan el resultat ja és visible. |
| Etiquetes del selector de capes, icones de recursos i percentatges de combat | Es mantenen per llegibilitat i per fer accessibles conceptes que poden ser ambigus amb una sola icona. |

## Cronologia revisada

Els anys es donen com a dates de referència de cada cadena sense retard. Les decisions i els períodes de gràcia poden desplaçar-ne els passos. Referència de treball per a totes aquestes files: `ENCARREC-NIT.md`. Les fonts de cada fila documenten el context, sense avalar els retards de la partida.

| Pas | Any de referència del codi | Nota de revisió |
| --- | --- | --- |
| Porsena | 508 aC | Cronologia tradicional [Rome](https://www.worldhistory.org/timeline/Rome/). |
| Lliga Llatina | 496–493 aC | La cadena situa el primer pas el 496 aC i agrupa l’episodi [moodle2.units.it](https://moodle2.units.it/pluginfile.php/750641/mod_resource/content/1/1.%20Roma%20e%20i%20Latini%20%28500-493%29_2024_25.pdf#page=17). |
| Sul·la | 88 aC | Inici de la cadena de guerres civils [worldhistory.org](https://www.worldhistory.org/article/2146/sullas-march-on-rome/). |
| Primer triumvirat | 60 aC | És el resultat del desplaçament de 28 anys del pas anterior [Roman Republic](https://www.worldhistory.org/timeline/Roman_Republic/). |
| Proscripcions | 43 aC | El text descriu la segona onada de proscripcions, 17 anys després del triumvirat [agathonlibrary.com](https://www.agathonlibrary.com/wp-content/uploads/2022/01/Cicero-Six-orations-of-Cicero.pdf#page=54). |
| Pax Augusta | 13 aC | L’esdeveniment és una decisió del principat a partir del 27 aC. La fita `pax-romana` és un repte de durada, amb nomenclatura i data inicial [arapacis.it](https://www.arapacis.it/en/infopage/corporate-events-2). |
| Crisi del segle III | 235 dC | Punt d’entrada de la cadena [worldhistory.org](https://www.worldhistory.org/trans/es/1-16450/la-crisis-del-siglo-iii/). |
| Devaluació monetària | 249 dC | El torn cau dins el procés de devaluació de l’antoninià al segle III. [Scherer, Newcastle](https://theses.ncl.ac.uk/jspui/bitstream/10443/4992/1/Scherer%20E%202020%20Volume%20I.pdf#page=68). |
| Claudi i Naís | 268–269 dC | Pas de campanya el 268. Oxford situa la victòria el 269 [academic.oup.com](https://academic.oup.com/edited-volume/61673/chapter-abstract/548731249?login=false) |
| Dioclecià | 284 dC | Inici de la darrera transició [worldhistory.org](https://www.worldhistory.org/trans/es/1-16450/la-crisis-del-siglo-iii/). |
| Províncies | 297 dC | [Edicte fiscal d’Aristi Optat](https://droitromain.univ-grenoble-alpes.fr/Anglica/Aegypti8_johnson.htm), 16 de març del 297 a Egipte. No data una divisió simultània de totes les províncies. |
| Constantí | 324 dC | Reunificació com a opció de campanya [crcnh.org](https://www.crcnh.org/downloads/history-reference/rome/A-History-of-Rome.pdf#page=405). |

Els avisos avançats són una decisió de disseny i avancen un any l’episodi corresponent. Les noves escenes històriques sobre el Capitoli, la via Àpia, Cató, l’àguila legionària, l’erari militar, la ciutadania, l’emissió d’Aurelià i l’organització tardana tenen una [fitxa per esdeveniment](docs/REVISIO-HISTORICA-REFINAR.md). Els successos de collita, foc, comerç i vida quotidiana són ficció del joc.

## Decisions de la continuació

| Àmbit | Decisió i límit |
| --- | --- |
| Veterania | Quatre graus. Es desa l’experiència mitjana de cada tipus de tropa dins de la força. Dividir conserva la mitjana, fusionar la pondera i els reclutes la dilueixen. La lleva heretada entra en el còmput del consell com a tropa nova. |
| Reformes | Soldada al 395 aC, formació manipular el 340 aC i voluntaris de Mari el 107 aC. [Fonts i límits de les tres escenes](docs/REVISIO-HISTORICA-REFINAR.md). Són finestres de joc. Estan separades de les decisions existents sobre l’àguila, l’erari i l’organització tardana. |
| Setge | Calen deu homes i una regió terrestre veïna. L’exèrcit conserva la seva posició mentre dura el bloqueig. L’assalt consumeix el setge si es resol amb aquella força. Una rendició local incorpora la plaça com a aliada. |
| Xoc i desbandada | El diorama terrestre aprofita els soldats de la ciutat i s’atura en acabar la seqüència. Prioritza l’art pintat quan estigui disponible i conserva el dibuix en estalvi o sense WebGL. Les baixes en persecució només es calculen en el combat de tres ordres. |
| Presoners i triomf | Les decisions es resolen una vegada per informe. El rescat ocupa espai al magatzem. Els treballs forçats generen un efecte de producció de cinc anys. Després d’una victòria aclaparadora contra força suficient, el triomf requereix denaris i afegeix Glòria i felicitat temporal. La desfilada es narra a l’informe. |
| Comandants | Els comandants de les hostes de Breno, Pirro, Aníbal, Alarico i Atila apareixen quan s’identifica l’exèrcit guionat. Vercingétorix s’associa a la Gàl·lia el 52 aC. [MuséoParc Alésia](https://alesia.com/scolaires-enseignants/expositions-itinerantes/). Les postures dels comandants són decisions de joc. |
| Ambaixada | Es paga a la sortida. El delegat o l’heroi lliure triga entre un i cinc anys segons la ruta. L’Estima i el nivell de l’heroi intervenen en l’audiència. L’acció històrica directa de l’API manté la resposta immediata. |
| Negociacions i guerra | La fitxa ofereix tres rondes de termes. La facció adapta el text als seus trets i el tribut o el pagament canvia amb cada concessió. La tirada és estable per any, acció i facció. La declaració formal sense motiu costa vuit punts de Fides. A la República hi ha un llindar de vots i un cost d’Influència. L’acció d’atacar al mapa segueix el flux de batalla establert. |
| Comerç | Un contracte alhora, amb una oferta determinista i un termini de tres anys. L’Estima és una alternativa quan el destinatari és una facció amb relacions obertes. Una flota de Roma protegeix una sola ruta i deixa de sumar com a patrulla general mentre l’escorta és activa. |
| Exploració | La boira amaga el domini i els contingents desconeguts. La silueta i el nom de regió continuen visibles per permetre planificar una exploració. S’obren contactes amb comerç, ambaixades rebudes, mobilitat i conquestes. L’exploració activa és immediata i costa denaris. |
| Marxa i calçades | La marxa forçada només s’ofereix quan estalvia almenys un any. El proveïment arriba per una cadena de regions de Roma o des d’un port sota control de Roma. L’opció de la via Àpia activa el traçat a partir del 312 aC i accelera el pas terrestre Roma–Laci–Campània. [ICOMOS, via Àpia de Roma a Càpua](https://whc.unesco.org/document/206976#page=205). La velocitat és una regla del joc. Els assentaments i passos afegits tenen posicions i finestres aproximades [VALIDAR]. |
| Clima i ciutat | Les inundacions activen pluja i l’episodi «Invierno del Danubio» activa neu com a indicació atmosfèrica de la campanya. L’efecte té un màxim de dues resolucions. El recorregut d’època és una volta de sis segons de temps d’animació que es pausa amb una fitxa oberta i respon al botó de salt o als gestos. |
| Preparació del lliurament | La continuació es basa en el ZIP de la ronda nocturna del commit `08c64cb`. Els nous camps són opcionals i el format segueix sent v5. El ZIP s’ha preparat per integrar-lo des del repositori que ja gestiona GitHub Pages. |

## Contrast de polit

Per a la degradació monetària del 249 i les reformes he consultat les cronologies de la crisi i la moneda romana de World History Encyclopedia. No he pogut establir un moment únic. El cens d’Egipte del 297 [bazhum.muzhp.pl](https://bazhum.muzhp.pl/media/texts/the-journal-of-juristic-papyrology/1965-tom-15/the_journal_of_juristic_papyrology-r1965-t15-s405-415.pdf#page=3) no confirma totes les províncies. Per als comandants he contrastat les cronologies de Roma, Àtila i el registre d’Alèsia [musee-archeologienationale.fr](https://musee-archeologienationale.fr/en/node/1592). No confirmen la composició, les postures ni els factors de marxa de les unitats. Per a la via Àpia he consultat la fitxa patrimonial [whc.unesco.org](https://whc.unesco.org/document/206976#page=205). Els efectes i avisos continuen sent de disseny. Vegeu els enllaços per escena a la revisió històrica.
