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
  window.GeoBubaVoice = { get };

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
  #pm ul{list-style:none;margin:0;padding:0 12px 40px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1}
  #pm li{display:flex;align-items:center;gap:10px;padding:8px;border-bottom:1px solid #e5dfcd}
  #pm li .nm{flex:1;font-size:24px;text-transform:uppercase;min-width:0}
  #pm li .st{width:30px;font-size:22px;text-align:center}
  #pm li button.rec{background:#ff6b6b;color:#fff;min-width:118px}
  #pm li button.rec.live{background:#c0392b;animation:pmblink 1s infinite}
  #pm li button[disabled]{opacity:.35}
  #pm .note{padding:10px 20px;font-size:15px;background:#fff6d6}
  @keyframes pmblink{50%{opacity:.6}}
  `;
  document.head.appendChild(style);

  const hot = document.createElement("div"); hot.id = "pm-hotspot"; hot.textContent = "🎙️";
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
      <button id="pm-close">Готово</button>
    </header>
    <div class="bar">
      <input type="search" id="pm-q" placeholder="Търси…" autocomplete="off">
      <label><input type="checkbox" id="pm-missing"> Само без запис</label>
      <span class="count" id="pm-count"></span>
    </div>
    <div class="bar">
      <button id="pm-export">Запази копие</button>
      <button id="pm-import">Зареди копие</button>
      <input type="file" id="pm-file" accept=".json,application/json" hidden>
    </div>
    <div class="note" id="pm-note" hidden></div>
    <ul id="pm-list"></ul>`;
  document.body.appendChild(pm);

  const $ = s => pm.querySelector(s);
  let tab = "country", have = new Set();

  function items() {
    const coll = new Intl.Collator("bg");
    if (tab === "country") {
      return Object.entries(window.COUNTRY_NAMES || {}).map(([id, name]) => ({ id, name })).sort((a, b) => coll.compare(a.name, b.name));
    }
    return Object.entries(window.ANIMALS || {}).map(([id, a]) => ({ id, name: a.bg })).sort((a, b) => coll.compare(a.name, b.name));
  }

  async function openPM() {
    pm.classList.add("open");
    try { have = new Set(await allKeys()); } catch (e) { have = new Set(); note("Това устройство не позволява запис на файлове."); }
    render();
  }
  function note(t) { const n = $("#pm-note"); n.textContent = t; n.hidden = !t; }
  $("#pm-close").onclick = () => { stopRec(); pm.classList.remove("open"); };
  pm.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => {
    tab = b.dataset.tab;
    pm.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("on", x === b));
    render();
  });
  $("#pm-q").oninput = render;
  $("#pm-missing").onchange = render;

  function render() {
    const q = $("#pm-q").value.trim().toLocaleLowerCase("bg");
    const onlyMissing = $("#pm-missing").checked;
    const all = items();
    const done = all.filter(i => have.has(tab + ":" + i.id)).length;
    $("#pm-count").textContent = `${done} от ${all.length} записани`;
    const ul = $("#pm-list"); ul.textContent = "";
    for (const it of all) {
      const key = tab + ":" + it.id, has = have.has(key);
      if (onlyMissing && has) continue;
      if (q && !it.name.toLocaleLowerCase("bg").includes(q)) continue;
      const li = document.createElement("li");
      li.dataset.key = key;
      const st = document.createElement("span"); st.className = "st"; st.textContent = has ? "✅" : "⚪";
      const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = it.name;
      const rec = document.createElement("button"); rec.className = "rec"; rec.textContent = has ? "● Отново" : "● Запиши";
      const play = document.createElement("button"); play.textContent = "▶"; play.disabled = !has;
      const del = document.createElement("button"); del.textContent = "✕"; del.disabled = !has;
      rec.onclick = () => toggleRec(key, rec);
      play.onclick = () => playKey(key);
      del.onclick = async () => { await delBlob(key); forget(key); have.delete(key); render(); };
      li.append(st, nm, rec, play, del);
      ul.appendChild(li);
    }
  }

  // ---------- recording ----------
  let stream = null, recorder = null, recKey = null, recBtn = null, chunks = [];
  function pickType() {
    const types = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"];
    return (window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))) || "";
  }
  async function toggleRec(key, btn) {
    if (recorder && recKey === key) return stopRec();
    stopRec();
    try {
      if (!stream) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) { note("Няма достъп до микрофона. Разреши го в Настройки → Safari → Микрофон."); return; }
    note("");
    const type = pickType();
    recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    recKey = key; recBtn = btn; chunks = [];
    recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || type || "audio/mp4" });
      const k = recKey; recorder = null; recKey = null;
      if (blob.size > 0) {
        await putBlob(k, blob); forget(k); have.add(k);
        render(); playKey(k);
      }
    };
    recorder.start();
    btn.classList.add("live"); btn.textContent = "■ Спри";
    // safety stop after 8 seconds
    setTimeout(() => { if (recorder && recKey === key) stopRec(); }, 8000);
  }
  function stopRec() {
    if (recorder && recorder.state !== "inactive") recorder.stop();
    if (recBtn) recBtn.classList.remove("live");
  }
  let player = null;
  async function playKey(key) {
    const [kind, id] = key.split(":");
    const url = await get(kind, id);
    if (!url) return;
    if (player) player.pause();
    player = new Audio(url); player.play().catch(() => {});
  }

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
    note(`Запазени ${keys.length} записа във файл.`);
  };
  $("#pm-import").onclick = () => $("#pm-file").click();
  $("#pm-file").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      let n = 0;
      for (const [k, dataUrl] of Object.entries(j.recordings || {})) {
        const blob = await (await fetch(dataUrl)).blob();
        await putBlob(k, blob); forget(k); have.add(k); n++;
      }
      note(`Заредени ${n} записа.`); render();
    } catch (err) { note("Файлът не може да се прочете."); }
    e.target.value = "";
  };
})();
