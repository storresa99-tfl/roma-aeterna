# Accessibilitat del polit

## Resultat al navegador

Chromium 141 amb perfil de prova, emulació vertical i compilació de producció. A cada mida s’han recorregut 34 vistes en clar i 34 en fosc. El recorregut inclou construcció, cues, ciutat, mapa, govern, setge, negociació, batalla, resultat, consell, dificultat, ajustos i epíleg.

| Mida | Clar | Fosc | Incidències detectades |
|---|---:|---:|---:|
| 375 × 812 | 34 | 34 | 0 |
| 360 × 740 | 34 | 34 | 0 |

El control comprova desbordaments, retalls definits al guió, icones i imatges, nom dels botons i dimensions dels botons actius visibles, selectors i resums desplegables. Es requereixen 44 × 44 píxels CSS. No mesura els polígons del mapa, els gestos 3D ni totes les combinacions d’estat.

En fosc s’ha obert el mateix esdeveniment de prova en cadascuna de les set èpoques, amb text al 130 %, 360 × 740 i moviment reduït. S’han comprovat 12 mostres de text per època. Les set han donat un mínim de 7,83 a 1 sobre el fons opac de referència. Cap de les 84 mostres ha baixat del llindar de 4,5 a 1. També han passat l’amplada del full, el focus inicial al títol, el nom dels botons i la mida mínima. Els colors de baixes a la batalla tenen variants específiques per al tema fosc.

S’han revisat a part la capçalera i la navegació a 360, 375, 680 i 1.280 píxels en tots dos temes, al 100 % i al 130 %. S’ha recorregut el tutorial complet en fosc al 130 % a les dues mides petites. Els 22 passos observats han il·luminat una zona amb amplada i alçada i han mantingut el globus dins la pantalla sense desbordament horitzontal.

## Com repetir-ho

Amb Chrome o Chromium disponible, configura `CHROME` si cal i inicia `npm run build` i `npx vite preview --host 127.0.0.1 --port 4173`. En una altra terminal, des de l’arrel del projecte, executa les ordres següents.

```sh
node scripts/council-fixture.mjs /tmp/consell.json
node scripts/sim-metriques.mjs --policy balanced --seed 2 --save /tmp/final.json
node scripts/access-polit.mjs http://127.0.0.1:4173/roma-aeterna/
for tema in light dark; do
  node scripts/visual-check.mjs --url http://127.0.0.1:4173/roma-aeterna/ \
    --theme "$tema" --out "/tmp/roma-$tema" --ending-save /tmp/final.json \
    --council-save /tmp/consell.json --province-save /tmp/consell.json
done
```

El primer guió d’auditoria comprova les èpoques i el segon escriu captures i un informe per tema. Les comprovacions addicionals de capçalera i tutorial són independents d’aquests dos guions.

## Límits

El fons opac de referència no reprodueix la composició final de cada píxel amb imatge, ombra, degradat o transparència. Els textos sobre pintura tenen reforç de fons i contrast, però la mostra automàtica no els certifica tots. Queden pendents VoiceOver, TalkBack, Safari mòbil, ampliació del navegador i dispositius físics. L’informe no certifica el compliment íntegre de les WCAG.
