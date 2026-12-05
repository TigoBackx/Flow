# Flow — werkafspraken voor Claude

Flow is een gym-log als web-app (PWA) die vanaf het beginscherm van een iPhone draait.
Live: https://tigobackx.github.io/Flow/ (GitHub Pages vanaf `main`). Alle gegevens blijven op de telefoon.

## Communicatie
- Antwoord in het Nederlands, kort en direct, als sparringpartner (geen ja-knikker).
- Grotere zichtbare wijzigingen: eerst een voorbeeld (screenshot) laten zien, pas bouwen na akkoord. Kleine fixes: direct doen.
- Na elke wijziging: testen, versie ophogen, committen, pushen, deploy checken en kort melden wat er live staat.

## Opbouw
- `index.html` is de hele app (HTML, CSS en JS in één bestand, ~1600 regels). Zoek gericht met grep, lees niet het hele bestand.
- `sw.js` is de service worker: pagina's network-first, `CACHE = 'flow-vNN'`.
- `ocr/` bevat Tesseract voor "Schema maken uit foto". Wordt alleen geladen als die functie gebruikt wordt.
- Opslag: `localStorage['flow.v1']` met o.a. `plan`, `sessions`, `active`, `prs`, `goals`, `bw`, `meas`, `skips`, `settings`.
  - `migrate()` zet oude data om; `tidy()` ruimt bij het openen alleen echt nutteloze data op.
  - Trainingen, records, doelen en metingen worden nooit automatisch verwijderd.
- Tabs: Training, Schema, Progressie (Records / Oefeningen / Overzicht) en Gewicht. `render()` bouwt de actieve tab opnieuw op.

## Bij elke release
1. `APP_VERSION` in index.html +1. Hij wordt getoond via `vstr()`: 45 → 1.4.5 en 100 → 2.0.0.
2. `CACHE` in sw.js +1 (`flow-vNN`).
3. Commit met een Nederlandse beschrijving en push naar `main`.
4. Deploy checken: `gh run list -R TigoBackx/Flow -L 1 --json headSha,status,conclusion`. De live site zelf is vanuit de sandbox niet bereikbaar.

## Testen
- Lokaal draaien: `python3 -m http.server 8767` in de repo-map. Daarna Playwright (Chromium) met viewport 390×844, `hasTouch` en `isMobile`.
- Zonder service worker testen: `serviceWorkers:'block'`. iPhone nadoen: `delete Navigator.prototype.vibrate`.
- Vaak handig: testdata in `localStorage` zetten en een vertraagde CPU via CDP (`Emulation.setCPUThrottlingRate` 4).

## Design
- Donker navy met bewegende golven op de achtergrond (`#wave`), kaarten (`.card`) en kleurverloop via `--c`/`--c2`.
- Alles moet soepel en mooi blijven. Een snelheidswinst mag nooit zichtbaar iets veranderen.
- Geluid via Web Audio (`snd.*`, galm gecachet, context wordt gepauzeerd i.p.v. gesloten). Trillen op iPhone via de label/switch-truc (`hzWire`).

## iPhone-valkuilen (al eens fout gegaan)
- Nooit iets buiten de schermbreedte laten uitsteken: iOS zoomt dan uit en de app loopt vast. Afknippen met `overflow-x:clip`.
- Geen `will-change` op elementen die buiten beeld beginnen. Ze worden dan te laat getekend en blijven leeg tijdens het swipen.
- Eerst de scrollpositie goed zetten, pas daarna de pagina laten krimpen (`safeSwap`, `scrollTo` vóór `render`). Anders verschuiven de vaste balken in iOS 26.
- `requestIdleCallback` bestaat niet in Safari: altijd met een terugval gebruiken.
- Geluid terwijl de iPhone op stil staat geeft een icoontje bij de camera (Dynamic Island). Dat is niet helemaal te voorkomen.

## Al besloten
- Niet doen: halterschijf-calculator, geschatte trainingsduur, "+kg" tijdens de training.
- Wel gedaan:
  - live PR-label bij een set
  - set verwijderen door hem ingedrukt te houden
  - geschiedenis per oefening (vorige keer + beste set per maand, door op de naam te tikken)
  - groene klaar-kaart
  - tabbalk die wegschuift bij omlaag scrollen
  - schema op volgorde van de eerstvolgende training, met een instelling voor in- of uitgeklapt
  - back-up-herinnering eens in de 3 maanden
- Gewichtsstappen: halters per 1 kg tot 10 kg, daarna per 2 kg. Barbell per 2,5 kg.
