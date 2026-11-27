# Hämta rätt antal

Lek för barn 4–7 år: siffran på skylten säger hur många saker barnet ska hämta. I gläntan ligger
fler än så — bär, svampar, stenar eller ekollon — och varje sak barnet trycker på flyger ner i ett
eget streckat fack i korgen. När alla fack är fyllda stannar leken av sig själv ("precis tre!"), en
stjärna ramlar ner och Kotten vinkar. Trycker barnet på en sak för mycket säger Kotten "stopp, det
räcker" och ingenting tas bort. Sex rundor med 1–5 saker, sedan fri lek med korgen.

- Live: https://hamtaratt.shipholm.dev
- Källa: `spel/hamtaratt/` i monorepot, publiceras med `bash verktyg/publicera.sh hamtaratt`
- Skal: `index.html` + `app.js` (allt ritas i canvas), `kotten.js` (maskoten), `sw.js` (offline),
  `manifest.webmanifest`, två ikoner och `delningsbild.png` (1200×630).
- Ikoner: `python3 verktyg/ikon-hamtaratt.py`
- Rösten är inspelade mp3-filer (Shipholm TTS); plock, räknetal och fest är WebAudio-toner.
- Testkrok: `window.__h` (`state()`, `hits()`, `itemPosAll()`, `tap(i)`, `tapAt(x,y)`, `start()`,
  `fri()`, `korg()`, `next()`, `errs()`).
- Tränar: ett-till-ett (en sak per fack), kardinalitet (sista talet = antalet) och att sluta räkna
  på rätt tal — "counting out" — samt sifferkännedom 1–5, ord för naturföremål och finmotorik.

## Varför just den här mekaniken

Att plocka ut *precis* N ur en större hög är svårare än att räkna en färdig hög: barnet måste hålla
talet i minnet och själv veta när det ska sluta (Oregon Object Counting Progression). Ett fack per
sak gör kardinaliteten synlig — facken tar slut — och det vänliga stoppet låter barnet öva på att
stanna utan att något straffas.