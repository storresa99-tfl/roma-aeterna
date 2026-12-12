# Roma Aeterna · Decisions de la revisió 3D

## Abast i estil

He partit del ZIP acumulatiu de la versió Imperi sobre b1b0939. He mantingut la interfície blanca i vermella i l’aspecte de maqueta pintada. Els contorns són més fins perquè no tapin els detalls quan l’edifici ocupa pocs píxels. He conservat el color propi de cada època. Les superfícies de teula, palla i pedra aprofiten la geometria i els materials compartits de Three.js.

El mapa estratègic és una vista SVG amb art pintat. La batalla conserva la prioritat de les il·lustracions existents, la variant naval i les alternatives per a equips sense WebGL. El diorama 3D terrestre s’activa en les mateixes condicions que a Imperi. Les proves de l’escena aïllada el forcen per poder veure’l encara que hi hagi una il·lustració disponible. La posició de les figures és visual i no determina el resultat del combat.

## Ciutat

- He donat prioritat a la lectura de les façanes en vertical i a centrar els punts d’interès quan el jugador entra a Òstia, el Fòrum o el Capitolí. Es conserven el desplaçament, el gir i el zoom.
- Les calçades es pavimenten progressivament entre els anys 510 i 130 aC com a convenció visual. La plaça amb mosaic apareix a partir de la República. No és una simulació arqueològica ni cal pagar cap recurs.
- Les petites agrupacions d’habitatges ocupen espais secundaris lliures a partir de la República. Són ambientació, igual que els jardins. No generen habitants ni impostos, no tenen botó i no ocupen cap solar construïble. Quan apareix una construcció en una posició antiga, el sistema la reserva abans de distribuir la decoració.
- La neu es diposita segons la inclinació de les superfícies. La nit combina llum freda, finestres il·luminades i brasers amb una taca de llum al paviment. No s’ha creat una font de llum dinàmica independent per edifici.
- La vegetació es distribueix amb una llavor local. No intervé en les tirades de la partida. No canvien el format dels desats, la simulació, les dependències ni el desplegament.

## Cost i límits

Les plantes i els habitatges es dibuixen per instàncies. He limitat la densitat del llenç de la ciutat a 1,85 píxels de dispositiu per píxel CSS i a 1 en estalvi de bateria. Les ombres es reutilitzen en desplaçaments curts i s’actualitzen en canviar la ciutat, l’escala del mapa d’ombres o el centre més enllà del marge. Les variacions de clima i llum reutilitzen els mateixos programes gràfics.

Les proves s’han fet amb Chromium sense finestra i SwiftShader. Caldria una GPU mòbil per donar xifres representatives de fluïdesa, consum i temperatura en un telèfon. No s’ha publicat aquesta versió.
