# Comprobación visual de Roma Aeterna

Capturas de referencia de las pantallas clave a **375×812** y **360×740** (los dos móviles de diseño) y la lista de cosas que hay que mirar al compararlas.

## Cómo se genera

```bash
npm run build
npx vite preview --port 4173            # otra terminal
node scripts/visual-check.mjs           # escribe docs/visual/<ancho>x<alto>/<pantalla>.jpg + report.json + report.md
node scripts/visual-check.mjs --only ciudad,mapa --url http://localhost:4173/roma-aeterna/
node scripts/perf-check.mjs             # carga y fluidez con CPU 4× más lenta (ver más abajo)
```

Necesita Google Chrome instalado (o `CHROME=/ruta/a/chrome`) y Node ≥ 22. No añade dependencias: habla con Chrome por el protocolo DevTools (`scripts/cdp.mjs`).
El script desactiva animaciones, salta el tutorial y recorre: ciudad, construir, más, ajustes, mapa, ejército, academia, senado, diplomacia, comercio, provincias, héroes, diario, partidas y «cómo se juega».
La escena 3D y las partidas nuevas cambian de semilla en cada ejecución: **compara maquetación, iconos y textos, no el dibujo de la ciudad**.

Comprobaciones automáticas (código de salida 1 si falla alguna): `undefined`/`NaN`/`[object Object]` visibles, desborde horizontal, iconos fuera de la escala 14/16/20/24/32/40/48 px, iconos no cuadrados, iconos recortados por su contenedor o fuera de pantalla, imágenes rotas, textos recortados en botones/chips, errores de consola.
Aparte, `npx vitest run src/ui/pages.test.ts` pinta cada hoja registrada con una partida nueva y rechaza `undefined`, `NaN` e ids internos sin traducir (`phalanx`, `testudo`, `triplexAcies`…).

## Lista de comparación (a mano, captura nueva contra la de `docs/visual/`)

1. **Cabecera**: marca y título en una línea; placa del año centrada; los 6 recursos caben en una sola fila a 360 px (icono 20 px, cifra y variación sin cortarse); botón de ajustes redondo con el engranaje centrado.
2. **Iconos**: misma escala en todo el juego (14/16/20/24/32/40 px, tokens `--ic-*` de `src/style.css`); los pictogramas pintados tienen el mismo peso óptico (figura centrada en una caja de 88 px sobre 96 px); un icono dentro de texto queda sobre la línea base, sin subir ni bajar respecto a las letras.
3. **Huecos**: icono–texto = `--ic-gap` (6 px) en chips, costes y etiquetas; las baldosas de «Más» tienen el icono centrado en su círculo; el dock reparte cinco pestañas iguales.
4. **Hojas**: título de la hoja y botón de cerrar alineados; nada pegado al borde (margen lateral ≥ 16 px); el contenido hace scroll dentro de la hoja, no la página; sin barra horizontal.
5. **Costes y chips**: el coste en rojo es el que falta; el pictograma y la cifra no se separan en dos líneas; una fila de costes que no cabe pasa a la línea siguiente entera.
6. **Textos**: todo en castellano, sin ids ni claves; fechas «753 a. C.»; números con separador de miles español.
7. **Mapa**: carga con «Cargando el mapa…» y luego el lienzo; fichas, chips de ejército y hoja de región sin solaparse con los controles.
8. **Ajustes**: tema, años por avance, modo ahorro de batería y bloque «Aplicación» (instalar / sin conexión).
9. **Tema oscuro** (Ajustes → Tema oscuro): repetir ciudad, construir y más; los pictogramas de colores siguen legibles y el texto tiene contraste.
10. **Pantallas pequeñas**: a 360 px nada se corta; a 320 px (mínimo soportado, `min-width: 280px`) la cabecera y el dock siguen usables.

## Escala de iconos (resumen)

| Token | px | Uso |
|---|---|---|
| `--ic-xs` | 14 | candado de notas, insignias pequeñas |
| `--ic-sm` | 16 | dentro de chips y texto de 13 px |
| `--ic-md` | 20 | por defecto: texto base, botones, costes, recursos de la cabecera |
| `--ic-lg` | 24 | pestañas del dock, baldosas de «Más», marca |
| `--ic-xl` | 32 | avisos, destacados |
| `--ic-2xl` | 40 | portadas vacías («Próximamente») |

Pictogramas pintados (`public/art/icons/*.webp`, 96×96): figura centrada en una caja de 88×88 (4 px de margen); si se regeneran, reencuadrarlos con la misma caja.

## Rendimiento (perf-check)

`scripts/perf-check.mjs` emula 375×812, CPU 4× más lenta y red 3G rápida, sin caché; muestra primer pintado, tiempo hasta interfaz jugable, tamaño del JS de arranque y dibujos por segundo de la escena en modo normal y con «Modo ahorro de batería». Úsalo para comparar antes/después en la misma máquina.
