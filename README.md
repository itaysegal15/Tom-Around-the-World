# תום מסביב לעולם

A Hebrew flag adventure game for a phone held sideways. No backend, login or internet connection is needed once it's installed.

## Running it as its own app on an Android phone (fullscreen, offline)
The Claude preview runs inside Claude's page. That page doesn't allow installing or offline mode. To get a real standalone app, put the folder on any static web host (free, no server code):

**Netlify Drop (easiest, about 2 minutes)**
1. On a computer, open https://app.netlify.com/drop and sign in with a free account.
2. Drag the whole `kobi-game` folder onto the page. You get an address like `https://xxxx.netlify.app`. You can rename it under Site settings.
3. On the Android phone, open that address in **Chrome**. Wait a few seconds, then tap **⋮ → Install app** (or **Add to Home screen → Install**).
4. Open **תום מסביב לעולם** from its new icon (Tom's spaceship). It opens fullscreen in landscape, with no browser bars.
5. Open it once while online. After that, everything works offline: map data, flags, pets, sounds.

**GitHub Pages (alternative)**: create a repository, upload the folder contents, then go to Settings → Pages → "Deploy from branch". Then follow steps 3–5 with the `https://<user>.github.io/<repo>/` address.

**Updating later:** run `python3 tools/make-sw.py <new version number>` (e.g. `109`), then upload. That rewrites `files.js` (every file with a content hash) and `sw.js`. The version shows in **Settings → אודות**. On the first start the game downloads everything (flags, pictures, sounds) with a % bar, so it then works fully offline; after an update only the changed files are downloaded.

**Fullscreen:** the installed app is always fullscreen. In a normal browser tab, **Settings → מסך מלא** switches fullscreen on and off. That uses the browser's Fullscreen API.

**Hebrew voice:** the game uses the phone's own text-to-speech. If it stays silent, go to **Settings → System → Languages → Text-to-speech → Google** and install the **Hebrew** voice data.

**Saved progress** (records, moons, pets, passport, settings) stays on the phone, separately for each address you open the game from.

## AI voice pack (optional)
`tools/make-voice.py` makes an MP3 for every sentence the game says, including all country names. You need internet access to Microsoft's speech service for it: run `pip install edge-tts`, then `python3 tools/make-voice.py`, then `python3 tools/make-sw.py`. When the voice pack is there, the game plays it automatically.

## Pets, crew room and hidden surprises
Tom's pets are Gefen, Kirby and Dixie. Their poses are in `assets/pets/`, and `config.js → pets` sets which pose is used for what. During play they visit at random, every 30–90 seconds of active play (`petEncounterEvery`). Tapping a pet the first time gives that pet's secret moon and adds it to the spaceship crew. Getting all three unlocks a golden moon. To enter the spaceship room, tap the spaceship on the home screen.

## Dev mode
Go to **Settings → מצב מפתח**. A small row appears under the top bar during a run, with stars −10 / −1 / +1 / +10 and hearts −1 / +1. For example, set the score to 19 and answer correctly to see the planet journey.

## Personalising (only `config.js`)
Everything a parent might change lives in `config.js`. You don't need to touch the code.

| What | Where in `config.js` |
|---|---|
| Nickname / avatar picture | `player` |
| The two cats: names, fur colours, or your own photos | `cats` |
| Your own voice recordings | `audio: 'assets/audio/xxx.mp3'` on any message or line, and `voice.countryRecordings` for country names |
| Success and failure messages | `messages` |
| Surprise characters, their pictures and how often they appear | `celebrations` |
| Planet milestones, moon names and colours | `milestones`, `secretMoons` |
| Kosovo, Taiwan or Palestine | `extraCountries` |
| Any Hebrew country name | `nameOverrides` |

Put your own images (transparent PNG, WebP, SVG or GIF) in `assets/characters/`. Put your audio files (MP3 or WAV) in `assets/audio/`.

After adding files, run `python3 tools/make-sw.py` so the offline version includes them. Then upload again.

## Project layout
```
config.js           parent settings
index.html          page shell
css/style.css       all styling
js/core/            questions (difficulty and distractors), storage, audio synth, Hebrew voice
js/ui/              map camera + ship, effects, celebrations, space journey, screens
js/art/art.js       all original vector art (ship, planets, moons, characters)
js/game.js          the run: scoring, hearts, milestones, secret moons
js/data/world.js    generated: Hebrew names, regions, neighbours
js/data/geo.js      generated: Natural Earth 50m borders (lon/lat) for the globe and atlas
js/data/meta.js     generated: capitals + official languages in Hebrew (world-countries + Unicode CLDR)
js/data/landmarks.js  landmark discoveries + facts (add more here)
js/data/flag-uv.js  optional per-country flag placement tweaks
flags/              real national flags (flag-icons, MIT)
tests/logic.test.js node tests/logic.test.js
tools/              data build script (needs: npm i world-atlas flag-icons i18n-iso-countries d3-geo topojson-client topojson-simplify) and the offline file-list generator
```

Credits: map data from Natural Earth (public domain) via world-atlas. Flags from flag-icons (MIT). Fonts: Secular One and Varela Round (OFL).
