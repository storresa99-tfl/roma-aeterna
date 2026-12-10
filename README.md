# Roma Aeterna · Lote 1

Juego de gestión por turnos en castellano. Funda Roma en el Palatino en el 753 a. C., organiza las obras y haz crecer la ciudad. Cada turno resuelve un año.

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

## Fases incluidas

| Fase | Contenido | Cómo probarla |
| --- | --- | --- |
| 0 · Base técnica | Vite, TypeScript, Three.js, ESLint, Vitest y workflow para Pages. Escena 3D con colinas, Tíber y caminos. | Abre la ciudad en vertical. Gira la cámara con un dedo, haz zoom con un pellizco y desplázala arrastrando con dos dedos. En escritorio, usa arrastre para girar, rueda para acercar y botón derecho o Mayús + arrastre para desplazar. |
| 1 · Ciudad y turnos | Cinco recursos, ejercicio anual, Foro y seis tipos de edificio. Dos constructores, costes y requisitos por nivel, límites de copias, cuadrícula inicial 4 × 4, colocación, traslado y derribo. Guardado automático, tres ranuras e intercambio de partidas como texto. | Construye una **Cantera**, resuelve el año, abre su ficha y prueba a moverla. Cuando alcances el mínimo de habitantes, mejora el **Foro** y después la **Granja**. Juega unos 30 años, vuelve a abrir la página y comprueba la fecha, los edificios y las obras. Exporta la partida, impórtala en otra ranura y comprueba el mismo estado. |
| 2 · Población y gobierno | Vivienda, crecimiento, trabajadores, felicidad por clase, productividad, cinco tramos de impuestos, revueltas, expansión por barrios, desglose de cifras y crónica anual. Avance rápido con resumen y motivo de parada. | Consulta **Felicidad** y **Trigo** con impuestos **Normales**. Pasa a **Abusivos** y compara felicidad, productividad y previsión. Encarga una obra y pulsa **Avanza ▸▸** para observar la parada al terminar. Completa unos 20 años en varias tandas y consulta los motivos en el diario. Supera los 350 habitantes para ver el desbloqueo del **Foro Romano**. |

## Jugar

- Abre **Construir**, elige un edificio disponible y toca un solar válido en la ciudad o en el **Plano de solares**. Puedes abrir la ficha de un edificio ya colocado tocándolo. Las obras empiezan al confirmar el solar o la mejora y consumen un constructor hasta su finalización.
- Toca los recursos, el año, los habitantes o la felicidad para consultar el cálculo. **Impuestos** permite comparar lo que gana el tesoro con el efecto sobre la población. El diario conserva el balance de cada año.
- **Avanza ▸▸** resuelve hasta diez años por tanda con el ajuste inicial. Se detiene antes si ocurre algo que requiere atención, como una obra acabada, un recurso que llega a cero o a su capacidad, una revuelta o un cambio de época. El límite se puede reducir en **Ajustes**.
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

En fases posteriores se incorporarán investigación, ejércitos y combate, mapa del mundo, ciudades sometidas, comercio, héroes, Senado y diplomacia. La cronología ya señala los cambios de época. Los modelos y eventos propios de cada época, el epílogo, el tutorial guiado y el sonido corresponden a sus fases de desarrollo. Las decisiones de equilibrio y alcance de este lote están en [DECISIONES.md](DECISIONES.md).
