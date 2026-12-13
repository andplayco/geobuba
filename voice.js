/* GeoBuba voice: recordings live in IndexedDB on this device.
   Parent mode: press and hold the top-left corner for 2 seconds. */
(() => {
  "use strict";

  // ---------- storage ----------
  const DB_NAME = "geobuba", STORE = "voice";
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
      const out = fn(s);
      t.oncomplete = () => res(out && "result" in out ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  }
  const getBlob = key => tx("readonly", s => s.get(key));
  const putBlob = (key, blob) => tx("readwrite", s => s.put(blob, key));
  const delBlob = key => tx("readwrite", s => s.delete(key));
  const allKeys = () => tx("readonly", s => s.getAllKeys());

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const urlCache = new Map();
  async function get(kind, id) {
    const key = kind + ":" + id;
    if (urlCache.has(key)) return urlCache.get(key);
    let url = null;
    try {
      const b = await getBlob(key);
      if (b) url = URL.createObjectURL(b);
    } catch (e) { /* storage unavailable */ }
    urlCache.set(key, url);
    return url;
  }
  function forget(key) {
    const u = urlCache.get(key);
    if (u) URL.revokeObjectURL(u);
    urlCache.delete(key);
  }
  const photoCache = new Map();
  async function photo(kind, id) {
    const key = "photo:" + kind + ":" + id;
    if (photoCache.has(key)) return photoCache.get(key);
    let url = null;
    try { const b = await getBlob(key); if (b) url = URL.createObjectURL(b); } catch (e) {}
    photoCache.set(key, url);
    return url;
  }
  // Where the round thumbnail sits on a photo: [x, y, w, h] fractions (see thumb.js), key "crop:<kind>:<id>".
  const cropCache = new Map();
  async function crop(kind, id) {
    const key = "crop:" + kind + ":" + id;
    if (cropCache.has(key)) return cropCache.get(key);
    let c = null;
    try {
      const b = await getBlob(key);
      if (b) { const j = JSON.parse(await b.text()); if (Array.isArray(j) && j.length === 4 && j.every(n => typeof n === "number")) c = j; }
    } catch (e) {}
    cropCache.set(key, c);
    return c;
  }
  window.GeoBubaVoice = { get, photo, crop };

  // ---------- parent mode UI ----------
  const style = document.createElement("style");
  style.textContent = `
  #pm-hotspot{position:fixed;left:0;top:0;width:110px;height:110px;z-index:5;display:flex;align-items:center;justify-content:center;padding-top:env(safe-area-inset-top);font-size:30px;opacity:.35;touch-action:none;-webkit-touch-callout:none}
  #pm-hold{position:fixed;left:25px;top:calc(25px + env(safe-area-inset-top));width:60px;height:60px;border-radius:50%;z-index:6;pointer-events:none;
    background:conic-gradient(#ffcc33 var(--p,0%),transparent 0);opacity:0;transition:opacity .2s}
  #pm{position:fixed;inset:0;z-index:20;background:#f6f3ea;color:#1d2b4f;display:none;flex-direction:column;
    font-family:"Roobert","SofiaSansBG",system-ui,sans-serif;-webkit-user-select:none;user-select:none}
  #pm.open{display:flex}
  #pm header{display:flex;gap:12px;align-items:center;padding:calc(14px + env(safe-area-inset-top)) 20px 12px;background:#0b2a4a;color:#fff;flex-wrap:wrap}
  #pm header h1{font-size:22px;margin:0 auto 0 0;font-weight:400}
  #pm button{font:inherit;font-size:17px;border:0;border-radius:14px;padding:10px 16px;min-height:48px;cursor:pointer;background:#e7e2d3;color:#1d2b4f}
  #pm header button{background:#1f4f80;color:#fff}
  #pm header button.on{background:#ffcc33;color:#1d2b4f}
  #pm .bar{display:flex;gap:10px;align-items:center;padding:12px 20px;flex-wrap:wrap;border-bottom:1px solid #ddd6c3}
  #pm input[type=search]{font:inherit;font-size:17px;padding:10px 14px;border-radius:12px;border:1px solid #cfc7b0;min-width:0;flex:1 1 200px;-webkit-user-select:text;user-select:text}
  #pm label{display:flex;gap:8px;align-items:center;font-size:17px}
  #pm .count{font-size:17px;margin-left:auto}
  #pm-mic{display:flex;align-items:center;gap:8px;font-size:14px;text-transform:none;opacity:.8}
  #pm-mic .lvl{width:140px;height:12px;border-radius:6px;background:#ddd6c3;overflow:hidden}
  #pm-mic .lvl i{display:block;height:100%;width:0;background:#3bb273;transition:width .08s}
  #pm ul{list-style:none;margin:0;padding:0 12px 40px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1}
  #pm li{display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid #e5dfcd}
  #pm li .nm{flex:1;font-size:24px;text-transform:uppercase;min-width:0}
  #pm li .st{width:30px;height:30px;flex:none;border-radius:50%;border:3px solid #cfc7b0;padding:4px;--ink:#fff}
  #pm li .st.done{background:#5fd6a4;border-color:#1d2b4f}
  #pm li button.ic{width:56px;padding:12px}
  #pm button .gbi{display:inline-block;width:24px;height:24px;vertical-align:middle}
  #pm li button.ph, #pm-get button{display:flex;align-items:center;gap:10px}
  #pm-get button .gbi{--ink:#1d2b4f}
  #pm li button.rec{background:#ff6b6b;color:#fff;min-width:140px;touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none}
  #pm li button.rec.live{background:#c0392b;transform:scale(1.06);box-shadow:0 0 0 6px rgba(192,57,43,.3)}
  #pm li button[disabled]{opacity:.35}
  #pm .note{padding:10px 20px;font-size:15px;background:#fff6d6}
  #pm li button.ph{padding:4px 10px}
  #pm li .ph .thumb{width:40px;height:40px}
  #pm-crop{position:fixed;inset:0;z-index:30;background:#0b2a4a;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;
    padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))}
  #pm-crop[hidden]{display:none}
  #pm-crop .stage{position:relative;overflow:hidden;touch-action:none;border-radius:8px;max-width:100%}
  #pm-crop .stage img{display:block;max-width:min(92vw,900px);max-height:62vh;pointer-events:none}
  #pm-crop .ring{position:absolute;border-radius:50%;border:4px solid #ffcc33;box-shadow:0 0 0 9999px rgba(0,0,0,.55);cursor:move}
  #pm-crop .row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center}
  #pm-crop .pv{width:96px;height:96px;border:4px solid #fff;flex:none}
  #pm-crop input[type=range]{width:220px}
  #pm-crop button.ok{background:#ffcc33}
  #pm-crop p{margin:0;font-size:17px;opacity:.8}
  #pm-get{position:fixed;inset:0;z-index:30;background:rgba(11,42,74,.92);color:#fff;display:flex;align-items:center;justify-content:center;
    padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))}
  #pm-get[hidden]{display:none}
  #pm-get .box{background:#0b2a4a;border-radius:20px;padding:22px;max-width:560px;width:100%;display:flex;flex-direction:column;gap:12px}
  #pm-get h2{margin:0;font-size:24px;font-weight:400;text-transform:uppercase}
  #pm-get p{margin:0;font-size:16px;opacity:.8;line-height:1.35}
  #pm-get button{width:100%;text-align:left}
  #pm-get button.go{background:#ffcc33}
  #pm-get .drop{border:3px dashed rgba(255,255,255,.45);border-radius:14px;padding:16px;font-size:17px;text-align:center;min-height:56px;
    -webkit-user-select:text;user-select:text;caret-color:transparent;outline:none}
  #pm-get .drop.over{border-color:#ffcc33;background:rgba(255,204,51,.15)}
  #pm-get .msg{color:#ffcc33;font-size:16px}
  #pm-get .msg:empty{display:none}
  #pm-get .row{display:flex;gap:10px}
  @keyframes pmblink{50%{opacity:.6}}
  `;
  document.head.appendChild(style);

  const hot = document.createElement("div"); hot.id = "pm-hotspot"; hot.innerHTML = window.GBI ? GBI.svg("mic") : "🎙️";
  const ring = document.createElement("div"); ring.id = "pm-hold";
  document.body.append(hot, ring);

  let holdTimer = null, holdStart = 0, raf = null;
  hot.addEventListener("pointerdown", e => {
    e.stopPropagation();
    holdStart = performance.now(); ring.style.opacity = 1;
    const tick = () => {
      const p = Math.min(1, (performance.now() - holdStart) / 2000);
      ring.style.setProperty("--p", (p * 100) + "%");
      if (p >= 1) { cancelHold(); openPM(); } else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  function cancelHold() { cancelAnimationFrame(raf); ring.style.opacity = 0; ring.style.setProperty("--p", "0%"); }
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => hot.addEventListener(ev, cancelHold));

  const pm = document.createElement("div"); pm.id = "pm";
  pm.innerHTML = `
    <header>
      <h1>Записи (за родители)</h1>
      <button data-tab="country" class="on">Държави</button>
      <button data-tab="animal">Животни</button>
      <button data-tab="character">Герои</button>
      <button data-tab="continent">Континенти</button>
      <button data-tab="ocean">Океани</button>
      <button data-tab="phrase">Фрази</button>
      <button id="pm-close">Готово</button>
    </header>
    <div class="bar">
      <input type="search" id="pm-q" placeholder="Търси…" autocomplete="off">
      <label><input type="checkbox" id="pm-missing"> Само без запис</label>
      <span id="pm-mic"><span class="lvl"><i></i></span><small></small></span>
      <span class="count" id="pm-count"></span>
    </div>
    <div class="bar">
      <button id="pm-export">Запази копие</button>
      <button id="pm-import">Зареди копие</button>
      <button id="pm-reset">Изчисти паспорта</button>
      <input type="file" id="pm-file" accept=".json,application/json" hidden>
    </div>
    <div class="note" id="pm-note" hidden></div>
    <ul id="pm-list"></ul>
    <input type="file" id="pm-photo" accept="image/*" hidden>
    <div id="pm-get" hidden><div class="box">
      <h2 id="pm-get-name"></h2>
      <p>1. Натисни „Търси в Google“. 2. Отвори снимката, задръж пръст върху нея и избери „Копирай“ или „Копирай адреса“. 3. Върни се тук и натисни „Постави“.</p>
      <button id="pm-get-search" class="go">${window.GBI ? GBI.svg("search") : ""}<span>Търси в Google</span></button>
      <button id="pm-get-paste">${window.GBI ? GBI.svg("paste") : ""}<span>Постави снимката или адреса ѝ</span></button>
      <div class="drop" id="pm-get-drop" contenteditable="true" inputmode="none">или задръж тук → Постави, или пусни снимка тук</div>
      <button id="pm-get-file">${window.GBI ? GBI.svg("picture") : ""}<span>Избери от „Снимки“ или „Файлове“</span></button>
      <div class="msg" id="pm-get-msg"></div>
      <button id="pm-get-cancel">Отказ</button>
    </div></div>
    <div id="pm-crop" hidden>
      <p>Премести кръга върху лицето. С плъзгача го направи по-голям или по-малък.</p>
      <div class="stage"><img alt=""><div class="ring"></div></div>
      <div class="row">
        <span class="thumb pv"><img alt=""></span>
        <label>Размер <input type="range" id="pm-zoom" min="10" max="100" value="60"></label>
      </div>
      <div class="row">
        <button id="pm-crop-new">Друга снимка</button>
        <button id="pm-crop-cancel">Отказ</button>
        <button id="pm-crop-ok" class="ok">Готово</button>
      </div>
    </div>`;
  document.body.appendChild(pm);

  const $ = s => pm.querySelector(s);
  let tab = "country", have = new Set();

  function items() {
    const coll = new Intl.Collator("bg");
    if (tab === "country") {
      const R = window.REGIONS || {}, N = window.COUNTRY_NAMES || {}, P = window.PARENT_NAMES || {};
      return Object.entries(N).map(([id, name]) => ({ id, name, hint: R[id] ? `${R[id].relation || "част от"} ${P[R[id].parent] || N[R[id].parent]}` : "" }))
        .sort((a, b) => coll.compare(a.name, b.name));
    }
    if (tab === "ocean") return (window.OCEANS || []).map(c => ({ id: c.id, name: c.bg }));
    if (tab === "continent") return (window.CONTINENTS || []).map(c => ({ id: c.id, name: c.bg }));
    if (tab === "phrase") return (window.PHRASES || []).map(p => ({ id: p.id, name: p.bg, hint: p.hint }));
    if (tab === "character") {
      const names = window.COUNTRY_NAMES || {};
      return Object.entries(window.CHARACTERS || {}).map(([id, c]) => ({ id, name: c.bg, hint: c.countries.map(k => names[k]).join(", ") }))
        .sort((a, b) => coll.compare(a.name, b.name));
    }
    return Object.entries(window.ANIMALS || {}).map(([id, a]) => ({ id, name: a.bg })).sort((a, b) => coll.compare(a.name, b.name));
  }

  async function openPM() {
    pm.classList.add("open");
    // Tell the rest of the app to release its sounds: on iPad a second
    // AudioContext or a playing <audio> next to the microphone makes
    // recordings cut out, go quiet or sound broken.
    window.dispatchEvent(new Event("geobuba:parent-open"));
    try { have = new Set(await allKeys()); } catch (e) { have = new Set(); note("Това устройство не позволява запис на файлове."); }
    render();
    setTimeout(() => ensureMic(true), 200); // let the game audio close first
  }
  function note(t) { const n = $("#pm-note"); n.textContent = t; n.hidden = !t; }
  $("#pm-close").onclick = () => { stopRec(); closeMic(); pm.classList.remove("open"); window.dispatchEvent(new Event("geobuba:parent-close")); };
  pm.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
    tab = b.dataset.tab;
    pm.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("on", x === b));
    render();
  });
  $("#pm-q").oninput = render;
  $("#pm-missing").onchange = render;

  let lastTotal = 0;
  function updateCount() {
    const n = [...have].filter(k => k.startsWith(tab + ":")).length;
    $("#pm-count").textContent = `${n} от ${lastTotal} записани`;
  }
  function render() {
    const q = $("#pm-q").value.trim().toLocaleLowerCase("bg");
    const onlyMissing = $("#pm-missing").checked;
    const all = items();
    const done = all.filter(i => have.has(tab + ":" + i.id)).length;
    $("#pm-count").textContent = `${done} от ${all.length} записани`;
    lastTotal = all.length;
    const ul = $("#pm-list"); ul.textContent = "";
    for (const it of all) {
      const key = tab + ":" + it.id, has = have.has(key);
      if (onlyMissing && has) continue;
      if (q && !it.name.toLocaleLowerCase("bg").includes(q)) continue;
      const li = document.createElement("li");
      li.dataset.key = key;
      const st = document.createElement("span"); st.className = "st"; st.classList.toggle("done", has); st.innerHTML = has ? GBI.svg("check") : "";
      const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = it.name;
      const rec = document.createElement("button"); rec.className = "rec"; rec.textContent = has ? "● Отново" : "● Задръж";
      const play = document.createElement("button"); play.className = "ic"; play.innerHTML = GBI.svg("play"); play.setAttribute("aria-label", "Чуй"); play.disabled = !has;
      const del = document.createElement("button"); del.className = "ic"; del.innerHTML = GBI.svg("trash"); del.setAttribute("aria-label", "Изтрий"); del.disabled = !has;
      rec.addEventListener("pointerdown", e => { e.preventDefault(); startRec(key, rec, e); });
      rec.addEventListener("pointerup", stopRec);
      rec.addEventListener("pointercancel", stopRec);
      rec.addEventListener("contextmenu", e => e.preventDefault());
      play.onclick = () => playKey(key);
      del.onclick = async () => { await delBlob(key); forget(key); have.delete(key); render(); };
      if (it.hint) { const h = document.createElement("small"); h.textContent = " · " + it.hint; h.style.cssText = "font-size:14px;text-transform:none;opacity:.6"; nm.appendChild(h); }
      li.append(st, nm);
      if (tab === "character") {
        const pk = "photo:character:" + it.id;
        const ph = document.createElement("button"); ph.className = "ph";
        if (have.has(pk)) {
          const th = window.GeoBubaThumb.make(null, null);
          Promise.all([photo("character", it.id), crop("character", it.id)]).then(([u, c]) => { if (u) window.GeoBubaThumb.set(th, u, c); });
          ph.appendChild(th);
          ph.onclick = () => editPhoto(pk);
        } else {
          ph.innerHTML = GBI.svg("camera") + "<span>Снимка</span>";
          ph.onclick = () => pickPhoto(pk);
        }
        li.appendChild(ph);
      }
      li.append(rec, play, del);
      ul.appendChild(li);
    }
  }

  // ---------- recording: hold to record ----------
  // Raw audio is captured continuously while parent mode is open, with a short
  // pre-roll, so pressing a little late never cuts the first sound.
  const PREROLL_S = 0.35, MAX_S = 8;
  let actx = null, stream = null, proc = null, rate = 48000;
  let preroll = [], prerollLen = 0, recBufs = null, recLen = 0, recKey = null, recBtn = null, recTimer = null;

  let micP = null;
  function ensureMic(quiet) {
    if (!micP) micP = openMic(quiet).finally(() => { micP = null; });
    return micP;
  }
  async function openMic(quiet) {
    if (actx && actx.state === "running") return true;
    try {
      if (!stream) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
      if (!actx) {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        rate = actx.sampleRate;
        const src = actx.createMediaStreamSource(stream);
        const onChunk = d => {
          meter(d);
          if (recBufs) { recBufs.push(d); recLen += d.length; return; }
          // Without echo cancellation the mic hears our own playback: keep it out of the pre-roll.
          if (actx.currentTime < playingUntil) { preroll = []; prerollLen = 0; return; }
          preroll.push(d); prerollLen += d.length;
          while (prerollLen - preroll[0].length > PREROLL_S * rate) prerollLen -= preroll.shift().length;
        };
        const mute = actx.createGain(); mute.gain.value = 0;
        // ScriptProcessor (main thread). An AudioWorklet gave pure silence on the iPad,
        // so it is not used; the globe is paused in parent mode so the main thread is free.
        proc = actx.createScriptProcessor(4096, 1, 1);
        proc.onaudioprocess = e => onChunk(new Float32Array(e.inputBuffer.getChannelData(0)));
        src.connect(proc); proc.connect(mute); mute.connect(actx.destination);
      }
      // Outside a touch iPad may leave resume() pending forever: don't wait on it.
      if (actx.state !== "running") await Promise.race([actx.resume(), new Promise(r => setTimeout(r, 600))]);
      micInfo();
      return true;
    } catch (e) {
      if (!quiet) note("Няма достъп до микрофона. Разреши го в Настройки → Safari → Микрофон.");
      closeMic();
      return false;
    }
  }

  // Live microphone level and which input is in use, so a dead or wrong mic is visible at once.
  let lastMeter = 0;
  function meter(d) {
    const now = performance.now(); if (now - lastMeter < 80) return; lastMeter = now;
    let p = 0; for (let i = 0; i < d.length; i += 4) p = Math.max(p, Math.abs(d[i]));
    $("#pm-mic i").style.width = Math.min(100, Math.round(Math.sqrt(p) * 100)) + "%";
  }
  function micInfo() {
    const t = stream && stream.getAudioTracks()[0];
    $("#pm-mic small").textContent = t ? `${t.label || "микрофон"} · ${actx ? actx.state : "-"} · ${rate} Hz` : "";
  }

  let held = false;
  async function startRec(key, btn, ev) {
    if (recBufs) return;
    held = true;
    if (ev && btn.setPointerCapture) try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
    const track = stream && stream.getAudioTracks()[0];
    if (actx && (actx.state === "closed" || !track || track.readyState === "ended")) closeMic();
    if (!actx) { if (await ensureMic()) note("Микрофонът е готов. Задръж бутона, докато казваш думата."); return; }
    if (actx.state !== "running") { try { await actx.resume(); } catch (e) {} }
    if (actx.state !== "running") { closeMic(); await ensureMic(); }
    micInfo();
    if (!held) return; // finger already lifted
    note("");
    recBufs = preroll.slice(); recLen = prerollLen; recKey = key; recBtn = btn;
    btn.classList.add("live"); btn.textContent = "● Говори…";
    recTimer = setTimeout(() => stopRec(), MAX_S * 1000);
  }

  async function stopRec() {
    held = false;
    if (!recBufs) return;
    clearTimeout(recTimer);
    const bufs = recBufs, len = recLen, key = recKey, btn = recBtn;
    recBufs = null; recKey = null; recBtn = null;
    preroll = []; prerollLen = 0;
    btn.classList.remove("live");
    const all = new Float32Array(len); let o = 0;
    for (const b of bufs) { all.set(b, o); o += b.length; }
    const clip = trim(all);
    if (!clip) {
      btn.textContent = "● Задръж";
      note("Не чух нищо. Опитай пак: задръж бутона, докато говориш.");
      closeMic(); ensureMic();
      return;
    }
    const blob = toWav(clip);
    btn.textContent = "✓ Готово";
    have.add(key); forget(key);
    const li = btn.closest("li");
    if (li) { { const st = li.querySelector(".st"); st.classList.add("done"); st.innerHTML = GBI.svg("check"); } li.querySelectorAll("button[disabled]").forEach(b => b.disabled = false); }
    updateCount();
    playSamples(clip);
    try { await putBlob(key, blob); } catch (e) { note("Записът не можа да се запази."); have.delete(key); }
  }

  // Cut silence at both ends (keep a little padding) and normalise loudness.
  function trim(x) {
    const win = Math.round(rate * 0.02), pad = Math.round(rate * 0.12);
    let peak = 0; for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
    if (peak < 0.02) return null;
    const thr = Math.max(0.015, peak * 0.08);
    const loud = i => { let m = 0; for (let j = i; j < Math.min(x.length, i + win); j++) m = Math.max(m, Math.abs(x[j])); return m > thr; };
    let s = 0; while (s < x.length && !loud(s)) s += win;
    let e = x.length - win; while (e > s && !loud(e)) e -= win;
    s = Math.max(0, s - pad); e = Math.min(x.length, e + win + pad);
    const out = x.slice(s, e), g = Math.min(8, 0.9 / peak);
    for (let i = 0; i < out.length; i++) out[i] *= g;
    // fade in/out to avoid clicks
    const f = Math.min(out.length >> 1, Math.round(rate * 0.01));
    for (let i = 0; i < f; i++) { out[i] *= i / f; out[out.length - 1 - i] *= i / f; }
    return out;
  }

  // Mono 16-bit WAV at half the device rate (24 kHz on iPad), small and plays everywhere.
  function toWav(x) {
    const step = rate >= 44100 ? 2 : 1, sr = Math.round(rate / step), n = Math.floor(x.length / step);
    const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, "data"); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      let sum = 0; for (let j = 0; j < step; j++) sum += x[i * step + j];
      const s = Math.max(-1, Math.min(1, sum / step));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([buf], { type: "audio/wav" });
  }

  // Play through the recording AudioContext: on iPad an <audio> element switches
  // the audio session to playback-only and silences the microphone.
  let current = null, playingUntil = 0;
  function playBuffer(ab) {
    if (current) try { current.stop(); } catch (e) {}
    current = actx.createBufferSource(); current.buffer = ab; current.connect(actx.destination); current.start();
    playingUntil = actx.currentTime + ab.duration + 0.1;
  }
  function playSamples(x) {
    if (!actx) return;
    const ab = actx.createBuffer(1, x.length, rate); ab.copyToChannel(x, 0); playBuffer(ab);
  }
  let player = null;
  async function playKey(key) {
    if (actx && actx.state === "running") {
      try {
        const blob = await getBlob(key); if (!blob) return;
        const raw = await blob.arrayBuffer();
        const ab = await new Promise((res, rej) => actx.decodeAudioData(raw, res, rej));
        return playBuffer(ab);
      } catch (e) { /* fall back below */ }
    }
    const [kind, id] = key.split(":");
    const url = await get(kind, id);
    if (!url) return;
    if (player) player.pause();
    player = new Audio(url); player.play().catch(() => {});
  }
  function closeMic() {
    if (proc) { proc.onaudioprocess = null; if (proc.port) proc.port.onmessage = null; try { proc.disconnect(); } catch (e) {} }
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (actx) actx.close().catch(() => {});
    actx = null; stream = null; proc = null; preroll = []; prerollLen = 0; playingUntil = 0;
  }

  // ---------- photos for characters (stay on this device) ----------
  // A new photo opens the crop screen first; the full photo is kept, the crop only picks the round thumbnail.
  // A photo comes from a web search (copy in Safari, then paste here), a drop, or the photo library.
  // A copied image address works too (see useUrl). The photo is only ever stored on this device.
  let photoKey = null;
  const getBox = $("#pm-get"), getMsg = $("#pm-get-msg"), dropEl = $("#pm-get-drop"), DROP_TEXT = dropEl.textContent;
  function pickPhoto(key) {
    photoKey = key;
    const id = key.split(":")[2], ch = (window.CHARACTERS || {})[id] || {};
    $("#pm-get-name").textContent = ch.bg || id;
    getMsg.textContent = ""; dropEl.textContent = DROP_TEXT;
    getBox.hidden = false;
  }
  function closeGet() { getBox.hidden = true; dropEl.blur(); }
  function searchQuery(id) {
    const ch = (window.CHARACTERS || {})[id] || {};
    return (window.CHARACTER_SEARCH || {})[id] || [ch.bg, ch.film].filter(Boolean).join(" ");
  }
  $("#pm-get-search").onclick = () => {
    const id = photoKey.split(":")[2];
    window.open("https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(searchQuery(id)), "_blank", "noopener");
    getMsg.textContent = "Когато копираш снимка, върни се тук и натисни „Постави“.";
  };
  $("#pm-get-cancel").onclick = closeGet;
  $("#pm-get-file").onclick = () => $("#pm-photo").click();
  $("#pm-photo").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) useImage(f); };

  async function useImage(blob) {
    if (!photoKey) return;
    try {
      const bmp = await createImageBitmap(blob);
      const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * scale); cv.height = Math.round(bmp.height * scale);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const out = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.85));
      closeGet();
      openCrop(photoKey, out, null);
    } catch (err) { getMsg.textContent = "Снимката не може да се зареди. Опитай друга."; }
  }
  // Only the image address was copied: download the picture from it. Most sites don't let a web
  // app fetch their images directly (CORS), so then we ask wsrv.nl, a free public image proxy that
  // does allow it, to fetch it for us. The picture is still only stored on this device.
  function realImageUrl(url) {
    // Google Images "copy link" gives https://www.google.com/imgres?imgurl=<the real picture>&...
    try {
      const u = new URL(url);
      const inner = u.searchParams.get("imgurl") || u.searchParams.get("mediaurl") || u.searchParams.get("url");
      if (inner && /^https?:\/\//i.test(inner) && /(^|\.)(google|bing)\./i.test(u.hostname)) return inner;
    } catch (e) {}
    return url;
  }
  async function fetchImage(url) {
    const r = await fetch(url, { mode: "cors", referrerPolicy: "no-referrer" });
    if (!r.ok) throw new Error(r.status);
    const b = await r.blob();
    if (!b.type.startsWith("image/")) throw new Error(b.type);
    return b;
  }
  async function useUrl(url) {
    if (/^data:image\//i.test(url)) { try { await useImage(await fetchImage(url)); return true; } catch (e) { return false; } }
    if (!/^https?:\/\//i.test(url)) return false;
    url = realImageUrl(url);
    getMsg.textContent = "Свалям снимката…";
    for (const src of [url, "https://wsrv.nl/?n=-1&w=1200&output=jpg&url=" + encodeURIComponent(url)]) {
      try { await useImage(await fetchImage(src)); return true; } catch (e) {}
    }
    getMsg.textContent = "";
    return false;
  }
  const LINK_ONLY = "Тази връзка не води до снимка. Отвори снимката по-голяма, задръж върху нея и избери „Копирай“ или „Копирай адреса на изображението“.";
  async function fromTransfer(dt) {
    for (const it of dt.items || []) if (it.kind === "file" && it.type.startsWith("image/")) { const f = it.getAsFile(); if (f) return useImage(f); }
    for (const f of dt.files || []) if (f.type.startsWith("image/")) return useImage(f);
    const html = dt.getData("text/html"), m = html && html.match(/<img[^>]+src="([^"]+)"/i);
    const url = (m && m[1].replace(/&amp;/g, "&")) || dt.getData("text/uri-list") || dt.getData("text/plain");
    if (url && await useUrl(url.trim())) return;
    getMsg.textContent = url ? LINK_ONLY : "Няма копирана снимка.";
  }
  $("#pm-get-paste").onclick = async () => {
    getMsg.textContent = "";
    if (!navigator.clipboard || !navigator.clipboard.read) {
      getMsg.textContent = "Задръж в рамката отдолу и избери „Постави“."; dropEl.focus(); return;
    }
    try {
      const items = await navigator.clipboard.read();
      let url = "";
      for (const it of items) {
        const t = it.types.find(x => x.startsWith("image/"));
        if (t) return useImage(await it.getType(t));
        for (const tt of ["text/uri-list", "text/plain"]) if (!url && it.types.includes(tt)) url = (await (await it.getType(tt)).text()).trim();
      }
      if (url && await useUrl(url)) return;
      getMsg.textContent = url ? LINK_ONLY : "Няма копирана снимка.";
    } catch (e) {
      getMsg.textContent = "Не стана. Задръж в рамката отдолу и избери „Постави“."; dropEl.focus();
    }
  };
  dropEl.addEventListener("paste", e => { e.preventDefault(); fromTransfer(e.clipboardData); });
  dropEl.addEventListener("beforeinput", e => e.preventDefault()); // keep the box's text as it is
  dropEl.addEventListener("dragover", e => { e.preventDefault(); dropEl.classList.add("over"); });
  dropEl.addEventListener("dragleave", () => dropEl.classList.remove("over"));
  dropEl.addEventListener("drop", e => { e.preventDefault(); dropEl.classList.remove("over"); fromTransfer(e.dataTransfer); });
  async function editPhoto(key) {
    const b = await getBlob(key).catch(() => null);
    if (!b) return pickPhoto(key);
    const [, kind, id] = key.split(":");
    openCrop(key, null, await crop(kind, id));
  }

  // crop screen: c = { cx, cy, s } — centre as fractions of the photo, size as a fraction of its shorter side
  const cropBox = $("#pm-crop"), stage = cropBox.querySelector(".stage"), stageImg = stage.querySelector("img"), ringEl = stage.querySelector(".ring");
  const pv = cropBox.querySelector(".pv"), zoom = $("#pm-zoom");
  let cropKey = null, cropBlob = null, cropUrl = null, c = null, W = 1, H = 1;
  function toCrop() {
    const m = Math.min(W, H), side = c.s * m;
    const l = Math.min(Math.max(0, c.cx * W - side / 2), W - side), t = Math.min(Math.max(0, c.cy * H - side / 2), H - side);
    return [l / W, t / H, side / W, side / H].map(v => Math.round(v * 10000) / 10000);
  }
  function fromCrop(k) { const m = Math.min(W, H); return { cx: k[0] + k[2] / 2, cy: k[1] + k[3] / 2, s: k[2] * W / m }; }
  function drawCrop() {
    const k = toCrop(), dw = stageImg.clientWidth, dh = stageImg.clientHeight;
    Object.assign(ringEl.style, { left: k[0] * dw + "px", top: k[1] * dh + "px", width: k[2] * dw + "px", height: k[3] * dh + "px" });
    window.GeoBubaThumb.set(pv, cropUrl, k);
  }
  function openCrop(key, newBlob, saved) {
    cropKey = key; cropBlob = newBlob;
    if (cropUrl) URL.revokeObjectURL(cropUrl);
    cropUrl = null;
    const show = blob => {
      cropUrl = URL.createObjectURL(blob);
      stageImg.onload = () => {
        W = stageImg.naturalWidth; H = stageImg.naturalHeight;
        c = fromCrop(saved || window.GeoBubaThumb.autoCrop(W, H));
        zoom.value = Math.round(c.s * 100);
        drawCrop();
      };
      stageImg.src = cropUrl;
    };
    cropBox.hidden = false;
    if (newBlob) show(newBlob); else getBlob(key).then(b => b && show(b));
  }
  function closeCrop() { cropBox.hidden = true; if (cropUrl) URL.revokeObjectURL(cropUrl); cropUrl = null; cropBlob = null; }
  zoom.oninput = () => { if (c) { c.s = zoom.value / 100; drawCrop(); } };
  let drag = null;
  stage.addEventListener("pointerdown", e => { if (!c) return; e.preventDefault(); stage.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, cx: c.cx, cy: c.cy }; });
  stage.addEventListener("pointermove", e => {
    if (!drag) return;
    const k = toCrop(), half = k.map(v => v / 2);
    c.cx = Math.min(1 - half[2], Math.max(half[2], drag.cx + (e.clientX - drag.x) / stageImg.clientWidth));
    c.cy = Math.min(1 - half[3], Math.max(half[3], drag.cy + (e.clientY - drag.y) / stageImg.clientHeight));
    drawCrop();
  });
  ["pointerup", "pointercancel"].forEach(ev => stage.addEventListener(ev, () => { drag = null; }));
  $("#pm-crop-cancel").onclick = closeCrop;
  $("#pm-crop-new").onclick = () => { const k = cropKey; closeCrop(); pickPhoto(k); };
  $("#pm-crop-ok").onclick = async () => {
    const key = cropKey, ck = "crop:" + key.slice("photo:".length), k = toCrop(), blob = cropBlob;
    closeCrop();
    try {
      if (blob) await putBlob(key, blob);
      await putBlob(ck, new Blob([JSON.stringify(k)], { type: "application/json" }));
      const old = photoCache.get(key); if (old) URL.revokeObjectURL(old); photoCache.delete(key);
      cropCache.delete(ck);
      have.add(key); have.add(ck); render();
    } catch (err) { note("Снимката не можа да се запази."); }
  };

  // ---------- reset the child's progress (passport stamps) ----------
  let resetArm = null;
  $("#pm-reset").onclick = () => {
    const b = $("#pm-reset");
    if (!resetArm) {
      b.textContent = "Сигурен ли си? Натисни пак";
      resetArm = setTimeout(() => { resetArm = null; b.textContent = "Изчисти паспорта"; }, 4000);
      return;
    }
    clearTimeout(resetArm); resetArm = null; b.textContent = "Изчисти паспорта";
    window.dispatchEvent(new Event("geobuba:reset-progress"));
    note("Паспортът е празен.");
  };

  // ---------- backup ----------
  const toB64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  $("#pm-export").onclick = async () => {
    const keys = await allKeys(), data = {};
    for (const k of keys) data[k] = await toB64(await getBlob(k));
    const blob = new Blob([JSON.stringify({ app: "geobuba", v: 1, recordings: data })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `geobuba-zapisi-${new Date().toLocaleDateString("sv")}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    note(`Запазени ${keys.filter(k => !k.startsWith("crop:")).length} записа във файл.`);
  };
  $("#pm-import").onclick = () => $("#pm-file").click();
  $("#pm-file").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      let n = 0;
      for (const [k, dataUrl] of Object.entries(j.recordings || {})) {
        const blob = await (await fetch(dataUrl)).blob();
        await putBlob(k, blob); forget(k); have.add(k); cropCache.delete(k);
        if (!k.startsWith("crop:")) n++;
        const pu = photoCache.get(k); if (pu) URL.revokeObjectURL(pu); photoCache.delete(k);
      }
      note(`Заредени ${n} записа.`); render();
    } catch (err) { note("Файлът не може да се прочете."); }
    e.target.value = "";
  };
})();
