# Auditoria acumulada · Excellentia

Parcial 65, Corregida 40, Refutada 1.

Corregida indica una resposta concreta al codi o una comprovació directa, incloent-hi millores anteriors a Custodia. Parcial indica que la cobertura és incompleta o que cal validar l’efecte. Pendent identifica feina oberta. La classificació és pròpia i no pressuposa una segona certificació de GrokBot. Les referències històriques segueixen els criteris de l’informe aportat.

| Entrada | Risc | Estat | Incidència original | Abast i límits |
|---|---|---|---|---|
| RA-001 | S1 | Parcial | Campanyes regionals (Cartago, galos, Macedonia) resoltes per una estratègia trivial i idèntica | Objectius de facció i pressió quinquennal. La ruta adaptada encara guanya sempre a la mostra. |
| RA-002 | S1 | Corregida | La campanya completa (753 a. C.–476 d. C.) no té condició de victòria: result() retorna undefined | Llindar de 30 fites o ambició, llegat i alimentació al 476. |
| RA-003 | S2 | Parcial | Acumulació massiva de recursos sense utilitat a la meitat i final de campanya | Fons municipal, administració i costos de guerra. Revisar excedents finals. |
| RA-004 | S2 | Parcial | Bandes fiscals: l'administració supera l'impost base i la banda màxima és l'estratègia per defecte (matisa la v1) | Pendent de la despesa més baix a partir de 28.000 habitants. Revisar tots els trams. |
| RA-005 | S2 | Parcial | Escenaris desequilibrats: 'Las invasiones', 'Frente a Cartago' i 'El Imperio en crisis' | Més blat de sortida i comparativa de 576 escenaris. |
| RA-006 | S2 | Parcial | Guanyar sense expansió militar és gairebé inviable | Via diplomàtica i clients. Cal revisar cada objectiu. |
| RA-007 | S2 | Parcial | Població topada a 49.500 en la majoria de campanyes | 180 places per ciutat addicional. |
| RA-008 | S2 | Corregida | Orientació horitzontal: dock i 'Año siguiente' fora de pantalla i dins la franja del gest del sistema; vista 3D de 168 px CSS | Matriu de pantalla inicial amb dues orientacions i botó de torn visible. |
| RA-009 | S3 | Corregida | El tema del sistema (prefers-color-scheme: dark) s'ignora | Tema automàtic del sistema verificat a la matriu. |
| RA-010 | S3 | Parcial | Text per sota de 12 px (11,2–11,5 px) a totes les resolucions, no només a 320–375 px | Mínim observat de 12 px a l’inici. Falten panells interiors. |
| RA-011 | S3 | Parcial | Llenç 3D renderitzat per sota de la resolució CSS a 1920x1080 | Alta resolució emulada en vertical i horitzontal. Falta dispositiu físic. |
| RA-012 | S2 | Parcial | La importació de desats accepta valors absurds (població 1e12) | Límits de camps i capacitat. Validació semàntica incompleta. |
| RA-013 | S2 | Corregida | El motor llança excepció amb una ciutat sense edificis | Validació del fòrum heretada de Perfectio. |
| RA-014 | S2 | Parcial | encode/decode no és idempotent: decode() regala una Acadèmia i reordena claus | Reparació de l’acadèmia restringida. Queda una excepció inicial. |
| RA-015 | S4 | Corregida | Sentinella lastEmbassy = -Infinity no serialitzable en JSON | Sentinella nul·la a les relacions. |
| RA-016 | REFUTADA | Refutada | [REFUTADA] Decisió pendent bloqueja 'Año siguiente'; l'automatització no va aconseguir resoldre l'esdeveniment | Refutada a l’informe original. |
| RA-017 | S3 | Corregida | L'informe anual s'encapçala amb l'any tancat ('AÑO 753 A. C.') mentre la capçalera ja mostra 752 | L’informe indica el balanç del període tancat. |
| RA-018 | S2 | Parcial | IA rival amb economia abstracta i regles no comparables a les del jugador | Or, cohesió, expansió i despesa rivals. Economia simplificada. |
| RA-019 | S2 | Parcial | Volum de batalles excessiu i repetitiu a la campanya completa | Resolució ràpida disponible. Revisar freqüència en campanyes llargues. |
| RA-020 | S2 | Parcial | Sistemes socials d'Universalis (fe, treball, crèdit) són modificadors plans comprats amb 100 denaris | Confiança vinculada a treball, impostos, família i endarreriments. |
| RA-021 | S3 | Parcial | Mode 'Libre': opció 'fill' omple tots els magatzems i el mode és irreversible | El mode lliure conserva els ajuts voluntaris. Revisar restriccions de puntuació. |
| RA-022 | S3 | Parcial | Música i efectes sintetitzats amb oscil·ladors (no s'ha pogut escoltar) | Nova pista original de 16 segons i efectes sintetitzats. Falta avaluació auditiva en mòbil. |
| RA-023 | S2 | Parcial | Bucle principal dominat per 'Año siguiente': 1.229 torns per campanya completa | Delegació i projecció. Falten proves de ritme amb jugadors. |
| RA-024 | S3 | Parcial | Gradient de dificultat correcte però dificultat 3 quasi impossible (9 % victòries) | Nou nivell superior de pressió rival. Consulteu els resultats per dificultat. |
| RA-025 | S3 | Corregida | Les opcions d'esdeveniment que gasten més del 30 % dels denaris demanen un window.confirm natiu; si es cancel·la, la decisió queda pendent i 'Año siguiente' torna a obrir el modal | S’ha retirat la segona confirmació de despesa en les decisions d’esdeveniment. |
| RA-026 | S2 | Parcial | L'avanç ràpid del Centro de mando s'atura gairebé a cada salt: un esdeveniment obligatori cada ~3 anys converteix la campanya en una cadena de decisions binàries | L’avanç segueix condicionat per decisions urgents. |
| RA-027 | S3 | Parcial | 'El Senado requiere atención' atura l'avanç ràpid sense oferir a la mateixa fulla una decisió que el desbloquegi | Revisió dels avisos del Senat. Falten proves de totes les missions. |
| RA-028 | S1 | Parcial | «Tácticas avanzadas» (resolució clàssica) queda estrictament dominada per les ordres per rondes i per la resolució ràpida | Bonificació clàssica del 5 %. Falta comparar estratègies a igualtat de llavor. |
| RA-029 | S1 | Parcial | La primera ronda revela la postura real de l'enemic i les respostes següents són deterministes | Registre inicial sense revelar postura. Variació possible si les probabilitats són mixtes. |
| RA-030 | S1 | Parcial | Retirar-se abans del xoc és gratuït i en reobrir la batalla tot és idèntic: reconeixement gratuït | Retirada i tancament després d’emetre una ordre consumeixen la temporada ofensiva. Falta reproduir recàrregues. |
| RA-031 | S2 | Parcial | Guió cec dominant: Mantener×3 + Replegar guanya el 79 % sense mirar res; les càrregues són gairebé sempre dolentes | Penalització a tres ordres idèntiques. Falta cerca exhaustiva de seqüències. |
| RA-032 | S2 | Corregida | «Resolución rápida» no és una resolució neutral: executa sempre Mantener · Reserva · Cargar | El botó explicita el patró automàtic. |
| RA-033 | S2 | Parcial | BELLUM 3D no representa la simulació: mateix nombre de figures sigui quin sigui l'exèrcit, enemic estàtic i sense baixes visibles | Figures segons efectius amb topall visual. Encara és una representació. |
| RA-034 | S2 | Parcial | El setge per fam calcula anys de cerc però no els aplica: victòria amb 1–3 % de baixes sense cost de temps | El setge ocupa anys ofensius. La propietat es resol immediatament. |
| RA-035 | S2 | Corregida | Frente a Cartago: l'objectiu de 75 anys (Sicilia) es pot complir el primer torn amb una sola batalla naval | Segona batalla terrestre automàtica. Proves de desembarcament amb exèrcit i de victòria naval sense ocupació. |
| RA-036 | S3 | Parcial | La pista '% de fuerza' fa servir la postura probable fins i tot després que la ronda 1 hagi revelat la real | La pista mostra l’assumpció de postura i adverteix sobre repeticions. |
| RA-037 | S3 | Parcial | Mòbil: en mode 3D, quan dones una ordre la vista 3D surt de la pantalla; el text d'ajuda contradiu el flux | La vista 3D torna a l’inici en renderitzar les ordres. |
| RA-038 | S2 | Parcial | Possible tancament de la batalla 3D a l'última ordre sense mostrar el resultat (no confirmat) | Captura de la repetició a Chromium. Falta provar el tancament en Android. |
| RA-039 | S2 | Parcial | Els pactes de no agressió apaguen la IA militar: amb pactes amb tothom, els exèrcits rivals cauen entre un 80 i un 96 % | Els pactes mantenen efectes econòmics i la competència indirecta. |
| RA-040 | S2 | Parcial | Les rutes comercials permeten arbitratge amb rendiments de fins al 896 % anual (comprar pedra a Roma, canviar-la per ferro a Etrúria i vendre'l a Roma) | Nou marge entre importació i exportació. Falten cadenes comercials llargues. |
| RA-041 | S3 | Corregida | La memòria de les respostes a ultimàtums desapareix en un any: el −30 d'actitud per rebutjar una reclamació es perd del tot | La resposta queda registrada durant vuit anys amb efecte decreixent. |
| RA-042 | S3 | Parcial | L'annexió de clients és determinista i sense risc: 12 de 12 partides acaben annexionant els galls en 15 anys | Cost de 100 denaris per província. L’annexió continua sent determinista. |
| RA-043 | S2 | Parcial | A 'Las invasiones' la diplomàcia no evita les pèrdues: amb pau universal es perden 30,9 regions, gairebé com sense diplomàcia (31,7) | Els tractats poden retardar invasions sense anul·lar-les. |
| RA-044 | S3 | Parcial | La contraoferta que proposa el mateix joc es rebutja en un 37,5 % dels casos | La contraoferta comprova el resultat amb la mateixa tirada. |
| RA-045 | S3 | Parcial | El matrimoni polític usa el rodet de la UI que avança i no costa res si falla: es pot reintentar sense límit | La interfície inicia les tirades per llavor i any. Falta verificar el cas matrimonial aïllat. |
| RA-046 | S4 | Parcial | La força dels exèrcits rivals s'adapta parcialment a la del jugador (−7 % si Roma té la meitat de poder) | S’ha moderat el límit d’adaptació a Roma. |
| RA-047 | S2 | Parcial | En mode 'Historia alternativa' el mapa dels rivals queda pràcticament congelat: cap diferència entre llavors fora de Roma en 300 anys | Disputes entre potències en modes alternatius. |
| RA-048 | S2 | Corregida | Simpatia dels pretorians condemnada a −100: cops i crisis successòries cròniques a l'era imperial | El desgast automàtic s’atura al voltant de −20. |
| RA-049 | S2 | Parcial | Crèdit il·limitat i sense risc, amb préstec fix de 300 denaris irrellevant a mitja partida | Crèdit vinculat a població i confiança. Cal observar refinançaments successius. |
| RA-050 | S3 | Parcial | Generacions familiars inflades: 36–39 'generacions' en 500 anys, cops inclosos | Interval entre relleus després del primer hereu. |
| RA-051 | S3 | Corregida | 'Moneda estable' promet reduir a la meitat la corrupció però no toca la corrupció fiscal | Moneda estable aplica el factor reductor. |
| RA-052 | S3 | Parcial | Lleis del Senat sense data de caducitat: 'Reforma del censo' (578 a. C.) proposable el 60 d. C. | Terminis de proposta per a lleis de les primeres èpoques. |
| RA-053 | S3 | Parcial | Presión exterior y fiscal 'Suave' és una opció dominant sense contrapartida | La recompensa canvia amb la pressió. Cal evitar canvis oportunistes abans de la victòria. |
| RA-054 | S3 | Parcial | Sensibilitat caòtica: 100 denaris gastats al torn 1 converteixen una partida que sobreviu en derrota | Generador anual separat per sistema. Falten proves aparellades de sensibilitat a despeses petites. |
| RA-055 | S4 | Parcial | Format numèric anglès a la UI castellana: 'Trigo · 5.87 por unidad' | S’ha revisat el format numèric dels panells principals. |
| RA-056 | S2 | Corregida | La previsió de Tresor del Centro de mando omet la producció de denaris, les vendes i el manteniment de les unitats | Comparació del tresor amb el torn real en la prova de previsió. |
| RA-057 | S2 | Corregida | La previsió de trigo encerta el signe menys de la meitat de les vegades | Comparació del blat amb el torn real en la prova de previsió. |
| RA-058 | S3 | Corregida | No hi ha previsió plurianual malgrat els salts de 5, 10 i 25 anys | Horitzó de fins a 25 anys subjecte a interrupcions. |
| RA-059 | S2 | Parcial | La delegació d'«Obras» empitjora la partida i desplaça les obres del jugador | Prioritats d’alimentació, capacitat i reserva. |
| RA-060 | S3 | Parcial | Els «Gobernadores» delegats assignen l'especialitat per l'ordre de la ciutat, no per la necessitat | Especialització segons necessitats. |
| RA-061 | S2 | Parcial | Tres de les cinc delegacions no s'activen mai i la delegació no fa res per al jugador passiu | Activadors revisats. Falta cobertura prolongada de totes les delegacions. |
| RA-062 | S3 | Corregida | El Centro de mando duplica accions del dock i obliga a tancar i tornar a obrir per navegar | Impostos al centre i botó per tornar des de previsió, fiscalitat i delegació. |
| RA-063 | S0 | Corregida | Una pestanya antiga sobreescriu la partida més avançada de la mateixa ranura (pèrdua de progrés) | Prova de tres pestanyes i conflicte de versions a Chromium. |
| RA-064 | S1 | Corregida | Un desat sense 'systems' (o sense world/army/heroes) s'accepta i reinicia en silenci el món, l'exèrcit i els herois | La versió 5 rebutja l’absència dels sistemes nuclears registrats. |
| RA-065 | S2 | Parcial | Emmagatzematge ple: l'avís surt una sola vegada i no hi ha cap indicador persistent | Avís persistent i exportació. Falta prova de quota física. |
| RA-066 | S3 | Parcial | decode accepta estructures arbitràries: camp desconegut de 20 MB i niu de 10.000 nivells (desbordament de pila en jugar) | Límits de profunditat i mida. Queden estructures opcionals. |
| RA-067 | S4 | Corregida | El text importat amb BOM inicial (UTF-8) es rebutja com a desat invàlid | Prova de lectura amb marca BOM. |
| RA-068 | S3 | Corregida | La tirada de la interfície (ui.roll) depèn d'un comptador no desat que es reinicia en recarregar | La tirada no depèn del comptador global de navegació. |
| RA-069 | S2 | Parcial | Un desat importat pot injectar HTML/JS: el nom d'exèrcit s'accepta sense validar i es pinta sense escapar | Restriccions dels noms i escapament. Falta una revisió exhaustiva d’altres camps. |
| RA-070 | S2 | Corregida | Sense integració amb l'historial: 'enrere' surt del joc en lloc de tancar el panell o tornar a la ciutat | Enrere verificat amb el Centre de comandament. |
| RA-071 | S4 | Parcial | Diplomacia, Comercio, Senado i Provincias amagats: invisibles fins a desbloquejar-se i després a 3 tocs sota 'Más opciones' | Tres seccions fixes i accés directe amb indicacions. Es preserva l’accés anticipat. |
| RA-072 | S4 | Parcial | La capçalera, el dock i la fulla permeten el zoom amb pessic de la pàgina (touch-action: auto) | Contenció del desplaçament i gestos en botons. |
| RA-073 | S2 | Parcial | Els nivells 'Detalle 3D' Medio/Alto/Ultra només canvien la resolució interna: mateixa geometria, draw calls, ombres i efectes | El detall també modifica el nombre de figurants. |
| RA-074 | S3 | Parcial | Límit de fotogrames en repòs invertit: Medio repinta a 60 Hz, Alto a 45 i Ultra a 30, contra el comentari de 24 Hz | Límits de repòs escalonats en 20, 30 i 45 fotogrames per segon. Falta mesura física. |
| RA-075 | S3 | Parcial | Tres controls gràfics superposats amb acoblaments ocults (Ahorro, Detalle 3D, Alta resolución 3D) | S’explicita la relació entre estalvi, qualitat i Ultra. |
| RA-076 | S3 | Corregida | No hi ha cicle dia/nit: la nit de la ciutat només s'activa amb el tema fosc de la interfície | Llum independent i alternança anual seleccionable. |
| RA-077 | S3 | Parcial | Meteorologia gairebé inexistent: només pluja o neu durant dos esdeveniments concrets | Variació ambiental per any i llavor. |
| RA-078 | S3 | Parcial | La vista per defecte de la ciutat desenvolupada (300 d. C.) amaga el creixement i, a zoom mínim, la ciutat és dispersa: +31 % triangles per 36× població | Habitatges amb nous volums segons població i era. Pendent comparar la càmera a totes les etapes. |
| RA-079 | S3 | Parcial | Banner 'Misión del Senado' tapa els botons de missatges i ajustos de la capçalera | Límit d’amplada del bàner. Falta captura amb missió activa i text ampliat. |
| RA-080 | S4 | Corregida | El bucle de render continua (draw() i frameCount) mentre el context WebGL està perdut | Pèrdua i restauració WebGL provocades en Chromium. Comptador aturat i represa. |
| RA-081 | S2 | Parcial | Les guerres gairebé no costen diners: ~1,1 % de l'impost per guerra oberta | Despesa per fronts graduada segons liquiditat. |
| RA-082 | S2 | Parcial | Nivells alts de serradora, pedrera i casa amb retorn de 80 a 1.800 anys | Costos de nivells alts revisats. Falta mesurar retorn a llarg termini. |
| RA-083 | S3 | Corregida | El manteniment impagat desapareix: no hi ha deute ni desercions | Deute acumulat i cobrament parcial condicionat a caixa. |
| RA-084 | S2 | Parcial | El comerç és irrellevant: < 1 % dels ingressos registrats, també per al perfil comercial | Marges nous i venda extraordinària. Cal mesurar ingressos comercials reals. |
| RA-085 | S4 | Corregida | Delegació d'obres de Consilium busca un tipus d'edifici inexistent ('warehouse') | Referència de magatzem corregida. |
| RA-086 | S2 | Parcial | L'economia no decideix el resultat: recursos il·limitats, comerç o automatitzacions no canvien la taxa de victòries | Endarreriments afecten l’ànim. Revisar l’absència de fallides si es repeteix. |
| RA-087 | S3 | Parcial | El tutorial demana accions ("pulsa Año siguiente", "busca Cantera") però és un overlay modal que no deixa executar-les | La guia explica quan es pot practicar. Encara és modal. |
| RA-088 | S4 | Corregida | Escape al pas 1 marca el tutorial com a fet (descart accidental sense confirmació) | Esc conserva el pas sense marcar la guia com a acabada. |
| RA-089 | S4 | Corregida | Les ajudes contextuals de cada pàgina es mostren una sola vegada i no es poden rellegir | El consell es marca quan es confirma. |
| RA-090 | S4 | Corregida | Els botons "Mejorar a nivel 2" desactivats no expliquen per què en tocar-los | Motiu dins del botó de millora desactivat. |
| RA-091 | S4 | Parcial | Amb escala de text 200 % el panell Ciudad parteix paraules ("Habit/antes", "30/0") | Ajust de línies i amplades. Falta recórrer Ciutat al 200 %. |
| RA-092 | S3 | Parcial | Si el sistema suspèn l'AudioContext, la música no es recupera i la UI continua en "activada" | Represa per visibilitat i gest de punter. Falta suspensió real del sistema. |
| RA-093 | S4 | Parcial | El control "Efectos" no té cap efecte sense música; l'estat de la música no es persisteix | Mostra d’efectes independent en moure el volum. Falta verificar cada navegador. |
| RA-094 | S4 | Corregida | Fitxa d'Escipió Emilià: "cónsul en 146 a. C. (Cartago)" — va ser cònsol el 147 i el 134, i procònsol el 146 | Fitxa d’Escipió revisada segons l’informe. |
| RA-095 | S3 | Corregida | Tecnologia "Escorpión y onagro" disponible des de 133 a. C.: l'onagre no s'atesta fins al s. IV d. C. | L’agrupació cronològica s’identifica com a simplificació. |
| RA-096 | S4 | Corregida | Sardenya i Còrsega passen a "free" el 241 a. C.; Roma les va annexar el 238 a. C. | Fita del 238 aC al mapa. |
| RA-097 | S4 | Corregida | Els Volscos són una facció activa fins al 264 a. C.; havien estat assimilats cap al 304 a. C. | Fi d’activitat ajustada al 304 aC. |
| RA-098 | S4 | Corregida | Cirenaica és ptolemaica fins al 27 a. C.; era província romana des del 74 a. C. (el regne ptolemaic acaba el 30 a. C.) | Canvi de dominació el 96 aC representat amb estat independent. |
| RA-099 | S4 | Corregida | La cavalleria númida és disponible des del 264 a. C.; Roma s'alià amb Masinissa només a la Segona Guerra Púnica | Recerca ajustada al 206 aC. |
| RA-100 | S4 | Corregida | Esdeveniment camillus-pay (primer estipendi) datat el 395 a. C.; les fonts el situen al setge de Veïs (406/405) | Esdeveniment mogut al 405 aC. |
| RA-101 | S4 | Parcial | Cronologia de la ciutadania itàlica incoherent: tecnologia -90, llei -88, esdeveniment 89, Guerra Social 91–88 | Llei i recerca comparteixen la data. El desencadenant històric es manté diferenciat. |
| RA-102 | S4 | Corregida | Noms de regions i faccions diferents entre taules (Cerdeña y Córcega/Cerdeña, África (Cartago)/África, Iberos/Íberos, Mílae/Milas) | Noms de diplomàcia derivats de regions i faccions. |
| RA-103 | S4 | Corregida | Doble punt "a. C.." i "d. C.." al Consejo (missió) i a l'objectiu d'escenari | Puntuació corregida a l’objectiu del Consell. |
| RA-104 | S4 | Corregida | Concordança "1 regiones" a Universalis (caption del mapa i campanya regional) | Singular i plural als comptadors regionals i al mapa. |
| RA-105 | S3 | Corregida | "Fronteras históricas" només codifica per color, sense etiquetes; Roma és un punt gairebé invisible al 753 a. C. | Llista textual de regions per potència a cada fotograma. |
| RA-106 | S4 | Corregida | Documentació desactualitzada: README presenta "El destino de Roma" (Nexus) com a edició actual i NEXUS.md diu 853 proves quan VERSIONS.md diu 862 | README actualitzat i índex acumulatiu. |
