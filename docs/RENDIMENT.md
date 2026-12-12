# Rendiment del polit

La base és el ZIP acumulatiu 3D. S’ha compilat cada versió i s’ha executat `node scripts/perf-check.mjs --url http://127.0.0.1:4162/roma-aeterna/ --cpu 4 --dpr 3` amb la previsualització de Vite en aquest port. Chromium 141 sense finestra, SwiftShader, 375 × 812, CPU alentida ×4, DPR 3, 3G ràpida simulada i memòria cau desactivada.

| Mesura | ZIP 3D | Polit final |
|---|---:|---:|
| Primer pintat (ms) | 1.208 | 1.208 |
| DOM preparat (ms) | 2.218 | 2.319 |
| Càrrega (ms) | 2.230 | 2.327 |
| Interfície jugable (ms) | 2.415 | 2.478 |
| Escena preparada (ms) | 5.753 | 5.827 |
| Peticions | 18 | 18 |
| JavaScript transferit (kB) | 511 | 511 |
| Imatges transferides (kB) | 43 | 43 |
| Ciutat quieta, dibuixos/s i crides per imatge | 8,0 i 65 | 8,0 i 66 |
| Ciutat en moviment | 7,7 i 65 | 7,7 i 65 |
| Estalvi, quieta | 0 i 41 | 0 i 41 |
| Estalvi, moviment | 18,3 i 41 | 16,0 i 41 |
| Ciutat, memòria JS i nodes DOM | 11,3 MiB i 513 | 11,4 MiB i 486 |
| Mapa durant el zoom, callbacks/s | 13,9 | 7,6 |
| Mapa, memòria JS i nodes DOM | 8,0 MiB i 773 | 7,9 MiB i 774 |

## Segona comparació consecutiva

Amb les mateixes opcions s’ha repetit la prova, primer a la base i a continuació al polit final.

| Mesura | ZIP 3D | Polit final |
|---|---:|---:|
| Primer pintat (ms) | 1.140 | 1.104 |
| Interfície jugable (ms) | 2.349 | 2.322 |
| Escena preparada (ms) | 5.706 | 5.659 |
| Ciutat quieta, dibuixos/s | 7,7 | 7,0 |
| Ciutat en moviment | 7,0 | 7,0 |
| Estalvi, quieta | 0 | 0 |
| Estalvi, moviment | 16,3 | 17,3 |
| Ciutat, memòria JS i nodes DOM | 7,9 MiB i 513 | 13,1 MiB i 486 |
| Mapa durant el zoom, callbacks/s | 13,0 | 14,8 |
| Mapa, memòria JS i nodes DOM | 8,7 MiB i 861 | 8,1 MiB i 774 |

En repetir la prova ha canviat el signe de la diferència en el zoom, el moviment amb estalvi i la càrrega. La ciutat quieta ha perdut 0,7 dibuixos/s en la segona comparació. No hi ha una millora consistent entre mostres.

**Interpretació de la primera parella.** El rendiment normal ha quedat igual en aquesta mostra. El zoom i el moviment en estalvi han anat més lents. No es pot afirmar una millora de velocitat. La primera iteració de polit havia donat 7,0 dibuixos/s en repòs, 15,7 en moviment amb estalvi i 5,3 al mapa. Cada columna és una execució, sense aïllament de la càrrega de l’amfitrió ni mesures tèrmiques. El comptador del mapa mesura la cadència de requestAnimationFrame, diferent dels dibuixos de Three.js.

Es conserva la instanciació de vegetació. Per sobre de 62 unitats de distància s’amaguen detalls fins com l’herba i els pètals i s’espaien actualitzacions ambientals. El límit de repòs de 24 fps és superior al rendiment de SwiftShader en aquesta prova. El mode estalvi atura la vida ambiental i dibuixa sota demanda. S’ha mantingut el detall de prop i el material pintat. Queden pendents la comparació en dispositiu físic, diverses preses de zoom i una revisió de totes les transicions de distància.

---

# Rendiment del refinament de Roma Aeterna

Comparació entre el commit publicat `b1b0939` i el projecte del lliurament, amb el mateix executable Chromium headless i el mateix script. S’han executat les dues mostres seguides. Emulació de 375 × 812, DPR 3, CPU ×4, xarxa 3G ràpida simulada i memòria cau desactivada.

| Mesura | b1b0939 | Lliurament |
| --- | ---: | ---: |
| Primer pintat de contingut | 1.092 ms | 1.120 ms |
| Interfície jugable | 2.194 ms | 2.217 ms |
| Primer fotograma complet de la ciutat | 5.255 ms | 5.243 ms |
| Peticions d’arrencada | 18 | 18 |
| JavaScript transferit | 485 kB | 491 kB |
| Imatges transferides durant l’arrencada | 43 kB | 43 kB |
| Dibuixos/s, ciutat aturada en mode normal | 9,0 | 9,6 |
| Dibuixos/s, ciutat en moviment en mode normal | 9,0 | 10,0 |
| Dibuixos/s, ciutat aturada en estalvi | 0,0 | 0,0 |
| Dibuixos/s, ciutat en moviment en estalvi | 20,0 | 21,0 |
| Crides de dibuix del darrer fotograma mostrejat, normal aturat | 66 | 57 |
| Crides de dibuix del darrer fotograma mostrejat, normal en moviment | 66 | 66 |
| Fotogrames/s de la pàgina durant el zoom del mapa | 27,0 | 29,7 |
| Heap JS usat, ciutat | 20,0 MiB | 22,6 MiB |
| Heap JS usat, mapa | 7,5 MiB | 8,0 MiB |

Les ombres es reutilitzen amb la càmera quieta i les geometries temporals s’alliberen després de la fusió. Al mapa, la pintura cobreix rius, llacs i costes, les amplades dels rètols de població es calculen una vegada per conjunt i els atributs SVG només es reescriuen quan canvien. El mode estalvi conserva la mateixa llum i ombra estàtica. Amb la càmera quieta i sense animacions, evita dibuixar fotogrames nous.

El zoom del mapa mesura `requestAnimationFrame` de la pàgina. La ciutat compta dibuixos complets del llenç. Els heaps es llegeixen amb el protocol DevTools en un punt de cada prova. La recollida de memòria pot variar entre mostres. Les xifres de memòria de textures, GPU, dispositiu físic i Safari queden pendents.

## Reproducció

```bash
npm ci
npm run build
npx vite preview --port 4173
```

En una altra terminal amb Node 22 o superior i Chrome o Chromium disponibles:

```bash
node scripts/perf-check.mjs --url http://localhost:4173/roma-aeterna/ --cpu 4 --dpr 3
node scripts/visual-check.mjs --url http://localhost:4173/roma-aeterna/ --sizes 375x812,360x740
```

`CHROME` permet indicar l’executable de Chrome. La comprovació visual també accepta `--ending-save` i `--province-save` per afegir casos v5 amb epíleg i província ocupada.
