# Flow — werkafspraken voor Claude

Flow is een gym-log als web-app (PWA) die vanaf het beginscherm van een iPhone draait (iOS 26, standalone). Hij moet ook op Android (Chrome) goed werken.
Live: https://tigobackx.github.io/Flow/ (GitHub Pages vanaf `main`). Alle gegevens blijven op de telefoon.
De repo is openbaar: zet hier nooit persoonlijke gegevens.

## Communicatie
- Antwoord in het Nederlands, kort en direct, als sparringpartner (geen ja-knikker). Gewone taal, je/jij.
- Grotere zichtbare wijzigingen: eerst een voorbeeld (screenshot) laten zien, pas bouwen na akkoord. Kleine fixes en bugs: direct doen.
- Na elke wijziging: testen, versie ophogen, committen, pushen, deploy checken en kort melden wat er live staat.
- Eerlijk zijn over wat niet te testen is. iPhone-gedrag kan Chromium niet altijd nabootsen: zeg dat en vraag de gebruiker om op de telefoon te testen.
- **Dit bestand altijd bijwerken, zonder dat de gebruiker erom vraagt.** Na elke wijziging of beslissing over de app werk je CLAUDE.md bij in dezelfde commit:
  - nieuwe functie → bij "Opbouw" en "Al besloten"
  - iets wat de gebruiker niet wil → bij "Niet doen"
  - nieuwe opslagvelden → bij "Gegevens"
  - een bug die alleen op de iPhone optrad → bij "iPhone-valkuilen", met de oplossing
  - een nieuwe voorkeur over stijl of werkwijze → bij "Communicatie" of "Design"
  Houd het kort en actueel: werk bestaande regels bij in plaats van alleen toe te voegen, en haal verouderde dingen weg. Geen persoonlijke gegevens (de repo is openbaar).

## Werkwijze per wijziging
1. Zoek gericht met grep in `index.html` (~1650 regels, alles in één bestand). Lees niet het hele bestand.
2. Wijzig, en verhoog dan `APP_VERSION` in index.html met +1. Hij wordt getoond via `vstr()`: 45 → 1.4.5 en 100 → 2.0.0.
3. Verhoog `CACHE` in sw.js met +1 (`flow-vNN`, loopt 1 voor op APP_VERSION).
4. Test (zie "Testen"). Altijd `tests/smoke.js` en `tests/android.js`; bij nieuwe functies daar een controle bij zetten.
5. Werk CLAUDE.md bij (zie Communicatie). Commit met een Nederlandse beschrijving en push naar `main`. Push werkt met `git push https://github.com/TigoBackx/Flow.git HEAD:main`.
6. Deploy checken: `gh run list -R TigoBackx/Flow -L 1 --json headSha,status,conclusion` (wacht ~45 s). De live site is vanuit de sandbox niet bereikbaar.

## Testen
- Audio: naar de achtergrond altijd `audioOff(true)` (echt sluiten). Een gepauzeerde context kan op iOS blijven hangen: `resume()` rondt dan nooit af en alles blijft stil. `audio()` bouwt de context opnieuw op bij 'closed'/'interrupted' of als hij na 900 ms nog niet draait, ook als er nog een resume openstaat.
- Server: `python3 -m http.server 8767` in de repo-map (op de achtergrond; herstarten als je "connection refused" krijgt).
- `NODE_PATH=/opt/node-tools/node_modules node tests/smoke.js` test de belangrijkste functies. Het moet eindigen met "Alles OK".
- `NODE_PATH=/opt/node-tools/node_modules node tests/android.js` doet hetzelfde als een Pixel 7 met Chrome (trillen via `navigator.vibrate`, terugknop, komma-getallen). Ook "Alles OK".
- Eigen Playwright-scripts zet je in de scratchpad. Gebruik daarbij:
  - viewport 390×844 met `hasTouch` en `isMobile`
  - `serviceWorkers:'block'`
  - `delete Navigator.prototype.vibrate` (doet een iPhone na)
  - echte touch via CDP `Input.dispatchTouchEvent`
  - testdata in `localStorage['flow.v1']`
  - vertraagde CPU via `Emulation.setCPUThrottlingRate` 4
- App-variabelen zijn niet globaal (ze zitten in een `{ }`-blok). Test via de DOM en localStorage, of injecteer via `page.route` vóór de laatste `}`.
- Screenshots voor de gebruiker: deviceScaleFactor 2.

