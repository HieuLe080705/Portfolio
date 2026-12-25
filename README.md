# Le Minh Hieu: portfolio

## Look at it
```
npm install
npm run dev
```
Then open the address it prints. `npm run build` writes the finished site to `dist/`. Upload that whole folder to any static host.

The opening film plays on every load. Browsers block sound until the visitor has touched the page, so on a first visit the film may start silent and the first tap, click or key turns the music on.

Address options: `?fast` goes straight to the page, `?lang=vi` (`en`, `vi`, `ko`, `zh`, `ja`) and `?theme=light` pick a language and a theme.

## Change things
| What | Where |
|---|---|
| Scene text, contact links, tear sheet | `index.html` |
| Project cards and "How I work" | `src/content.js` |
| Full project write-ups | `src/data/projects.json` |
| Colours, type, layout | `src/style.css` |
| 3D scenes and cameras | `src/world.js` |
| Vietnam map, Hanoi streets | `src/geo.js` |
| Satellite and quantum computer models | `src/models.js` |
| Quantum simulation | `src/quantum.js` |
| Simulated market and the bot's rules | `src/market.js` |
| Market panel | `src/floor.js` |
| The strategy section | `src/replay.js` (drawing), `src/strategy.js` (rules) |
| The experience section | `#people` in `index.html` (the dots are built in `src/main.js`) |
| Contact form | `src/form.js` |
| Logo and tab icon | `public/logo.svg`, and the same mark in the header of `index.html` |
| Hero portrait (cut out, transparent) | `public/img/hieu.webp` |
| New profile photo | `python tools/portrait.py PHOTO` (cuts it out and rewrites every copy) |
| "What I do" and the three desks | `#desks` in `index.html`, `DESKS` in `src/content.js` |
| Supersports section | `#pitch` in `index.html` |
| Slides and team photo | `python tools/deck.py DECK.pdf TEAMPHOTO` (removes student ID numbers; check the pages it writes) |
| Colours of the 3D scenes in each theme | `GROUNDS` and `TONES` in `src/world.js` |
| CV | replace `public/CV-Le-Minh-Hieu.pdf` |

## Languages
English lives in `index.html` and `src/content.js`. The other languages are in `src/i18n/*.js`; elements are linked by `data-t="key"`. Project write-ups are translated in `tools/i18n/*.txt`.

After changing Korean, Chinese or Japanese text, or any project translation, run `python tools/build_i18n.py FONT_FOLDER`. It rebuilds `src/data/projects.*.json` and cuts the Noto Sans fonts (open licence, from Google Fonts) down to the characters in use. A character that is missing from the cut font falls back to a system font.

## Contact form
The form checks its fields but is **not connected**. It says so and offers a prepared email instead. To connect it, set `SEND` at the top of `src/form.js`.

## Opening film and project videos
Everything is drawn by code. Rendering needs `ffmpeg`, and Python with `numpy` and `scipy`.

| What | Where |
|---|---|
| Opening film: shots, words, cut times | `film/Intro.jsx` |
| Its music and sound effects | `film/score.py` |
| The seven project videos | `film/draw.js` |

Preview with `npm run film:studio`. Render everything with `npm run film` (about 5 minutes). To render one part: `FRESH=1 bash film/render.sh loops`. Parts are `score`, `intro`, `tall`, `mux` and `loops`. Working files go to `out/`, which is not part of the site.

The cut times are written in both `film/Intro.jsx` and `film/score.py`. Change them together.

## The simulated market
Prices come from simulated traders matching orders, not from a data feed. The bot follows `strategy.py` in [quantvn-vn-markets](https://github.com/HieuLe080705/quantvn-vn-markets): EMA50 against EMA200, a 20-bar breakout, volume above its 20-bar mean, ATR below 3% of price, and an exit on the 10-bar channel or EMA50. Test it with `node tools/test_market.mjs`. Add `?seed=8` to the address to replay one market.

## Deploy on Cloudflare
Cloudflare Workers Builds is connected to this repository: every push to `main` builds and publishes the site.

- Build command `npm run build`, deploy command `npx wrangler deploy`. `dist/` is not in the repository, so the build command must be set.
- `wrangler.jsonc` names the Worker (`portfolio`) and serves `dist/`. `.node-version` sets Node, `package-lock.json` sets every package.
- `worker.js` answers for the `.mp4` files only: it sends them in parts, which Safari needs to play video.
- `public/_headers` sets the browser cache. Images, fonts and videos are kept for one day, so rename a file if a new version must show at once.
- To try it as Cloudflare runs it: `npm run build`, then `npx wrangler dev`. To publish by hand: `npm run deploy`.

## The strategy section
The flat chart turns into a tunnel as you scroll: the 20-bar channel becomes its floor and ceiling, and the ring at the newest bar has one arc per rule. With reduced motion the last frame is shown and nothing moves.

`src/strategy.js` is a port of `gen_position()` from the same file, run on a seeded price series, because VN30 data needs a private API key. The transaction fee (0.027 points) comes from the repository's backtest; its overnight fee is left out, as the series has no dates. The simulated market trends by design, so its result says nothing about real returns.

## The quantum section
An exact simulation of a quantum walk on seven qubits (64 positions and one coin), run in the browser. Market momentum tilts the coin, a measurement picks one of the 64 moves, and the simulated quantum trader holds one contract that way until the next measurement. It is a concept made for this site. It does not claim a trading edge. Test it with `node tools/test_quantum.mjs`.

## Rebuild the data
Stores, charts and project images. This overwrites `src/data` and the project images:

`python tools/prepare_data.py "source files/index 4.html" "source files/kepler.gl.html"`

It also writes the old profile photo back, so run `tools/portrait.py` again afterwards. The Wall Street photo (`public/img/wallstreet.webp`) is a CC0 picture from Wikimedia Commons.

Map terrain, night lights, roads and water, from a folder of downloaded source files (listed at the top of the script):

`python tools/prepare_geo.py RAW_FOLDER`

Map sources: NASA Blue Marble and Black Marble, AWS Terrain Tiles, geoBoundaries (country outline, CC BY 4.0), © OpenStreetMap contributors. Hoàng Sa and Trường Sa are added in `src/geo.js`, because the outline file leaves them out.
