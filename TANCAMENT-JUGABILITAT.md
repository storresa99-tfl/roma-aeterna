# Roma Aeterna · Tancament de jugabilitat

13 de desembre de 2026 · Versió acumulativa sobre 4e8c22d

El ZIP inclou el projecte, la documentació en català, els resultats de simulació i una galeria autònoma de 44 captures. El joc conserva els textos en castellà i les ranures v5. No s’ha publicat ni desplegat.

## Què ha canviat en aquest tancament

| Àmbit | Resultat verificat |
|---|---|
| Mapa 3D | S’ha eliminat una espera de lectura del relleu. En tres obertures locals per perfil, la mediana ha estat de 534 ms en condicions normals i 1.175 ms amb la CPU alentida quatre vegades. En el contrast addicional, 716 i 1.637 ms. |
| Xarxa | Amb 1,5 Mbit/s i 150 ms de latència simulada, el mapa provisional ha aparegut en 4,08 s i el relleu en 7,17 s. La fita d’1,5 s no està garantida. |
| PWA | La còpia de la imatge ara es crea abans de lliurar-ne la resposta al navegador. El servei es manté actiu durant l’escriptura. Després d’actualitzar la versió anterior i obrir el mapa, el desat i la vista 3D s’han recuperat amb el servidor aturat. |
| Alta resolució | A «Ajustes» es pot activar «Alta resolución 3D». Al perfil emulat de 1.264 × 2.780, el llenç de ciutat ha passat de 762 × 1.043 a 1.264 × 1.730. El del mapa ha arribat a 1.257 × 1.767. La resta de la pantalla correspon a la interfície. El mode adaptatiu pot reduir la resolució. |
| Tutorial i amenaça | S’han recorregut els 11 passos a les dues mides petites. Amb un avís etrusc reconstruït al 659 aC, «Defender» permet tornar enrere i «Pasar el año» arriba al 658 aC. La partida de prova té 94 anys simulats i una host introduïda per reproduir la situació. |
| Història | S’han revisat vuit cronologies de facció i les seves relacions amb el mapa. El joc diferencia context històric, tradició, avís i ficció. De les 64 línies marcades als dos documents de control de l’entrega anterior en queden 5, inclosa una llegenda. 47 de les línies revisades remeten a escenes de ficció, sense atribuir-los valor històric. |

## Què implica per al jugador

Als Gracs, les partides noves demanen conservar Sicília i acabar amb 65 de felicitat. Les partides desades anteriorment conserven el requisit de 50. Al 235, la legió inicial comença a Síria. Quan l’objectiu és Sicília, la defensa naval màxima passa de 228 a 192. En simulació, el bot prioritza els serveis de l’objectiu. Els resultats mesuren tots aquests canvis conjuntament.

| Prova | Primera entrega | Tancament |
|---|---|---|
| 18 campanyes curtes, llavor 1 | 12 victòries, 5 empats, 1 derrota | 15 victòries, 3 empats |
| 45 contrastos, llavors 2–6 | 19 victòries, 24 empats, 2 derrotes | 19 victòries, 17 empats, 9 derrotes |
| 6 campanyes de 1.229 anys | 6 arriben al 476, 93,97 % de combats guanyats | 6 arriben al 476, 93,08 % de combats guanyats |
| 24 partides de perfils imperfectes | 5 derrotes | 9 derrotes, 5 del perfil negligent |

L’informe anterior comptava 30 partides de contrast. El fitxer conté 45 combinacions de tres inicis, tres polítiques i cinc llavors. El total de victòries es manté, però canvia la distribució. Els Gracs passen de 15 a 12, Cartago de 2 a 3 i Síria de 2 a 4. A Síria també creixen les derrotes de 2 a 6. El perfil auster no perd cap de les sis proves.

## Comprovacions i límits

- TypeScript, ESLint, 829 proves Vitest en 73 fitxers i compilació de producció superats. S’han conservat les dependències, la base de l’aplicació i els fitxers de publicació.
- A 360 × 740 i 375 × 812 s’han comprovat els temes clar i fosc. Les fitxes de la legió ocupen el 42,9 % i el 39,1 % del mapa. En el perfil d’alta resolució ocupen el 31,8 %.
- El funcionament fora de línia depèn dels recursos ja oberts i de l’espai de memòria cau. La font remota no s’ha pogut descarregar sense xarxa. El navegador ha mostrat la tipografia alternativa.
- Encara es poden saturar les reserves de fusta i pedra, completar la recerca a llarg termini i recuperar províncies perdudes. Les victòries en combat continuen sent freqüents per als bots que eviten riscos.
- Queden per contrastar algunes atribucions d’equipament, emplaçaments i equivalències entre dates de construcció i desbloquejos. La reconstrucció del 659 aC no identifica la causa exacta de l’incident original.
- No s’han fet sessions amb jugadors ni proves físiques amb el Realme GT 7 o l’iPhone. Els guions de prova són dins del projecte. L’emulació no confirma fluïdesa sostinguda, consum, temperatura ni qualitat dels gestos en aquests dispositius.

## On trobar les dades dins del ZIP

El registre de canvis i el document de decisions són a l’arrel. A la carpeta `docs` hi ha la galeria, el seguiment P01–P49, les fonts històriques, les instruccions de prova, les ordres per repetir les simulacions i les taules comparatives. Els fitxers amb prefix `anterior-` corresponen al primer lliurament de jugabilitat.
