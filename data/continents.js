// Continents for the "Континенти" layer. A parent records each name in parent mode
// (tab "Континенти", keys "continent:<id>").
window.CONTINENTS = [
  { id: "europe",     bg: "Европа",              color: "#f4d35e", at: [15, 52] },
  { id: "asia",       bg: "Азия",                color: "#f28c6b", at: [90, 45] },
  { id: "africa",     bg: "Африка",              color: "#9bd36a", at: [20, 5] },
  { id: "n_america",  bg: "Северна Америка",     color: "#ec7fd0", at: [-100, 45] },
  { id: "s_america",  bg: "Южна Америка",        color: "#5fd6c4", at: [-60, -15] },
  { id: "australia",  bg: "Австралия",           color: "#ffb04d", at: [134, -25] },
  { id: "oceania",    bg: "Океания",             color: "#b9a0ff", at: [170, -12],
    // Oceania is mostly tiny islands, so the layer also shows the sea area they are in
    // (tinted, with an outline); tapping the sea inside it says "Океания".
    region: [[
      [131, 5], [132, 11], [140, 22], [150, 25], [165, 21], [-175, 27], [-157, 27], [-150, 22],
      [-140, 10], [-128, -5], [-104, -20], [-104, -32], [-132, -32], [-170, -36],
      [-174, -50], [164, -52], [160, -40], [156, -27], [156, -15], [150, -12.5], [141.2, -9.6],
      [141.2, -2.4], [134, 1.5], [131, 5]
    ]] },
  { id: "antarctica", bg: "Антарктида",          color: "#e8f1f8", at: [0, -85] }
];

// Which continent each country or island group belongs to (by its code in data/countries.js).
window.CONTINENT_OF = (() => {
  const lists = {
    europe: "AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK IT-82 IT-88 FR-20 GR-M ES-IB PT-20 NO-SJ",
    asia: "AF AE AM AZ BH BD BT BN KH CN CY GE HK IN ID IR IQ IL JO JP KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM UZ VN YE IO ID-BA",
    africa: "DZ AO BJ BW BF BI CM CV CF TD KM CD CG CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG EH ZM ZW SH TF ES-CN PT-30 TZ-ZAN",
    n_america: "AG AI AW BS BB BZ BM VG CA KY CR CU CW DM DO SV GL GD GT HT HN JM MX MS NI PA PR BL KN LC MF PM VC SX TT TC US VI",
    s_america: "AR BO BR CL CO EC FK GY PY PE SR UY VE GS EC-W",
    australia: "AU AU-TAS HM",
    oceania: "AS CK FJ PF GU KI MH FM NR NC NZ NU NF MP PW PG PN WS SB TO TV VU WF US-HI CL-IP",
    antarctica: "AQ"
  };
  const out = {};
  for (const [c, s] of Object.entries(lists)) for (const code of s.split(" ")) out[code] = c;
  return out;
})();

// Countries on two continents: the part inside this outline is in Europe, the rest in Asia.
// Russia: west of the Ural mountains and the Ural river (the Caucasus is the border with Georgia
// and Azerbaijan). Turkey: Thrace, west of the Bosporus.
window.CONTINENT_SPLITS = {
  RU: { inside: "europe", outside: "asia", polygon: [[
    [10, 40], [10, 84], [69, 84], [68.5, 76], [66.5, 70.5], [66.8, 68.6],
    [65.5, 67.6], [64.0, 66.6], [61.0, 65.4], [59.6, 64.0], [59.4, 62.0], [59.2, 60.0],
    [59.6, 58.0], [59.4, 56.0], [59.0, 54.0], [58.6, 52.0], [58.2, 51.0], [54.0, 50.5],
    [51.5, 47.0], [49.0, 45.0], [48.0, 40], [10, 40]
  ]] },
  TR: { inside: "europe", outside: "asia", polygon: [[
    [25, 40.8], [25, 42.5], [29.3, 42.5], [29.3, 41.25], [28.95, 41.0], [26.6, 40.2], [25, 40.8]
  ]] },
};
// The Europe/Asia line drawn across Russia, from the Kara Sea down to the Caspian Sea.
window.URAL_LINE = [
  [66.8, 69.0], [66.8, 68.6], [65.5, 67.6], [64.0, 66.6], [61.0, 65.4], [59.6, 64.0], [59.4, 62.0], [59.2, 60.0],
  [59.6, 58.0], [59.4, 56.0], [59.0, 54.0], [58.6, 52.0], [58.2, 51.0]
];

// Oceans for the "Континенти" layer: labels on the globe, and the sea says its name when tapped
// (parent mode tab "Океани", keys "ocean:<id>").
window.OCEANS = [
  { id: "pacific",  bg: "Тихи океан",               labels: [[-145, 5], [160, 25], [-120, -35]] },
  { id: "atlantic", bg: "Атлантически океан",       labels: [[-40, 25], [-15, -25]] },
  { id: "indian",   bg: "Индийски океан",           labels: [[78, -22]] },
  { id: "arctic",   bg: "Северен ледовит океан",    labels: [[-150, 80], [60, 84]] },
  { id: "southern", bg: "Южен океан",               labels: [[-30, -62], [100, -60], [-150, -66]] }
];
// Which ocean a point at sea is in (simple lines, good enough for a child's globe).
window.oceanAt = (lon, lat) => {
  if (lon >= 46 && lon <= 55.5 && lat >= 36 && lat <= 47.5) return null;           // Caspian Sea (a lake)
  if (lat <= -60) return "southern";
  if (lat >= 66 && !(lon > -25 && lon < 25 && lat < 72)) return "arctic";
  if (lat < -30) return lon >= -67 && lon < 20 ? "atlantic" : lon >= 20 && lon < 147 ? "indian" : "pacific";
  if (lat < 0) {
    if (lon >= 20 && lon < 147 && !(lon > 105 && lat > -8)) return "indian";
    return lon >= -70 && lon < 20 ? "atlantic" : "pacific";
  }
  // northern half
  if (lon >= 100 || lon < -150) return "pacific";
  if (lon >= 30 && lat <= 30) return "indian";                                       // incl. Red Sea, Gulf
  if (lon >= 0) return "atlantic";                                                     // Mediterranean, Black Sea
  const edge = lat < 9 ? -78 : lat < 14 ? -86 : lat < 18 ? -94 : lat < 30 ? -106 : lat < 50 ? -112 : -100;
  return lon < edge ? "pacific" : "atlantic";
};
