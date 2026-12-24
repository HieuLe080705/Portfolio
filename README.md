# Le Minh Hieu: portfolio

## Look at it
```
npm install
npm run dev
```
Then open the address it prints. `npm run build` writes the finished site to `dist/`. Upload that whole folder to any static host.

The opening film plays once per visit. Add `?fast` to the address to go straight to the page.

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
| CV | replace `public/CV-Le-Minh-Hieu.pdf` |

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
Prices come from simulated traders matching orders, not from a data feed. Entry rules follow the VN30 project: MA50 against MA200, a 20-bar breakout, and volume and volatility filters. The exit (10-bar channel) and the filter limits were chosen for this demo. Test it with `node tools/test_market.mjs`. Add `?seed=8` to the address to replay one market.

## The quantum section
An exact simulation of a quantum walk on seven qubits (64 positions and one coin), run in the browser. Market momentum tilts the coin, a measurement picks one of the 64 moves, and the simulated quantum trader holds one contract that way until the next measurement. It is a concept made for this site. It does not claim a trading edge. Test it with `node tools/test_quantum.mjs`.

## Rebuild the data
Stores, charts and project images. This overwrites `src/data` and the project images:

`python tools/prepare_data.py "source files/index 4.html" "source files/kepler.gl.html"`

Map terrain, night lights, roads and water, from a folder of downloaded source files (listed at the top of the script):

`python tools/prepare_geo.py RAW_FOLDER`

Map sources: NASA Blue Marble and Black Marble, AWS Terrain Tiles, geoBoundaries (country outline, CC BY 4.0), © OpenStreetMap contributors. Hoàng Sa and Trường Sa are added in `src/geo.js`, because the outline file leaves them out.
