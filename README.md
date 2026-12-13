# Roma Aeterna

Juego de gestión por turnos en castellano. Funda Roma en el Palatino en el 753 a. C., organiza las obras y haz crecer la ciudad. Cada turno resuelve un año.

### Edición actual · Excellentia (16)

Consulta NOVETATS-09-16.md para las pruebas, las limitaciones y la evolución desde Perfectio. En Ajustes puedes separar la luz de Roma del tema y configurar el detalle gráfico. En Centro de mando consulta la previsión antes de delegar. Si otra pestaña ha avanzado, conserva una copia antes de recargar.

### El destino de Roma

En **Más → El destino de Roma** puedes escoger un objetivo, especializar ciudades, decidir una alianza familiar y ajustar la presión fiscal y militar. También encontrarás el sonido opcional y el ahorro de batería.

[Informe en català](NEXUS.md) · [Galeria de captures](docs/NEXUS-CAPTURES.html)

### Edición anterior · Gobierno, combate y legado

En **Más → Gobierno de Roma** puedes tomar una medida de época y elegir una orientación. En el resumen del año, abre **Avanzar hasta…** para elegir el próximo aviso. La crónica conserva los cambios territoriales desde la primera carga con esta edición.

[Informe en català](IMPERI.md) · [Galeria de captures](docs/IMPERI-CAPTURES.html)

### Edición anterior · Mapa de campaña en 3D

Abre **Mapa** para ver la zona de Roma. Arrastra con un dedo y usa dos para girar y acercar. Toca una región o una figura para abrir su ficha. La brújula recupera el norte y la bandera vuelve a centrar la selección. En **Capas** puedes ver el mapa completo. Con teclado, da el foco al mapa y usa las flechas, Q, E, + y −.

En **Ajustes → Mapa de campaña** puedes elegir **Mapa 3D** o **Mapa 2D**. El modo ahorro utiliza el mapa 2D. La preferencia se guarda en el navegador y las partidas siguen en v5. El proyecto incluye las texturas listas para usar.

[Pruebas, rendimiento y capturas](docs/MAPA-3D.md) · [Cambios](CANVIS-MAPA3D.md) · [Decisiones](DECISIONES-MAPA3D.md)

### Edición anterior · Revisión visual

La entrega acumula la versión Polit. En **Mapa → Capas → Relieve vectorial** puedes alternar las dos vistas. El juego recuerda la elección en el navegador. En las imágenes con lupa, toca para ver la lámina entera y pulsa **Ampliar al doble** para recorrer los detalles. Cierra la lámina para volver a la misma ficha.

La ciudad adapta la resolución cuando detecta lentitud persistente. Las capturas PNG pueden llegar a tres píxeles por píxel de pantalla, con límites de superficie y de hardware. El modo de ahorro evita el aumento de resolución.

[Auditoría gráfica](AUDITORIA-GRAFICA.md) · [Inventario de originales](docs/INVENTARI-GRAFIC.csv)

Ejecuta `node scripts/audit-art.mjs` para comprobar los ficheros. Tras incorporar pinturas, regenera los datos con `node scripts/audit-art.mjs --write` y revisa los cambios. Con el proyecto compilado y Chrome instalado, `node scripts/check-pictures.mjs` comprueba la decodificación, el visor y el atlas, también con los WebP bloqueados.

### Edición anterior · Polit

Este ZIP es acumulativo. Pulsa **Año siguiente** para cerrar un turno. El resumen de al lado abre el aviso prioritario, los plazos o el Consejo. Los guardados v5 conservan el balance de cada año y las noticias detalladas de los 32 años más recientes. Guarda una copia anterior si quieres conservar los relatos más antiguos.

[Cambios y pruebas](CANVIS-POLIT.md) · [Decisiones](DECISIONES-POLIT.md) · [Pinturas pendientes](ARTE-PENDIENTE.md)

### Entregas anteriores

Versión acumulativa de la entrega de continuación de `b1b0939`. Incluye los sistemas anteriores y la nueva gestión de campaña. [Cambios y pruebas](CANVIS-IMPERI.md) · [Decisiones de diseño](DECISIONES-IMPERI.md).

### Edición 3D

Incluye la campaña completa de Imperi y la revisión visual de la ciudad y del diorama de batalla. [Cambios y verificaciones](CANVIS-3D.md) · [Decisiones y límites](DECISIONES-3D.md).

Para reproducir las capturas con las dependencias instaladas y Chrome o Chromium disponible, ejecuta `node scripts/render-check.mjs /tmp/roma-renders`. Si el navegador no está en la ruta habitual, indica la ruta de su ejecutable en la variable de entorno `CHROME`. Para limitar la prueba, añade los nombres de las escenas, por ejemplo `start empire night ostia clash`. El script inicia y cierra su propio servidor local. Los escenarios avanzados son datos de prueba y no modifican tus partidas.

