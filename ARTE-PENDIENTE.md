# Art pendent de Roma Aeterna

## Actualització del mapa de campanya en 3D

Aquesta ronda no requereix cap encàrrec de pintura addicional. El mapa incorpora relleu i 24 tessel·les de color generades per codi a `public/art/map/campaign/`. La secció de pintura manual de l’atles descriu opcions de la ronda anterior per al mapa 2D. Cal mantenir `world.webp` perquè totes dues vistes l’utilitzen.

## Actualització de la revisió visual

Aquesta guia conserva les propostes d’art de la ronda anterior. Consulta primer [l’inventari verificat](docs/INVENTARI-GRAFIC.csv). Hi ha 19 edificis de nivell inicial a l’arrel d’`art/`, inclosos els 12 de la primera taula. Les seves peticions serveixen per a futures variants o substitucions. Evita duplicar els fitxers a `buildings/`. Les capçaleres que aprofiten pintures d’edificis, les tropes amb variants vectorials i les 19 làmines opcionals del mapa continuen disponibles com a encàrrecs de pintura. El relleu vectorial es pot utilitzar ara mateix.

Després de modificar els originals, cal executar `node scripts/audit-art.mjs --write` i revisar les proves de cobertura. El registre de pintures es genera a partir dels fitxers. Cada grup nou requereix comprovar la correcció dels identificadors i la seva alternativa a `src/ui/art/recovery.ts`. El mapa manté el seu propi circuit de tessel·les.

## Guia de producció

Guia de producció per a Gemini. El ZIP de partida no conté `ARTE.md`. El bloc d’estil es basa en l’encàrrec i en els WebP existents de `public/art/`. Adjunta el WebP de referència de cada grup al prompt. Un cop retallada i comprovada cada imatge, regenera l’inventari. Mantén els identificadors i les majúscules. Les dimensions corresponen al retall net, sense el marge crema exterior. Els elements posicionats als extrems poden quedar fora de vista en mòbil.

Les referències d’equipament, vestits i retrats són indicacions de direcció d’art. Les atribucions i cronologies noves queden [VALIDAR]. El joc conserva els SVG i, en unitats, també la pintura de categoria disponible.

## Edificis de nivell 1

**Graella 4×3** · Cada retall final en WebP, 640 × 480 px (4:3). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 640 × 480 px (4:3). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Cámara a tres cuartos, edificio centrado, suelo visible y cielo libre en el tercio superior. Misma perspectiva que forum-0.webp y house-0.webp.
>
> 1. Cuartel romano modesto, patio de instrucción, bastidores de escudos y cubierta de teja.
> 2. Cuadras bajas con dos caballos y un artesano con arneses.
> 3. Herrería abierta con hogar encendido, yunque y herramientas.
> 4. Mercado de dos puestos con verduras, ánforas y toldos rojos.
> 5. Curia sobria con escalinata baja y senadores entrando.
> 6. Academia con patio y maestros con tablillas de cera.
> 7. Biblioteca con un pórtico y estantes interiores de rollos.
> 8. Templo itálico pequeño en podio bajo, terracota pintada y ofrendas.
> 9. Estatua de un héroe romano con toga y pedestal sin inscripción.
> 10. Puerto de ribera con un embarcadero sobre el Tíber y una barca flotando.
> 11. Termas pequeñas de ladrillo, tres arcos y vapor muy leve.
> 12. Acueducto romano de tres arcos con el canal cubierto al fondo.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `buildings/barracks-0.webp` | 640 × 480 px (4:3) | `buildings: barracks-0` |
| 1.2 | `buildings/stables-0.webp` | 640 × 480 px (4:3) | `buildings: stables-0` |
| 1.3 | `buildings/smithy-0.webp` | 640 × 480 px (4:3) | `buildings: smithy-0` |
| 1.4 | `buildings/market-0.webp` | 640 × 480 px (4:3) | `buildings: market-0` |
| 2.1 | `buildings/curia-0.webp` | 640 × 480 px (4:3) | `buildings: curia-0` |
| 2.2 | `buildings/academy-0.webp` | 640 × 480 px (4:3) | `buildings: academy-0` |
| 2.3 | `buildings/library-0.webp` | 640 × 480 px (4:3) | `buildings: library-0` |
| 2.4 | `buildings/temple-0.webp` | 640 × 480 px (4:3) | `buildings: temple-0` |
| 3.1 | `buildings/statue-0.webp` | 640 × 480 px (4:3) | `buildings: statue-0` |
| 3.2 | `buildings/port-0.webp` | 640 × 480 px (4:3) | `buildings: port-0` |
| 3.3 | `buildings/baths-0.webp` | 640 × 480 px (4:3) | `buildings: baths-0` |
| 3.4 | `buildings/aqueduct-0.webp` | 640 × 480 px (4:3) | `buildings: aqueduct-0` |

## Capçaleres