## Opbouw van index.html (volgorde in het bestand)
- CSS bovenaan, daarna HTML (header `.top`, `main#v`, `#tm` rusttimer, `#tabs`, `#sh/#pan` sheet, canvas `#wave`), daarna één `<script>` met een `{ … }`-blok.
- Helpers:
  - `esc`, `ymd`/`pYmd` (datum ↔ 'YYYY-MM-DD'), `fD` ('5 dec'), `agoH` ('9 dagen'), `fN`/`kgStr` (komma)
  - `num` (parse "62,5")
  - `e1(kg,reps,naam)` = geschatte 1RM (Epley). Bij lichaamsgewicht-oefeningen telt het lichaamsgewicht mee.
- Data:
  - `DEF()`, `LS='flow.v1'`, `S` (de staat), `migrate()` en `tidy()`
  - `save()` (zet `updated` en schrijft naar localStorage)
- Oefening-info: `isBW` (lichaamsgewicht via `BWX`), `DBL` (dumbbells), `BAR`, `COMPOUND`, `mgOf`/`mgGuess` (spiergroep).
- Gewicht-suggestie:
  - `plannedRows(planOefening)`: alle sets tot de bovenkant van het rep-bereik gehaald → `nextKg` en `incFor` (zwaarder) en reps terug naar onderkant.
  - `nextKg`: dumbbells +1 tot 10 kg, daarna even getallen +2. Anders + de laatst gebruikte stap, standaard 2,5 (barbell 2 × 1,25).
- Training:
  - `vStart` (startscherm met hero `#hero` en `heroWave`), `startWorkout`, `vActive` (header `#ttl.act` = trainingsnaam met 'Bezig · dag'; naast de ring een grote klok en `#pdone`, bijgewerkt in `updRing`)
  - `exCard(e,i)` met `setRow` per set, `check(row)` (afvinken), `finish()` en `finishSheet` (records aan het eind)
  - `livePR(e)`/`prMark` (PR-label tijdens training), `stuckTip` (3 trainingen geen vooruitgang → tip), `exHist` (geschiedenis-sheet)
  - `setMenu` + long-press-IIFE (set verwijderen; dezelfde IIFE doet ook `.bwl li` → `bwMenu`)
  - Rusttimer: `startTimer`/`tick`/`stopTimer`, staat ook in `S.active.tm` zodat hij na herladen doorloopt.
- Schema: `vPlan` (kop: dag-label + kopieer- en potlood-icoon, titel `.pdt` over de volle breedte), `planOrder()` (eerstvolgende training eerst; vandaag al gedaan → achteraan), `pdList` (in/uitklappen, `plOpen`), `planEdit`.
  - Importeren via tekst of foto: `parsePlan`, `impSheet`, `loadTess`.
- Progressie:
  - `vProg` → `#pvw` met drie `.pvp`-panelen (rec/ex/ov); het actieve paneel heeft `id="pvb"`
  - `pvBody(v)`, `drawProg(root)`, `chart(el,pts)` (SVG met ResizeObserver in `charts`, opruimen via `chDrop(root)`)
  - Swipe-carrousel: `pvSet`, `pvGo`, `pvFill`, `pvPrep`/`pvIdle` (buurpanelen vooraf vullen)
  - Na een `psel`/`pall`-wijziging: `safeSwap(c,fn)`
  - Records: `prCard`/`prSheet`/`prAdd`. Alleen 1 rep max: `prGroups()` voegt handmatige PR's (`S.prs` met reps 1) samen met `autoPrs()` (zwaarste set van 1 rep per training, berekend uit `sessions`, niet opgeslagen; zonder ✕). Weergave via `prW` ('100 kg'). Formulier heeft geen reps-veld.
  - `setsLine(sets,naam)`: compacte sets-regel ('3 × 8 · 45 kg', '45 kg · 8, 8, 7'). Doelen: `goalsCard`/`goalInfo`. Overzicht: `calCard` (kalender, ~480 ms vasthouden en dan vegen voor een andere maand), `bodyFig` (klein naast de balkjes in `.mgw`), `mgGap`, `totLine`.
