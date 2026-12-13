/* GeoBuba: main menu, games and the passport.
   Everything a child needs is a picture or a voice; the words are there for practice. */
(() => {
  "use strict";

  const G = window.GeoBubaGlobe;
  const V = window.GeoBubaVoice;
  const NAMES = window.COUNTRY_NAMES;
  const REGIONS = window.REGIONS || {};
  const ANIMALS = window.ANIMALS || {};
  const COUNTRY_ANIMALS = window.COUNTRY_ANIMALS || {};
  const CHARACTERS = window.CHARACTERS || {};
  const LOOKALIKES = window.LOOKALIKES || [];
  const ROUNDS = 5;
  const GOLD = "#ffd24a", WRONG = "#ff7a7a", VISITED = "#ffe9a8";
  const up = s => s.toLocaleUpperCase("bg");
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const STAR = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" cx=".5" cy=".4"><stop offset="0" stop-color="#fff3a8"/><stop offset="1" stop-color="#ffb21f"/></radialGradient></defs><rect width="100" height="100" fill="#7b4dff"/><path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="url(#g)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>');
  const flagOf = code => `flags/${REGIONS[code] && REGIONS[code].at ? REGIONS[code].parent : code}.svg`;

  // ---------- sound ----------
  // Voices: one reused <audio>, unlocked by the first touch, so the games can talk
  // after a pause too (iPad only lets a page start sound right after a touch).
  const voiceEl = new Audio();
  voiceEl.preload = "auto";
  const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
  let unlocked = false, actx = null, parentOpen = false;
  document.addEventListener("pointerdown", () => {
    if (parentOpen) return; // the microphone owns the audio while recording
    if (!actx) try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    if (actx && actx.state === "suspended") actx.resume().catch(() => {});
    if (unlocked) return;
    unlocked = true;
    voiceEl.src = SILENT; voiceEl.play().catch(() => { unlocked = false; });
  }, true);

  let sayToken = 0;
  // Play recordings one after another: say(["phrase","where"], ["country","IT"]).
  // Missing recordings are skipped. Resolves when done (or when interrupted).
  async function say(...items) {
    const token = ++sayToken;
    voiceEl.pause();
    for (const [kind, id] of items) {
      if (token !== sayToken) return;
      const url = await V.get(kind, id);
      if (!url || token !== sayToken) continue;
      await new Promise(res => {
        voiceEl.onended = voiceEl.onerror = res;
        voiceEl.src = url;
        voiceEl.play().catch(res);
      });
    }
  }
  function hush() { sayToken++; voiceEl.pause(); }
  // Parent recording mode: let go of all game audio so iPad gives the mic a clean
  // session (the hold that opens parent mode is itself a touch that woke it up).
  window.addEventListener("geobuba:parent-open", () => {
    parentOpen = true; hush();
    voiceEl.removeAttribute("src"); voiceEl.load(); unlocked = false;
    if (actx) { actx.close().catch(() => {}); actx = null; }
  });
  window.addEventListener("geobuba:parent-close", () => { parentOpen = false; });
  const has = async (kind, id) => !!(await V.get(kind, id));

  function tone(freq, start, dur, type = "sine", vol = 0.18) {
    if (!actx) return;
    const t = actx.currentTime + start, o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const sfx = {
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, "triangle")); },
    bad() { tone(330, 0, 0.18, "sine", 0.14); tone(262, 0.16, 0.3, "sine", 0.14); },
    stamp() { tone(110, 0, 0.18, "square", 0.08); tone(70, 0.01, 0.25, "sine", 0.3); },
    win() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, "triangle")); },
    pop() { tone(880, 0, 0.12, "sine", 0.1); },
    whoosh() {
      if (!actx) return;
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(420, t + 1.2);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.04, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.4);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 1.5);
    }
  };
  const praise = () => say(["phrase", pick(["bravo", "super", "right"])]);

  // ---------- DOM ----------
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const ui = el("div", "gb-ui");
  ui.innerHTML = `
    <section id="gb-home" class="gb-screen">
      <div class="gb-title" lang="bg">ГЕОБУБА</div>
      <div class="gb-big">
        <button class="gb-bigbtn learn" data-go="learn"><span class="em">🌍</span><span class="lb" lang="bg">УЧИМ</span></button>
        <button class="gb-bigbtn play" data-go="games"><span class="em">🎲</span><span class="lb" lang="bg">ИГРАЕМ</span></button>
      </div>
    </section>
    <section id="gb-games" class="gb-screen hidden">
      <div class="gb-tiles"></div>
    </section>
    <section id="gb-quiz" class="gb-screen hidden">
      <div class="gb-choices"></div>
    </section>
    <section id="gb-passport" class="gb-screen hidden">
      <div class="gb-pp-head"><img src="icon-192.png" alt=""><div class="gb-pp-title" lang="bg">ПАСПОРТ</div><div class="gb-pp-count"></div></div>
      <div class="gb-stamps"></div>
    </section>
    <section id="gb-win" class="gb-screen hidden">
      <div class="gb-trophy">🏆</div>
      <div class="gb-winstars"></div>
      <div class="gb-big">
        <button class="gb-round again" aria-label="Още веднъж">↻</button>
        <button class="gb-round tohome" aria-label="Игри">🎲</button>
      </div>
    </section>
    <div id="gb-prompt" class="gb-prompt hidden">
      <img class="pic" alt="">
      <span class="thumb pic-round" hidden><img alt="" referrerpolicy="no-referrer"></span>
      <div class="nm" lang="bg"></div>
      <button class="say" aria-label="Чуй">🔊</button>
    </div>
    <div id="gb-stars" class="gb-stars hidden"></div>
    <button id="gb-fly" class="gb-fly hidden" aria-label="Лети">✈️</button>
    <button id="gb-homebtn" class="gb-homebtn hidden" aria-label="Начало">🏠</button>
    <div id="gb-toast" class="gb-toast"></div>
    <div id="gb-fx" class="gb-fx"></div>`;
  document.body.appendChild(ui);
  const $ = s => ui.querySelector(s);
  const screens = ["#gb-home", "#gb-games", "#gb-quiz", "#gb-passport", "#gb-win"];
  function showScreen(sel) { for (const s of screens) $(s).classList.toggle("hidden", s !== sel); }

  // ---------- game tiles ----------
  const GAMES = [
    { id: "country",  phrase: "g_country",  label: "Къде е...?",      art: `<span class="em">🌍</span><span class="badge">?</span>`, start: () => startFind("country") },
    { id: "animal",   phrase: "g_animal",   label: "Къде живее...?",  art: `<span class="em">🐼</span><span class="badge">?</span>`, start: () => startFind("animal") },
    { id: "hero",     phrase: "g_hero",     label: "Героите",      art: `<img class="star" src="${STAR}" alt="">`, start: startHeroes },
    { id: "continent", phrase: "g_continent", label: "Континенти", art: `<span class="em">🗺️</span><span class="badge">?</span>`, start: () => startPlace("continent") },
    { id: "ocean",    phrase: "g_ocean",    label: "Океани",       art: `<span class="em">🌊</span><span class="badge">?</span>`, start: () => startPlace("ocean") },
    { id: "flags",    phrase: "g_flags",    label: "Знамена",      art: `<span class="flags"><img src="flags/BG.svg" alt=""><img src="flags/JP.svg" alt=""><img src="flags/BR.svg" alt=""></span>`, start: startFlags },
    { id: "which",    phrase: "g_which",    label: "Кое животно живее в тази държава?", art: `<span class="em">🦘</span><span class="em sm">🐧</span><span class="em sm">🦁</span>`, start: startWhich },
    { id: "twins",    phrase: "g_twins",    label: "Коя снимка е на това животно?",   art: `<span class="em">🐘</span><span class="em sm">🦍</span><span class="em sm">🐪</span>`, start: startTwins },
    { id: "trip",     phrase: "g_trip",     label: "Пътешествие",  art: `<span class="em">✈️</span>`, start: startTrip },
    { id: "passport", phrase: "g_passport", label: "Паспорт",      art: `<span class="em">📘</span><span class="badge stamp">★</span>`, start: openPassport }
  ];
  const tiles = $(".gb-tiles");
  for (const g of GAMES) {
    const b = el("button", "gb-tile t-" + g.id, `<span class="art">${g.art}</span><span class="lb" lang="bg">${up(g.label)}</span>`);
    b.addEventListener("click", () => { sfx.pop(); say(["phrase", g.phrase]); g.start(); });
    tiles.appendChild(b);
  }

  // ---------- navigation ----------
  let mode = "home", gameToken = 0, again = null;
  function stopGame() {
    gameToken++; hush();
    G.reset(); G.autoSpin(false);
    $("#gb-prompt").classList.add("hidden");
    $("#gb-stars").classList.add("hidden");
    $("#gb-fly").classList.add("hidden");
    flight = null;
  }
  function goHome() {
    stopGame(); mode = "home";
    showScreen("#gb-home"); $("#gb-homebtn").classList.add("hidden");
    G.autoSpin(true);
  }
  function goGames() {
    stopGame(); mode = "games";
    showScreen("#gb-games"); $("#gb-homebtn").classList.remove("hidden");
    G.autoSpin(true);
  }
  function goLearn() {
    stopGame(); mode = "learn"; G.resize(); G.showLayerButtons(true);
    showScreen(null); $("#gb-homebtn").classList.remove("hidden");
  }
  $("#gb-home").addEventListener("click", e => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    sfx.pop();
    if (b.dataset.go === "learn") { say(["phrase", "learn"]); goLearn(); }
    else { say(["phrase", "games"]); goGames(); }
  });
  // Home button: from a game back to the games, from there (or learning) back home.
  $("#gb-homebtn").addEventListener("click", () => { sfx.pop(); (mode === "games" || mode === "learn") ? goHome() : goGames(); });
  $("#gb-win .again").addEventListener("click", () => { sfx.pop(); if (again) again(); });
  $("#gb-win .tohome").addEventListener("click", () => { sfx.pop(); goGames(); });

  // ---------- passport ----------
  const PKEY = "geobuba:passport";
  let passport = {};
  try { passport = JSON.parse(localStorage.getItem(PKEY) || "{}") || {}; } catch (e) {}
  function stamp(code) {
    if (!NAMES[code] || passport[code]) return false;
    passport[code] = Date.now();
    try { localStorage.setItem(PKEY, JSON.stringify(passport)); } catch (e) {}
    const t = $("#gb-toast");
    t.innerHTML = `<span class="ring"><img src="${flagOf(code)}" alt=""></span>`;
    t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
    setTimeout(() => sfx.stamp(), 350);
    return true;
  }
  window.addEventListener("geobuba:reset-progress", () => {
    passport = {};
    try { localStorage.removeItem(PKEY); } catch (e) {}
  });
  G.onOpen(code => { if (mode === "learn" || mode === "trip") stamp(code); });

  function openPassport() {
    stopGame(); mode = "passport";
    showScreen("#gb-passport"); $("#gb-homebtn").classList.remove("hidden");
    const codes = Object.keys(passport).filter(c => NAMES[c]).sort((a, b) => passport[b] - passport[a]);
    $(".gb-pp-count").textContent = codes.length;
    const box = $(".gb-stamps"); box.textContent = "";
    codes.forEach((code, i) => {
      const b = el("button", "gb-stamp");
      b.style.setProperty("--r", ((i * 37) % 17 - 8) + "deg");
      b.innerHTML = `<span class="ring"><img src="${flagOf(code)}" alt="" loading="lazy"></span><span class="cap" lang="bg">${up(NAMES[code])}</span>`;
      b.addEventListener("click", () => { box.querySelectorAll(".open").forEach(x => x.classList.remove("open")); b.classList.add("open"); say(["country", code]); });
      box.appendChild(b);
    });
    for (let i = codes.length; i < Math.max(12, codes.length + 4 - codes.length % 4); i++) box.appendChild(el("span", "gb-stamp empty", `<span class="ring"></span>`));
  }

  // ---------- shared game bits ----------
  let areaCache = null;
  function countryPool() {
    // Countries big enough for small fingers on the globe; islands that belong to others are left out.
    if (!areaCache) {
      areaCache = {};
      for (const c of G.codes()) areaCache[c] = G.area(c);
    }
    return Object.keys(NAMES).filter(c => !REGIONS[c] && areaCache[c] >= 0.0012);
  }
  // Rounds avoid repeats across games until the pool runs out.
  const recent = new Map();
  function fresh(kind, list) {
    const seen = recent.get(kind) || new Set();
    let pool = list.filter(x => !seen.has(x));
    if (!pool.length) { seen.clear(); pool = list; }
    const x = pick(pool); seen.add(x); recent.set(kind, seen);
    return x;
  }
  function setStars(n) {
    const s = $("#gb-stars"); s.classList.remove("hidden");
    s.innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<span class="${i < n ? "on" : ""}">★</span>`).join("");
  }
  function confetti(x = innerWidth / 2, y = innerHeight / 2) {
    const fx = $("#gb-fx"), colors = ["#ffd24a", "#ff6b6b", "#7bd389", "#6bb8ff", "#c79bff"];
    for (let i = 0; i < 28; i++) {
      const p = el("i"); const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 220;
      p.style.cssText = `left:${x}px;top:${y}px;background:${pick(colors)};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 80}px;--rot:${Math.random() * 720}deg`;
      fx.appendChild(p); setTimeout(() => p.remove(), 1200);
    }
  }
  // round = a photo shown as a round "profile picture" (crop from thumb.js); otherwise a flag
  function prompt(pic, name, round = false, crop = null) {
    const p = $("#gb-prompt");
    p.querySelector(".pic").hidden = round;
    p.querySelector(".pic-round").hidden = !round;
    if (round) window.GeoBubaThumb.set(p.querySelector(".pic-round"), pic, crop);
    else p.querySelector(".pic").src = pic;
    p.querySelector(".nm").textContent = up(name);
    p.classList.remove("hidden", "pop"); void p.offsetWidth; p.classList.add("pop");
  }
  let replay = null;
  $("#gb-prompt .say").addEventListener("click", () => replay && replay());
  $("#gb-prompt .pic").addEventListener("click", () => replay && replay());
  $("#gb-prompt .pic-round").addEventListener("click", () => replay && replay());

  async function finish(token) {
    await wait(1400);
    if (token !== gameToken) return;
    G.setTapHandler(null);
    $("#gb-prompt").classList.add("hidden");
    $("#gb-stars").classList.add("hidden");
    showScreen("#gb-win");
    $(".gb-winstars").innerHTML = "★".repeat(ROUNDS);
    sfx.win(); confetti(innerWidth / 2, innerHeight * 0.35);
    setTimeout(() => token === gameToken && say(["phrase", "champion"]), 700);
  }

  // ---------- Героите: the heroes standing where their stories happen ----------
  // Not a quiz: every hero is a round picture on the globe at its "at" spot. Heroes from the same
  // film share a spot and stand in a little ring. Spots that would overlap at this zoom merge into
  // one bubble with a number; tapping it zooms in until they come apart. Tapping a hero opens it.
  const pinPics = new Map();           // id -> small round canvas (or a pending promise)
  function pinPic(id) {
    if (pinPics.has(id)) return pinPics.get(id);
    const job = (async () => {
      const url = await V.photo("character", id);
      const crop = url ? await V.crop("character", id) : null;
      const img = new Image();
      await new Promise(r => { img.onload = img.onerror = r; img.src = url || STAR; });
      if (!img.naturalWidth) return null;
      const W = img.naturalWidth, H = img.naturalHeight;
      const [x, y, w, h] = url ? (crop || window.GeoBubaThumb.autoCrop(W, H)) : [0, 0, 1, 1];
      const S = 160, c = document.createElement("canvas"); c.width = c.height = S;
      const g = c.getContext("2d");
      g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.clip();
      if (!url) { g.fillStyle = "#7b4fd6"; g.fillRect(0, 0, S, S); g.drawImage(img, S * 0.12, S * 0.12, S * 0.76, S * 0.76); }
      else g.drawImage(img, x * W, y * H, w * W, h * H, 0, 0, S, S);
      pinPics.set(id, c); G.redraw();
      return c;
    })();
    pinPics.set(id, job);
    return job;
  }
  // Photos change in parent mode: forget the small copies so they are drawn again.
  window.addEventListener("geobuba:parent-close", () => pinPics.clear());

  // Heroes grouped by spot (same film, same place).
  const SPOTS = (() => {
    const m = new Map();
    for (const [id, ch] of Object.entries(CHARACTERS)) {
      const at = ch.at || G.centerOf(ch.countries[0]);
      if (!at) continue;
      const k = at.join(",");
      if (!m.has(k)) m.set(k, { at, ids: [] });
      m.get(k).ids.push(id);
    }
    return [...m.values()];
  })();

  function heroesLayer() {
    let expanded = null;                // a bunch she opened by tapping it when zoomed right in
    let shown = [];                     // what is on screen: {kind:"hero", id, x, y} or {kind:"bunch", at, x, y, n}
    const radius = () => Math.max(28, Math.min(40, 28 * Math.sqrt(G.getZoom())));
    const ringOf = (n, R) => n < 2 ? 0 : Math.max(R * 1.25, (R + 4) / Math.sin(Math.PI / n));
    function pic(ctx, id, x, y, R, alpha) {
      const p = pinPics.get(id);
      if (!p) pinPic(id);
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.shadowColor = "rgba(0,30,70,0.45)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.beginPath(); ctx.arc(x, y, R + 3.5, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.shadowColor = "transparent";
      if (p instanceof HTMLCanvasElement) ctx.drawImage(p, x - R, y - R, 2 * R, 2 * R);
      else { ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fillStyle = "#d9ccf5"; ctx.fill(); }
      ctx.restore();
    }
    function draw(ctx, projection) {
      const [cx, cy] = projection.translate();
      const center = projection.invert([cx, cy]);
      const R = radius();
      // visible spots with their screen size
      let items = [];
      for (const s of SPOTS) {
        const dist = d3.geoDistance(s.at, center);
        const alpha = Math.max(0, Math.min(1, (Math.PI / 2 - 0.08 - dist) / 0.2));
        if (alpha <= 0) continue;
        const [x, y] = projection(s.at);
        items.push({ spots: [s], x, y, alpha });
      }
      // merge spots that would overlap
      let merged = true;
      while (merged) {
        merged = false;
        outer: for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
          const a = items[i], b = items[j];
          if (Math.hypot(a.x - b.x, a.y - b.y) >= 2 * R + 12) continue;
          const na = a.spots.length, nb = b.spots.length;
          items[i] = { spots: a.spots.concat(b.spots), x: (a.x * na + b.x * nb) / (na + nb), y: (a.y * na + b.y * nb) / (na + nb),
                       alpha: Math.max(a.alpha, b.alpha) };
          items.splice(j, 1); merged = true; break outer;
        }
      }
      // a film's heroes open into a ring only where there is room for it; otherwise they stay a bunch.
      // Zoomed right in, even neighbours that are still too close (London and Pooh's forest) open up
      // as one ring around their middle.
      if (G.getZoom() >= 6) for (const it of items) if (it.spots.length > 1) {
        const ids = it.spots.flatMap(s => s.ids);
        it.spots = [{ at: it.spots[0].at, ids }];
      }
      for (const it of items) it.size = it.spots.length === 1 ? ringOf(it.spots[0].ids.length, R) + R + 4 : R + 6;
      for (const it of items) {
        it.key = it.spots.flatMap(s => s.ids).join(",");
        it.open = it.key === expanded || it.spots.length === 1 && (it.spots[0].ids.length === 1 ||
          items.every(o => o === it || Math.hypot(o.x - it.x, o.y - it.y) >= it.size + (o.spots.length === 1 && o.spots[0].ids.length === 1 ? R + 6 : o.size)));
      }
      shown = [];
      items.sort((a, b) => (a.key === expanded) - (b.key === expanded));   // the opened one on top
      for (const it of items) {
        if (it.open) {
          const s = it.spots[0], n = s.ids.length, rr = ringOf(n, R);
          if (n > 1) {   // a small dot where the story happens, the heroes around it
            ctx.save(); ctx.globalAlpha = it.alpha; ctx.fillStyle = "#fff";
            ctx.beginPath(); ctx.arc(it.x, it.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
          s.ids.forEach((id, k) => {
            const a = (n === 2 ? 0 : -Math.PI / 2) + k * 2 * Math.PI / n;
            const x = it.x + rr * Math.cos(a), y = it.y + rr * Math.sin(a);
            pic(ctx, id, x, y, R, it.alpha);
            if (it.alpha > 0.5) shown.push({ kind: "hero", id, x, y });
          });
        } else {
          const ids = it.spots.flatMap(s => s.ids);
          const at = it.spots.length === 1 ? it.spots[0].at : d3.geoCentroid({ type: "MultiPoint", coordinates: it.spots.map(s => s.at) });
          // a little stack: two pictures peeking out behind the front one
          pic(ctx, ids[2] || ids[1], it.x + 10, it.y - 8, R * 0.9, it.alpha);
          pic(ctx, ids[1], it.x - 10, it.y - 8, R * 0.9, it.alpha);
          pic(ctx, ids[0], it.x, it.y + 2, R, it.alpha);
          ctx.save(); ctx.globalAlpha = it.alpha;
          const bx = it.x + R * 0.8, by = it.y - R * 0.75;
          ctx.beginPath(); ctx.arc(bx, by, 17, 0, Math.PI * 2); ctx.fillStyle = "#ff6b6b"; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.font = "bold 20px Roobert, 'Sofia Sans', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(String(ids.length), bx, by + 1);
          ctx.restore();
          if (it.alpha > 0.5) shown.push({ kind: "bunch", at, key: it.key, x: it.x, y: it.y });
        }
      }
    }
    function hit(x, y) {
      const R = radius();
      let best = null, bd = R + 14;
      for (const q of shown) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } }
      return best;
    }
    return { draw, hit, expand(key) { expanded = key; G.redraw(); } };
  }

  function startHeroes() {
    stopGame(); mode = "heroes"; again = startHeroes;
    showScreen(null); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    const layer = heroesLayer();
    for (const id of Object.keys(CHARACTERS)) pinPic(id);
    G.addOverlay(layer.draw);
    G.setTapHandler((code, x, y) => {
      if (token !== gameToken) return;
      const q = layer.hit(x, y);
      if (!q) return layer.expand(null);
      sfx.pop();
      if (q.kind === "hero") return G.openCharacter(q.id);
      // a bunch: zoom in so it comes apart; when already zoomed right in, open it as a ring
      if (G.getZoom() >= 6) return layer.expand(q.key);
      G.flyToPoint(q.at, 700); G.zoom(Math.min(8, Math.max(G.getZoom() * 2.5, 2)), 700);
    });
    G.zoom(1);
  }

  // ---------- 1-3. find it on the globe ----------
  function startFind(kind) {
    stopGame(); mode = "find"; again = () => startFind(kind);
    showScreen(null); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    let round = 0, target = null, wrong = 0, busy = false;

    function next() {
      if (token !== gameToken) return;
      busy = false; wrong = 0; G.pulse(null);
      if (kind === "country") {
        const code = fresh("country", countryPool());
        target = { accept: new Set([code]), hint: code, ask: () => say(["phrase", "where"], ["country", code]) };
        prompt(flagOf(code), NAMES[code]);
      } else if (kind === "animal") {
        // a country, then one of its animals; any country where it lives counts
        const withAnimals = countryPool().filter(c => (COUNTRY_ANIMALS[c] || []).some(id => ANIMALS[id] && ANIMALS[id].img));
        const code = fresh("animal-country", withAnimals);
        const id = pick(COUNTRY_ANIMALS[code].filter(id => ANIMALS[id] && ANIMALS[id].img));
        const accept = new Set(Object.keys(COUNTRY_ANIMALS).filter(c => COUNTRY_ANIMALS[c].includes(id)));
        target = { accept, hint: code, ask: () => say(["phrase", "where_lives"], ["animal", id]) };
        prompt(ANIMALS[id].img, ANIMALS[id].bg, true, ANIMALS[id].crop);
      }
      replay = target.ask;
      target.ask();
    }

    async function tap(code) {
      if (busy || !code || token !== gameToken) return;
      if (target.accept.has(code)) {
        busy = true; round++;
        G.pulse(null); G.mark(code, GOLD); G.flyTo(code, 700);
        sfx.good(); confetti(); setStars(round);
        stamp(code);
        await praise();
        if (token !== gameToken) return;
        if (round >= ROUNDS) return finish(token);
        await wait(500); next();
      } else {
        wrong++;
        sfx.bad();
        G.mark(code, WRONG);
        setTimeout(() => { if (token === gameToken && !target.accept.has(code)) G.mark(code, null); }, 900);
        await say(["phrase", "this_is"], ["country", code], ["phrase", "try_again"]);
        if (token !== gameToken || busy) return;
        if (wrong >= 2) G.flyTo(target.hint, 1200);   // turn the globe towards it
        if (wrong >= 3) G.pulse(target.hint);          // and make it glow
      }
    }

    G.setTapHandler(tap);
    G.shift(70); G.zoom(0.92);
    setStars(0);
    G.ready.then(() => token === gameToken && next());
  }

  // ---------- find a continent / an ocean (the globe shows the continents layer) ----------
  function startPlace(kind) {
    stopGame(); mode = "find"; again = () => startPlace(kind);
    showScreen(null); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    const list = kind === "continent" ? (window.CONTINENTS || []) : (window.OCEANS || []);
    let round = 0, target = null, wrong = 0, busy = false;
    G.setLayer("continents", false);
    G.showOceanLabels(false);   // the names on the sea would give it away

    function next() {
      if (token !== gameToken) return;
      busy = false; wrong = 0; G.clearMarks();
      const id = fresh(kind, list.map(x => x.id));
      const it = list.find(x => x.id === id);
      target = it;
      replay = () => say(["phrase", "where"], [kind, it.id]);
      const p = $("#gb-prompt");
      p.querySelector(".pic").hidden = true; p.querySelector(".pic-round").hidden = true;
      p.querySelector(".nm").textContent = up(it.bg);
      p.classList.remove("hidden", "pop"); void p.offsetWidth; p.classList.add("pop");
      replay();
    }

    async function tap(code, x, y, place) {
      if (busy || !place || token !== gameToken) return;
      if (kind === "ocean" && place.ocean) place = { kind: "ocean", id: place.ocean };   // the sea round a tiny island
      if (place.kind === kind && place.id === target.id) {
        busy = true; round++;
        G.markPlace(kind, target.id, GOLD);
        sfx.good(); confetti(x, y); setStars(round);
        await praise();
        if (token !== gameToken) return;
        if (round >= ROUNDS) return finish(token);
        await wait(500); next();
      } else {
        wrong++;
        sfx.bad();
        G.markPlace(place.kind, place.id, WRONG);
        setTimeout(() => { if (token === gameToken) G.markPlace(place.kind, place.id, null); }, 900);
        await say(["phrase", "this_is"], [place.kind, place.id], ["phrase", "try_again"]);
        if (token !== gameToken || busy) return;
        const at = G.placeCenter(kind, target.id);
        if (wrong >= 2 && at) G.flyToPoint(at, 1200);                 // turn the globe towards it
        if (wrong >= 3) G.markPlace(kind, target.id, "#fff36b");     // and light it up
      }
    }

    G.setTapHandler(tap);
    G.shift(70); G.zoom(0.92);
    setStars(0);
    G.ready.then(() => token === gameToken && next());
  }

  // ---------- 4. flags ----------
  function startFlags() {
    stopGame(); mode = "flags"; again = startFlags;
    showScreen("#gb-quiz"); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    let round = 0;
    setStars(0);
    const all = Object.keys(NAMES).filter(c => !REGIONS[c]);
    G.ready.then(() => {
      const pool = countryPool();
      const next = () => {
        const code = fresh("flag", pool);
        const others = shuffle(all.filter(c => c !== code)).slice(0, 2);
        const ask = () => say(["phrase", "find_flag"], ["country", code]);
        quiz({
          head: `<div class="q-name" lang="bg">${up(NAMES[code])}</div>`,
          options: shuffle([code, ...others]).map(c => ({ id: c, right: c === code, html: `<img src="${flagOf(c)}" alt="">`, cls: "o-flag" })),
          ask,
          onWrong: c => say(["phrase", "this_is"], ["country", c], ["phrase", "try_again"]),
          onRight: async () => { stamp(code); await praise(); },
          done: () => { round++; setStars(round); if (round >= ROUNDS) finish(token); else next(); },
          token
        });
      };
      next();
    });
  }

  // In the animal quizzes the whole animal must be visible: full photo in a rectangle, no round crop.
  const fullPic = id => `<img class="full" src="${ANIMALS[id].img}" alt="" referrerpolicy="no-referrer" draggable="false">`;

  // ---------- 5. which animal lives here? ----------
  function startWhich() {
    stopGame(); mode = "which"; again = startWhich;
    showScreen("#gb-quiz"); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    let round = 0;
    setStars(0);
    const withImg = id => ANIMALS[id] && ANIMALS[id].img;
    G.ready.then(() => {
      const pool = countryPool().filter(c => (COUNTRY_ANIMALS[c] || []).some(withImg));
      const next = () => {
        const code = fresh("which", pool);
        const here = new Set(COUNTRY_ANIMALS[code]);
        const right = pick(COUNTRY_ANIMALS[code].filter(withImg));
        // wrong ones: animals that don't live here, preferably from far away (another class of animal is fine too)
        // and never a look-alike of the right one (that is the "Коя снимка е на това животно?" game)
        const alike = new Set(LOOKALIKES.filter(g => g.includes(right)).flat());
        const others = shuffle(Object.keys(ANIMALS).filter(id => withImg(id) && !here.has(id) && !alike.has(id) && ANIMALS[id].bg !== ANIMALS[right].bg)).slice(0, 2);
        const ask = () => say(["country", code], ["phrase", "which_animal"]);
        quiz({
          head: `<img class="q-flag" src="${flagOf(code)}" alt=""><div class="q-name" lang="bg">${up(NAMES[code])}</div>`,
          options: shuffle([right, ...others]).map(id => ({ id, right: id === right, html: fullPic(id), cls: "o-animal", label: ANIMALS[id].bg })),
          ask,
          onWrong: id => say(["animal", id], ["phrase", "try_again"]),
          onRight: async () => { stamp(code); await say(["animal", right]); await praise(); },
          done: () => { round++; setStars(round); if (round >= ROUNDS) finish(token); else next(); },
          token
        });
      };
      next();
    });
  }

  // ---------- 6. who is who? (look-alike animals) ----------
  function startTwins() {
    stopGame(); mode = "twins"; again = startTwins;
    showScreen("#gb-quiz"); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    let round = 0;
    setStars(0);
    const groups = LOOKALIKES.map(g => g.filter(id => ANIMALS[id] && ANIMALS[id].img)).filter(g => g.length >= 2);
    const next = () => {
      // a group, then up to three of its animals; one of them is the one to find
      const g = groups[fresh("twins", groups.map((_, i) => i))];
      const shown = shuffle(g).slice(0, 3);
      const right = fresh("twins-animal", shown);
      const a = ANIMALS[right];
      const ask = () => say(["phrase", "show_me"], ["animal", right]);
      quiz({
        head: `<div class="q-name" lang="bg">${up(a.bg)}</div>`,
        options: shown.map(id => ({ id, right: id === right, html: fullPic(id), cls: "o-animal", label: ANIMALS[id].bg })),
        ask,
        onWrong: id => say(["phrase", "this_is"], ["animal", id], ["phrase", "try_again"]),
        onRight: async () => {
          // now show every name, so she sees which is which
          $(".gb-choices").querySelectorAll(".q-opt").forEach(b => { b.classList.add("named"); b.classList.remove("out"); });
          await say(["animal", right]); await praise();
        },
        done: () => { round++; setStars(round); if (round >= ROUNDS) finish(token); else next(); },
        token
      });
    };
    next();
  }

  // Three big picture buttons; the right one wins, wrong ones shake and fade.
  function quiz({ head, options, ask, onWrong, onRight, done, token }) {
    const box = $(".gb-choices");
    box.innerHTML = `<div class="q-head">${head}<button class="say" aria-label="Чуй">🔊</button></div><div class="q-opts"></div>`;
    box.querySelector(".say").onclick = ask;
    box.querySelector(".q-head").classList.add("pop");
    const opts = box.querySelector(".q-opts");
    let busy = false;
    for (const o of options) {
      const b = el("button", "q-opt " + (o.cls || ""), o.html + (o.label ? `<span class="q-lbl" lang="bg">${up(o.label)}</span>` : ""));
      b.addEventListener("click", async () => {
        if (busy || b.classList.contains("out") || token !== gameToken) return;
        if (o.right) {
          busy = true;
          b.classList.add("win"); opts.querySelectorAll(".q-opt:not(.win)").forEach(x => x.classList.add("out"));
          sfx.good(); const r = b.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2);
          await onRight();
          if (token !== gameToken) return;
          await wait(400);
          if (token === gameToken) done();
        } else {
          sfx.bad(); b.classList.add("shake"); b.classList.add("out");
          setTimeout(() => b.classList.remove("shake"), 500);
          if (o.label) b.classList.add("named");
          onWrong(o.id);
        }
      });
      opts.appendChild(b);
    }
    ask();
  }

  // ---------- 7. plane trip ----------
  let flight = null;
  const trips = [];          // past legs, drawn as faint lines
  let here = "BG";
  const PLANE = new Image();
  PLANE.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="#fff" stroke="#1d2b4f" stroke-width="3" stroke-linejoin="round"><path d="M50 4c5 0 7 6 7 12v22l36 20v9l-36-10v20l12 9v7l-19-5-19 5v-7l12-9V57L7 67v-9l36-20V16c0-6 2-12 7-12z"/></g><path d="M47 14h6v8h-6z" fill="#6bb8ff"/></svg>');

  function tripOverlay(ctx, projection, path) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.setLineDash([2, 9]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.45)";
    for (const leg of trips) { ctx.beginPath(); path({ type: "LineString", coordinates: leg }); ctx.stroke(); }
    if (flight) {
      const pts = []; for (let i = 0; i <= 40; i++) pts.push(flight.interp(flight.t * i / 40));
      ctx.setLineDash([2, 10]); ctx.lineWidth = 5; ctx.strokeStyle = "#fff";
      ctx.beginPath(); path({ type: "LineString", coordinates: pts }); ctx.stroke();
      // destination pin
      ctx.setLineDash([]);
      const dest = projection(flight.to), center = projection.invert(projection.translate());
      if (dest && d3.geoDistance(flight.to, center) < Math.PI / 2 - 0.05) {
        ctx.fillStyle = "#ff6b6b"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(dest[0], dest[1], 10, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      }
      const p = projection(flight.interp(flight.t)), q = projection(flight.interp(Math.min(1, flight.t + 0.01)));
      const ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2;
      const s = 84;
      ctx.translate(p[0], p[1]); ctx.rotate(isFinite(ang) ? ang : 0);
      ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 10;
      ctx.drawImage(PLANE, -s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }

  function startTrip() {
    stopGame(); mode = "trip"; again = null;
    showScreen(null); $("#gb-homebtn").classList.remove("hidden");
    const token = gameToken;
    G.ready.then(() => {
      if (token !== gameToken) return;
      G.addOverlay(tripOverlay);
      for (const leg of trips) G.mark(leg.code, VISITED);
      G.rotateTo(G.centerOf(here));
      G.mark(here, VISITED);
      $("#gb-fly").classList.remove("hidden");
    });
  }
  $("#gb-fly").addEventListener("click", async () => {
    if (flight || mode !== "trip") return;
    const token = gameToken;
    G.closeCard();
    $("#gb-fly").classList.add("hidden");
    G.setTapHandler(() => {});   // no tapping while flying
    const from = G.centerOf(here);
    const pool = countryPool().filter(c => c !== here && d3.geoDistance(G.centerOf(c), from) > 0.25);
    const dest = fresh("trip", pool), to = G.centerOf(dest);
    const dist = d3.geoDistance(from, to);
    flight = { from, to, interp: d3.geoInterpolate(from, to), t: 0 };
    sfx.whoosh(); say(["phrase", "lets_fly"]);
    G.zoom(dist > 1 ? 0.62 : 0.8, 900);
    const dur = 3000 + dist * 1600, t0 = performance.now();
    await new Promise(res => {
      const step = now => {
        if (token !== gameToken) return res();
        const t = Math.min(1, (now - t0) / dur);
        flight.t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        G.rotateTo(flight.interp(flight.t));
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    if (token !== gameToken) return;
    const leg = Array.from({ length: 41 }, (_, i) => flight.interp(i / 40)); leg.code = dest;
    trips.push(leg); if (trips.length > 12) trips.shift();
    flight = null; here = dest;
    G.mark(dest, VISITED);
    G.zoom(1, 700);
    G.setTapHandler(null);
    confetti(innerWidth / 2, innerHeight * 0.4);
    if (await has("phrase", "arrived")) await say(["phrase", "arrived"]);
    if (token !== gameToken) return;
    G.open(dest);
    $("#gb-fly").classList.remove("hidden");
  });

  // ---------- start ----------
  goHome();
  window.GeoBubaGames = { goHome, goGames, goLearn, openPassport, startFind, startFlags, startWhich, startTrip, passport: () => passport };
})();