**Graella 3×3** · Cada retall final en WebP, 960 × 320 px (3:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 3 columnas y 3 filas con celdas idénticas. Cada recorte final mide 960 × 320 px (3:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Diseño panorámico y foco desplazado a la derecha para dejar legibles los títulos de interfaz. Mantén importante solo el 70 % central en lo vertical.
>
> 1. Toldos, ánforas y mercaderes a la derecha, espacio claro a la izquierda.
> 2. Embajadores y estandartes ante el Senado a la derecha, muro neutro a la izquierda.
> 3. Reparto de grano con sacos, balanza y personas a la derecha, hueco a la izquierda.
> Deja las últimas 6 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `headers/market.webp` | 960 × 320 px (3:1) | `headers: market` |
| 1.2 | `headers/diplomacy.webp` | 960 × 320 px (3:1) | `headers: diplomacy` |
| 1.3 | `headers/annona.webp` | 960 × 320 px (3:1) | `headers: annona` |
| 2.1 | Buit | — | — |
| 2.2 | Buit | — | — |
| 2.3 | Buit | — | — |
| 3.1 | Buit | — | — |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |

## Terrenys i xoc

**Graella 4×3** · Cada retall final en WebP, 768 × 512 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 768 × 512 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Primer plano libre para HUD; evita figuras protagonistas en las ocho primeras celdas. En las cuatro últimas, misma altura de cámara y luz.
>
> 1. Llanura seca, rastrojos y colinas muy bajas, centro despejado.
> 2. Colinas de tierra clara con un corredor de paso diagonal.
> 3. Bosque mediterráneo en los bordes, claro amplio en el centro.
> 4. Paso de montaña, crestas austeras y una senda estrecha.
> 5. Río vadeable en diagonal, orillas de cañas y arena.
> 6. Puerta amurallada y una explanada romana sin personas.
> 7. Costa abrigada con espuma suave y naves pequeñas en el horizonte.
> 8. Llanura de piedra, cauce seco y luz ocre difusa.
> 9. Hostigadores lanzan jabalinas con las líneas aún separadas, vista lateral.
> 10. Dos líneas avanzan con estandartes y una nube de polvo, sin heridos visibles.
> 11. El momento de contacto de escudos, composición legible sin sangre.
> 12. La línea vencida se dispersa y es perseguida al fondo, sin sangre.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `battle/plain.webp` | 768 × 512 px (3:2) | `battle: plain` |
| 1.2 | `battle/hills.webp` | 768 × 512 px (3:2) | `battle: hills` |
| 1.3 | `battle/forest.webp` | 768 × 512 px (3:2) | `battle: forest` |
| 1.4 | `battle/mountain.webp` | 768 × 512 px (3:2) | `battle: mountain` |
| 2.1 | `battle/river.webp` | 768 × 512 px (3:2) | `battle: river` |
| 2.2 | `battle/city.webp` | 768 × 512 px (3:2) | `battle: city` |
| 2.3 | `battle/coast.webp` | 768 × 512 px (3:2) | `battle: coast` |
| 2.4 | `battle/desert.webp` | 768 × 512 px (3:2) | `battle: desert` |
| 3.1 | `battle/clash-skirmish.webp` | 768 × 512 px (3:2) | `battle: clash-skirmish` |
| 3.2 | `battle/clash-charge.webp` | 768 × 512 px (3:2) | `battle: clash-charge` |
| 3.3 | `battle/clash-melee.webp` | 768 × 512 px (3:2) | `battle: clash-melee` |
| 3.4 | `battle/clash-pursuit.webp` | 768 × 512 px (3:2) | `battle: clash-pursuit` |

## Retrats d’heroi · 1/2

**Graella 4×3** · Cada retall final en WebP, 512 × 512 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 512 × 512 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Retratos de busto, ojos en el tercio superior, fondo crema sobrio y métrica idéntica a heroes/cesar.webp. No hagas retratos fotorrealistas ni presentes figuras con rasgos conocidos solo como si fueran fotografías.
>
> 1. Apio Claudio el Ciego, anciano patricio, tablilla de obras.
> 2. Manio Curio Dentato, magistrado sobrio, toga de lana.
> 3. Cayo Duilio, comandante naval, broche de ancla.
> 4. Fabio Máximo, veterano sereno de cabello gris.
> 5. Catón el Viejo, censor austero sin joyas.
> 6. Escipión Emiliano, manto de oficial y gesto reservado.
> 7. Los hermanos Tiberio y Cayo Graco, dos bustos a la misma altura.
> 8. Cayo Mario, veterano de rostro curtido.
> 9. Lucio Cornelio Sila, patricio con manto granate.
> 10. Pompeyo Magno, general con manto claro y gesto firme.
> 11. Cicerón, orador en toga con rollo liso.
> 12. Marco Vipsanio Agripa, magistrado sobrio con coraza discreta.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `heroes/apio.webp` | 512 × 512 px (1:1) | `heroes: apio` |
| 1.2 | `heroes/curio.webp` | 512 × 512 px (1:1) | `heroes: curio` |
| 1.3 | `heroes/duilio.webp` | 512 × 512 px (1:1) | `heroes: duilio` |
| 1.4 | `heroes/fabio.webp` | 512 × 512 px (1:1) | `heroes: fabio` |
| 2.1 | `heroes/caton.webp` | 512 × 512 px (1:1) | `heroes: caton` |
| 2.2 | `heroes/escipionEmiliano.webp` | 512 × 512 px (1:1) | `heroes: escipionEmiliano` |
| 2.3 | `heroes/gracos.webp` | 512 × 512 px (1:1) | `heroes: gracos` |
| 2.4 | `heroes/mario.webp` | 512 × 512 px (1:1) | `heroes: mario` |
| 3.1 | `heroes/sila.webp` | 512 × 512 px (1:1) | `heroes: sila` |
| 3.2 | `heroes/pompeyo.webp` | 512 × 512 px (1:1) | `heroes: pompeyo` |
| 3.3 | `heroes/ciceron.webp` | 512 × 512 px (1:1) | `heroes: ciceron` |
| 3.4 | `heroes/agripa.webp` | 512 × 512 px (1:1) | `heroes: agripa` |

## Retrats d’heroi · 2/2

**Graella 4×3** · Cada retall final en WebP, 512 × 512 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 512 × 512 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Retratos de busto, ojos en el tercio superior, fondo crema sobrio y métrica idéntica a heroes/cesar.webp. No hagas retratos fotorrealistas ni presentes figuras con rasgos conocidos solo como si fueran fotografías.
>
> 1. Germánico, comandante joven con capa carmesí.
> 2. Trajano, pelo corto, coraza con motivos austeros.
> 3. Adriano, barba corta y amplia capa.
> 4. Marco Aurelio, barba rizada, gesto meditativo.
> 5. Septimio Severo, pelo rizado y barba en dos puntas.
> 6. Aureliano, comandante de barba corta, capa morada.
> 7. Diocleciano, veterano de barba breve y broche de mando.
> 8. Constantino, cabeza erguida, diadema sencilla.
> 9. Teodosio, diadema tardía y manto ceremonial.
> 10. Estilicón, general tardorromano con broche de cruz simple.
> 11. Aecio, general tardorromano de gesto vigilante.
> Deja las últimas 1 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `heroes/germanico.webp` | 512 × 512 px (1:1) | `heroes: germanico` |
| 1.2 | `heroes/trajano.webp` | 512 × 512 px (1:1) | `heroes: trajano` |
| 1.3 | `heroes/adriano.webp` | 512 × 512 px (1:1) | `heroes: adriano` |
| 1.4 | `heroes/marcoAurelio.webp` | 512 × 512 px (1:1) | `heroes: marcoAurelio` |
| 2.1 | `heroes/septimioSevero.webp` | 512 × 512 px (1:1) | `heroes: septimioSevero` |
| 2.2 | `heroes/aureliano.webp` | 512 × 512 px (1:1) | `heroes: aureliano` |
| 2.3 | `heroes/diocleciano.webp` | 512 × 512 px (1:1) | `heroes: diocleciano` |
| 2.4 | `heroes/constantino.webp` | 512 × 512 px (1:1) | `heroes: constantino` |
| 3.1 | `heroes/teodosio.webp` | 512 × 512 px (1:1) | `heroes: teodosio` |
| 3.2 | `heroes/estilicon.webp` | 512 × 512 px (1:1) | `heroes: estilicon` |
| 3.3 | `heroes/aecio.webp` | 512 × 512 px (1:1) | `heroes: aecio` |
| 3.4 | Buit | — | — |

## Bàners de transició

**Graella 3×3** · Cada retall final en WebP, 960 × 320 px (3:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 3 columnas y 3 filas con celdas idénticas. Cada recorte final mide 960 × 320 px (3:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Centro de lectura tranquilo y una silueta dominante por escena; deja aire arriba y abajo para el recorte.
>
> 1. Salida del último cortejo real de Roma por una puerta arcaica.
> 2. Dos grupos de estandartes en colinas opuestas de Italia con caminos vacíos.
> 3. Águilas en el foro, pórticos al amanecer y multitud de espaldas.
> 4. Dos fronteras oscuras y un mensajero a caballo entre fortificaciones.
> 5. Palacio tardorromano al alba con oficiales al lado derecho.
> Deja las últimas 4 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/campaign-fall-of-monarchy.webp` | 960 × 320 px (3:1) | `events: campaign-fall-of-monarchy` |
| 1.2 | `events/campaign-civil-wars.webp` | 960 × 320 px (3:1) | `events: campaign-civil-wars` |
| 1.3 | `events/campaign-principate.webp` | 960 × 320 px (3:1) | `events: campaign-principate` |
| 2.1 | `events/campaign-crisis.webp` | 960 × 320 px (3:1) | `events: campaign-crisis` |
| 2.2 | `events/campaign-dominate.webp` | 960 × 320 px (3:1) | `events: campaign-dominate` |
| 2.3 | Buit | — | — |
| 3.1 | Buit | — | — |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |

## Unitats romanes de categoria · èpoques 0–3

**Graella 5×4** · Cada retall final en WebP, 480 × 480 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 480 × 480 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Un contingente pequeño en postura neutral y fondo crema pálido. Apóyate en el encuadre de units/infantry-2.webp.
>
> 1. Ingenio y dotación de asedio de la República temprana.
> 2. Ingenio y dotación de asedio de las Guerras Púnicas.
> 3. Nave de guerra de las Guerras Púnicas.
> 4. Infantería a pie de la República tardía.
> 5. Caballería de la República tardía.
> 6. Tiradores de la República tardía.
> 7. Ingenio y dotación de asedio de la República tardía.
> 8. Nave de guerra de la República tardía.
> Deja las últimas 12 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/siege-1.webp` | 480 × 480 px (1:1) | `units: siege-1` |
| 1.2 | `units/siege-2.webp` | 480 × 480 px (1:1) | `units: siege-2` |
| 1.3 | `units/naval-2.webp` | 480 × 480 px (1:1) | `units: naval-2` |
| 1.4 | `units/infantry-3.webp` | 480 × 480 px (1:1) | `units: infantry-3` |
| 1.5 | `units/cavalry-3.webp` | 480 × 480 px (1:1) | `units: cavalry-3` |
| 2.1 | `units/ranged-3.webp` | 480 × 480 px (1:1) | `units: ranged-3` |
| 2.2 | `units/siege-3.webp` | 480 × 480 px (1:1) | `units: siege-3` |
| 2.3 | `units/naval-3.webp` | 480 × 480 px (1:1) | `units: naval-3` |
| 2.4 | Buit | — | — |
| 2.5 | Buit | — | — |
| 3.1 | Buit | — | — |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |
| 3.4 | Buit | — | — |
| 3.5 | Buit | — | — |
| 4.1 | Buit | — | — |
| 4.2 | Buit | — | — |
| 4.3 | Buit | — | — |
| 4.4 | Buit | — | — |
| 4.5 | Buit | — | — |

## Unitats romanes de categoria · èpoques 4–6

**Graella 5×4** · Cada retall final en WebP, 480 × 480 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 480 × 480 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Un contingente pequeño en postura neutral y fondo crema pálido. Apóyate en el encuadre de units/infantry-2.webp.
>
> 1. Infantería a pie del Principado.
> 2. Caballería del Principado.
> 3. Tiradores del Principado.
> 4. Ingenio y dotación de asedio del Principado.
> 5. Nave de guerra del Principado.
> 6. Infantería a pie de la Crisis del siglo III.
> 7. Caballería de la Crisis del siglo III.
> 8. Tiradores de la Crisis del siglo III.
> 9. Ingenio y dotación de asedio de la Crisis del siglo III.
> 10. Nave de guerra de la Crisis del siglo III.
> 11. Infantería a pie del Bajo Imperio.
> 12. Caballería del Bajo Imperio.
> 13. Tiradores del Bajo Imperio.
> 14. Ingenio y dotación de asedio del Bajo Imperio.
> 15. Nave de guerra del Bajo Imperio.
> Deja las últimas 5 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/infantry-4.webp` | 480 × 480 px (1:1) | `units: infantry-4` |
| 1.2 | `units/cavalry-4.webp` | 480 × 480 px (1:1) | `units: cavalry-4` |
| 1.3 | `units/ranged-4.webp` | 480 × 480 px (1:1) | `units: ranged-4` |
| 1.4 | `units/siege-4.webp` | 480 × 480 px (1:1) | `units: siege-4` |
| 1.5 | `units/naval-4.webp` | 480 × 480 px (1:1) | `units: naval-4` |
| 2.1 | `units/infantry-5.webp` | 480 × 480 px (1:1) | `units: infantry-5` |
| 2.2 | `units/cavalry-5.webp` | 480 × 480 px (1:1) | `units: cavalry-5` |
| 2.3 | `units/ranged-5.webp` | 480 × 480 px (1:1) | `units: ranged-5` |
| 2.4 | `units/siege-5.webp` | 480 × 480 px (1:1) | `units: siege-5` |
| 2.5 | `units/naval-5.webp` | 480 × 480 px (1:1) | `units: naval-5` |
| 3.1 | `units/infantry-6.webp` | 480 × 480 px (1:1) | `units: infantry-6` |
| 3.2 | `units/cavalry-6.webp` | 480 × 480 px (1:1) | `units: cavalry-6` |
| 3.3 | `units/ranged-6.webp` | 480 × 480 px (1:1) | `units: ranged-6` |
| 3.4 | `units/siege-6.webp` | 480 × 480 px (1:1) | `units: siege-6` |
| 3.5 | `units/naval-6.webp` | 480 × 480 px (1:1) | `units: naval-6` |
| 4.1 | Buit | — | — |
| 4.2 | Buit | — | — |
| 4.3 | Buit | — | — |
| 4.4 | Buit | — | — |
| 4.5 | Buit | — | — |

## Fitxes de tropa romana i vaixells · 1/3

**Graella 4×3** · Cada retall final en WebP, 640 × 480 px (4:3). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 640 × 480 px (4:3). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Figura principal de cuerpo entero o máquina completa en vista de tres cuartos. Diferencia equipo y casco entre celdas; fondos con pocos elementos.
>
> 1. Legionarios de cohorte; La legión reformada por Mario: cohortes de soldados profesionales.
> 2. Honderos baleares; Tiradores capaces de hostigar desde una ladera.
> 3. Caballería auxiliar gala; Jinetes reclutados entre los pueblos galos.
> 4. Sagitarios; Arqueros organizados en unidades regulares.
> 5. Escorpión; Ballesta de torsión precisa y de gran alcance.
> 6. Onagro; Catapulta de torsión que arroja grandes proyectiles.
> 7. Legionarios imperiales; El núcleo profesional del ejército del Principado.
> 8. Pretorianos; La guardia del emperador: bien pagada y temible.
> 9. Cohorte auxiliar; Infantería del Principado reclutada fuera de las legiones.
> 10. Alas auxiliares; Caballería provincial en unidades regulares.
> 11. Arqueros auxiliares sirios; Arqueros compuestos reclutados en Oriente.
> 12. Vexilaciones legionarias; Destacamentos de legión que se mueven donde hace falta.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/unit-cohortLegionary.webp` | 640 × 480 px (4:3) | `units: unit-cohortLegionary` |
| 1.2 | `units/unit-balearicSlingers.webp` | 640 × 480 px (4:3) | `units: unit-balearicSlingers` |
| 1.3 | `units/unit-gallicAuxCavalry.webp` | 640 × 480 px (4:3) | `units: unit-gallicAuxCavalry` |
| 1.4 | `units/unit-sagittarii.webp` | 640 × 480 px (4:3) | `units: unit-sagittarii` |
| 2.1 | `units/unit-scorpion.webp` | 640 × 480 px (4:3) | `units: unit-scorpion` |
| 2.2 | `units/unit-onager.webp` | 640 × 480 px (4:3) | `units: unit-onager` |
| 2.3 | `units/unit-imperialLegionary.webp` | 640 × 480 px (4:3) | `units: unit-imperialLegionary` |
| 2.4 | `units/unit-praetorian.webp` | 640 × 480 px (4:3) | `units: unit-praetorian` |
| 3.1 | `units/unit-auxiliaryCohort.webp` | 640 × 480 px (4:3) | `units: unit-auxiliaryCohort` |
| 3.2 | `units/unit-alaeAuxiliary.webp` | 640 × 480 px (4:3) | `units: unit-alaeAuxiliary` |
| 3.3 | `units/unit-syrianArcher.webp` | 640 × 480 px (4:3) | `units: unit-syrianArcher` |
| 3.4 | `units/unit-vexillation.webp` | 640 × 480 px (4:3) | `units: unit-vexillation` |

## Fitxes de tropa romana i vaixells · 2/3

**Graella 4×3** · Cada retall final en WebP, 640 × 480 px (4:3). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 640 × 480 px (4:3). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Figura principal de cuerpo entero o máquina completa en vista de tres cuartos. Diferencia equipo y casco entre celdas; fondos con pocos elementos.
>
> 1. Caballería móvil; Reserva montada que acude a cada frente.
> 2. Arqueros a caballo; Tiradores montados al estilo oriental.
> 3. Comitatenses; El ejército de campaña del Bajo Imperio.
> 4. Limitanei; Tropas fronterizas, más baratas y defensivas.
> 5. Catafractos; Jinetes con armadura completa, también llamados clibanarios.
> 6. Arqueros del Bajo Imperio; Arqueros reclutados para el ejército de campaña.
> 7. Clibanarios; Jinetes pesados cubiertos de armadura.
> 8. Foederati; Guerreros federados bajo mando propio: fuertes pero poco disciplinados.
> 9. Liburna; Nave ligera y rápida, de origen ilirio.
> 10. Leva censitaria; Infantes ciudadanos con equipo más ligero que la falange.
> 11. Hastados; Primera línea del manípulo, armada con jabalinas y espada.
> 12. Príncipes; Segunda línea con mejor protección y disciplina.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/unit-mobileCavalry.webp` | 640 × 480 px (4:3) | `units: unit-mobileCavalry` |
| 1.2 | `units/unit-horseArcher.webp` | 640 × 480 px (4:3) | `units: unit-horseArcher` |
| 1.3 | `units/unit-comitatensis.webp` | 640 × 480 px (4:3) | `units: unit-comitatensis` |
| 1.4 | `units/unit-limitaneus.webp` | 640 × 480 px (4:3) | `units: unit-limitaneus` |
| 2.1 | `units/unit-cataphract.webp` | 640 × 480 px (4:3) | `units: unit-cataphract` |
| 2.2 | `units/unit-lateArcher.webp` | 640 × 480 px (4:3) | `units: unit-lateArcher` |
| 2.3 | `units/unit-clibanarius.webp` | 640 × 480 px (4:3) | `units: unit-clibanarius` |
| 2.4 | `units/unit-foederati.webp` | 640 × 480 px (4:3) | `units: unit-foederati` |
| 3.1 | `units/unit-liburna.webp` | 640 × 480 px (4:3) | `units: unit-liburna` |
| 3.2 | `units/unit-servianLevy.webp` | 640 × 480 px (4:3) | `units: unit-servianLevy` |
| 3.3 | `units/unit-hastati.webp` | 640 × 480 px (4:3) | `units: unit-hastati` |
| 3.4 | `units/unit-principes.webp` | 640 × 480 px (4:3) | `units: unit-principes` |

## Fitxes de tropa romana i vaixells · 3/3

**Graella 4×3** · Cada retall final en WebP, 640 × 480 px (4:3). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 4 columnas y 3 filas con celdas idénticas. Cada recorte final mide 640 × 480 px (4:3). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Figura principal de cuerpo entero o máquina completa en vista de tres cuartos. Diferencia equipo y casco entre celdas; fondos con pocos elementos.
>
> 1. Triarios; Veteranos con lanza que sostienen la última línea.
> 2. Aliados itálicos; Contingente de los pueblos aliados de Italia.
> 3. Birreme; Nave ligera de dos órdenes de remos.
> 4. Trirreme; Galera ágil de tres filas de remos.
> 5. Quinquerreme; Nave pesada con corvus, una pasarela para el abordaje.
> Deja las últimas 7 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/unit-triarii.webp` | 640 × 480 px (4:3) | `units: unit-triarii` |
| 1.2 | `units/unit-socii.webp` | 640 × 480 px (4:3) | `units: unit-socii` |
| 1.3 | `units/unit-bireme.webp` | 640 × 480 px (4:3) | `units: unit-bireme` |
| 1.4 | `units/unit-trireme.webp` | 640 × 480 px (4:3) | `units: unit-trireme` |
| 2.1 | `units/unit-quinquereme.webp` | 640 × 480 px (4:3) | `units: unit-quinquereme` |
| 2.2 | Buit | — | — |
| 2.3 | Buit | — | — |
| 2.4 | Buit | — | — |
| 3.1 | Buit | — | — |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |
| 3.4 | Buit | — | — |

## Fitxes d’unitats enemigues

**Graella 5×4** · Cada retall final en WebP, 640 × 480 px (4:3). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 640 × 480 px (4:3). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Equipo reconocible por cultura y época, sin caricaturas étnicas. Figura de cuerpo entero o vehículo completo. El consejo de guerra muestra la formación principal si su imagen individual está en el manifiesto.
>
> 1. Falangitas; Infantes helenísticos con picas largas.
> 2. Elefantes de guerra; Quiebran las líneas abiertas pero sufren en terreno cerrado.
> 3. Carros britanos; Vehículos rápidos para hostigar y llevar guerreros al combate.
> 4. Catafractos partos; Caballería pesada con lanza y protección para jinete y caballo.
> 5. Arqueros partos a caballo; Jinetes que disparan mientras se retiran.
> 6. Guerreros galos; Infantería de choque con espadas y escudos largos.
> 7. Lanceros de framea; Guerreros germánicos con lanza corta y escudo.
> 8. Arqueros hunos; Escuadrones montados de arquería rápida.
> 9. Carros falcados; Carros pesados para abrir el frente.
> 10. Infantería púnica; Formación cartaginesa de lanzas y grandes escudos.
> 11. Jinetes númidas; Caballería ligera con jabalinas.
> 12. Portadores de falx; Infantes dacios con cuchilla curva de dos manos.
> 13. Escutarios íberos; Infantería peninsular con escudo largo.
> 14. Clibanarios sasánidas; Caballería acorazada de las fuerzas sasánidas.
> 15. Lanceros godos; Infantes con lanzas y escudos redondos.
> Deja las últimas 5 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/unit-phalangites.webp` | 640 × 480 px (4:3) | `units: unit-phalangites` |
| 1.2 | `units/unit-warElephants.webp` | 640 × 480 px (4:3) | `units: unit-warElephants` |
| 1.3 | `units/unit-britishChariots.webp` | 640 × 480 px (4:3) | `units: unit-britishChariots` |
| 1.4 | `units/unit-parthianCataphracts.webp` | 640 × 480 px (4:3) | `units: unit-parthianCataphracts` |
| 1.5 | `units/unit-parthianArchers.webp` | 640 × 480 px (4:3) | `units: unit-parthianArchers` |
| 2.1 | `units/unit-gallicWarband.webp` | 640 × 480 px (4:3) | `units: unit-gallicWarband` |
| 2.2 | `units/unit-germanFramea.webp` | 640 × 480 px (4:3) | `units: unit-germanFramea` |
| 2.3 | `units/unit-hunnicArchers.webp` | 640 × 480 px (4:3) | `units: unit-hunnicArchers` |
| 2.4 | `units/unit-scythedChariots.webp` | 640 × 480 px (4:3) | `units: unit-scythedChariots` |
| 2.5 | `units/unit-punicInfantry.webp` | 640 × 480 px (4:3) | `units: unit-punicInfantry` |
| 3.1 | `units/unit-numidianHorsemen.webp` | 640 × 480 px (4:3) | `units: unit-numidianHorsemen` |
| 3.2 | `units/unit-dacianFalx.webp` | 640 × 480 px (4:3) | `units: unit-dacianFalx` |
| 3.3 | `units/unit-iberianScutarii.webp` | 640 × 480 px (4:3) | `units: unit-iberianScutarii` |
| 3.4 | `units/unit-sassanidClibanarii.webp` | 640 × 480 px (4:3) | `units: unit-sassanidClibanarii` |
| 3.5 | `units/unit-gothicSpears.webp` | 640 × 480 px (4:3) | `units: unit-gothicSpears` |
| 4.1 | Buit | — | — |
| 4.2 | Buit | — | — |
| 4.3 | Buit | — | — |
| 4.4 | Buit | — | — |
| 4.5 | Buit | — | — |

## Unitats enemigues per cultura · previsualització de batalla · 1/3

**Graella 5×4** · Cada retall final en WebP, 512 × 512 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 512 × 512 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Escuadra representativa para el consejo de guerra; fondo crema, equipo legible y austero.
>
> 1. Infantería a pie; contexto gauls.
> 2. Caballería; contexto gauls.
> 3. Tiradores; contexto gauls.
> 4. Ingenio y dotación de asedio; contexto gauls.
> 5. Nave de guerra; contexto gauls.
> 6. Infantería a pie; contexto cartaginés.
> 7. Caballería; contexto cartaginés.
> 8. Tiradores; contexto cartaginés.
> 9. Ingenio y dotación de asedio; contexto cartaginés.
> 10. Nave de guerra; contexto cartaginés.
> 11. Infantería a pie; contexto helenístico.
> 12. Caballería; contexto helenístico.
> 13. Tiradores; contexto helenístico.
> 14. Ingenio y dotación de asedio; contexto helenístico.
> 15. Nave de guerra; contexto helenístico.
> 16. Infantería a pie; contexto germánico.
> 17. Caballería; contexto germánico.
> 18. Tiradores; contexto germánico.
> 19. Ingenio y dotación de asedio; contexto germánico.
> 20. Nave de guerra; contexto germánico.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/infantry-gauls.webp` | 512 × 512 px (1:1) | `units: infantry-gauls` |
| 1.2 | `units/cavalry-gauls.webp` | 512 × 512 px (1:1) | `units: cavalry-gauls` |
| 1.3 | `units/ranged-gauls.webp` | 512 × 512 px (1:1) | `units: ranged-gauls` |
| 1.4 | `units/siege-gauls.webp` | 512 × 512 px (1:1) | `units: siege-gauls` |
| 1.5 | `units/naval-gauls.webp` | 512 × 512 px (1:1) | `units: naval-gauls` |
| 2.1 | `units/infantry-carthage.webp` | 512 × 512 px (1:1) | `units: infantry-carthage` |
| 2.2 | `units/cavalry-carthage.webp` | 512 × 512 px (1:1) | `units: cavalry-carthage` |
| 2.3 | `units/ranged-carthage.webp` | 512 × 512 px (1:1) | `units: ranged-carthage` |
| 2.4 | `units/siege-carthage.webp` | 512 × 512 px (1:1) | `units: siege-carthage` |
| 2.5 | `units/naval-carthage.webp` | 512 × 512 px (1:1) | `units: naval-carthage` |
| 3.1 | `units/infantry-greek.webp` | 512 × 512 px (1:1) | `units: infantry-greek` |
| 3.2 | `units/cavalry-greek.webp` | 512 × 512 px (1:1) | `units: cavalry-greek` |
| 3.3 | `units/ranged-greek.webp` | 512 × 512 px (1:1) | `units: ranged-greek` |
| 3.4 | `units/siege-greek.webp` | 512 × 512 px (1:1) | `units: siege-greek` |
| 3.5 | `units/naval-greek.webp` | 512 × 512 px (1:1) | `units: naval-greek` |
| 4.1 | `units/infantry-germanic.webp` | 512 × 512 px (1:1) | `units: infantry-germanic` |
| 4.2 | `units/cavalry-germanic.webp` | 512 × 512 px (1:1) | `units: cavalry-germanic` |
| 4.3 | `units/ranged-germanic.webp` | 512 × 512 px (1:1) | `units: ranged-germanic` |
| 4.4 | `units/siege-germanic.webp` | 512 × 512 px (1:1) | `units: siege-germanic` |
| 4.5 | `units/naval-germanic.webp` | 512 × 512 px (1:1) | `units: naval-germanic` |

## Unitats enemigues per cultura · previsualització de batalla · 2/3

**Graella 5×4** · Cada retall final en WebP, 512 × 512 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 512 × 512 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Escuadra representativa para el consejo de guerra; fondo crema, equipo legible y austero.
>
> 1. Infantería a pie; contexto parto.
> 2. Caballería; contexto parto.
> 3. Tiradores; contexto parto.
> 4. Ingenio y dotación de asedio; contexto parto.
> 5. Nave de guerra; contexto parto.
> 6. Infantería a pie; contexto steppe.
> 7. Caballería; contexto steppe.
> 8. Tiradores; contexto steppe.
> 9. Ingenio y dotación de asedio; contexto steppe.
> 10. Nave de guerra; contexto steppe.
> 11. Infantería a pie; contexto italic.
> 12. Caballería; contexto italic.
> 13. Tiradores; contexto italic.
> 14. Ingenio y dotación de asedio; contexto italic.
> 15. Nave de guerra; contexto italic.
> 16. Infantería a pie; contexto iberian.
> 17. Caballería; contexto iberian.
> 18. Tiradores; contexto iberian.
> 19. Ingenio y dotación de asedio; contexto iberian.
> 20. Nave de guerra; contexto iberian.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/infantry-parthian.webp` | 512 × 512 px (1:1) | `units: infantry-parthian` |
| 1.2 | `units/cavalry-parthian.webp` | 512 × 512 px (1:1) | `units: cavalry-parthian` |
| 1.3 | `units/ranged-parthian.webp` | 512 × 512 px (1:1) | `units: ranged-parthian` |
| 1.4 | `units/siege-parthian.webp` | 512 × 512 px (1:1) | `units: siege-parthian` |
| 1.5 | `units/naval-parthian.webp` | 512 × 512 px (1:1) | `units: naval-parthian` |
| 2.1 | `units/infantry-steppe.webp` | 512 × 512 px (1:1) | `units: infantry-steppe` |
| 2.2 | `units/cavalry-steppe.webp` | 512 × 512 px (1:1) | `units: cavalry-steppe` |
| 2.3 | `units/ranged-steppe.webp` | 512 × 512 px (1:1) | `units: ranged-steppe` |
| 2.4 | `units/siege-steppe.webp` | 512 × 512 px (1:1) | `units: siege-steppe` |
| 2.5 | `units/naval-steppe.webp` | 512 × 512 px (1:1) | `units: naval-steppe` |
| 3.1 | `units/infantry-italic.webp` | 512 × 512 px (1:1) | `units: infantry-italic` |
| 3.2 | `units/cavalry-italic.webp` | 512 × 512 px (1:1) | `units: cavalry-italic` |
| 3.3 | `units/ranged-italic.webp` | 512 × 512 px (1:1) | `units: ranged-italic` |
| 3.4 | `units/siege-italic.webp` | 512 × 512 px (1:1) | `units: siege-italic` |
| 3.5 | `units/naval-italic.webp` | 512 × 512 px (1:1) | `units: naval-italic` |
| 4.1 | `units/infantry-iberian.webp` | 512 × 512 px (1:1) | `units: infantry-iberian` |
| 4.2 | `units/cavalry-iberian.webp` | 512 × 512 px (1:1) | `units: cavalry-iberian` |
| 4.3 | `units/ranged-iberian.webp` | 512 × 512 px (1:1) | `units: ranged-iberian` |
| 4.4 | `units/siege-iberian.webp` | 512 × 512 px (1:1) | `units: siege-iberian` |
| 4.5 | `units/naval-iberian.webp` | 512 × 512 px (1:1) | `units: naval-iberian` |

## Unitats enemigues per cultura · previsualització de batalla · 3/3

**Graella 5×4** · Cada retall final en WebP, 512 × 512 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 512 × 512 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Escuadra representativa para el consejo de guerra; fondo crema, equipo legible y austero.
>
> 1. Infantería a pie; contexto pirate.
> 2. Caballería; contexto pirate.
> 3. Tiradores; contexto pirate.
> 4. Ingenio y dotación de asedio; contexto pirate.
> 5. Nave de guerra; contexto pirate.
> Deja las últimas 15 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `units/infantry-pirate.webp` | 512 × 512 px (1:1) | `units: infantry-pirate` |
| 1.2 | `units/cavalry-pirate.webp` | 512 × 512 px (1:1) | `units: cavalry-pirate` |
| 1.3 | `units/ranged-pirate.webp` | 512 × 512 px (1:1) | `units: ranged-pirate` |
| 1.4 | `units/siege-pirate.webp` | 512 × 512 px (1:1) | `units: siege-pirate` |
| 1.5 | `units/naval-pirate.webp` | 512 × 512 px (1:1) | `units: naval-pirate` |
| 2.1 | Buit | — | — |
| 2.2 | Buit | — | — |
| 2.3 | Buit | — | — |
| 2.4 | Buit | — | — |
| 2.5 | Buit | — | — |
| 3.1 | Buit | — | — |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |
| 3.4 | Buit | — | — |
| 3.5 | Buit | — | — |
| 4.1 | Buit | — | — |
| 4.2 | Buit | — | — |
| 4.3 | Buit | — | — |
| 4.4 | Buit | — | — |
| 4.5 | Buit | — | — |

## Èpoques

**Graella 3×3** · Cada retall final en WebP, 960 × 320 px (3:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 3 columnas y 3 filas con celdas idénticas. Cada recorte final mide 960 × 320 px (3:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Horizonte igual en las siete vistas, escala comprensible y asunto principal en el centro. Evita saltos de temperatura entre épocas.
>
> 1. Monarquía, casas de adobe y madera y huertos en el Palatino.
> 2. República temprana, Foro sobrio y muro de toba.
> 3. Guerras Púnicas, naves y muelles de piedra en el Mediterráneo.
> 4. República tardía, foro activo y legiones en marcha al fondo.
> 5. Alto Imperio, pórticos monumentales sin abarrotar la escena.
> 6. Crisis del siglo III, muralla en reparación y guarnición reducida.
> 7. Bajo Imperio, ladrillo, basílica y caserío tras la muralla.
> Deja las últimas 2 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `eras/0.webp` | 960 × 320 px (3:1) | `eras: 0` |
| 1.2 | `eras/1.webp` | 960 × 320 px (3:1) | `eras: 1` |
| 1.3 | `eras/2.webp` | 960 × 320 px (3:1) | `eras: 2` |
| 2.1 | `eras/3.webp` | 960 × 320 px (3:1) | `eras: 3` |
| 2.2 | `eras/4.webp` | 960 × 320 px (3:1) | `eras: 4` |
| 2.3 | `eras/5.webp` | 960 × 320 px (3:1) | `eras: 5` |
| 3.1 | `eras/6.webp` | 960 × 320 px (3:1) | `eras: 6` |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |

## Esdeveniments · plantilles compartides

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Escenas romanas editoriales, sin texto ni violencia gráfica. Un gesto o elemento dominante por viñeta.
>
> 1. control de una enfermedad en una plaza con espacio entre personas.
> 2. incendio nocturno con humo y cubos.
> 3. Tíber desbordado con orillas anegadas.
> 4. cosecha comunitaria en campos dorados.
> 5. campos agrietados y un pozo casi seco.
> 6. figuras pequeñas ante un cielo simbólico.
> 7. audiencia de representantes extranjeros.
> 8. una denuncia ante magistrados.
> 9. galera perseguida en una costa rocosa.
> 10. entrada de una mina con trabajadores.
> 11. plebeyos que salen juntos por un camino.
> 12. sacerdotisa de Vesta ante autoridades.
> 13. maestro griego conversa con estudiantes.
> 14. barrio romano arcaico bajo una incursión gala.
> 15. elefantes y hombres en un paso nevado.
> 16. llanura africana con tropas al fondo.
> 17. fuerza romana pasa un río pequeño.
> 18. navíos en combate al amanecer.
> 19. puerta de Roma y una columna de refugiados.
> 20. entrega sobria de insignias imperiales.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/plague.webp` | 720 × 480 px (3:2) | `events: plague` |
| 1.2 | `events/fire.webp` | 720 × 480 px (3:2) | `events: fire` |
| 1.3 | `events/flood.webp` | 720 × 480 px (3:2) | `events: flood` |
| 1.4 | `events/harvest.webp` | 720 × 480 px (3:2) | `events: harvest` |
| 1.5 | `events/drought.webp` | 720 × 480 px (3:2) | `events: drought` |
| 2.1 | `events/omen.webp` | 720 × 480 px (3:2) | `events: omen` |
| 2.2 | `events/embassy.webp` | 720 × 480 px (3:2) | `events: embassy` |
| 2.3 | `events/scandal.webp` | 720 × 480 px (3:2) | `events: scandal` |
| 2.4 | `events/pirates.webp` | 720 × 480 px (3:2) | `events: pirates` |
| 2.5 | `events/mine.webp` | 720 × 480 px (3:2) | `events: mine` |
| 3.1 | `events/secession.webp` | 720 × 480 px (3:2) | `events: secession` |
| 3.2 | `events/vestal.webp` | 720 × 480 px (3:2) | `events: vestal` |
| 3.3 | `events/philosopher.webp` | 720 × 480 px (3:2) | `events: philosopher` |
| 3.4 | `events/gallicSack.webp` | 720 × 480 px (3:2) | `events: gallicSack` |
| 3.5 | `events/alps.webp` | 720 × 480 px (3:2) | `events: alps` |
| 4.1 | `events/zama.webp` | 720 × 480 px (3:2) | `events: zama` |
| 4.2 | `events/rubicon.webp` | 720 × 480 px (3:2) | `events: rubicon` |
| 4.3 | `events/actium.webp` | 720 × 480 px (3:2) | `events: actium` |
| 4.4 | `events/sack410.webp` | 720 × 480 px (3:2) | `events: sack410` |
| 4.5 | `events/fall476.webp` | 720 × 480 px (3:2) | `events: fall476` |

## Esdeveniments · campanya i amenaces del joc · 1/4

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Representa el momento antes de la decisión y evita contar el desenlace. Para episodios legendarios, muestra un tratamiento simbólico.
>
> 1. Adrianópolis (378 d. C.); Los godos aplastan a un ejército romano en Adrianópolis y el emperador Valente muere en el campo de batalla.
> 2. Saqueo de Alarico (410 d. C.); Alarico y sus godos se plantan ante Roma. Roma no veía a un enemigo saquear sus calles desde la invasión gala.
> 3. Guerra con Alba Longa; Según la tradición, Roma y la vecina Alba Longa se enfrentan por el dominio del Lacio y deciden cómo zanjar la disputa.
> 4. La peste antonina (desde 165 d. C.); Una epidemia llegada de Oriente con las legiones se extiende por el Imperio durante años.
> 5. Cimbrios y teutones: Arausio (105 a. C.); Una enorme migración germánica derrota a Roma en Arausio y amenaza Galia e Italia. Hace falta reorganizar el ejército.
> 6. Las murallas aurelianas (271 d. C.); Ante la amenaza de las invasiones, se levanta una nueva muralla alrededor de Roma.
> 7. El desastre de Cannas (216 a. C.); Aníbal envuelve y destruye un enorme ejército romano. Es una de las peores derrotas de la historia de Roma. Hay que reaccionar.
> 8. Destrucción de Cartago y Corinto (146 a. C.); Roma arrasa Cartago y Corinto y pone fin a sus rivales en África y Grecia. Escipión Emiliano dirige la caída de Cartago.
> 9. Campos Cataláunicos (451 d. C.); Aecio reúne a romanos y aliados para frenar a los hunos en la Galia.
> 10. Las Horcas Caudinas (321 a. C.); Un ejército romano queda atrapado por los samnitas en un desfiladero y debe aceptar un tratado humillante.
> 11. La Cloaca Máxima; La tradición atribuye a Tarquinio Prisco la gran cloaca que drena el valle del Foro. Sanearlo exige piedra y mucho trabajo.
> 12. Constantinopla (330 d. C.); Constantino inaugura una nueva capital en Bizancio, el 11 de mayo de 330. El centro de gravedad del Imperio se desplaza al Este.
> 13. La ofensiva marcomana; Una hueste avanza por Panonia. Las guarniciones piden trigo y refuerzos.
> 14. División del Imperio (395 d. C.); Tras la muerte de Teodosio, el Imperio queda dividido definitivamente entre Oriente y Occidente.
> 15. Edicto de Milán (313 d. C.); Se reconoce la libertad de culto en el Imperio, también para los cristianos.
> 16. Fabio Máximo, dictador (217 a. C.); Tras el desastre del Trasimeno, Roma nombra dictador a Quinto Fabio Máximo. ¿Se debe evitar el choque y desgastar a Aníbal, o buscar la batalla decisiva?.
> 17. Incendio de Roma (64 d. C.); Un gran incendio arrasa buena parte de Roma. Hay que decidir cómo se reconstruye.
> 18. La guardia del fuego; Después del incendio, los vecinos piden que Roma organice una guardia estable.
> 19. El año de los cuatro emperadores (69 d. C.); Cuatro emperadores se disputan el poder en un solo año. Todos pretenden el apoyo de Roma.
> 20. Imperio galo (260–274 d. C.); Galia, Britania e Hispania se separan bajo un gobernante propio. El Imperio queda partido.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/adrianople.webp` | 720 × 480 px (3:2) | `events: adrianople` |
| 1.2 | `events/alaric.webp` | 720 × 480 px (3:2) | `events: alaric` |
| 1.3 | `events/alba-longa.webp` | 720 × 480 px (3:2) | `events: alba-longa` |
| 1.4 | `events/antonine-plague.webp` | 720 × 480 px (3:2) | `events: antonine-plague` |
| 1.5 | `events/arausio.webp` | 720 × 480 px (3:2) | `events: arausio` |
| 2.1 | `events/aurelian-walls.webp` | 720 × 480 px (3:2) | `events: aurelian-walls` |
| 2.2 | `events/cannae.webp` | 720 × 480 px (3:2) | `events: cannae` |
| 2.3 | `events/carthage-corinth.webp` | 720 × 480 px (3:2) | `events: carthage-corinth` |
| 2.4 | `events/catalaunian.webp` | 720 × 480 px (3:2) | `events: catalaunian` |
| 2.5 | `events/caudine-forks.webp` | 720 × 480 px (3:2) | `events: caudine-forks` |
| 3.1 | `events/cloaca.webp` | 720 × 480 px (3:2) | `events: cloaca` |
| 3.2 | `events/constantinople.webp` | 720 × 480 px (3:2) | `events: constantinople` |
| 3.3 | `events/danube-offensive.webp` | 720 × 480 px (3:2) | `events: danube-offensive` |
| 3.4 | `events/division.webp` | 720 × 480 px (3:2) | `events: division` |
| 3.5 | `events/edict-milan.webp` | 720 × 480 px (3:2) | `events: edict-milan` |
| 4.1 | `events/fabius.webp` | 720 × 480 px (3:2) | `events: fabius` |
| 4.2 | `events/fire-rome.webp` | 720 × 480 px (3:2) | `events: fire-rome` |
| 4.3 | `events/fire-watch.webp` | 720 × 480 px (3:2) | `events: fire-watch` |
| 4.4 | `events/four-emperors.webp` | 720 × 480 px (3:2) | `events: four-emperors` |
| 4.5 | `events/gallic-empire.webp` | 720 × 480 px (3:2) | `events: gallic-empire` |

## Esdeveniments · campanya i amenaces del joc · 2/4

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Representa el momento antes de la decisión y evita contar el desenlace. Para episodios legendarios, muestra un tratamiento simbólico.
>
> 1. Fin del Imperio galo (274 d. C.); El Imperio galo vuelve al control romano tras catorce años de separación.
> 2. Saqueo galo de Roma (390 a. C.); Una gran hueste gala llega del norte y avanza hacia Roma. El saqueo de la ciudad quedó en la memoria romana durante siglos.
> 3. Los Gracos (133 a. C.); Tiberio Graco propone repartir tierras públicas entre ciudadanos pobres. Los grandes propietarios se oponen con dureza.
> 4. Aníbal cruza los Alpes (218 a. C.); El general cartaginés llega a Italia desde los Alpes con un ejército curtido y elefantes. Roma nunca había enfrentado algo igual.
> 5. Buena cosecha; El año ha sido generoso: los graneros rebosan y el trigo se abarata.
> 6. Los idus de marzo (44 a. C.); César es asesinado en el Senado por un grupo de conjurados. Roma queda sacudida.
> 7. Pompeyo contra los piratas (67 a. C.); La Lex Gabinia concede un mando extraordinario contra los piratas, que estrangulan el comercio del Mediterráneo.
> 8. Puente Milvio (312 d. C.); Constantino vence a Majencio en el Puente Milvio. Según la tradición cristiana, vio antes un signo en el cielo.
> 9. Mílae y el corvus (260 a. C.); Roma construye su primera gran flota y vence a los cartagineses en Mílae gracias al corvus, una pasarela de abordaje. Duilio es el héroe del día.
> 10. Imperio de Palmira (270–273 d. C.); Palmira, independiente de hecho desde 267/270, se extiende por Oriente y reta al poder romano.
> 11. Fin del imperio de Palmira (273 d. C.); Roma recupera el control de Oriente y el imperio de Palmira se desvanece.
> 12. Secesión de la plebe (494 a. C.); Según la tradición, los plebeyos, abrumados por las deudas, abandonan la ciudad y se retiran a las afueras. Sin ellos, Roma no puede defenderse ni trabajar.
> 13. Edicto de precios máximos (301 d. C.); Dioclecio fija por decreto los precios máximos para frenar la inflación. El mercado protesta.
> 14. Prodigio; Se ha visto algo raro en el cielo y los sacerdotes piden consultar los augurios.
> 15. Comienza la Primera Guerra Púnica (264 a. C.); Un conflicto en Mesina lleva a Roma y a Cartago a enfrentarse por Sicilia. Será una guerra larga y, sobre todo, naval.
> 16. Fin de la Primera Guerra Púnica (241 a. C.); Cartago pide la paz tras veintitrés años de guerra y se compromete a pagar una indemnización.
> 17. Pirro de Epiro (281/280 a. C.); Tarento pide ayuda a Pirro, rey del Epiro, que desembarca con elefantes y una gran hueste. Es la primera vez que Roma se mide con un ejército helenístico.
> 18. Pirro abandona Italia (275 a. C.); Tras la batalla de Benevento, Pirro, agotado por sus propias victorias, se retira de Italia. Roma queda como la gran potencia de la península.
> 19. Los diques del Tíber; Tras la crecida, los agricultores han traído un plan para proteger los campos y las reservas.
> 20. Rómulo Augústulo (476 d. C.); El 4 de septiembre de 476 se depone a Rómulo Augústulo, el último emperador de Occidente. Para la historia, es el final del Imperio romano de Occidente.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/gallic-empire-end.webp` | 720 × 480 px (3:2) | `events: gallic-empire-end` |
| 1.2 | `events/gaul-sack.webp` | 720 × 480 px (3:2) | `events: gaul-sack` |
| 1.3 | `events/gracchi.webp` | 720 × 480 px (3:2) | `events: gracchi` |
| 1.4 | `events/hannibal-alps.webp` | 720 × 480 px (3:2) | `events: hannibal-alps` |
| 1.5 | `events/harvest-good.webp` | 720 × 480 px (3:2) | `events: harvest-good` |
| 2.1 | `events/ides-march.webp` | 720 × 480 px (3:2) | `events: ides-march` |
| 2.2 | `events/lex-gabinia.webp` | 720 × 480 px (3:2) | `events: lex-gabinia` |
| 2.3 | `events/milvian-bridge.webp` | 720 × 480 px (3:2) | `events: milvian-bridge` |
| 2.4 | `events/mylae.webp` | 720 × 480 px (3:2) | `events: mylae` |
| 2.5 | `events/palmyra.webp` | 720 × 480 px (3:2) | `events: palmyra` |
| 3.1 | `events/palmyra-end.webp` | 720 × 480 px (3:2) | `events: palmyra-end` |
| 3.2 | `events/plebs-secession.webp` | 720 × 480 px (3:2) | `events: plebs-secession` |
| 3.3 | `events/price-edict.webp` | 720 × 480 px (3:2) | `events: price-edict` |
| 3.4 | `events/prodigy.webp` | 720 × 480 px (3:2) | `events: prodigy` |
| 3.5 | `events/punic-war-1.webp` | 720 × 480 px (3:2) | `events: punic-war-1` |
| 4.1 | `events/punic-war-1-end.webp` | 720 × 480 px (3:2) | `events: punic-war-1-end` |
| 4.2 | `events/pyrrhus.webp` | 720 × 480 px (3:2) | `events: pyrrhus` |
| 4.3 | `events/pyrrhus-end.webp` | 720 × 480 px (3:2) | `events: pyrrhus-end` |
| 4.4 | `events/river-banks.webp` | 720 × 480 px (3:2) | `events: river-banks` |
| 4.5 | `events/romulus-augustulus.webp` | 720 × 480 px (3:2) | `events: romulus-augustulus` |

## Esdeveniments · campanya i amenaces del joc · 3/4

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Representa el momento antes de la decisión y evita contar el desenlace. Para episodios legendarios, muestra un tratamiento simbólico.
>
> 1. El rapto de las sabinas; Según la tradición, los primeros romanos carecían de mujeres y las tomaron de sus vecinos sabinos durante unas fiestas. Los sabinos piden cuentas.
> 2. Alarico se acerca; Los caminos del Lacio se llenan de refugiados. La siguiente decisión afectará a las puertas de Roma.
> 3. Jinetes al oeste; Los espías advierten de que Atila prepara una campaña en la Galia.
> 4. Aviso de los exploradores galos; Una hueste dirigida por Breno baja hacia Italia. Las vías del norte quedan vigiladas.
> 5. Carros al norte; Mercaderes y refugiados advierten de la llegada de cimbrios y teutones.
> 6. Informes de los Alpes; Los puestos de montaña avisan de los preparativos de Aníbal. Roma tiene un turno para reorganizar sus fuerzas.
> 7. Mensajero del Danubio; Los puestos romanos avisan de que se concentran guerreros marcomanos al otro lado del río.
> 8. Naves frente a Tarento; Tarento ha pedido ayuda a Pirro. Los vigías cuentan naves y divisaron elefantes al otro lado del mar.
> 9. Fugitivos de Capua; Corre el rumor de una huida en la escuela de gladiadores. Los magistrados piden vigilar las rutas de Campania.
> 10. Dos fronteras en peligro; Los informes anuncian incursiones en Tracia y Recia. El mando pide decidir qué frente reforzar.
> 11. Guerra Social (91–88/87 a. C.); Los aliados itálicos, que combaten en las legiones sin ser ciudadanos, se alzan para exigir la ciudadanía romana.
> 12. Espartaco (73–71 a. C.); Un gladiador rebelde reúne a miles de esclavos y derrota a varias fuerzas romanas. La rebelión incendia el sur de Italia.
> 13. Agitación de la plebe; La plebe amenaza con abandonar el trabajo hasta que se atiendan sus quejas.
> 14. Expulsión de Tarquinio el Soberbio (509 a. C.); La tradición cuenta que el último rey es expulsado y que Roma deja de tener reyes. Los nobles piden cónsules; los etruscos del rey caído no se resignan.
> 15. La tetrarquía (293 d. C.); Dioclecio reparte el gobierno entre cuatro gobernantes para defender mejor el Imperio.
> 16. Teutoburgo (9 d. C.); Varias legiones romanas caen en una emboscada en los bosques de Germania.
> 17. Trajano: máxima extensión del Imperio (117 d. C.); Con Trajano, el Imperio alcanza su mayor extensión. Roma vive su cima de gloria.
> 18. Las Doce Tablas (451–450 a. C.); La plebe exige leyes escritas que todos conozcan. Una comisión redacta las primeras leyes romanas y las expone en el Foro.
> 19. Godos y alamanes; Dos huestes cruzan la frontera. Las legiones podrán contener mejor uno de los frentes.
> 20. Valeriano, prisionero de Sapor (260 d. C.); El emperador Valeriano es capturado por el rey sasánida Sapor. Es un golpe sin precedentes al prestigio del Imperio.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/sabine-women.webp` | 720 × 480 px (3:2) | `events: sabine-women` |
| 1.2 | `events/scouts-alaric.webp` | 720 × 480 px (3:2) | `events: scouts-alaric` |
| 1.3 | `events/scouts-attila.webp` | 720 × 480 px (3:2) | `events: scouts-attila` |
| 1.4 | `events/scouts-brennus.webp` | 720 × 480 px (3:2) | `events: scouts-brennus` |
| 1.5 | `events/scouts-cimbri.webp` | 720 × 480 px (3:2) | `events: scouts-cimbri` |
| 2.1 | `events/scouts-hannibal.webp` | 720 × 480 px (3:2) | `events: scouts-hannibal` |
| 2.2 | `events/scouts-marcomanni.webp` | 720 × 480 px (3:2) | `events: scouts-marcomanni` |
| 2.3 | `events/scouts-pyrrhus.webp` | 720 × 480 px (3:2) | `events: scouts-pyrrhus` |
| 2.4 | `events/scouts-spartacus.webp` | 720 × 480 px (3:2) | `events: scouts-spartacus` |
| 2.5 | `events/scouts-third-century.webp` | 720 × 480 px (3:2) | `events: scouts-third-century` |
| 3.1 | `events/social-war.webp` | 720 × 480 px (3:2) | `events: social-war` |
| 3.2 | `events/spartacus.webp` | 720 × 480 px (3:2) | `events: spartacus` |
| 3.3 | `events/strike.webp` | 720 × 480 px (3:2) | `events: strike` |
| 3.4 | `events/tarquin-exile.webp` | 720 × 480 px (3:2) | `events: tarquin-exile` |
| 3.5 | `events/tetrarchy.webp` | 720 × 480 px (3:2) | `events: tetrarchy` |
| 4.1 | `events/teutoburg.webp` | 720 × 480 px (3:2) | `events: teutoburg` |
| 4.2 | `events/trajan.webp` | 720 × 480 px (3:2) | `events: trajan` |
| 4.3 | `events/twelve-tables.webp` | 720 × 480 px (3:2) | `events: twelve-tables` |
| 4.4 | `events/two-frontiers.webp` | 720 × 480 px (3:2) | `events: two-frontiers` |
| 4.5 | `events/valerian.webp` | 720 × 480 px (3:2) | `events: valerian` |

## Esdeveniments · campanya i amenaces del joc · 4/4

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Representa el momento antes de la decisión y evita contar el desenlace. Para episodios legendarios, muestra un tratamiento simbólico.
>
> 1. Saqueo vándalo (455 d. C.); Los vándalos llegan por mar ante Roma. La ciudad no ofrece una resistencia segura.
> 2. Asedio de Veyes (396 a. C.); Veyes, la gran ciudad etrusca vecina, resiste desde hace años. Según la tradición, Camilo propone un asedio sostenido y un túnel bajo las murallas.
> 3. Vercelas (101 a. C.); Los romanos vencen a los cimbrios en Vercelas y acaban con la amenaza germánica sobre Italia.
> 4. Erupción del Vesubio (79 d. C.); El Vesubio entierra Pompeya, Herculano y otras ciudades de Campania. Miles de personas lo pierden todo.
> Deja las últimas 16 celdas completamente crema, sin escena ni marca.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/vandal-sack.webp` | 720 × 480 px (3:2) | `events: vandal-sack` |
| 1.2 | `events/veii.webp` | 720 × 480 px (3:2) | `events: veii` |
| 1.3 | `events/vercellae.webp` | 720 × 480 px (3:2) | `events: vercellae` |
| 1.4 | `events/vesuvius.webp` | 720 × 480 px (3:2) | `events: vesuvius` |
| 1.5 | Buit | — | — |
| 2.1 | Buit | — | — |
| 2.2 | Buit | — | — |
| 2.3 | Buit | — | — |
| 2.4 | Buit | — | — |
| 2.5 | Buit | — | — |
| 3.1 | Buit | — | — |
| 3.2 | Buit | — | — |
| 3.3 | Buit | — | — |
| 3.4 | Buit | — | — |
| 3.5 | Buit | — | — |
| 4.1 | Buit | — | — |
| 4.2 | Buit | — | — |
| 4.3 | Buit | — | — |
| 4.4 | Buit | — | — |
| 4.5 | Buit | — | — |

## Esdeveniments · quaranta decisions noves · 1/2

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Representa la situación que se debate. Distingue escenas de monedas, provisiones y cupos con poses y objetos diferentes.
>
> 1. El horno de los alfareros; Los alfareros quieren cocer en común lejos de las viviendas.
> 2. Agua para el horno; El horno común agota el agua del pozo en los días de cocción.
> 3. Semilla bajo el barro; Una avenida se lleva la semilla de los huertos bajos.
> 4. El sueño del guardián; Un guardián del recinto sagrado asegura haber visto a Roma rodeada de humo.
> 5. El recinto del Capitolio; Al final de la Monarquía, los sacerdotes reclaman una ofrenda para el santuario.
> 6. Pesas del mercado; Los compradores acusan a varios puestos de usar pesas falsas.
> 7. La visita del inspector; Algunos puestos que pagaron las pesas vuelven a falsear la medida.
> 8. Surcos en barbecho; El trigo crece débil en las parcelas más explotadas.
> 9. Listas alteradas; Una denuncia acusa a un magistrado de cambiar los nombres de varios deudores.
> 10. Fiebre en los puestos; Varios tenderos caen enfermos durante la misma feria.
> 11. Piedras para la vía Apia; Apio Claudio propone llevar una vía firme hacia el sur.
> 12. Convoy de Sicilia; Los armadores se niegan a salir juntos si Roma no comparte el coste.
> 13. Una travesía de regreso; La escolta vuelve con un cargamento útil, pero hay daños en varios cascos.
> 14. Ración de los veteranos; Las tropas que vuelven de campaña reclaman una parte de las reservas.
> 15. Libros llegados de Grecia; Unos senadores quieren abrir una escuela griega. Otros temen perder las costumbres romanas.
> 16. Bronce requisado; Los talleres navales acaparan metal y los vendedores elevan el precio.
> 17. Cascos que hacen agua; Los carpinteros prueban un casco nuevo y descubren una junta defectuosa.
> 18. El registro de deudas; Las tablillas de un prestamista revelan cargos duplicados.
> 19. Audiencia de los acreedores; Los árbitros proponen revisar las deudas sin cancelar los préstamos legítimos.
> 20. El estandarte de la legión; Los mandos proponen concentrar los estandartes bajo un águila común.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/potters-kiln.webp` | 720 × 480 px (3:2) | `events: potters-kiln` |
| 1.2 | `events/potters-water.webp` | 720 × 480 px (3:2) | `events: potters-water` |
| 1.3 | `events/seed-flood.webp` | 720 × 480 px (3:2) | `events: seed-flood` |
| 1.4 | `events/night-oracle.webp` | 720 × 480 px (3:2) | `events: night-oracle` |
| 1.5 | `events/ancient-shrine.webp` | 720 × 480 px (3:2) | `events: ancient-shrine` |
| 2.1 | `events/weighing-stones.webp` | 720 × 480 px (3:2) | `events: weighing-stones` |
| 2.2 | `events/weighing-visits.webp` | 720 × 480 px (3:2) | `events: weighing-visits` |
| 2.3 | `events/fallow-fields.webp` | 720 × 480 px (3:2) | `events: fallow-fields` |
| 2.4 | `events/open-senate.webp` | 720 × 480 px (3:2) | `events: open-senate` |
| 2.5 | `events/market-fever.webp` | 720 × 480 px (3:2) | `events: market-fever` |
| 3.1 | `events/appian-stones.webp` | 720 × 480 px (3:2) | `events: appian-stones` |
| 3.2 | `events/convoy-sicily.webp` | 720 × 480 px (3:2) | `events: convoy-sicily` |
| 3.3 | `events/convoy-return.webp` | 720 × 480 px (3:2) | `events: convoy-return` |
| 3.4 | `events/veterans-ration.webp` | 720 × 480 px (3:2) | `events: veterans-ration` |
| 3.5 | `events/cato-scrolls.webp` | 720 × 480 px (3:2) | `events: cato-scrolls` |
| 4.1 | `events/bronze-levy.webp` | 720 × 480 px (3:2) | `events: bronze-levy` |
| 4.2 | `events/shipyard-leak.webp` | 720 × 480 px (3:2) | `events: shipyard-leak` |
| 4.3 | `events/debt-register.webp` | 720 × 480 px (3:2) | `events: debt-register` |
| 4.4 | `events/debt-hearing.webp` | 720 × 480 px (3:2) | `events: debt-hearing` |
| 4.5 | `events/legion-eagle.webp` | 720 × 480 px (3:2) | `events: legion-eagle` |

## Esdeveniments · quaranta decisions noves · 2/2

**Graella 5×4** · Cada retall final en WebP, 720 × 480 px (3:2). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 720 × 480 px (3:2). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Representa la situación que se debate. Distingue escenas de monedas, provisiones y cupos con poses y objetos diferentes.
>
> 1. Fuego en una ínsula; Un brasero vuelca y el humo bloquea la escalera de una vivienda.
> 2. El censo de los aliados; Municipios itálicos solicitan registrar a sus familias como ciudadanos.
> 3. Retraso de la flota del grano; La flota que abastece a Roma no llega en la fecha acordada.
> 4. Recuento de los graneros; Los encargados constatan que parte del cereal almacenado se ha echado a perder.
> 5. El erario militar; Augusto plantea un fondo estable para sostener a los veteranos.
> 6. El tejado de las termas; Las vigas de una sala pública empiezan a ceder.
> 7. Ronda nocturna en el barrio alto; Dos incendios en pocas semanas cuestionan la vigilancia de los barrios.
> 8. Sedimentos en el acueducto; El agua ha perdido caudal a la entrada de Roma.
> 9. Moneda retirada de los puestos; Los vendedores guardan las monedas de mejor ley y rechazan las nuevas.
> 10. Pesaje de la nueva moneda; Los cambistas reúnen monedas para una prueba pública.
> 11. Invierno del Danubio; La crecida helada destruye embarcaderos y deja a varios puestos sin trigo.
> 12. Relevo en la frontera; La tropa de un puesto fronterizo exige que llegue su relevo.
> 13. La reforma de Aureliano; La ceca pide cambiar la moneda y sellar las piezas de ley reconocible.
> 14. Cola ante el granero; Al agotarse un reparto, la multitud toma el acceso al almacén.
> 15. Campamentos al otro lado del río; Familias que huyen de la guerra solicitan pasar el invierno en tierra romana.
> 16. El pacto de los nuevos colonos; Los colonos ofrecen cuidar un paso para que Roma reconozca su asentamiento.
> 17. Tropas de frontera y de campaña; Los mandos proponen separar a los soldados de frontera de la fuerza móvil.
> 18. Acuerdo entre cultos; Dos comunidades reclaman el uso de la misma plaza de mercado en días festivos.
> 19. El archivo del camino; Los copistas piden trasladar sus registros a Roma antes de que se pierdan.
> 20. Piedras en la calzada; Un derrumbe corta la ruta de los cargamentos al interior.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/tenement-fire.webp` | 720 × 480 px (3:2) | `events: tenement-fire` |
| 1.2 | `events/italian-roll.webp` | 720 × 480 px (3:2) | `events: italian-roll` |
| 1.3 | `events/annona-ships.webp` | 720 × 480 px (3:2) | `events: annona-ships` |
| 1.4 | `events/annona-audit.webp` | 720 × 480 px (3:2) | `events: annona-audit` |
| 1.5 | `events/military-treasury.webp` | 720 × 480 px (3:2) | `events: military-treasury` |
| 2.1 | `events/baths-roof.webp` | 720 × 480 px (3:2) | `events: baths-roof` |
| 2.2 | `events/night-watch.webp` | 720 × 480 px (3:2) | `events: night-watch` |
| 2.3 | `events/aqueduct-silt.webp` | 720 × 480 px (3:2) | `events: aqueduct-silt` |
| 2.4 | `events/silver-withdrawn.webp` | 720 × 480 px (3:2) | `events: silver-withdrawn` |
| 2.5 | `events/silver-audit.webp` | 720 × 480 px (3:2) | `events: silver-audit` |
| 3.1 | `events/winter-danube.webp` | 720 × 480 px (3:2) | `events: winter-danube` |
| 3.2 | `events/frontier-post.webp` | 720 × 480 px (3:2) | `events: frontier-post` |
| 3.3 | `events/aurelian-coin.webp` | 720 × 480 px (3:2) | `events: aurelian-coin` |
| 3.4 | `events/grain-riot.webp` | 720 × 480 px (3:2) | `events: grain-riot` |
| 3.5 | `events/migrant-winter.webp` | 720 × 480 px (3:2) | `events: migrant-winter` |
| 4.1 | `events/migrant-terms.webp` | 720 × 480 px (3:2) | `events: migrant-terms` |
| 4.2 | `events/frontier-roll.webp` | 720 × 480 px (3:2) | `events: frontier-roll` |
| 4.3 | `events/cult-council.webp` | 720 × 480 px (3:2) | `events: cult-council` |
| 4.4 | `events/lavinium-books.webp` | 720 × 480 px (3:2) | `events: lavinium-books` |
| 4.5 | `events/road-clearance.webp` | 720 × 480 px (3:2) | `events: road-clearance` |

## Icones del menú i dels informes

**Graella 5×4** · Cada retall final en WebP, 96 × 96 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 5 columnas y 4 filas con celdas idénticas. Cada recorte final mide 96 × 96 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Pictogramas guache de silueta compacta, con microcontraste suficiente a 16 px. Una sola forma por concepto. Usa fondo crema de la hoja; el archivo final de cada icono debe tener fondo transparente. Usa los contornos de src/ui/icons.ts como guía.
>
> 1. Foro con columnas.
> 2. martillo de cantería.
> 3. tablilla cartográfica plegada.
> 4. armas cruzadas.
> 5. cuatro teselas de mosaico.
> 6. códice abierto.
> 7. banco semicircular de senadores.
> 8. manos que acuerdan un pacto.
> 9. balanza de comercio.
> 10. mojón provincial.
> 11. casco de mando.
> 12. libro de la crónica.
> 13. tablilla con hojas cruzadas.
> 14. tablilla de obra con hiladas.
> 15. parte del ejército con estandarte.
> 16. tablilla con estilete.
> 17. acta con sello.
> 18. tablilla con cuentas de ingresos.
> 19. tablilla con monumento urbano.
> 20. tablilla con una estrella.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `icons/city.webp` | 96 × 96 px (1:1) | `icons: city` |
| 1.2 | `icons/build.webp` | 96 × 96 px (1:1) | `icons: build` |
| 1.3 | `icons/map.webp` | 96 × 96 px (1:1) | `icons: map` |
| 1.4 | `icons/army.webp` | 96 × 96 px (1:1) | `icons: army` |
| 1.5 | `icons/more.webp` | 96 × 96 px (1:1) | `icons: more` |
| 2.1 | `icons/research.webp` | 96 × 96 px (1:1) | `icons: research` |
| 2.2 | `icons/senate.webp` | 96 × 96 px (1:1) | `icons: senate` |
| 2.3 | `icons/diplomacy.webp` | 96 × 96 px (1:1) | `icons: diplomacy` |
| 2.4 | `icons/trade.webp` | 96 × 96 px (1:1) | `icons: trade` |
| 2.5 | `icons/provinces.webp` | 96 × 96 px (1:1) | `icons: provinces` |
| 3.1 | `icons/hero.webp` | 96 × 96 px (1:1) | `icons: hero` |
| 3.2 | `icons/journal.webp` | 96 × 96 px (1:1) | `icons: journal` |
| 3.3 | `icons/reportBattle.webp` | 96 × 96 px (1:1) | `icons: reportBattle` |
| 3.4 | `icons/reportBuild.webp` | 96 × 96 px (1:1) | `icons: reportBuild` |
| 3.5 | `icons/reportArmy.webp` | 96 × 96 px (1:1) | `icons: reportArmy` |
| 4.1 | `icons/reportResearch.webp` | 96 × 96 px (1:1) | `icons: reportResearch` |
| 4.2 | `icons/reportTreaty.webp` | 96 × 96 px (1:1) | `icons: reportTreaty` |
| 4.3 | `icons/reportEconomy.webp` | 96 × 96 px (1:1) | `icons: reportEconomy` |
| 4.4 | `icons/reportCity.webp` | 96 × 96 px (1:1) | `icons: reportCity` |
| 4.5 | `icons/reportEvent.webp` | 96 × 96 px (1:1) | `icons: reportEvent` |

## Icones de context

**Graella 3×3** · Cada retall final en WebP, 96 × 96 px (1:1). Ordre de lectura d’esquerra a dreta i de dalt a baix.

**Prompt en castellà**

> Ilustración editorial de la Roma antigua pintada a mano con gouache opaco sobre papel crema de grano fino. Pinceladas visibles, bordes dibujados suaves y siluetas legibles a tamaño móvil. Luz natural cálida, sombras mates, tonos de terracota, piedra caliza, oliva, pergamino y rojo romano #a3262a como acento contenido. Respeta las referencias pintadas del juego y las siluetas históricas disponibles. Evita fotorrealismo, render 3D, contorno negro digital, texto y elementos modernos.
>
> Crea una hoja de 3 columnas y 3 filas con celdas idénticas. Cada recorte final mide 96 × 96 px (1:1). Separa las celdas y el contorno exterior con un margen crema fino, uniforme y recto, sin recuadros decorativos ni continuidad entre escenas. No dibujes letras, inscripciones, logotipos, números ni marcas de agua. Usa gouache y transparencia en el recorte final. Compacta cada emblema y sigue el mismo peso que en la hoja del menú.
>
> 1. estandartes y una ruta para el informe de campaña.
> 2. parte de peligro con dardo.
> 3. pilum largo de hierro y madera.
> 4. águila de legión.
> 5. ánfora sellada.
> 6. ariete romano.
> 7. cabeza de caballo.
> 8. nave con remos y mástil.
> 9. arcada de acueducto.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `icons/reportCampaign.webp` | 96 × 96 px (1:1) | `icons: reportCampaign` |
| 1.2 | `icons/reportThreat.webp` | 96 × 96 px (1:1) | `icons: reportThreat` |
| 1.3 | `icons/pilum.webp` | 96 × 96 px (1:1) | `icons: pilum` |
| 2.1 | `icons/eagle.webp` | 96 × 96 px (1:1) | `icons: eagle` |
| 2.2 | `icons/amphora.webp` | 96 × 96 px (1:1) | `icons: amphora` |
| 2.3 | `icons/ram.webp` | 96 × 96 px (1:1) | `icons: ram` |
| 3.1 | `icons/horse.webp` | 96 × 96 px (1:1) | `icons: horse` |
| 3.2 | `icons/ship.webp` | 96 × 96 px (1:1) | `icons: ship` |
| 3.3 | `icons/aqueduct.webp` | 96 × 96 px (1:1) | `icons: aqueduct` |

## Icones d’equip de la ferreria

**Graella 3×3** · 96 × 96 px per cel·la, amb fons transparent un cop retallada.

**Prompt en castellà**

> Cuadrícula de tres columnas y tres filas, con borde y separadores crema muy finos. Pintura editorial de la Roma antigua en gouache opaco sobre papel crema, pincel visible, terracota, oliva y rojo romano #a3262a, sombras mates y sin texto. Usa una silueta única y compacta en cada una de las seis primeras celdas, centrada y legible a 16 px. En orden de lectura, pinta un puñal de traición, un anillo de matrimonio, cota de malla, loriga de placas segmentadas, escudo rectangular romano de frente y tablilla de instrucción. Deja las últimas tres celdas en crema. No uses texto, cifras ni marcas de agua.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `icons/dagger.webp` | 96 × 96 px | `icons: dagger` |
| 1.2 | `icons/ring.webp` | 96 × 96 px | `icons: ring` |
| 1.3 | `icons/mail.webp` | 96 × 96 px | `icons: mail` |
| 2.1 | `icons/lorica.webp` | 96 × 96 px | `icons: lorica` |
| 2.2 | `icons/scutum.webp` | 96 × 96 px | `icons: scutum` |
| 2.3 | `icons/training.webp` | 96 × 96 px | `icons: training` |
| 3.1–3.3 | Buit | — | — |

## Mapa d’alta resolució

Prioritat de producció de dalt a baix. Cada petició és independent. Adjunta el retall que genera `node scripts/map-stitch.mjs --refs` i desa la resposta amb el mateix identificador, sense el sufix -ref. Coordenades sobre world.webp, amb el límit dret i inferior exclosos. Rebutja qualsevol desplaçament del litoral, especialment a l’Elba, Hispània i el delta del Nil. No hi ha cap d’aquestes làmines al ZIP.

### 1. detall-608-592 · [608, 592, 992, 880]

> Gemini, repinta la plantilla adjunta detall-608-592-ref.png, recorte [608, 592, 992, 880] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 2. detall-928-592 · [928, 592, 1312, 880]

> Gemini, repinta la plantilla adjunta detall-928-592-ref.png, recorte [928, 592, 1312, 880] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 3. detall-288-592 · [288, 592, 672, 880]

> Gemini, repinta la plantilla adjunta detall-288-592-ref.png, recorte [288, 592, 672, 880] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 4. detall-0-592 · [0, 592, 384, 880]

> Gemini, repinta la plantilla adjunta detall-0-592-ref.png, recorte [0, 592, 384, 880] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 5. detall-1248-592 · [1248, 592, 1632, 880]

> Gemini, repinta la plantilla adjunta detall-1248-592-ref.png, recorte [1248, 592, 1632, 880] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 6. detall-1568-592 · [1568, 592, 1952, 880]

> Gemini, repinta la plantilla adjunta detall-1568-592-ref.png, recorte [1568, 592, 1952, 880] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 7. detall-608-352 · [608, 352, 992, 640]

> Gemini, repinta la plantilla adjunta detall-608-352-ref.png, recorte [608, 352, 992, 640] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 8. detall-928-352 · [928, 352, 1312, 640]

> Gemini, repinta la plantilla adjunta detall-928-352-ref.png, recorte [928, 352, 1312, 640] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 9. detall-288-352 · [288, 352, 672, 640]

> Gemini, repinta la plantilla adjunta detall-288-352-ref.png, recorte [288, 352, 672, 640] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 10. detall-0-352 · [0, 352, 384, 640]

> Gemini, repinta la plantilla adjunta detall-0-352-ref.png, recorte [0, 352, 384, 640] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 11. detall-1248-352 · [1248, 352, 1632, 640]

> Gemini, repinta la plantilla adjunta detall-1248-352-ref.png, recorte [1248, 352, 1632, 640] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 12. detall-1568-352 · [1568, 352, 1952, 640]

> Gemini, repinta la plantilla adjunta detall-1568-352-ref.png, recorte [1568, 352, 1952, 640] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 13. detall-608-832 · [608, 832, 992, 1120]

> Gemini, repinta la plantilla adjunta detall-608-832-ref.png, recorte [608, 832, 992, 1120] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 14. detall-928-832 · [928, 832, 1312, 1120]

> Gemini, repinta la plantilla adjunta detall-928-832-ref.png, recorte [928, 832, 1312, 1120] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 15. detall-1248-832 · [1248, 832, 1632, 1120]

> Gemini, repinta la plantilla adjunta detall-1248-832-ref.png, recorte [1248, 832, 1632, 1120] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 16. detall-1664-832 · [1664, 832, 2048, 1120]

> Gemini, repinta la plantilla adjunta detall-1664-832-ref.png, recorte [1664, 832, 2048, 1120] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 17. detall-608-112 · [608, 112, 992, 400]

> Gemini, repinta la plantilla adjunta detall-608-112-ref.png, recorte [608, 112, 992, 400] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 18. detall-928-112 · [928, 112, 1312, 400]

> Gemini, repinta la plantilla adjunta detall-928-112-ref.png, recorte [928, 112, 1312, 400] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

### 19. detall-288-112 · [288, 112, 672, 400]

> Gemini, repinta la plantilla adjunta detall-288-112-ref.png, recorte [288, 112, 672, 400] del mapa de Roma Aeterna. Entrega una sola lámina horizontal de 1152 × 864 píxeles, sin marco ni texto. Conserva exactamente la proyección, el encuadre y cada costa, isla, lago y río de la referencia hasta el borde. Añade detalle fino de relieve y vegetación al guache, con pinceladas pequeñas y la misma luz, paleta y textura que la plantilla. No añadas ciudades, símbolos, límites políticos, sombras de borde ni topónimos. No cambies la escala ni la posición de la geografía.

## Retrats de faccions

Les 31 faccions actuals ja tenen pintura a `public/art/factions/`. Caldrà un full addicional per a cadascuna de les faccions noves quan s’ampliï el mapa. El catàleg d’aquesta entrega no incorpora cap identificador de facció nou.

## Comandants enemics de la continuació

**Graella 3×3.** Retalla cada retrat a 480 × 600 px (4:5). El Consell de guerra fa servir el retrat vigent de la facció fins que es registri el retrat individual.

> Cuadrícula de tres columnas por tres filas con borde y separadores crema muy finos. Pintura editorial de la Roma antigua en gouache opaco sobre papel crema de grano fino. Busto de tres cuartos, silueta clara, pincel visible, luz natural cálida y sombras mates. Usa piedra caliza, oliva, terracota y rojo romano #a3262a como acento contenido. Sin texto, cifras, logotipos, fotorrealismo ni bordes digitales. Orden de lectura: Breno con equipo galo de la Edad del Hierro, Pirro de Epiro con casco helenístico, Aníbal como comandante cartaginés sin atributos romanos, Vercingétorix como caudillo arverno, Alarico como jefe godo de la Antigüedad tardía y Atila con vestimenta ecuestre de la estepa. Busca diferencias por vestimenta y silueta. No representes los rostros como retratos documentales. Deja vacías las tres celdas restantes.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `commanders/breno.webp` | 480 × 600 px | `commanders: breno` |
| 1.2 | `commanders/pirro.webp` | 480 × 600 px | `commanders: pirro` |
| 1.3 | `commanders/anibal.webp` | 480 × 600 px | `commanders: anibal` |
| 2.1 | `commanders/vercingetorix.webp` | 480 × 600 px | `commanders: vercingetorix` |
| 2.2 | `commanders/alarico.webp` | 480 × 600 px | `commanders: alarico` |
| 2.3 | `commanders/atila.webp` | 480 × 600 px | `commanders: atila` |
| 3.1–3.3 | Buit | — | — |

## Reformes militars de la continuació

**Graella 3×3.** Retalla cada escena a 900 × 600 px (3:2). El joc consulta aquestes entrades d’esdeveniment abans de fer servir els respatllers actuals.

> Cuadrícula de tres columnas y tres filas, con borde y separadores crema muy finos. Ilustración de la Roma antigua pintada a mano con gouache opaco sobre papel crema, pinceladas visibles, luz natural cálida y sombras mates. Paleta de terracota, piedra caliza, oliva, pergamino y un acento rojo romano #a3262a. Las escenas deben leerse a tamaño móvil y no deben llevar texto, cifras ni marcas de agua. En las tres primeras celdas, de izquierda a derecha: un magistrado romano entrega la soldada ante un campamento temprano, tres grupos de infantería republicana ensayan el sistema manipular con equipo de transición, y legionarios republicanos del entorno de Mario aprenden a cargar estacas y pertrechos. No uses armadura segmentada ni uniformes imperiales en estas escenas. Las otras seis celdas quedan vacías.

| Cel·la | Fitxer des de `public/art/` | Retall final | Entrada a `paintedManifest` |
| --- | --- | --- | --- |
| 1.1 | `events/camillus-pay.webp` | 900 × 600 px | `events: camillus-pay` |
| 1.2 | `events/manipular-reform.webp` | 900 × 600 px | `events: manipular-reform` |
| 1.3 | `events/marian-mules.webp` | 900 × 600 px | `events: marian-mules` |
| 2.1–3.3 | Buit | — | — |