- Gewicht/maten: `vBody` (#bdy), `ovCard` (figuur), `BM`/`PAIR` (links en rechts apart voor arm, bovenbeen en kuit), `drawBody`.
  - `measDue` (herinnering na 90 dagen), `measRem`.
  - Geschiedenis: `bwList`/`bwHist` in `#bwh` (laatste 5, 'Alle … tonen' via `bwAll` + `safeSwap`, per maand gegroepeerd, verschil t.o.v. vorige meting). Verwijderen: regel ingedrukt houden → `bwMenu`.
- Herstel-kaart onder de kaart 'op rij getraind / deze week': `recCard`/`recov()` (spiergroepen uit trainingen van de laatste 72 u; 24/36/48 u herstel bij <4/4-7/≥8 sets, nooit meer dan 48 u: de gebruiker herstelt snel; max 3 ringen in `--ct`, de rest 'fris' op één regel; geen kaart als alles fris is).
- Herstellen na grotere verwijderingen (training, trainingsdag, oefening uit schema, doel, record): `undoable()` vóór het wissen, `undoShow(tekst)` toont balk `#ub` 5 s boven de tabbalk, `undoDo()` zet terug. Niet bij sets of metingen.
- Herinneringen: `wkRecap` (zondag vanaf 17:00, weekoverzicht), `bkRem` (back-up na 90 dagen), `missed` (gemiste dag deze week, max 2).
- Stijlen: `STY` (nacht, dusk, synth, volt, goud) met elk `bg`/`bg2`, 4 dagkleuren `pal` en namen `pn`; `PAL`/`PALN` zijn `let` en worden in `applyTheme()` gezet. Donkere achtergrond per stijl via CSS `:root[data-sty=…]` (staat vóór de lichte regels, dus licht thema = lichte achtergrond met de dagkleuren van de stijl). Ook de achtergrond-gloed (`.blob`, `--w1`/`--w3`) per stijl. Elke dagkleur moet echt kleur hebben (geen wit/grijs en geen geel met witte tekst: Volt 'Zilver' werd 'Mint', Dusk 'Geel' werd 'Amber'). Tekst op accentkleur via `--on` (zwart bij Volt en Goud). 'Elke dag wisselen' (`sty:'rot'`): `styToday()` = dagnummer % 5, vaste volgorde, dus elke stijl even vaak; `styCheck` bij terugkomen en elke minuut.
- Feest: stijlen `kerst`/`pasen`/`halloween` (`fest:1`, niet in de dagwissel; `STK` = gewone, `STA` = alle). Altijd donker en één vaste kleur voor alle dagen (`PALF` = eerste kleur van de stijl, `pal()` geeft die terug; kleurkeuze in het schema is dan verborgen). `festKey()` = alleen de gekozen feeststijl (geen automatische seizoensdecoratie meer). Deeltjes tekent de worker (kerst: sneeuw, sterren, grote draaiende vlokken / pasen: bloesem, vlinders, belletjes / halloween: sintels, vleermuizen, knipperende ogen, maan in de achtergrond) op `#fxc` (bericht `fxk`); zonder OffscreenCanvas als DOM in `#fx`. `festFx()` zet ook DOM-dingen in `#fx`: kerstslee + 2 vallende sterren / lopende kuikens / heks op bezem, bliksemflits, mist, zwevend spook; zonder worker ook DOM-vlinders en -vleermuizen. `festHero()` zet bewegende decoratie in de hero (lampjes, sneeuwrand, knipperende boom, ballen, zwaaiende sneeuwpop; sneeuwrand op de tabbalk / eieren, kuiken, tulpen, haas / web, spin, spook, pompoen). `sparks()` gebruikt dan feestvormen (`FXP`). Ook tijdens de training. SVG's in `FXS`. Alleen transform/opacity; bij minder beweging uit.
- Instellingen: `settingsSheet` met de groepen Training, Geluid en trillen, Weergave, App en Gegevens, met "Alles wissen…" onderaan.
- Overig:
  - `render(anim)` (bouwt de tab opnieuw, met stagger-animatie)
  - `openSheet(html)`/`closeSheet()`. Een open venster zet één history-regel (`shPush`); de Android-terugknop (`popstate`) sluit het venster i.p.v. de app. `closeSheet` doet dan `history.back()` met `popIgn`, zodat direct een nieuw venster openen blijft werken.
  - `segWire`/`segPlace` (schuifbare segment-knoppen `.seg`)
  - tab-drag op `#tabs`, en het verbergen van de tabbalk bij omlaag scrollen (`body.tbh`, alleen bij vinger- of muisscroll). Terugkomen: zodra de vinger >4 px omlaag beweegt (touchmove) of na 3 px omhoog scrollen, met een korte veer (0,38 s); wegschuiven rustig (0,5 s).
- Geluid: `audio()`, `au()` (graaf met galm; impuls gecachet in `irData`), `snd.*` (tick, done, win, goal, pop, swoosh, …)
  - Volume per geluid via `NORM` (alle geluiden genormaliseerd naar ~-9 dB), `VOL=[1,2.2,4]`
  - `audioOff` pauzeert de context (niet sluiten) na 8 s stilte (1,2 s bij "ook op stil"). `susP`/`resP`/`resAt` voorkomen dat pauzeren en hervatten door elkaar lopen; hangt hervatten >0,9 s, dan wordt de context opnieuw gemaakt.
  - `touchstart` (capture) wekt de audio al vóór de klik. Tab-wissel: eerst `snd.swoosh()`, dan `render()`.
  - Terugval-tik bij knoppen zonder eigen geluid: `FBK` onthoudt per `data-a`/tab/sheet of er een eigen geluid kwam (`localStorage['flow.snd2']`). Eén keer een eigen geluid = voorgoed 'eigen'; pas na 3× op rij zonder eigen geluid klinkt de tik meteen (anders dubbel geluid, bv. bij afvinken met lege velden).
  - `setSession`: `navigator.audioSession` 'playback' als "ook op stil" aan staat, anders 'ambient'
- Golven: `waveWorker` tekent `#wave` en de hero-golf (`heroWave`) in een Worker via OffscreenCanvas; berichten via `wPost`, energie-pulsen via `wEn(set,add)`. Zonder OffscreenCanvas tekent de oude main-thread-lus (`wframe`).
- Hero-rand: `<i class="hb">` met een draaiend kegelverloop (`spinr`, alleen transform). Opgemaakte getallen/datums via vaste `Intl`-objecten (`NFc`, `NFn`, `DFs`, `DFm`, `DFw`).
- Trillen: iPhone kent geen `navigator.vibrate`. `haptic()` klikt op een `<label>` van een verborgen switch; `hzWire` legt label-laagjes over knoppen voor echte tikken (iOS 26.5+).

## Gegevens (`localStorage['flow.v1']`)
- `plan`: [{id, name, wd (0=zo…6=za of -1), tag, col, ex:[{id, name, sets, reps:'6-8', rest (sec), mg}]}]
- `sessions`: [{id, date:'YYYY-MM-DD', ts, dayId, name, min, ex:[{name, mg, sets:[{kg, reps}]}], prs:[namen]}]. Gesorteerd op ts.
- `active`: de lopende training ({dayId, start, ex:[{name, sets:[{kg:'', reps:'', done, sug, up, inc}]}], cur:[ei,si], tm}). Waarden zijn tekst tot `finish()`.
- `prs`: [{id, name, kg, reps, date, ts, src}] (src 'man'/'ses'; alleen reps 1 wordt getoond). `goals`: [{id, type, name, kg, reps, start, hit}]. `bw`: [{date, kg}] (1 per dag).
- Los daarvan: `localStorage['flow.snd2']` = geleerde geluid-tabel van `FBK` (mag weg, wordt opnieuw geleerd).
- `meas`: [{date, borst, taille, heup, arm_l, arm_r, bb_l, bb_r, kuit_l, kuit_r}]. `skips`: ['weekstart:dayId'].
- `settings`:
  - instellingen: sound, vol (0-2), loud, vib, rest (sec), theme, sty ('nacht'|'dusk'|'synth'|'volt'|'goud'|'kerst'|'pasen'|'halloween'|'rot'; oud 'ember' → 'dusk' in `migrate`), plcol
  - bijgehouden datums: lastBackup, bkSnooze, measSnooze, wkSeen
  - migratievlaggen (rest2, loud2, mg2, …): niet weghalen
- Wijzig je de structuur, pas dan `migrate()` aan zodat bestaande gegevens blijven werken. Trainingen, records, doelen en metingen worden nooit automatisch verwijderd. Een training kost ~1 KB.

## Design
- Standaard stijl Nacht: donker navy met bewegende golven (`#wave`, 30 fps, DPR ≤ 1.5). Licht thema bestaat ook. Kleuren per trainingsdag via `--c`/`--c2` (`setPal`).
- Header `.top`: 9 px onder de safe-area (op Android minimaal 16 px), vervaging (`::before`) loopt 14 px door. Gekozen als midden tussen 14/18 (te laag) en 4/10 (te hoog).
- Kaarten `.card`, knoppen `.btn` / `.btn.pri`, kleine labels `.sm.mut`, kopjes in de instellingen `.sgh`.
- Animaties met `var(--ease)` en `var(--spring)`, en rekening houden met `RM` (prefers-reduced-motion).
- Doorlopende animaties alleen met transform/opacity, nooit met `@property`, box-shadow of filter (kosten elke frame hertekenen). Uitzondering die blijft: `bfp` op het spierfiguur.
- Alles moet soepel en mooi blijven. Een snelheidswinst mag nooit zichtbaar iets veranderen. Overzichtelijk boven volledig.

## Android
- Trillen via `navigator.vibrate` (de iPhone-truc met labels wordt dan overgeslagen). `navigator.audioSession` bestaat er niet: altijd met `if`.
- Geen notch-marge: de header heeft minimaal 16 px ruimte bovenaan (`max(16px, …)`).
- Bredere schermen (412 px): niets mag breder worden dan het scherm.

## iPhone-valkuilen (al eens fout gegaan)
- Nooit iets buiten de schermbreedte laten uitsteken: iOS zoomt dan uit en de app loopt vast. Afknippen met `overflow-x:clip` (`#pvw`, `html`, `body`).
- Geen `will-change` op elementen die buiten beeld beginnen. Ze worden dan te laat getekend en blijven leeg tijdens het swipen.
- Een pagina nooit laten krimpen terwijl er gescrold is. Eerst de scrollpositie goed zetten, dan krimpen (`safeSwap`, `scrollTo` vóór `render`). Anders verschuiven de vaste balken (iOS 26-bug). Daarom ook `html{min-height:calc(100% + env(safe-area-inset-top))}`.
- `requestIdleCallback` bestaat niet in Safari: altijd met een terugval.
- Breedte-animaties (`growW`) i.p.v. `scaleX` voor de doelbalk, want scaleX flikkerde op iOS.
- Geluid terwijl de iPhone op stil staat geeft kort een icoontje bij de camera (Dynamic Island). Dat is niet te voorkomen. De gebruiker wil de geluiden houden.
- Herladen kan een oude scrollpositie terugzetten: `history.scrollRestoration='manual'`.
- Long-press: `-webkit-touch-callout:none` en bij een geslaagde long-press de `touchend` tegenhouden (anders opent het toetsenbord).

## Al besloten
- Niet doen:
  - halterschijf-calculator
  - geschatte trainingsduur
  - "+kg" tijdens de training (op het startscherm mag het)
  - geen geluiden weghalen
  - PR's voor andere aantallen reps dan 1 (oude PR's met meer reps worden verborgen, niet gewist)
  - het maten-figuur op Gewicht vervangen door een compacte kaart (blijft zoals het is)
  - rusttimer op het vergrendelscherm of als melding (kan alleen via een push-server; gegevens blijven op de telefoon)
  - opwarmsets-suggestie
  - wekelijks volume per spiergroep tegen een doel
  - Herstel-knop bij een verwijderde set (set kun je gewoon weer toevoegen)
  - oranje in de herstel-kaart (past niet bij het thema; kleuren uit het thema gebruiken)
  - feestdecoratie over de gewone stijlen (ook niet automatisch in het seizoen)
