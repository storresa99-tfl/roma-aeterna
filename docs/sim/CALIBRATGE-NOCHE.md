# Calibratge de la ronda nocturna

Comparació amb el ZIP del commit `08c64cb`. Cada política s’ha executat amb la llavor 1, any a any, en dificultat estàndard i amb la mateixa ordre. El simulador decideix les seves accions i fa servir el motor del joc. Per resoldre els combats fa servir el flux de tàctiques avançades.

```bash
node scripts/sim.mjs --seeds 1 --no-fast --out /tmp/roma-nit-abans
node scripts/sim.mjs --seeds 1 --no-fast --out /tmp/roma-nit-despres
```

| Política | Versió | Final | Punts | Territoris | Habitants | Victòries–derrotes | Anys amb acció dels 20 primers | Ratxa inicial sense acció | Caixa plena | Blat llençat/any | Denaris perduts/any |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | abans | 476 | 6856 | 1 | 46800 | 380–0 | 14/20 | 2 | 85 % | 29920 | 8676 |
| Constructor | després | 476 | 6852 | 1 | 46800 | 381–0 | 13/20 | 2 | 85 % | 24726 | 7054 |
| Guerrer | abans | 476 | 17293 | 8 | 36720 | 1678–7 | 20/20 | 0 | 74 % | 24313 | 4958 |
| Guerrer | després | 476 | 17781 | 8 | 36900 | 1731–10 | 20/20 | 0 | 76 % | 20327 | 4081 |
| Equilibrada | abans | 476 | 8926 | 2 | 44640 | 651–1 | 19/20 | 1 | 83 % | 26908 | 6825 |
| Equilibrada | després | 476 | 8719 | 2 | 44820 | 613–1 | 18/20 | 1 | 79 % | 22718 | 5647 |

Els percentatges i les pèrdues mitjanes de recursos compten des de la República primerenca. La bossa arriba al topall menys anys en l’estratègia equilibrada i el malbaratament baixa a les tres polítiques. El blat encara toca el topall tots els anys en aquest tram. La caixa mediana expressada en anys d’ingrés net puja a 55,5, 29,2 i 46,5 respectivament, perquè es redueix l’excedent net més de pressa que la caixa acumulada. Els excedents estructurals i el domini militar tardà encara són alts.

Els factors de collita i administració només canvien de la època de les Guerres Púniques en endavant. La pressió enemiga creix un 10 % durant la crisi i un 20 % al Baix Imperi. Pugen els manteniments del Port, l’Aqüeducte i les Termes. Les fites de superar la crisi i arribar al 476 reparteixen menys denaris. Els esdeveniments nous passen per l’escalat existent.

Una sola llavor permet reproduir la comparació. Falta comprovar la dispersió i ajustar el volum de blat i de caixa amb més campanyes i joc manual en els trams tardans. La prova completa de Vitest verifica 1.229 resolucions amb imports finits i recursos no negatius.

## Continuació

La reducció de rendiment de les granges i l’augment del cost administratiu comencen a la República primerenca i creixen amb l’època. Les xifres següents són de la mateixa llavor 1, calculades amb

```bash
node scripts/sim.mjs --seeds 1 --no-fast --out /tmp/roma-cont-final-sim
```

| Política | Final | Punts | Territoris | Habitants | Victòries–derrotes | Anys amb acció dels 20 primers | Caixa plena | Blat llençat/any | Denaris perduts/any |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Constructor | 476 | 6844 | 1 | 46800 | 380–0 | 13/20 | 82 % | 14128 | 5324 |
| Guerrer | 476 | 20016 | 6 | 36720 | 2019–7 | 20/20 | 70 % | 13102 | 2727 |
| Equilibrada | 476 | 8727 | 2 | 45000 | 618–1 | 18/20 | 74 % | 12958 | 4112 |

L’equilibrada acaba amb 8 punts més que a la ronda nocturna i perd un 43 % menys de blat i un 27 % menys de denaris. El blat encara arriba al topall tots els anys del tram analitzat. La puntuació i el percentatge de victòries del guerrer continuen alts. El simulador fa servir la via de tàctiques del motor i aquesta execució no avalua els contractes i ambaixades amb decisions manuals. Calen més llavors i una partida manual avançada per valorar aquests canvis.
