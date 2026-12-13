# Comprovació en un telèfon real

Fer una passada al Realme GT 7 amb Chrome, una a un Android de gamma mitjana i una a l’iPhone amb Safari. Repetir vertical en tema clar i fosc, sense carregar el dispositiu i amb brillantor fixa. Anotar model, versió del sistema, navegador, mode d’energia i temperatura ambiental.

## Resolució i diagnòstic

A «Ajustes» tocar cinc vegades seguides el títol «Aplicación». Sortir d’Ajustes i observar la ciutat i el mapa. Repetir el gest per ocultar les dades. Es compten fotogrames dibuixats pel joc. Amb el diàleg obert la ciutat es pot aturar. El mapa en repòs redibuixa poques vegades per estalviar energia. JS indica només el munt de JavaScript quan és disponible. Si Safari mostra «n/d», deixar el valor buit. El mode vectorial indica «Mapa SVG».

1. Mesurar la resolució interna en mode normal i en «Alta resolución 3D». La preferència queda al dispositiu. Activar-la treu l’estalvi. L’estalvi té prioritat si es torna a activar.
2. Comparar un text petit, els contorns de Roma i els boscos des del mateix zoom, en moviment i després de dos segons en repòs. A 412 píxels CSS amb densitat 1264/412, un llenç de 412 d’ample pot arribar a 1.264 píxels. El mapa amb marges és una mica més estret. L’alçada depèn de l’espai útil. El navegador pot publicar una densitat diferent.
3. Anotar cada baixada sostinguda de qualitat o pas a 2D i si recuperar la vista estable millora la nitidesa. Fer també una prova amb estalvi. No confondre Hz de pantalla i fps dibuixats.

## Llista de comprovació per a cada combinació

- [ ] Cronometrar des d’un inici en fred fins al primer toc acceptat. Obrir «Mapa del mundo» tres vegades. Separar vista provisional, primer relleu i textura nítida. Anotar la mediana i el pitjor temps.
- [ ] Repetir amb xarxa limitada (1,5 Mbit/s i 150 ms de latència si es pot), comprovant el missatge de càrrega, la navegació 2D i si es recupera després d’un tall.
- [ ] Amb «César y la República», girar, fer pinça, arrossegar, centrar Roma, consultar «Capas» i «Ver todo el mapa». Repetir prop de la vora amb la barra del navegador desplegada i recollida. Vigilar que el gest de tornar d’iOS no es mengi les ordres.
- [ ] Tocar una ciutat i un exèrcit pròxims, revisar la fitxa, prémer «Mover ejército» si hi ha una sola legió, anul·lar la marxa i comprovar que no es perd l’ordre anterior. Revisar els controls de 44 px i que la fitxa sobre el mapa no superi el 52 %.
- [ ] Obrir i tancar el mapa deu vegades, alternar amb una altra aplicació, tornar després d’un minut i revisar que no hi hagi pantalles negres, text desbordat, controls sota la zona segura o reobertures inesperades.
- [ ] Estar-hi 15 minuts per mode alternant gestos i tancaments d’any. Mesurar bateria i calor al començament i al final, fps en moviment i memòria al minut 1, 5 i 15. Deixar refredar entre passades. Aturar si apareix un avís tèrmic.
- [ ] Recarregar una partida v5, fer un desat, reobrir-lo i comparar any, recursos i veto del Senat. Provar l’exportació del registre local i comprovar que queda al telèfon.

| Telèfon i mode | Inici / 2D / 3D | Resolució quiet / gest | fps gest | JS 1 / 5 / 15 | Bateria abans / després | Calor, errors i passos |
|---|---|---|---|---|---|---|
| GT 7 normal | | | | | | |
| GT 7 alta | | | | | | |
| Android mitjà | | | | | | |
| Safari iPhone | | | | | | |

Aquest guió està pendent d’execució física. La prova d’escriptori amb emulació no mesura l’autonomia, la temperatura ni la resposta del controlador tàctil real.