- Wel gebouwd:
  - live PR-label bij een set
  - set verwijderen door hem ~0,5 s ingedrukt te houden (ook bij metingen op Gewicht)
  - records = alleen 1 rep max, komen vanzelf uit trainingen (handmatig + PR blijft voor lifts buiten de app); 'Zet in PR's'-knop op de klaar-kaart is weg
  - schema-kop met titel over de volle breedte; spiergroep-kaart met klein figuur naast de balkjes; actieve training met naam in de header en grote klok
  - compacte sets-regels bij Oefeningen
  - gewichtslijst: laatste 5, 'Alle … tonen', weekdag + verschil per meting
  - geschiedenis per oefening (tik op de naam: vorige keer + beste set per maand, laatste 5 maanden)
  - groene klaar-kaart met gloed
  - tabbalk die wegschuift bij omlaag scrollen en bij een klein beetje omhoog meteen terugpopt (de gebruiker wil dat dit direct reageert)
  - schema op volgorde van de eerstvolgende training, met een instelling voor in- of uitgeklapt
  - Progressie met echte swipe-carrousel
  - "vorige keer" op de startkaart als "9 dagen"
  - rusttijd-opties 2:00–4:00 per 30 s
  - back-up-herinnering elke 3 maanden, maten-herinnering elke 3 maanden
  - herstel-kaart per spiergroep op het startscherm; Herstel-balk na grotere verwijderingen
  - feestthema's Kerst, Pasen, Halloween: alleen als je ze als stijl kiest, altijd donker, één vaste kleur, met veel beweging (ook tijdens de training)
  - 5 stijlen (Nacht, Dusk = de oude 'Zonsondergang', Synth, Volt, Goud) + elke dag een andere stijl, in Instellingen → Weergave. Korte stijlnamen (1 woord). Bekeken maar niet gekozen: Ember (vervangen door Dusk), Aurora, IJs, Sakura, Lava, Tropisch, Matcha, Lavendel, Neon, Woestijn, Mono, Smaragd, Staal
- Versienotatie blijft 1.x.y (eerste 100 versies = 1.x.y).
