// Offline cache. Bump VERSION when files change.
const VERSION = "geobuba-v34";
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const core = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icon-512.png", "icon-192.png", "apple-touch-icon.png", "favicon.png",
      "lib/d3.min.js", "lib/topojson-client.min.js", "data/countries.js", "data/animals.js", "data/characters.js", "data/regions.js", "data/phrases.js", "data/continents.js", "relief.js", "img/earth-4k.jpg", "games.js", "games.css", "data/world.json", "voice.js", "thumb.js", "icons.js", "design.css",
      "fonts/Roobert-Regular.woff2", "fonts/sofia-sans-cyrillic-800-normal.woff2"];
    const flags = ["flags/AD.svg","flags/AE.svg","flags/AF.svg","flags/AG.svg","flags/AI.svg","flags/AL.svg","flags/AM.svg","flags/AO.svg","flags/AQ.svg","flags/AR.svg","flags/AS.svg","flags/AT.svg","flags/AU.svg","flags/AW.svg","flags/AX.svg","flags/AZ.svg","flags/BA.svg","flags/BB.svg","flags/BD.svg","flags/BE.svg","flags/BF.svg","flags/BG.svg","flags/BH.svg","flags/BI.svg","flags/BJ.svg","flags/BL.svg","flags/BM.svg","flags/BN.svg","flags/BO.svg","flags/BR.svg","flags/BS.svg","flags/BT.svg","flags/BW.svg","flags/BY.svg","flags/BZ.svg","flags/CA.svg","flags/CD.svg","flags/CF.svg","flags/CG.svg","flags/CH.svg","flags/CI.svg","flags/CK.svg","flags/CL.svg","flags/CM.svg","flags/CN.svg","flags/CO.svg","flags/CR.svg","flags/CU.svg","flags/CV.svg","flags/CW.svg","flags/CY.svg","flags/CZ.svg","flags/DE.svg","flags/DJ.svg","flags/DK.svg","flags/DM.svg","flags/DO.svg","flags/DZ.svg","flags/EC.svg","flags/EE.svg","flags/EG.svg","flags/EH.svg","flags/ER.svg","flags/ES.svg","flags/ET.svg","flags/FI.svg","flags/FJ.svg","flags/FK.svg","flags/FM.svg","flags/FO.svg","flags/FR.svg","flags/GA.svg","flags/GB.svg","flags/GD.svg","flags/GE.svg","flags/GG.svg","flags/GH.svg","flags/GL.svg","flags/GM.svg","flags/GN.svg","flags/GQ.svg","flags/GR.svg","flags/GS.svg","flags/GT.svg","flags/GU.svg","flags/GW.svg","flags/GY.svg","flags/HK.svg","flags/HM.svg","flags/HN.svg","flags/HR.svg","flags/HT.svg","flags/HU.svg","flags/ID.svg","flags/IE.svg","flags/IL.svg","flags/IM.svg","flags/IN.svg","flags/IO.svg","flags/IQ.svg","flags/IR.svg","flags/IS.svg","flags/IT.svg","flags/JE.svg","flags/JM.svg","flags/JO.svg","flags/JP.svg","flags/KE.svg","flags/KG.svg","flags/KH.svg","flags/KI.svg","flags/KM.svg","flags/KN.svg","flags/KP.svg","flags/KR.svg","flags/KW.svg","flags/KY.svg","flags/KZ.svg","flags/LA.svg","flags/LB.svg","flags/LC.svg","flags/LI.svg","flags/LK.svg","flags/LR.svg","flags/LS.svg","flags/LT.svg","flags/LU.svg","flags/LV.svg","flags/LY.svg","flags/MA.svg","flags/MC.svg","flags/MD.svg","flags/ME.svg","flags/MF.svg","flags/MG.svg","flags/MH.svg","flags/MK.svg","flags/ML.svg","flags/MM.svg","flags/MN.svg","flags/MO.svg","flags/MP.svg","flags/MR.svg","flags/MS.svg","flags/MT.svg","flags/MU.svg","flags/MV.svg","flags/MW.svg","flags/MX.svg","flags/MY.svg","flags/MZ.svg","flags/NA.svg","flags/NC.svg","flags/NE.svg","flags/NF.svg","flags/NG.svg","flags/NI.svg","flags/NL.svg","flags/NO.svg","flags/NP.svg","flags/NR.svg","flags/NU.svg","flags/NZ.svg","flags/OM.svg","flags/PA.svg","flags/PE.svg","flags/PF.svg","flags/PG.svg","flags/PH.svg","flags/PK.svg","flags/PL.svg","flags/PM.svg","flags/PN.svg","flags/PR.svg","flags/PS.svg","flags/PT.svg","flags/PW.svg","flags/PY.svg","flags/QA.svg","flags/RO.svg","flags/RS.svg","flags/RU.svg","flags/RW.svg","flags/SA.svg","flags/SB.svg","flags/SC.svg","flags/SD.svg","flags/SE.svg","flags/SG.svg","flags/SH.svg","flags/SI.svg","flags/SK.svg","flags/SL.svg","flags/SM.svg","flags/SN.svg","flags/SO.svg","flags/SR.svg","flags/SS.svg","flags/ST.svg","flags/SV.svg","flags/SX.svg","flags/SY.svg","flags/SZ.svg","flags/TC.svg","flags/TD.svg","flags/TF.svg","flags/TG.svg","flags/TH.svg","flags/TJ.svg","flags/TL.svg","flags/TM.svg","flags/TN.svg","flags/TO.svg","flags/TR.svg","flags/TT.svg","flags/TV.svg","flags/TW.svg","flags/TZ.svg","flags/UA.svg","flags/UG.svg","flags/US.svg","flags/US-HI.svg","flags/UY.svg","flags/UZ.svg","flags/VA.svg","flags/VC.svg","flags/VE.svg","flags/VG.svg","flags/VI.svg","flags/VN.svg","flags/VU.svg","flags/WF.svg","flags/WS.svg","flags/XK.svg","flags/YE.svg","flags/ZA.svg","flags/ZM.svg","flags/ZW.svg"];
    await cache.addAll(core.concat(flags).map(u => new Request(u, { cache: "reload" })));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// App files: network first so updates arrive; fall back to cache offline.
// Pictures (flags, animal photos): cache first, and remember them for offline use.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const isPicture = e.request.destination === "image" || url.pathname.includes("/flags/");
  e.respondWith(caches.open(VERSION).then(async cache => {
    const keep = res => { if (res && (res.ok || res.type === "opaque")) cache.put(e.request, res.clone()); return res; };
    if (isPicture) {
      const hit = (await cache.match(e.request)) || (await caches.match(e.request));
      return hit || fetch(e.request).then(keep);
    }
    // no-cache: always ask GitHub for the newest file, so old and new files never mix.
    // If GitHub answers with an error (or not at all), use the saved copy from any version,
    // never an error page, and only hand back index.html for the page itself.
    const saved = async () => (await cache.match(e.request)) || (await caches.match(e.request)) ||
      (e.request.mode === "navigate" ? (await cache.match("index.html")) || (await caches.match("index.html")) : null);
    try {
      const res = await fetch(e.request.mode === "navigate" ? e.request.url : e.request, { cache: "no-cache" });
      if (res.ok) return keep(res);
      return (await saved()) || res;
    } catch (err) { return (await saved()) || Response.error(); }
  }));
});
