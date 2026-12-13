/* GeoBuba: a globe a child can spin and tap. */
(() => {
  "use strict";

  const NAMES = window.COUNTRY_NAMES;
  // Countries too small for the 1:50m map get a tap dot (lon, lat).
  const EXTRA_POINTS = { TV: [179.2, -8.5] };
  for (const [code, r] of Object.entries(window.REGIONS || {})) if (r.at) EXTRA_POINTS[code] = r.at;
  const TINY_AREA = 2e-5;        // steradians; below this a country also gets a dot
  const DOT_RADIUS = 9;          // CSS px
  const PALETTE = ["#8bd17c", "#f7c873", "#f29e9e", "#9cc7f2", "#c9a7ef", "#f2b880", "#7fd6c6"];
  const SELECT_FILL = "#ffe14d";
  // Layers: "countries" (clear borders, light colours over the real Earth), "relief"
  // (the real Earth, faint borders, still tappable), "continents" (continent outlines).
  const LAYERS = ["countries", "relief", "continents"];
  const LAYER_KEY = "geobuba:layer";
  let savedLayer = LAYERS.includes(localStorage.getItem(LAYER_KEY)) ? localStorage.getItem(LAYER_KEY) : "countries";
  let layer = "countries";   // what is on screen now (games always use "countries")

  const canvas = document.getElementById("globe");
  const ctx = canvas.getContext("2d");
  const reliefCanvas = document.getElementById("relief");
  const relief = (location.hash === "#icon" || location.search.includes("flat")) ? null
    : window.GeoBubaRelief && window.GeoBubaRelief.init(reliefCanvas, () => draw());
  const card = document.getElementById("card");
  const nameEl = document.getElementById("name");
  const flagEl = document.getElementById("flag");
  const sayBtn = document.getElementById("say");

  let width = 0, height = 0, dpr = 1, baseRadius = 1;
  let zoom = 1;
  const projection = d3.geoOrthographic().precision(0.4).rotate([-25, -30, 0]);
  const path = d3.geoPath(projection, ctx);
  const graticule = d3.geoGraticule10();
  const sphere = { type: "Sphere" };

  let ready;
  const readyP = new Promise(r => ready = r);
  let features = [];
  let dots = [];      // {code, coords}
  let selected = null;
  // Games can colour countries and make one pulse; overlays draw on top (plane, route).
  const marks = new Map();   // code -> fill colour
  let pulseCode = null, pulseT0 = 0, pulseRaf = null;
  const overlays = new Set();
  let tapHandler = null;     // when set, taps go to the game instead of opening the card
  const openListeners = [];

  // ---------- data ----------
  fetch("data/world.json").then(r => r.json()).then(topo => {
    const geoms = topo.objects.countries.geometries;
    // Colour neighbours differently (greedy colouring).
    const neighbors = topojson.neighbors(geoms);
    const colorIdx = new Array(geoms.length).fill(-1);
    const all = topojson.feature(topo, topo.objects.countries).features;
    all.forEach((f, i) => {
      const used = new Set(neighbors[i].map(j => colorIdx[j]));
      let c = 0; while (used.has(c)) c++;
      colorIdx[i] = c % PALETTE.length;
      f.properties.color = PALETTE[colorIdx[i]];
    });
    // Merge pieces that share a code (e.g. Cyprus, Somalia) into one feature.
    const byCode = new Map();
    all.forEach((f, i) => {
      const code = f.properties.code;
      if (!code || !NAMES[code]) return;
      if (!byCode.has(code)) byCode.set(code, { color: f.properties.color, geoms: [] });
      byCode.get(code).geoms.push(geoms[i]);
    });
    features = [...byCode].map(([code, g]) => ({
      type: "Feature", properties: { code, color: g.color },
      geometry: g.geoms.length === 1 ? topojson.feature(topo, g.geoms[0]).geometry : topojson.merge(topo, g.geoms)
    }));
    buildContinents(topo, geoms);
    for (const f of features) {
      if (d3.geoArea(f) < TINY_AREA) dots.push({ code: f.properties.code, coords: d3.geoCentroid(f), feature: f });
    }
    if (location.hash === "#icon") dots = [];
    else for (const [code, coords] of Object.entries(EXTRA_POINTS)) dots.push({ code, coords, feature: null });
    draw();
    ready();
  });

  // ---------- continents ----------
  const CONT = {};            // id -> {id, bg, color, fill (GeoJSON)}
  let continentMesh = null;   // continent outlines: coasts + borders between continents
  const splits = {};          // code -> {inside, outside, polygon}
  function buildContinents(topo, geoms) {
    const OF = window.CONTINENT_OF || {};
    for (const c of window.CONTINENTS || []) {
      CONT[c.id] = Object.assign({}, c);
      if (c.region) {
        const region = { type: "Polygon", coordinates: c.region };
        if (d3.geoArea(region) > 2 * Math.PI) region.coordinates = [c.region[0].slice().reverse()];
        CONT[c.id].region = region;
      }
    }
    for (const [code, sp] of Object.entries(window.CONTINENT_SPLITS || {})) {
      const polygon = { type: "Polygon", coordinates: sp.polygon };
      if (d3.geoArea(polygon) > 2 * Math.PI) polygon.coordinates = [sp.polygon[0].slice().reverse()];
      splits[code] = Object.assign({}, sp, { polygon });
    }
    // one merged shape per continent (countries on two continents are drawn clipped)
    const groups = {};
    geoms.forEach(g => {
      const c = OF[g.properties.code];
      if (!c || splits[g.properties.code]) return;
      (groups[c] = groups[c] || []).push(g);
    });
    for (const [c, list] of Object.entries(groups)) if (CONT[c]) CONT[c].fill = topojson.merge(topo, list);
    buildOceans(topo, geoms);
    const cont = g => OF[g.properties.code];
    continentMesh = topojson.mesh(topo, topo.objects.countries, (a, b) => a === b ? !!cont(a) : cont(a) !== cont(b));
    if (window.URAL_LINE) continentMesh = { type: "MultiLineString", coordinates: continentMesh.coordinates.concat([window.URAL_LINE]) };
  }
  // Oceans: an outline per ocean (the Pacific is what is left), land to cut out of them.
  const OCEAN = {};   // id -> GeoJSON polygon
  let land = null;
  function buildOceans(topo, geoms) {
    land = topojson.merge(topo, geoms);
    const dense = ring => {   // follow the map's straight lines, not great circles
      const out = [];
      for (let i = 0; i < ring.length - 1; i++) {
        const [a, b] = [ring[i], ring[i + 1]];
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 2));
        for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
      }
      out.push(ring[ring.length - 1]);
      return out;
    };
    for (const [id, ring] of Object.entries(window.OCEAN_AREAS || {})) {
      let coords = dense(ring);
      if (id === "southern") coords = coords.concat([coords[0]]);
      const poly = { type: "Polygon", coordinates: [coords] };
      if (d3.geoArea(poly) > 2 * Math.PI) poly.coordinates = [coords.slice().reverse()];
      OCEAN[id] = poly;
    }
  }
  function oceanAt(lonlat) {
    const [lon, lat] = lonlat;
    if (lon >= 46 && lon <= 55.5 && lat >= 36 && lat <= 47.5) return null;   // Caspian Sea (a lake)
    for (const [id, poly] of Object.entries(OCEAN)) if (d3.geoContains(poly, lonlat)) return id;
    return "pacific";
  }
  // The whole of one ocean, sea only (land cut out).
  function fillOcean(id, style) {
    ctx.save();
    ctx.beginPath(); path(sphere); ctx.clip();
    if (id === "pacific") { ctx.beginPath(); path(sphere); for (const p of Object.values(OCEAN)) path(p); ctx.clip("evenodd"); }
    else { ctx.beginPath(); path(OCEAN[id]); ctx.clip(); }
    ctx.beginPath(); path(sphere); if (land) path(land);
    ctx.fillStyle = style; ctx.fill("evenodd");
    ctx.restore();
  }
  // Where one ocean meets another, over the sea only.
  function drawOceanBorders() {
    ctx.save();
    ctx.beginPath(); path(sphere); if (land) path(land); ctx.clip("evenodd");
    ctx.beginPath(); for (const p of Object.values(OCEAN)) path(p);
    ctx.setLineDash([6, 7]); ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.stroke();
    ctx.restore();
  }

  // Which continent a tap is on: by the country, and by where in it for Russia and Turkey.
  function continentAt(code, lonlat) {
    const sp = splits[code];
    // islands drawn as part of their country (the Canaries in Spain, Hawaii in the USA…)
    if (lonlat) for (const [rc, r] of Object.entries(window.REGIONS || {}))
      if (r.at && r.parent === code && d3.geoDistance(r.at, lonlat) < 0.08 && (window.CONTINENT_OF || {})[rc]) return window.CONTINENT_OF[rc];
    if (sp && lonlat) return d3.geoContains(sp.polygon, lonlat) ? sp.inside : sp.outside;
    return (window.CONTINENT_OF || {})[code] || null;
  }
  // Fill a continent (or all of them with their own colours when id is null).
  function fillContinent(id, style) {
    const list = id ? [CONT[id]] : Object.values(CONT);
    for (const c of list) {
      if (!c || !c.fill) continue;
      ctx.beginPath(); path(c.fill); ctx.fillStyle = style || c.color; ctx.fill();
    }
    for (const [code, sp] of Object.entries(splits)) {
      const f = features.find(x => x.properties.code === code);
      if (!f) continue;
      for (const [part, inside] of [[sp.inside, true], [sp.outside, false]]) {
        if (id && part !== id) continue;
        ctx.save();
        ctx.beginPath(); path(sp.polygon);
        if (!inside) { path(sphere); ctx.clip("evenodd"); } else ctx.clip();
        ctx.beginPath(); path(f); ctx.fillStyle = style || (CONT[part] && CONT[part].color); ctx.fill();
        ctx.restore();
      }
    }
  }

  // ---------- layout ----------
  let canvasLeft = 0, canvasTop = 0;
  function resize() {
    // Measure the canvas itself, so drawing and tapping always match what is on screen
    // (on iPad, 100vh and innerHeight can differ while Safari's bars move).
    dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    width = Math.round(rect.width) || window.innerWidth; height = Math.round(rect.height) || window.innerHeight;
    canvasLeft = rect.left; canvasTop = rect.top;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    if (relief) relief.resize(width, height, dpr);
    baseRadius = Math.min(width, height) * 0.44;
    applyScale();
    draw();
  }
  let lift = 0; // moves the globe up while the card is open, so the country stays visible
  function applyScale() {
    projection.scale(baseRadius * zoom).translate([width / 2, height / 2 - lift]);
  }
  function setLift(target) {
    const from = lift, t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / 400);
      lift = from + (target - from) * d3.easeCubicOut(t);
      applyScale(); render();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 300));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(canvas);

  // ---------- drawing ----------
  let drawQueued = false;
  function draw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; render(); });
  }
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const r = projection.scale();
    const [cx, cy] = projection.translate();

    // glow
    const glow = ctx.createRadialGradient(cx, cy, r * 0.95, cx, cy, r * 1.12);
    glow.addColorStop(0, "rgba(140,200,255,0.35)"); glow.addColorStop(1, "rgba(140,200,255,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, r * 1.12, 0, 2 * Math.PI); ctx.fill();

    // the real Earth (WebGL, canvas underneath); without it the old flat ocean and colours
    const earth = !!(relief && relief.ready);
    if (relief) relief.render(projection, dpr, earth);
    if (!earth) {
      const ocean = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
      ocean.addColorStop(0, "#5fb4f0"); ocean.addColorStop(1, "#1f6fb8");
      ctx.beginPath(); path(sphere); ctx.fillStyle = ocean; ctx.fill();
    }

    ctx.beginPath(); path(graticule); ctx.strokeStyle = `rgba(255,255,255,${earth ? 0.08 : 0.12})`; ctx.lineWidth = 1; ctx.stroke();

    ctx.lineJoin = "round";
    if (layer === "continents") drawContinents(earth);
    else drawCountries(earth);
    if (layer !== "continents" && selected && selected.type === "Feature") {
      ctx.beginPath(); path(selected);
      ctx.strokeStyle = "#e0532b"; ctx.lineWidth = 3; ctx.stroke();
    }

    // Tiny places get no dots (she zooms in to find them); only a selected or
    // marked one gets a ring, so she can see what she tapped.
    const center = projection.invert([cx, cy]);
    for (const d of dots) {
      const isSel = selected && selected.properties && selected.properties.code === d.code;
      if (!isSel && !marks.has(d.code)) continue;
      if (d3.geoDistance(d.coords, center) > Math.PI / 2 - 0.02) continue;
      const [x, y] = projection(d.coords);
      ctx.beginPath(); ctx.arc(x, y, DOT_RADIUS, 0, 2 * Math.PI);
      ctx.fillStyle = isSel ? SELECT_FILL : (marks.get(d.code) || "rgba(255,255,255,0.85)"); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = isSel ? "#e0532b" : "#f28a3c"; ctx.stroke();
    }

    // soft shading over the sphere for a 3D feel
    const shade = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.2, cx, cy, r);
    shade.addColorStop(0, "rgba(255,255,255,0.18)"); shade.addColorStop(0.7, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,20,60,0.35)");
    ctx.beginPath(); path(sphere); ctx.fillStyle = shade; ctx.fill();

    if (pulseCode) drawPulse(center);
    for (const fn of overlays) fn(ctx, projection, path);
  }

  function drawCountries(earth) {
    const strong = layer === "countries" || !earth;
    // Over the real Earth the country colours are only a light wash (none when borders are off).
    const wash = !earth ? 1 : strong ? 0.3 : 0;
    for (const f of features) {
      const code = f.properties.code;
      const mark = marks.get(code);
      if (f !== selected && !mark && !wash) continue;
      ctx.beginPath(); path(f);
      ctx.globalAlpha = f === selected ? (earth ? 0.6 : 1) : mark ? (earth ? 0.85 : 1) : wash;
      ctx.fillStyle = f === selected ? SELECT_FILL : (mark || f.properties.color);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath(); for (const f of features) path(f);
    if (strong) { ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = earth ? 1.1 : 0.8; }
    else { ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 0.6; }
    ctx.stroke();
  }
  let selectedContinent = null;
  const placeMarks = new Map();   // "continent:id" / "ocean:id" -> colour (games)
  let oceanLabels = true;         // games hide the names written on the sea
  function drawContinents(earth) {
    // island continents: a tinted sea area with a dashed outline, and a glow round each island
    const OF = window.CONTINENT_OF || {};
    const center = projection.invert(projection.translate());
    if (selectedOcean) { ctx.globalAlpha = 0.5; fillOcean(selectedOcean, "#a8f4ff"); ctx.globalAlpha = 1; }
    for (const [key, color] of placeMarks) {   // the games colour a continent or an ocean
      const [kind, id] = key.split(":");
      if (kind === "ocean") { ctx.globalAlpha = 0.55; fillOcean(id, color); ctx.globalAlpha = 1; }
    }
    drawOceanBorders();
    for (const c of Object.values(CONT)) {
      if (!c.region) continue;
      const mk = placeMarks.get("continent:" + c.id);
      const on = selectedContinent === c.id || !!mk;
      const hi = mk || SELECT_FILL;
      ctx.beginPath(); path(c.region);
      ctx.globalAlpha = on ? 0.35 : 0.2; ctx.fillStyle = on ? hi : c.color; ctx.fill();
      ctx.globalAlpha = 1;
      ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.stroke();
      ctx.setLineDash([]);
      if (c.fill) {
        ctx.beginPath(); path(c.fill);
        ctx.lineWidth = 7; ctx.strokeStyle = on ? hi : c.color; ctx.globalAlpha = 0.9; ctx.stroke(); ctx.globalAlpha = 1;
      }
      for (const d of dots) {
        if (OF[d.code] !== c.id || d3.geoDistance(d.coords, center) > Math.PI / 2 - 0.02) continue;
        const [x, y] = projection(d.coords);
        ctx.beginPath(); ctx.arc(x, y, 5, 0, 2 * Math.PI);
        ctx.fillStyle = on ? hi : c.color; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = "#fff"; ctx.stroke();
      }
    }
    ctx.globalAlpha = earth ? 0.42 : 1;
    fillContinent(null);
    ctx.globalAlpha = 1;
    if (selectedContinent) { ctx.globalAlpha = earth ? 0.6 : 1; fillContinent(selectedContinent, SELECT_FILL); ctx.globalAlpha = 1; }
    for (const [key, color] of placeMarks) {
      const [kind, id] = key.split(":");
      if (kind === "continent") { ctx.globalAlpha = 0.75; fillContinent(id, color); ctx.globalAlpha = 1; }
    }
    if (continentMesh) {
      ctx.beginPath(); path(continentMesh);
      ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 2.2; ctx.stroke();
    }
    if (oceanLabels) drawOceanLabels(center);
  }
  // Ocean names written on the sea; they fade out towards the edge of the globe.
  function drawOceanLabels(center) {
    const size = Math.round(Math.max(15, Math.min(30, projection.scale() / 16)));
    ctx.save();
    ctx.font = `${size}px Roobert, SofiaSansBG, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    const placed = [];   // nearest labels first; skip one that would sit on top of another
    const all = [];
    // each ocean's name once: at its spot nearest the middle of what she sees
    for (const o of window.OCEANS || []) {
      const best = o.labels.map(at => ({ o, at, dist: d3.geoDistance(at, center) })).sort((a, b) => a.dist - b.dist)[0];
      if (best) all.push(best);
    }
    all.sort((a, b) => a.dist - b.dist);
    for (const { o, at, dist } of all) {
      if (dist > 1.25) break;
      const on = selectedOcean === o.id;
      const words = o.bg.toLocaleUpperCase("bg").split(" ");
      // two lines: "ТИХИ / ОКЕАН", "СЕВЕРЕН ЛЕДОВИТ / ОКЕАН"
      const lines = [words.slice(0, -1).join(" "), words[words.length - 1]];
      const [x, y] = projection(at);
      if (placed.some(([px, py]) => Math.abs(px - x) < size * 9 && Math.abs(py - y) < size * 3)) continue;
      placed.push([x, y]);
      ctx.globalAlpha = Math.min(1, (1.25 - dist) / 0.35);
      lines.forEach((t, k) => {
        const ty = y + (k - 0.5) * size * 1.1;
        ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,30,70,0.7)"; ctx.strokeText(t, x, ty);
        ctx.fillStyle = on ? SELECT_FILL : "rgba(255,255,255,0.95)"; ctx.fillText(t, x, ty);
      });
    }
    ctx.restore();
  }

  // A glowing, breathing outline around one country (a hint in the games).
  function drawPulse(center) {
    const k = 0.5 + 0.5 * Math.sin((performance.now() - pulseT0) / 260);
    const f = features.find(x => x.properties.code === pulseCode);
    const d = dots.find(x => x.code === pulseCode);
    ctx.save();
    ctx.shadowColor = "#fff36b"; ctx.shadowBlur = 10 + 18 * k;
    ctx.strokeStyle = `rgba(255,243,107,${0.6 + 0.4 * k})`; ctx.lineWidth = 3 + 4 * k;
    if (f && !d) { ctx.beginPath(); path(f); ctx.stroke(); }
    else if (d && d3.geoDistance(d.coords, center) < Math.PI / 2) {
      const [x, y] = projection(d.coords);
      ctx.beginPath(); ctx.arc(x, y, DOT_RADIUS + 6 + 10 * k, 0, 2 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }
  function setPulse(code) {
    pulseCode = code || null; pulseT0 = performance.now();
    cancelAnimationFrame(pulseRaf);
    const loop = () => { render(); if (pulseCode) pulseRaf = requestAnimationFrame(loop); };
    if (pulseCode) pulseRaf = requestAnimationFrame(loop); else draw();
  }

  // ---------- gestures ----------
  const pointers = new Map();
  let gesture = null;          // {type, ...}
  let velocity = [0, 0];       // degrees per ms
  let lastMove = 0;
  let spinning = null, flying = null;

  function stopAnimations() {
    if (spinning) cancelAnimationFrame(spinning), spinning = null;
    if (flying) cancelAnimationFrame(flying), flying = null;
  }

  canvas.addEventListener("pointerdown", e => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stopAnimations();
    if (pointers.size === 1) {
      gesture = { type: "drag", startX: e.clientX, startY: e.clientY, t0: performance.now(), moved: 0, last: [e.clientX, e.clientY] };
      velocity = [0, 0];
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { type: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  });

  canvas.addEventListener("pointermove", e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gesture) return;
    if (gesture.type === "drag" && pointers.size === 1) {
      const dx = e.clientX - gesture.last[0], dy = e.clientY - gesture.last[1];
      gesture.last = [e.clientX, e.clientY];
      gesture.moved += Math.abs(dx) + Math.abs(dy);
      const k = 180 / Math.PI / projection.scale(); // degrees per px at centre
      const rot = projection.rotate();
      const nr = [rot[0] + dx * k, clamp(rot[1] - dy * k, -85, 85), 0];
      projection.rotate(nr);
      const now = performance.now(), dt = Math.max(1, now - lastMove);
      velocity = [dx * k / dt, -dy * k / dt]; lastMove = now;
      draw();
    } else if (gesture.type === "pinch" && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoom = clamp(gesture.zoom * dist / gesture.dist, 0.8, 8);
      applyScale(); draw();
    }
  });

  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (!gesture) return;
    if (gesture.type === "drag") {
      const dt = performance.now() - gesture.t0;
      if (gesture.moved < 12 && dt < 600) handleTap(e.clientX - canvasLeft, e.clientY - canvasTop);
      else if (performance.now() - lastMove < 60) startInertia();
      gesture = null;
    } else if (gesture.type === "pinch" && pointers.size < 2) {
      gesture = null; // don't turn the remaining finger into a tap
    }
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  // Desktop testing: wheel zoom.
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.8, 8);
    applyScale(); draw();
  }, { passive: false });
  // Stop iOS page zoom gestures.
  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("dblclick", e => e.preventDefault());

  function startInertia() {
    let v = velocity.slice(), last = performance.now();
    const step = now => {
      const dt = now - last; last = now;
      const decay = Math.pow(0.995, dt);
      v = [v[0] * decay, v[1] * decay];
      const rot = projection.rotate();
      projection.rotate([rot[0] + v[0] * dt, clamp(rot[1] + v[1] * dt, -85, 85), 0]);
      render();
      if (Math.abs(v[0]) + Math.abs(v[1]) > 0.002) spinning = requestAnimationFrame(step); else spinning = null;
    };
    spinning = requestAnimationFrame(step);
  }

  // ---------- tapping ----------
  // What is under the finger: {code, feature, coords} or null.
  function hitTest(x, y) {
    const r = projection.scale(), [cx, cy] = projection.translate();
    if (Math.hypot(x - cx, y - cy) > r) return null;
    const center = projection.invert([cx, cy]);
    // Places with no outline on the map (Tuvalu, Hawaii, Sicily…) can be tapped
    // once she has zoomed in; tiny islands also forgive a near miss then.
    const near = (list, radius) => {
      let best = null, bestDist = radius;
      for (const d of list) {
        if (d3.geoDistance(d.coords, center) > Math.PI / 2) continue;
        const [px, py] = projection(d.coords);
        const dist = Math.hypot(px - x, py - y);
        if (dist < bestDist) { bestDist = dist; best = d; }
      }
      return best && { code: best.code, coords: best.coords, feature: best.feature || { type: "Point", properties: { code: best.code }, coordinates: best.coords } };
    };
    if (zoom >= 2.5 || tapHandler) { const p = near(dots.filter(d => !d.feature), 26); if (p) return p; }
    const lonlat = projection.invert([x, y]);
    const hit = features.find(f => d3.geoContains(f, lonlat));
    if (hit) return { code: hit.properties.code, coords: null, feature: hit };
    return zoom >= 2 ? near(dots.filter(d => d.feature), 18) : null;
  }
  // In the continents layer: the continent or ocean under the finger, {kind, id} or null.
  function placeAt(x, y, hit = hitTest(x, y)) {
    const c = hit && continentAt(hit.code, hit.coords || projection.invert([x, y]));
    if (c && CONT[c]) return { kind: "continent", id: c };
    const r = projection.scale(), [cx, cy] = projection.translate();
    const o = Math.hypot(x - cx, y - cy) <= r && oceanAt(projection.invert([x, y]));
    const isle = nearIsland(x, y);
    if (isle) return { kind: "continent", id: isle, ocean: o || null };   // a near miss on a tiny island
    return o ? { kind: "ocean", id: o, ocean: o } : null;
  }
  function handleTap(x, y) {
    const hit = hitTest(x, y);
    if (tapHandler) return tapHandler(hit ? hit.code : null, x, y, layer === "continents" ? placeAt(x, y, hit) : null);
    if (layer === "continents") {
      const p = placeAt(x, y);
      if (p && p.kind === "continent") selectContinent(p.id); else if (p) selectOcean(p.id); else closeCard();
      return;
    }
    if (hit) select(hit.feature, hit.coords); else closeCard();
  }

  function select(feature, coords) {
    selected = feature;
    const code = feature.properties.code;
    const target = coords || d3.geoCentroid(feature);
    flyTo(target);
    showCard(code);
    draw();
  }

  function flyTo([lon, lat], dur = 800) {
    stopAnimations();
    const from = projection.rotate();
    const to = [-lon, clamp(-lat, -85, 85), 0];
    // shortest way round
    let dl = ((to[0] - from[0]) % 360 + 540) % 360 - 180;
    const interp = t => [from[0] + dl * t, from[1] + (to[1] - from[1]) * t, 0];
    const t0 = performance.now();
    const step = now => {
      const t = Math.max(0, Math.min(1, (now - t0) / dur));
      projection.rotate(interp(d3.easeCubicInOut(t)));
      render();
      flying = t < 1 ? requestAnimationFrame(step) : null;
    };
    flying = requestAnimationFrame(step);
  }

  // In Oceania (mostly tiny islands) a near miss on an island still counts.
  function nearIsland(x, y) {
    const OF = window.CONTINENT_OF || {}, center = projection.invert(projection.translate());
    let best = null, bestDist = 24;
    for (const d of dots) {
      if (!OF[d.code] || !(CONT[OF[d.code]] || {}).region || d3.geoDistance(d.coords, center) > Math.PI / 2) continue;
      const [px, py] = projection(d.coords), dist = Math.hypot(px - x, py - y);
      if (dist < bestDist) { bestDist = dist; best = OF[d.code]; }
    }
    return best;
  }
  let selectedOcean = null;
  function selectOcean(id) {
    const o = (window.OCEANS || []).find(k => k.id === id);
    selected = null; selectedContinent = null; selectedOcean = id;
    nameEl.textContent = o.bg.toLocaleUpperCase("bg");
    document.getElementById("sub").textContent = "";
    card.dataset.code = ""; card.dataset.continent = ""; card.dataset.ocean = id;
    card.classList.add("continent");
    animalsEl.textContent = "";
    card.classList.remove("hidden"); document.body.classList.add("card-open");
    fitName(); setTimeout(fitName, 300);
    requestAnimationFrame(() => setLift(Math.max(0, (card.offsetHeight + 40) / 2 - 20)));
    playVoice("ocean", id, sayBtn);
    draw();
  }
  function selectContinent(id) {
    selected = null; selectedContinent = id; selectedOcean = null; card.dataset.ocean = "";
    const c = CONT[id];
    if (c.at) flyTo(c.at);
    nameEl.textContent = c.bg.toLocaleUpperCase("bg");
    document.getElementById("sub").textContent = "";
    card.dataset.code = ""; card.dataset.continent = id;
    card.classList.add("continent");
    animalsEl.textContent = "";
    card.classList.remove("hidden"); document.body.classList.add("card-open");
    fitName(); setTimeout(fitName, 300);
    requestAnimationFrame(() => setLift(Math.max(0, (card.offsetHeight + 40) / 2 - 20)));
    playVoice("continent", id, sayBtn);
    draw();
  }

  // ---------- card ----------
  function showCard(code) {
    card.classList.remove("continent"); card.dataset.continent = ""; card.dataset.ocean = ""; selectedContinent = null; selectedOcean = null;
    const name = NAMES[code];
    nameEl.textContent = name.toLocaleUpperCase("bg");
    const region = (window.REGIONS || {})[code];
    flagEl.src = `flags/${region && region.at ? region.parent : code}.svg`;
    const subEl = document.getElementById("sub");
    if (region) {
      const pn = (window.PARENT_NAMES || {})[region.parent] || NAMES[region.parent];
      subEl.textContent = `${region.relation || "част от"} ${pn}`.toLocaleUpperCase("bg");
    } else subEl.textContent = "";
    card.dataset.code = code;
    card.classList.remove("hidden"); document.body.classList.add("card-open");
    renderAnimals(code);
    for (const fn of openListeners) try { fn(code); } catch (e) {}
    fitName();
    if (document.fonts) document.fonts.load('76px "Roobert"', name).then(fitName).catch(() => {});
    setTimeout(fitName, 300);
    requestAnimationFrame(() => setLift(Math.max(0, (card.offsetHeight + 40) / 2 - 20)));
    playName(code);
  }
  // Shrink the name until it fits in at most two lines without breaking words.
  function fitName() {
    let size = Math.min(76, window.innerWidth / 11);
    nameEl.style.fontSize = size + "px";
    const fits = () => nameEl.scrollWidth <= nameEl.clientWidth + 1 && nameEl.scrollHeight <= size * 1.05 * 2 + 4;
    while (!fits() && size > 22) { size -= 2; nameEl.style.fontSize = size + "px"; }
  }
  window.addEventListener("resize", () => { if (!card.classList.contains("hidden")) fitName(); });

  function closeCard() {
    card.classList.add("hidden"); document.body.classList.remove("card-open");
    selected = null; selectedContinent = null; selectedOcean = null; draw();
    setLift(0);
  }
  document.getElementById("close").addEventListener("click", closeCard);
  sayBtn.addEventListener("click", () => card.dataset.ocean ? playVoice("ocean", card.dataset.ocean, sayBtn)
    : card.dataset.continent ? playVoice("continent", card.dataset.continent, sayBtn) : playName(card.dataset.code));

  // ---------- animals ----------
  const animalsEl = document.getElementById("animals");
  const animalView = document.getElementById("animal");
  const animalName = document.getElementById("animal-name");
  const animalImg = document.getElementById("animal-img");
  const animalSay = document.getElementById("animal-say");
  function renderAnimals(code) {
    animalsEl.textContent = "";
    const ids = (window.COUNTRY_ANIMALS || {})[code] || [];
    for (const id of ids) {
      const a = window.ANIMALS[id];
      if (!a || !a.img) continue;
      const b = document.createElement("button");
      b.setAttribute("aria-label", a.bg);
      b.appendChild(window.GeoBubaThumb.make(a.img, a.crop, { lazy: true, noReferrer: true }));
      b.addEventListener("click", () => openAnimal(id));
      animalsEl.appendChild(b);
    }
    renderCharacters(code);
  }

  // ---------- film characters ----------
  const STAR = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="g" cx=".5" cy=".4"><stop offset="0" stop-color="#fff3a8"/><stop offset="1" stop-color="#ffb21f"/></radialGradient></defs><rect width="100" height="100" fill="#7b4dff"/><path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="url(#g)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>');
  async function renderCharacters(code) {
    const all = window.CHARACTERS || {};
    const ids = Object.keys(all).filter(id => all[id].countries.includes(code));
    for (const id of ids) {
      const b = document.createElement("button");
      b.className = "star";
      b.setAttribute("aria-label", all[id].bg);
      const V = window.GeoBubaVoice;
      const src = (V && await V.photo("character", id)) || STAR;
      b.appendChild(window.GeoBubaThumb.make(src, src !== STAR && V ? await V.crop("character", id) : null));
      b.addEventListener("click", () => openCharacter(id));
      if (card.dataset.code === code) animalsEl.appendChild(b);
    }
  }
  async function openCharacter(id) {
    const ch = window.CHARACTERS[id];
    animalImg.src = (window.GeoBubaVoice && await window.GeoBubaVoice.photo("character", id)) || STAR;
    animalName.textContent = ch.bg.toLocaleUpperCase("bg");
    document.getElementById("animal-credit").textContent = "";
    renderAlike(null);
    animalView.dataset.kind = "character";
    animalView.dataset.id = id;
    animalView.classList.remove("hidden");
    playVoice("character", id, animalSay);
  }
  function openAnimal(id) {
    const a = window.ANIMALS[id];
    animalImg.src = a.img;
    animalName.textContent = a.bg.toLocaleUpperCase("bg");
    document.getElementById("animal-credit").textContent = "Снимка: " + (a.credit || "Wikimedia Commons") + " · Wikimedia Commons";
    renderAlike(id);
    animalView.dataset.kind = "animal";
    animalView.dataset.id = id;
    animalView.classList.remove("hidden");
    playVoice("animal", id, animalSay);
  }
  // "Looks like": the animal's look-alikes (window.LOOKALIKES), tap one to compare
  const alikeEl = document.getElementById("animal-alike");
  function renderAlike(id) {
    const pics = alikeEl.querySelector(".pics");
    pics.textContent = "";
    const others = new Set();
    if (id) for (const g of window.LOOKALIKES || []) if (g.includes(id)) g.forEach(x => x !== id && others.add(x));
    for (const x of others) {
      const a = window.ANIMALS[x];
      if (!a || !a.img) continue;
      const b = document.createElement("button");
      b.setAttribute("aria-label", a.bg);
      b.appendChild(window.GeoBubaThumb.make(a.img, a.crop, { lazy: true, noReferrer: true }));
      b.addEventListener("click", () => openAnimal(x));
      pics.appendChild(b);
    }
    alikeEl.classList.toggle("hidden", !pics.children.length);
    animalView.classList.toggle("has-alike", !!pics.children.length);
  }
  document.getElementById("animal-close").addEventListener("click", () => animalView.classList.add("hidden"));
  animalImg.addEventListener("click", () => playVoice(animalView.dataset.kind, animalView.dataset.id, animalSay));
  animalSay.addEventListener("click", () => playVoice(animalView.dataset.kind, animalView.dataset.id, animalSay));

  // ---------- voice ----------
  let currentAudio = null;
  window.addEventListener("geobuba:parent-open", () => { if (currentAudio) { currentAudio.pause(); currentAudio = null; } });
  function playName(code) { return playVoice("country", code, sayBtn); }
  async function playVoice(kind, id, btn) {
    const sayBtn = btn;
    const src = await (window.GeoBubaVoice ? window.GeoBubaVoice.get(kind, id) : null);
    if (currentAudio) currentAudio.pause();
    if (!src) {
      sayBtn.classList.remove("nosound"); void sayBtn.offsetWidth; sayBtn.classList.add("nosound");
      return;
    }
    currentAudio = new Audio(src);
    sayBtn.classList.add("playing");
    currentAudio.onended = currentAudio.onerror = () => sayBtn.classList.remove("playing");
    currentAudio.play().catch(() => sayBtn.classList.remove("playing"));
  }

  // ---------- API for the menu and the games (games.js) ----------
  function centerOf(code) {
    const d = dots.find(x => x.code === code);
    if (d) return d.coords;
    const f = features.find(x => x.properties.code === code);
    return f ? d3.geoCentroid(f) : null;
  }
  function animateZoom(target, dur = 600) {
    const from = zoom, t0 = performance.now();
    const step = now => {
      const t = Math.max(0, Math.min(1, (now - t0) / dur));
      zoom = from + (target - from) * d3.easeCubicInOut(t);
      applyScale(); render();
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  let autoSpinRaf = null;
  function autoSpin(on) {
    cancelAnimationFrame(autoSpinRaf); autoSpinRaf = null;
    if (!on) return;
    let last = performance.now();
    const step = now => {
      const r = projection.rotate();
      projection.rotate([r[0] + (now - last) * 0.006, r[1], 0]); last = now;
      render(); autoSpinRaf = requestAnimationFrame(step);
    };
    autoSpinRaf = requestAnimationFrame(step);
  }
  // Parent recording mode: stop redrawing the globe behind it. A spinning globe
  // keeps the iPad busy every frame and the microphone audio breaks up.
  let spinBeforeParent = false;
  window.addEventListener("geobuba:parent-open", () => {
    spinBeforeParent = !!autoSpinRaf; autoSpin(false);
    cancelAnimationFrame(pulseRaf); cancelAnimationFrame(spinning); spinning = null;
  });
  window.addEventListener("geobuba:parent-close", () => {
    if (spinBeforeParent) autoSpin(true);
    if (pulseCode) setPulse(pulseCode);
  });
  window.GeoBubaGlobe = {
    ready: readyP,
    codes: () => features.map(f => f.properties.code).concat(dots.filter(d => !d.feature).map(d => d.code)),
    area: code => { const f = features.find(x => x.properties.code === code); return f ? d3.geoArea(f) : 0; },
    centerOf,
    flyTo(code, dur) { const c = centerOf(code); if (c) flyTo(c, dur); },
    flyToPoint(lonlat, dur) { flyTo(lonlat, dur); },
    openCharacter: id => openCharacter(id),
    rotateTo(lonlat) { stopAnimations(); projection.rotate([-lonlat[0], clamp(-lonlat[1], -85, 85), 0]); render(); },
    getZoom: () => zoom,
    rotation: () => projection.rotate(),
    zoom: animateZoom,
    autoSpin,
    mark(code, color) { if (color) marks.set(code, color); else marks.delete(code); draw(); },
    clearMarks() { marks.clear(); placeMarks.clear(); draw(); },
    pulse: setPulse,
    addOverlay(fn) { overlays.add(fn); draw(); },
    removeOverlay(fn) { overlays.delete(fn); draw(); },
    redraw: draw,
    resize,
    // Layers: games show countries; the learning screen shows the buttons and her last choice.
    setLayer,
    markPlace(kind, id, color) { const k = kind + ":" + id; if (color) placeMarks.set(k, color); else placeMarks.delete(k); draw(); },
    showOceanLabels(on) { oceanLabels = on; draw(); },
    placeCenter(kind, id) {
      if (kind === "ocean") { const o = (window.OCEANS || []).find(k => k.id === id); return o && o.labels[0]; }
      return CONT[id] && CONT[id].at;
    },
    showLayerButtons(on) { layerBox.classList.toggle("hidden", !on); if (on) setLayer(savedLayer, false); },
    setTapHandler(fn) { tapHandler = fn; },
    onOpen(fn) { openListeners.push(fn); },
    open(code) { window.GeoBubaDebug.open(code); },
    closeCard,
    shift: px => setLift(-px),
    isCardOpen: () => !card.classList.contains("hidden"),
    reset() {
      tapHandler = null; marks.clear(); setPulse(null); overlays.clear();
      setLayer("countries", false); layerBox.classList.add("hidden");
      placeMarks.clear(); oceanLabels = true;
      animalView.classList.add("hidden");
      if (!card.classList.contains("hidden")) closeCard();
      if (zoom !== 1) animateZoom(1);
      setLift(0);
      draw();
    }
  };

  // for testing: GeoBubaDebug.open("BG")
  window.GeoBubaDebug = {
    open(code) {
      const d = dots.find(x => x.code === code);
      if (d) return select(d.feature || { type: "Point", properties: { code }, coordinates: d.coords }, d.coords);
      const f = features.find(x => x.properties.code === code);
      if (f) select(f, null);
    }
  };

  // ---------- layer buttons ----------
  const ICONS = {
    countries: `<svg viewBox="0 0 100 100"><defs><clipPath id="li-c1"><circle cx="50" cy="50" r="44"/></clipPath></defs><g clip-path="url(#li-c1)"><rect width="100" height="100" fill="#3d8fd6"/><path d="M10 20h45v35H10z" fill="#8bd17c"/><path d="M55 20h40v30H55z" fill="#f7c873"/><path d="M10 55h40v40H10z" fill="#f29e9e"/><path d="M50 50h45v45H50z" fill="#c9a7ef"/><path d="M10 55h85M55 20v30M50 50v45" stroke="#fff" stroke-width="5"/></g><circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="5"/></svg>`,
    relief: `<svg viewBox="0 0 100 100"><defs><clipPath id="li-c2"><circle cx="50" cy="50" r="44"/></clipPath></defs><g clip-path="url(#li-c2)"><rect width="100" height="100" fill="#1f5fa8"/><path d="M0 62 L22 30 L34 46 L52 16 L74 50 L84 38 L100 58 V100 H0Z" fill="#6f9a45"/><path d="M45 28 L52 16 L59 28 L55 26 L52 30 L49 26Z" fill="#fff"/><path d="M0 78 Q30 66 55 80 T100 76 V100 H0Z" fill="#c9a56b"/></g><circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="5"/></svg>`,
    continents: `<svg viewBox="0 0 100 100"><defs><clipPath id="li-c3"><circle cx="50" cy="50" r="44"/></clipPath></defs><g clip-path="url(#li-c3)"><rect width="100" height="100" fill="#3d8fd6"/><path d="M14 22 Q34 12 44 26 Q40 44 28 48 Q16 40 14 22Z" fill="#ec7fd0" stroke="#fff" stroke-width="4"/><path d="M30 54 Q42 54 40 70 Q34 86 30 88 Q24 70 30 54Z" fill="#5fd6c4" stroke="#fff" stroke-width="4"/><path d="M56 16 Q84 12 92 30 Q80 42 62 38 Q52 30 56 16Z" fill="#f28c6b" stroke="#fff" stroke-width="4"/><path d="M56 46 Q74 44 74 62 Q66 82 60 80 Q52 62 56 46Z" fill="#9bd36a" stroke="#fff" stroke-width="4"/><path d="M74 66 Q86 64 86 74 Q80 82 72 76Z" fill="#ffb04d" stroke="#fff" stroke-width="4"/><circle cx="90" cy="60" r="5" fill="#b9a0ff" stroke="#fff" stroke-width="3"/></g><circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="5"/></svg>`
  };
  const layerBox = document.createElement("div");
  layerBox.id = "layers"; layerBox.className = "layers hidden";
  for (const id of LAYERS) {
    const b = document.createElement("button");
    b.dataset.layer = id; b.innerHTML = ICONS[id];
    b.setAttribute("aria-label", { countries: "Държави", relief: "Земята", continents: "Континенти" }[id]);
    b.addEventListener("click", () => {
      if (layer === id) return;
      setLayer(id, true);
      if (window.GeoBubaVoice) window.GeoBubaVoice.get("phrase", "layer_" + id).then(src => {
        if (!src) return;
        if (currentAudio) currentAudio.pause();
        currentAudio = new Audio(src); currentAudio.play().catch(() => {});
      });
    });
    layerBox.appendChild(b);
  }
  document.body.appendChild(layerBox);
  function setLayer(id, save) {
    if (!LAYERS.includes(id)) return;
    if (save) { savedLayer = id; try { localStorage.setItem(LAYER_KEY, id); } catch (e) {} }
    if (id !== layer && !card.classList.contains("hidden") && (id === "continents" || layer === "continents")) closeCard();
    layer = id;
    for (const b of layerBox.children) b.classList.toggle("on", b.dataset.layer === id);
    draw();
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  resize();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").then(reg => {
      // check for a new version whenever the app comes back to the screen
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    // when a new version takes over, reload (but never in the middle of recording)
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading) return;
      const pm = document.getElementById("pm");
      if (pm && pm.classList.contains("open")) return;
      reloading = true; location.reload();
    });
  }
})();
