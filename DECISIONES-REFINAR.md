# Decisions de refinament · Roma Aeterna

## Progressió, desats i història

- La Pedrera inicial es pot construir amb fusta i denaris. Això permet recuperar una economia que ha gastat tota la pedra sense crear regals periòdics de recursos.
- En carregar un v5, el Fòrum puja just fins al nivell assolit o pagat d’altres edificis. Si l’obra del Fòrum queda superada pel nivell restaurat, es torna l’import pagat, amb el límit de l’emmagatzematge. Es mantenen la resta de la fusió i la versió del desat. Les obres noves guarden el rebut i els desats antics es tracten amb el preu conegut quan manca.
- El Port s’habilita en república primerenca i les Termes monumentals, en l’Alt Imperi. S’han conservat el jaciment d’Òstia i les condicions actuals del port, així com els llindars del Fòrum, el quarter, la cúria i l’aqüeducte. La distinció entre aquests desbloquejos de joc i les dates documentades és a la [revisió històrica](docs/REVISIO-HISTORICA-REFINAR.md).
- S’ha pres el relat de Càpua com a llindar de recerca i reclutament dels vèlits el 211 aC. Les unitats i les cues guardades es poden seguir fent servir. Les estadístiques i els costos heretats són xifres de balanç de joc.

## Escena, mapa i combat

- Els nivells canvien les proporcions dels models en cinc trams i la selecció aprofita una geometria simple. La ciutat conserva la seva silueta i les famílies de materials existents.
- Quan hi ha pintura disponible, el mapa li confia la costa, els rius i els llacs. L’alternativa vectorial continua activa mentre la pintura no es pot carregar. Les tessel·les d’alta resolució depenen de la pintura que ja consta a `ARTE-PENDIENTE.md`.
- El jugador veu el canvi de força si la postura prevista resulta encertada. La postura real es manté oculta fins que es resol cada fase. En el resum de batalla, els punts de força es distingeixen del nombre de baixes.
- La força sobre el mapa s’expressa en punts de força. Guarnicions, tripulacions i baixes continuen amb el seu recompte en persones. L’arribada d’una marxa salta l’any zero.

## IA, tractats i economia

- Els atacs espontanis valoren la defensa local. Els guionats tenen les seves condicions. Signar una tregua atura les hosts regulars d’aquesta potència que ja estaven en ruta.
- Una missió senatorial de tractat es retira si el poble deixa d’existir com a actor. Una falta temporal de tropes, diners o suport continua sent responsabilitat del jugador mentre tingui marge fins al termini.
- S’ha interpretat Reino cliente com la sortida ja existent per a la plaça. Inclou indemnització, reducció de força i tregua. Fer entrar tota la potència enemiga en un clientelisme permanent canviaria l’abast de l’elecció.
- L’eficiència agrícola després de la monarquia passa de 0,91 / 0,78 / 0,71 / 0,65 / 0,61 / 0,59 a 0,78 / 0,61 / 0,49 / 0,42 / 0,38 / 0,35. El constructor manté excedent fins al final i el bel·licista ha de gestionar episodis de manca de blat. Es mantenen la producció de l’inici i la puntuació anterior.
- La comparació de campanyes inclou una execució agregada i sis grups revertits per separat. El generador de decisions és compartit i una tirada afecta el que passa després. Els tests cobreixen efectes concrets amb estats reproduïbles.
- El sorteig d’esdeveniments s’ajorna quan totes les etiquetes possibles són recents. En una cadena de campanya es considera obsoleta la decisió que ha perdut els requisits o no correspon al pas actiu. Les decisions històriques encara vàlides es poden llegir després de carregar el desat.

## Paquets diplomàtics i comerç exterior

- Les clàusules de 20 anys de comerç i 10 de pas es desen com a dates opcionals dins la relació v5. La migració normalitza aquests camps, conserva els desats antics i els elimina si la relació entra en guerra. La informació del mapa reutilitza les regions explorades que ja es desaven.
- Les noves rutes amb un actor conegut requereixen drets comercials, aliança o clientelisme. Els drets redueixen aranzels i risc. En guerra se suspenen les rutes i els contractes amb l’altra potència. S’ha mantingut el trànsit antic durant la pau, encara que el permís comercial ja no estigui actiu.
- El pas autoritza exèrcits terrestres. Les flotes i els ports d’abastiment segueixen les condicions pròpies. El mapa continua mostrant estimacions de la força.
- Un pagament únic només s’aplica quan s’accepta un acord. La contraproposta pot moure la xifra a favor o en contra de Roma. L’intercanvi requereix una clàusula nova perquè un pagament aïllat repetit no es converteixi en una font de caixa.
