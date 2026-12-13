# Validació del paquet de jugabilitat

13 de desembre de 2026 · Node 24.24.0 · Vitest 4.1.12 · Chromium 158 amb SwiftShader

| Comprovació | Resultat |
|---|---|
| `npx tsc --noEmit` | Correcte, cap error de tipus |
| `npx eslint src` | Correcte, cap diagnòstic d’ESLint |
| `npx vitest run` | 829 proves en 73 fitxers, totes superades. La base tenia 766 proves |
| `npm run build` | Correcte amb la base `/roma-aeterna/` |
| Compatibilitat v5 | Lectura d’una partida del ZIP anterior de 234 torns, reparació del veto, pas d’any i recàrrega |
| Integritat | Sense canvis a `.github/`, `package.json`, `package-lock.json` ni `vite.config.ts` |
| Galeria | 44 captures integrades. Comprovats el filtre per dispositiu, la navegació i l’ampliació a 1.264 × 2.780 |

npm ha mostrat un avís de configuració de l’entorn sobre `http-proxy`. No afecta el resultat de les ordres.

## Pantalles emulades

[Obrir la galeria sense connexió](CAPTURES-JUGABILITAT.html). La mostra principal té 36 vistes amb comprovació de botons i desplegables visibles, desbordament horitzontal del contenidor i excepcions de pàgina. No s’hi ha detectat cap control dels mostrejats per sota de 44 × 44 píxels CSS, desbordament ni excepció. També hi ha quatre captures específiques de recàrrega v5, missió preparada, victòria i derrota. S’hi afegeixen dues captures de l’avís etrusc i el pas d’any i dues més del tutorial. Els desenllaços proven la lectura de desats de la versió anterior i no són el recompte de les noves simulacions.

| Mida CSS | Tema | Captures | Alçada de la fitxa de la legió respecte al mapa |
|---|---|---:|---:|
| 360 × 740 | Clar i fosc | 14 | 42,9 % |
| 375 × 812 | Clar i fosc | 23 | 39,1 % |
| 412 × 906 | Fosc, densitat 1.264/412 | 7 | 31,8 % |

Es va activar «Alta resolución 3D» després de capturar la ciutat a qualitat habitual. La referència és la [fitxa del fabricant](https://www.realme.com/es/realme-gt-7-5g/specs). Les captures de 1.264 × 2.780 inclouen la interfície. El llenç de ciutat va arribar a 1.264 × 1.730 i el del mapa a 1.257 × 1.767. La ciutat va baixar a 885 píxels d’amplada mentre hi havia diàlegs oberts. La nitidesa no és constant. En la nova passada el mapa es va obrir en totes cinc combinacions. La incidència anterior i els temps s’expliquen a [Rendiment](RENDIMENT-JUGABILITAT.md).

La prova ha simulat gestos tàctils amb el treballador de servei omès. S’ha comprovat l’activació del diagnòstic i la descàrrega JSON del registre opcional. En una prova independent amb la PWA activada, «Actualizar» ha substituït la compilació anterior i ha mantingut el contingut de la ranura v5. Després d’obrir el mapa, s’ha apagat el servidor, s’ha posat Chromium fora de línia i s’ha recarregat el joc. La ciutat i el mapa 3D han funcionat amb la mateixa partida. La font remota ha fallat i s’ha fet servir la tipografia alternativa. Queden fora les proves humanes, el funcionament físic i la resposta amb xarxa mòbil real.

## Repetició de les simulacions

Des de l’arrel, després d’instal·lar les dependències del fitxer de bloqueig, les ordres següents generen les mostres. Algunes actualitzen els CSV i JSON de la carpeta de documentació.

```sh
node scripts/sim.mjs --seeds 2 --no-fast --out resultat
node scripts/playtest.mjs
node scripts/playtest.mjs check
node scripts/playtest.mjs profiles
node scripts/playtest.mjs audit
node scripts/playtest.mjs duel
node scripts/sim-equilibri.mjs --policy warmonger --seeds 3 --neglect --out guarnicions.json
```

[Resultats i límits de l’equilibri](BALANC-JUGABILITAT.md) · [Seguiment de l’auditoria](SEGUIMENT-AUDITORIA.md) · [Prova amb persones](PROVA-JUGADORS.md) · [Prova física](PROVA-MOBIL.md)
