# ГеоБуба

A spinnable world globe for a 5-year-old learning geography in Bulgarian. Tap a country to see its flag and hear its name, written in large Bulgarian Cyrillic capitals.

- Plain HTML/JS, no build step. Open `index.html` through any static server.
- Globe: d3-geo orthographic projection on a canvas, Natural Earth 1:50m via world-atlas.
- Country names: `data/countries.js` (edit freely).
- Earth picture on the globe (`img/earth-4k.jpg`, drawn with WebGL in `relief.js`): NASA Blue Marble with topography and bathymetry (NASA Earth Observatory / Visible Earth, Reto Stöckli). Add `?flat` to the address to see the old flat look.
- Layers (buttons on the learning screen): countries, the real Earth with faint borders, continents (8 incl. Australia and Oceania separately, `data/continents.js`; Russia and Turkey are split between Europe and Asia there).
- Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT).
- Works offline once installed to the iPad home screen (service worker in `sw.js`; bump `VERSION` when files change).
- `tools/` holds the scripts that generated `data/world.json` and the country list.
- Round thumbnails (`thumb.js`) show only a square crop `[x, y, w, h]` (fractions of the photo) centred on the animal's or character's head; the full photo opens when tapped. Animal crops live in `tools/photos.json` (`crop`) and go into `data/animals.js` via `tools/build_animals.py`; redo an animal's crop when you change its photo. Character photos keep their crop on the iPad (`crop:character:<id>`), set in parent mode when a photo is added.

Fonts: Roobert by Displaay (licensed separately, not covered by this repo), Sofia Sans by Lettersoup (SIL OFL) as fallback.
