/* GeoBuba icon set: one drawing per idea, used everywhere instead of emoji.
   Every icon is a 100x100 SVG. Shapes with class "o" get the ink outline from CSS (--ink, --sw),
   so the whole set changes look together. GBI.svg(name) returns the markup. */
(function () {
  const C = {
    ink: "var(--ink, #1d2b4f)", sky: "#5bbcff", sea: "#3d9be9", deep: "#2f6fd0", sun: "#ffcc33", orange: "#ff9f1c",
    coral: "#ff6b6b", mint: "#5fd6a4", grass: "#7bcf6a", lilac: "#b49bff", purple: "#7b4dff", cream: "#fffdf5",
    sand: "#f4c77b", pink: "#f6a6c8", white: "#ffffff", grey: "#aab6cc", grey2: "#c9d2e3", dark: "#2b2f45", brown: "#c98b55"
  };
  const clip = (id, r = 40) => `<defs><clipPath id="${id}"><circle cx="50" cy="50" r="${r}"/></clipPath></defs>`;
  let uid = 0;

  const D = {
    // ---------- glyphs (one colour, sit on round buttons) ----------
    home: () => `<path class="o" d="M14 50 L50 18 L86 50" fill="none" stroke-width="10"/><path class="o g" d="M26 46 V80 a6 6 0 0 0 6 6 H68 a6 6 0 0 0 6-6 V46" /><rect x="42" y="58" width="16" height="28" rx="8" class="cut"/>`,
    speaker: () => `<path class="o g" d="M16 40 h14 l20-17 v54 l-20-17 h-14 z"/><path class="o" d="M62 38 q8 12 0 24" fill="none" stroke-width="8"/><path class="o" d="M72 28 q16 22 0 44" fill="none" stroke-width="8"/>`,
    close: () => `<path class="o" d="M28 28 L72 72 M72 28 L28 72" fill="none" stroke-width="13"/>`,
    again: () => `<path class="o" d="M74 52 A25 25 0 1 1 64 30" fill="none" stroke-width="11"/><path class="o g" d="M56 16 L80 26 L62 44 Z"/>`,
    back: () => `<path class="o" d="M60 22 L32 50 L60 78" fill="none" stroke-width="13"/>`,
    mic: () => `<rect x="38" y="14" width="24" height="44" rx="12" class="o g"/><path class="o" d="M28 46 q0 22 22 22 q22 0 22-22 M50 68 v14 M38 84 h24" fill="none" stroke-width="7"/>`,
    play: () => `<path class="o g" style="stroke-width:6" d="M32 20 L78 50 L32 80z"/>`,
    trash: () => `<path class="o" d="M20 28 h60 M40 28 v-8 h20 v8" fill="none" stroke-width="8"/><path class="o g" style="stroke-width:6" d="M28 36 h44 l-4 46 h-36z"/>`,
    camera: () => `<path class="o g" style="stroke-width:6" d="M14 34 h16 l8-10 h24 l8 10 h16 v44 h-72z"/><circle cx="50" cy="55" r="13" class="cut"/>`,
    search: () => `<circle cx="42" cy="42" r="22" class="o" fill="none" stroke-width="10"/><path class="o" d="M58 58 L82 82" stroke-width="13" fill="none"/>`,
    paste: () => `<path class="o" style="stroke-width:6" d="M24 20 h52 v66 h-52z" fill="none"/><rect x="36" y="12" width="28" height="14" rx="4" class="o g" style="stroke-width:4"/><path class="o" d="M36 46 h28 M36 62 h20" stroke-width="7" fill="none"/>`,
    picture: () => `<rect x="12" y="20" width="76" height="60" rx="8" class="o" fill="none" stroke-width="7"/><circle cx="34" cy="40" r="7" class="g"/><path class="g" d="M16 76 L40 52 L54 64 L66 50 L86 76z"/>`,
    check: () => `<path class="o" d="M24 52 L42 70 L78 32" fill="none" stroke-width="13"/>`,

    // ---------- pictures ----------
    globe: () => { const id = "gc" + (++uid); return `${clip(id)}<circle cx="50" cy="50" r="40" fill="${C.sea}"/>
      <g clip-path="url(#${id})"><path d="M18 30 q12-14 26-8 q6 8-2 16 q-10 2-8 12 q-2 10-12 8 q-10-10-4-28z" fill="${C.grass}"/>
      <path d="M58 44 q14-6 20 8 q-2 16-14 22 q-10-6-8-16z" fill="${C.grass}"/><path d="M54 16 q14-2 20 8 q-8 6-18 2z" fill="${C.grass}"/>
      <path d="M30 80 q14-6 28 2 v14 h-28z" fill="#ffffff"/></g>
      <path d="M26 24 q-10 10-12 22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      <circle cx="50" cy="50" r="40" class="o" fill="none"/>`; },
    dice: () => `<g transform="rotate(-12 50 50)"><rect x="17" y="17" width="66" height="66" rx="16" fill="${C.white}" class="o"/>
      <circle cx="34" cy="34" r="7" fill="${C.ink}"/><circle cx="66" cy="34" r="7" fill="${C.ink}"/><circle cx="50" cy="50" r="7.5" fill="${C.coral}"/>
      <circle cx="34" cy="66" r="7" fill="${C.ink}"/><circle cx="66" cy="66" r="7" fill="${C.ink}"/></g>`,
    star: () => `<path class="o" d="M50 10 l11.5 24 26 3.4 -19 18.2 4.8 25.8 L50 69 l-23.3 12.4 4.8-25.8 -19-18.2 26-3.4z" fill="${C.sun}"/><path d="M42 30 l-4 9" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
    hero: () => `<circle cx="50" cy="50" r="42" fill="${C.purple}" class="o"/><path class="o" d="M50 20 l8.6 18 19.5 2.5 -14.3 13.6 3.6 19.4 L50 64.3 l-17.4 9.2 3.6-19.4 -14.3-13.6 19.5-2.5z" fill="${C.sun}"/>`,
    trophy: () => `<path class="o" d="M30 16 h40 v18 a20 20 0 0 1 -40 0z" fill="${C.sun}"/><path class="o" d="M30 22 h-12 q0 18 14 20 M70 22 h12 q0 18 -14 20" fill="none" stroke-width="6"/>
      <rect x="44" y="54" width="12" height="14" fill="${C.orange}" class="o"/><rect x="30" y="68" width="40" height="16" rx="5" fill="${C.orange}" class="o"/><path d="M38 22 v12" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
    plane: () => `<g transform="rotate(40 50 50)"><path class="o" d="M10 54 L50 38 L90 54 v8 L50 54 L10 62z" fill="${C.sky}"/>
      <path class="o" d="M36 84 L50 77 L64 84 v6 L50 86 L36 90z" fill="${C.sky}"/>
      <path class="o" d="M50 8 q8 0 8 14 v50 q0 12 -8 16 q-8-4 -8-16 v-50 q0-14 8-14z" fill="${C.white}"/><path d="M47 18 q3-3 6 0" stroke="${C.deep}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
    passport: () => `<rect x="20" y="12" width="60" height="76" rx="9" fill="${C.deep}" class="o"/><path d="M30 12 v76" stroke="rgba(0,0,0,.18)" stroke-width="5"/>
      <circle cx="54" cy="44" r="15" fill="none" stroke="${C.sun}" stroke-width="5"/><path d="M39 44 h30 M54 29 q-9 15 0 30 q9-15 0-30" fill="none" stroke="${C.sun}" stroke-width="4"/>
      <rect x="40" y="68" width="28" height="7" rx="3.5" fill="${C.sun}"/>`,
    stamp: () => `<circle cx="50" cy="50" r="40" fill="none" stroke="${C.coral}" stroke-width="7"/><circle cx="50" cy="50" r="30" fill="none" stroke="${C.coral}" stroke-width="3"/><path d="M50 30 l5.8 12 13 1.7 -9.5 9.1 2.4 12.9 L50 59.5 l-11.7 6.2 2.4-12.9 -9.5-9.1 13-1.7z" fill="${C.coral}"/>`,
    question: () => `<circle cx="50" cy="50" r="44" fill="${C.coral}" class="o"/><path d="M36 38 q0-16 15-16 q15 0 15 13 q0 9-10 13 q-6 3-6 10" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="76" r="6.5" fill="#fff"/>`,
    paw: () => `<ellipse cx="50" cy="64" rx="21" ry="18" fill="${C.brown}" class="o"/><ellipse cx="24" cy="42" rx="9" ry="11" fill="${C.brown}" class="o"/><ellipse cx="40" cy="26" rx="9" ry="11" fill="${C.brown}" class="o"/><ellipse cx="60" cy="26" rx="9" ry="11" fill="${C.brown}" class="o"/><ellipse cx="76" cy="42" rx="9" ry="11" fill="${C.brown}" class="o"/>`,
    flag: () => `<path class="o" d="M24 90 V12" fill="none" stroke-width="7"/><path class="o" d="M26 16 q14-6 28 0 t28 0 v40 q-14 6-28 0 t-28 0z" fill="${C.white}"/><path d="M26 29.3 q14-6 28 0 t28 0 v13.4 q-14 6-28 0 t-28 0z" fill="#00966e"/><path d="M26 42.6 q14-6 28 0 t28 0 v13.4 q-14 6-28 0 t-28 0z" fill="#d62612"/><path class="o" d="M26 16 q14-6 28 0 t28 0 v40 q-14 6-28 0 t-28 0z" fill="none"/>`,
    photos: () => `<g transform="rotate(-10 34 52)"><rect x="8" y="24" width="46" height="54" rx="5" fill="${C.white}" class="o"/><rect x="14" y="30" width="34" height="32" rx="3" fill="${C.sky}"/></g>
      <g transform="rotate(9 66 50)"><rect x="44" y="20" width="46" height="54" rx="5" fill="${C.white}" class="o"/><rect x="50" y="26" width="34" height="32" rx="3" fill="${C.mint}"/></g>`,

    // animals (round, friendly heads)
    panda: () => `<circle cx="24" cy="26" r="13" fill="${C.dark}" class="o"/><circle cx="76" cy="26" r="13" fill="${C.dark}" class="o"/><circle cx="50" cy="54" r="34" fill="${C.white}" class="o"/>
      <ellipse cx="36" cy="50" rx="9" ry="12.5" transform="rotate(30 36 50)" fill="${C.dark}"/><ellipse cx="64" cy="50" rx="9" ry="12.5" transform="rotate(-30 64 50)" fill="${C.dark}"/>
      <circle cx="37.5" cy="48" r="3.2" fill="#fff"/><circle cx="62.5" cy="48" r="3.2" fill="#fff"/><ellipse cx="50" cy="64" rx="6" ry="4.4" fill="${C.dark}"/><path d="M44 71 q6 5 12 0" stroke="${C.dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    lion: () => { let m = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; m += `<circle cx="${(50 + 30 * Math.cos(a)).toFixed(1)}" cy="${(52 + 30 * Math.sin(a)).toFixed(1)}" r="13" fill="${C.orange}"/>`; }
      return `<g>${m}</g><circle cx="50" cy="52" r="40" fill="none" class="o" stroke-dasharray="0" opacity="0"/><circle cx="50" cy="52" r="25" fill="${C.sand}" class="o"/>
      <circle cx="31" cy="32" r="7" fill="${C.sand}" class="o"/><circle cx="69" cy="32" r="7" fill="${C.sand}" class="o"/><circle cx="50" cy="52" r="25" fill="${C.sand}"/>
      <circle cx="41" cy="48" r="3.6" fill="${C.dark}"/><circle cx="59" cy="48" r="3.6" fill="${C.dark}"/><path d="M44 58 h12 l-6 6z" fill="#8a4b2a" stroke="#8a4b2a" stroke-width="2" stroke-linejoin="round"/><path d="M43 68 q7 5 14 0" stroke="#8a4b2a" stroke-width="3.5" fill="none" stroke-linecap="round"/>`; },
    penguin: () => `<ellipse cx="50" cy="54" rx="28" ry="36" fill="${C.dark}" class="o"/><ellipse cx="50" cy="62" rx="18" ry="26" fill="${C.white}"/><circle cx="50" cy="36" r="17" fill="${C.white}"/>
      <circle cx="43" cy="34" r="3.4" fill="${C.dark}"/><circle cx="57" cy="34" r="3.4" fill="${C.dark}"/><path d="M44 42 h12 l-6 8z" fill="${C.orange}" stroke="${C.orange}" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="40" cy="90" rx="9" ry="4.5" fill="${C.orange}" class="o"/><ellipse cx="60" cy="90" rx="9" ry="4.5" fill="${C.orange}" class="o"/>`,
    elephant: () => `<ellipse cx="22" cy="46" rx="17" ry="22" fill="${C.grey2}" class="o"/><ellipse cx="78" cy="46" rx="17" ry="22" fill="${C.grey2}" class="o"/>
      <path class="o" d="M50 20 a26 26 0 0 1 26 26 q0 14-12 20 q-6 3-7 10 q-1 12 6 12 q4 0 4-4 h7 q0 12-11 12 q-14 0-15-18 q-12-2-17-12 q-6-8-6-20 a26 26 0 0 1 25-26z" fill="${C.grey}"/>
      <circle cx="40" cy="44" r="3.6" fill="${C.dark}"/><circle cx="60" cy="44" r="3.6" fill="${C.dark}"/>`,

    // ---------- globe layers (Учим) ----------
    lay_countries: () => { const id = "lc" + (++uid); return `${clip(id)}<g clip-path="url(#${id})"><rect width="100" height="100" fill="${C.sea}"/>
      <path d="M14 18 h34 v30 h-34z" fill="${C.grass}"/><path d="M48 14 h40 v26 h-40z" fill="${C.sand}"/><path d="M48 40 h40 v28 h-40z" fill="${C.lilac}"/>
      <path d="M10 48 h38 v40 h-38z" fill="${C.pink}"/><path d="M48 68 h40 v24 h-40z" fill="${C.sun}"/>
      <path d="M10 48 h38 M48 14 v80 M48 40 h40 M48 68 h40" stroke="#fff" stroke-width="5"/></g><circle cx="50" cy="50" r="40" class="o" fill="none"/>`; },
    lay_relief: () => { const id = "lr" + (++uid); return `${clip(id)}<g clip-path="url(#${id})"><rect width="100" height="100" fill="#2a6fb8"/>
      <path d="M0 66 L22 36 L34 50 L52 22 L72 52 L84 40 L100 60 V100 H0Z" fill="#5f9442"/><path d="M45 32 L52 22 L59 32 L55.5 30 L52 34 L48.5 30Z" fill="#fff"/>
      <path d="M17 43 L22 36 L27 42 L22 41Z" fill="#fff"/><path d="M0 80 Q30 68 56 82 T100 78 V100 H0Z" fill="#d8b071"/></g><circle cx="50" cy="50" r="40" class="o" fill="none"/>`; },
    lay_continents: () => { const id = "lk" + (++uid); return `${clip(id)}<g clip-path="url(#${id})"><rect width="100" height="100" fill="${C.sea}"/>
      <path d="M14 22 Q34 10 44 26 Q40 44 28 48 Q14 40 14 22Z" fill="#ec7fd0"/><path d="M30 54 Q42 54 40 70 Q34 86 30 88 Q24 70 30 54Z" fill="#45cdb8"/>
      <path d="M54 16 Q84 10 92 30 Q80 42 62 38 Q50 30 54 16Z" fill="${C.coral}"/><path d="M56 46 Q74 44 74 62 Q66 82 60 80 Q52 62 56 46Z" fill="${C.grass}"/>
      <path d="M74 68 Q86 66 86 76 Q80 84 72 78Z" fill="${C.orange}"/></g><circle cx="50" cy="50" r="40" class="o" fill="none"/>`; },
    lay_oceans: () => { const id = "lo" + (++uid); return `${clip(id)}<g clip-path="url(#${id})"><rect width="100" height="100" fill="${C.deep}"/>
      <path d="M0 40 q12-8 25 0 t25 0 t25 0 t25 0 V100 H0z" fill="${C.sea}"/><path d="M0 62 q12-8 25 0 t25 0 t25 0 t25 0 V100 H0z" fill="${C.sky}"/>
      <path d="M50 74 q-1-14 -3-20 q-10 0-20-12 q14 0 22 6 q8-6 22-6 q-10 12-20 12 q-2 6-3 20z" fill="${C.dark}"/></g><circle cx="50" cy="50" r="40" class="o" fill="none"/>`; }
  };


  // ---------- game tiles: one scene each that shows what you do in the game ----------
  const sub = (name, x, y, size) => { const k = size / 100; return `<g transform="translate(${x} ${y}) scale(${k}) translate(-50 -50)" style="--sw:${(2.6 / k).toFixed(1)}">${D[name]()}</g>`; };
  const globeAt = (cx, cy, r, extra = "") => { const id = "sg" + (++uid); return `<defs><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.sea}"/><g clip-path="url(#${id})" transform="translate(${cx - 50 * r / 40} ${cy - 50 * r / 40}) scale(${r / 40})">
    <path d="M18 30 q12-14 26-8 q6 8-2 16 q-10 2-8 12 q-2 10-12 8 q-10-10-4-28z" fill="${C.grass}"/><path d="M58 44 q14-6 20 8 q-2 16-14 22 q-10-6-8-16z" fill="${C.grass}"/>
    <path d="M54 16 q14-2 20 8 q-8 6-18 2z" fill="${C.grass}"/>${extra}</g><circle cx="${cx}" cy="${cy}" r="${r}" class="o" fill="none" style="stroke-width:4"/>`; };
  const pin = (x, y, color = C.coral, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="o" style="stroke-width:3.5" d="M0 0 C-4 -8 -11 -12 -11 -20 a11 11 0 0 1 22 0 C11 -12 4 -8 0 0z" fill="${color}"/><circle cy="-20" r="4.2" fill="#fff"/></g>`;
  const starPin = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="o" style="stroke-width:3.5" d="M0 0 L-5 -12 H5Z" fill="${C.purple}"/><circle cy="-20" r="11" fill="${C.purple}" class="o" style="stroke-width:3.5"/><path d="M0 -27.5 l2.2 4.8 5.2.6 -3.8 3.6 1 5.1 L0 -16 l-4.6 2.5 1-5.1 -3.8-3.6 5.2-.6z" fill="${C.sun}"/></g>`;
  const tick = (x, y, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.mint}" class="o" style="stroke-width:3"/><path d="M${x - r * .45} ${y} l${r * .32} ${r * .34} l${r * .6} -${r * .68}" fill="none" stroke="#fff" stroke-width="${r * .38}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bubble = (x, y) => `<g transform="translate(${x} ${y})"><path class="o" style="stroke-width:3.5" d="M-22 -14 h44 a7 7 0 0 1 7 7 v14 a7 7 0 0 1 -7 7 h-16 l-8 8 l-2 -8 h-18 a7 7 0 0 1 -7 -7 v-14 a7 7 0 0 1 7 -7z" fill="${C.cream}"/>
    <path d="M-13 -4 h5 l7 -6 v20 l-7 -6 h-5z" fill="${C.ink}"/><path d="M5 -3 q3 5 0 10 M10 -7 q6 9 0 18" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/></g>`;
  const card = (x, y, w, h, inner, on) => `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="#fff" class="o" style="stroke-width:${on ? 4 : 3}${on ? ";stroke:" + C.mint : ""}"/>${inner}</g>`;
  const flagBG = (w, h) => `<rect x="${-w / 2 + 3}" y="${-h / 2 + 3}" width="${w - 6}" height="${(h - 6) / 3}" fill="#fff"/><rect x="${-w / 2 + 3}" y="${-h / 2 + 3 + (h - 6) / 3}" width="${w - 6}" height="${(h - 6) / 3}" fill="#00966e"/><rect x="${-w / 2 + 3}" y="${-h / 2 + 3 + 2 * (h - 6) / 3}" width="${w - 6}" height="${(h - 6) / 3}" fill="#d62612"/>`;
  const flagJP = () => `<circle r="5" fill="#d62612"/>`;
  const flagFR = (w, h) => `<rect x="${-w / 2 + 3}" y="${-h / 2 + 3}" width="${(w - 6) / 3}" height="${h - 6}" fill="#0055a4"/><rect x="${-w / 2 + 3 + 2 * (w - 6) / 3}" y="${-h / 2 + 3}" width="${(w - 6) / 3}" height="${h - 6}" fill="#ef4135"/>`;
  const hand = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path class="o" style="stroke-width:3.5" fill="#ffd8b5" d="M-5 -30 a5 5 0 0 1 10 0 v16 h2 a4.5 4.5 0 0 1 9 1 a4.5 4.5 0 0 1 8 2 v14 q0 14 -14 14 h-6 q-10 0 -14 -9 l-8 -13 a4.5 4.5 0 0 1 7 -5 l6 6z"/></g>`;
  Object.assign(D, {
    tile_country: () => globeAt(46, 50, 38, `<path d="M44 27 l11 -5 10 6 -2 11 -11 4 -9 -6z" fill="${C.sun}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`)
      + `<circle cx="55" cy="33" r="11" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/><circle cx="55" cy="33" r="18" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>` + hand(70, 70, -25),
    tile_continent: () => D.lay_continents().replace("<circle cx=\"50\" cy=\"50\" r=\"40\" class=\"o\" fill=\"none\"/>", "")
      + `<path d="M54 16 Q84 10 92 30 Q80 42 62 38 Q50 30 54 16Z" fill="${C.sun}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="40" class="o" fill="none"/>`
      + `<circle cx="70" cy="28" r="9" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/><circle cx="70" cy="28" r="15" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>` + hand(84, 61, -25),
    tile_ocean: () => D.lay_oceans().replace(/<path d="M50 74[^>]*>/, "")
      + `<circle cx="42" cy="50" r="9" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/><circle cx="42" cy="50" r="15" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>` + hand(56, 83, -25),
    tile_animal: () => globeAt(62, 62, 32) + `<path d="M38 20 Q60 6 70 30" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-dasharray="5 5" stroke-linecap="round"/><path d="M63 27 l7 4 3-8" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`
      + pin(70, 64, C.coral, 1.05) + `<circle cx="22" cy="28" r="18" fill="${C.cream}" class="o" style="stroke-width:3.5"/>` + sub("panda", 22, 29, 30),
    tile_hero: () => globeAt(50, 56, 38) + starPin(36, 52, 1) + starPin(64, 40, 1) + starPin(58, 78, .85),
    tile_flags: () => bubble(50, 20) + card(17, 68, 28, 21, flagFR(28, 21)) + card(50, 68, 28, 21, flagBG(28, 21), true) + card(83, 68, 28, 21, flagJP()) + tick(61, 58),
    tile_which: () => `<path class="o" style="stroke-width:4" d="M30 44 V6" fill="none"/>` + `<g transform="translate(50 18)"><rect x="-19" y="-12" width="38" height="24" rx="2" fill="#fff" class="o" style="stroke-width:3.5"/>${flagBG(38, 24)}</g>`
      + [["lion", 17], ["panda", 50], ["penguin", 83]].map(([n, x]) => `<circle cx="${x}" cy="70" r="15" fill="${C.cream}" class="o" style="stroke-width:3.5${n === "panda" ? ";stroke:" + C.mint : ""}"/>` + sub(n, x, 70.5, 25)).join("") + tick(61, 58),
    tile_twins: () => bubble(50, 20) + `<g transform="rotate(-5 28 66)">${card(28, 66, 38, 40, `<rect x="-15" y="-16" width="30" height="27" fill="${C.sky}"/>` + sub("elephant", 0, -2, 26))}</g>`
      + `<g transform="rotate(5 72 66)">${card(72, 66, 38, 40, `<rect x="-15" y="-16" width="30" height="27" fill="${C.sand}"/>` + `<g style="--ink:#1d2b4f">${sub("elephant", 0, -2, 26).replace(/#aab6cc/g, "#b08a68").replace(/#c9d2e3/g, "#c9a27f")}</g>`, true)}</g>` + tick(86, 48),
    tile_trip: () => globeAt(50, 72, 27) + pin(31, 70, C.coral, .85) + pin(69, 64, C.mint, .85)
      + `<path d="M31 50 Q50 4 69 46" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-dasharray="5 6" stroke-linecap="round"/>`
      + `<g transform="translate(50 22) rotate(50) translate(-50 -50) scale(1)"><g transform="translate(50 50) scale(.36) translate(-50 -50)" style="--sw:8">${D.plane()}</g></g>`,
    tile_passport: () => `<path class="o" style="stroke-width:4" fill="${C.deep}" d="M6 24 h88 v58 h-88z"/><path class="o" style="stroke-width:3.5" fill="${C.cream}" d="M10 20 q20-4 40 2 v58 q-20-6 -40 -2z"/><path class="o" style="stroke-width:3.5" fill="${C.cream}" d="M90 20 q-20-4 -40 2 v58 q20-6 40 -2z"/>`
      + [[29, 38, C.coral, -12, flagBG(20, 16)], [71, 36, C.deep, 8, flagFR(20, 16)], [32, 62, C.mint, 6, flagJP()], [70, 60, C.coral, -6, ""]].map(([x, y, c, r, f], i) =>
        i === 3 ? `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="3 3" opacity=".6"/>`
        : `<g transform="translate(${x} ${y}) rotate(${r}) scale(.85)"><circle r="13" fill="none" stroke="${c}" stroke-width="3"/><circle r="10" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="-7" y="-5" width="14" height="10" fill="#fff"/>${f}</g>`).join("")
  });
  function svg(name, cls) {
    const f = D[name]; if (!f) return "";
    return `<svg class="gbi gbi-${name}${cls ? " " + cls : ""}" viewBox="0 0 100 100" aria-hidden="true"><g class="gbi-art">${f()}</g></svg>`;
  }
  function fill(root) { for (const b of (root || document).querySelectorAll("[data-icon]")) if (!b.firstElementChild) b.innerHTML = svg(b.dataset.icon); }
  fill();
  window.GBI = { svg, fill, names: Object.keys(D) };
})();