### Cómo probar la campaña

1. Abre **Más → Consejo de Roma**. Consulta los asuntos pendientes y ajusta la dificultad tras el primer año. Cada legado suma 100 de gloria una sola vez. La campaña conserva el final del 476 d. C.
2. En **Mapa**, selecciona una región conocida y abre su ficha. A partir del Foro de nivel 2, envía un espía para reducir la incertidumbre durante el año. Las sedes tienen un anillo y las disputas, un círculo discontinuo.
3. En **Diplomacia**, elige un pueblo y prepara una propuesta. Puedes negociar comercio, paso, mapas, pagos y hasta dos regiones por parte. Las condiciones políticas dependen de la relación entre pueblos. Si recibes una contraoferta, revisa el coste antes de volver a presentar los términos.
4. En **Comercio**, compara la demanda, los aranceles y el riesgo de las rutas. La guerra y los embargos interrumpen los envíos.
5. Tras conquistar una región, abre **Provincias → Gobierno local**. Revisa habitantes, lealtad, culto y gastos. Cuando puedas financiar dos o más obras del mismo tipo, el Consejo te permite iniciarlas en grupo.
6. Consulta **Senado** para apoyar a un grupo y **Héroes** para revisar la lealtad de los generales con victorias. Puedes continuar con un guardado v5 desde **Partidas**.

## Ejecutar en local

Usa Node.js 24 LTS, la versión del workflow, o Node.js 22.12 o posterior de la rama 22. Descomprime el ZIP, abre una terminal en la carpeta que contiene `package.json` y ejecuta:

```bash
npm install
npm run dev
```

Abre la dirección que indique Vite con la ruta `/roma-aeterna/`. Para jugar desde un teléfono en la misma red, ejecuta `npm run dev -- --host 0.0.0.0` y abre desde el móvil la dirección de red que indique Vite.

```bash
npm run lint
npm test
npm run build
npm run preview
```

`npm run build` comprueba TypeScript y genera `dist/`. `npm run preview` sirve esa compilación en local. Las partidas pertenecen al origen del navegador. Si cambias de puerto, equipo o dominio, puedes llevarlas contigo mediante **Partidas → Exportar como texto** e importarlas en otra ranura.

## Fases iniciales del proyecto

| Fase | Contenido actual |
| --- | --- |
| 0 · Base técnica | Vite, TypeScript, Three.js y publicación en Pages. Cámara táctil, zoom y desplazamiento. |
| 1 · Ciudad y turnos | Cinco recursos, ciclo anual, guardado automático, tres ranuras y un edificio por tipo en una posición fija. |
| 2 · Población y gobierno | Vivienda, crecimiento, trabajadores, impuestos, revueltas, crónica y previsión anual. |

## Jugar

- Abre **Construir** para ver requisitos y costes. Elige la obra o mejora disponible y comprueba su progreso en la cola de construcción.
- Toca los recursos, el año, los habitantes o la felicidad para consultar el cálculo. **Impuestos** permite comparar lo que gana el tesoro con el efecto sobre la población. El diario conserva el balance de cada año.
- **Año siguiente** resuelve un único turno. A su lado verás la alerta más urgente o los plazos, el saldo base de trigo y los denarios previstos. Toca la ficha para actuar.
- **Partidas** reúne las tres ranuras. Exporta el texto antes de sustituir una ranura ocupada. Si el navegador bloquea el almacenamiento persistente, el aviso de guardado muestra el estado.

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a la raíz del repositorio `storresa99-tfl/roma-aeterna`, incluida la carpeta oculta `.github`.
2. En **Settings → Pages → Build and deployment**, selecciona **GitHub Actions** como origen.
3. Haz un push a `main` o lanza **Publicar Roma Aeterna** desde la pestaña **Actions**. El workflow instala las dependencias con el archivo de bloqueo, ejecuta lint, pruebas y compilación, y publica `dist/`.

Vite está configurado con `base: '/roma-aeterna/'`. [Destino de publicación](https://storresa99-tfl.github.io/roma-aeterna/).

## Código y alcance

- `src/data/` contiene las reglas de equilibrio, los edificios, los barrios y el texto en castellano.
- `src/game/` contiene el motor TypeScript, los años, las acciones y el formato de guardado.
- `src/scene/` contiene el terreno, los modelos, la cámara y la selección en 3D. `src/ui/` contiene los paneles y la presentación.

Las fases posteriores incorporaron el mapa del mundo, los ejércitos, las provincias, el comercio, los héroes y la política. La campaña termina en el 476 d. C. [Guía de diplomacia, comercio y conquistas](docs/REFERENCIA-ESTRATEGIA.md)
