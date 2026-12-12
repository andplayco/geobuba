const fs=require('fs');const A=process.argv[2];
const names=JSON.parse(fs.readFileSync('/tmp/names.json'));
const ov={US:'САЩ',GB:'Великобритания',MM:'Мианмар',BN:'Бруней',PS:'Палестина',MO:'Макао',HK:'Хонконг',TL:'Източен Тимор',CD:'ДР Конго',CG:'Конго',CI:"Кот д'Ивоар",AQ:'Антарктида',IM:'Остров Ман',TC:'Търкс и Кайкос',CK:'Острови Кук',HM:'Острови Хърд и Макдоналд',NF:'Остров Норфолк',GS:'Южна Джорджия',IO:'Чагос',VA:'Ватикан'};
const out={};const missing=[];
for(const [k,v] of Object.entries(names)){out[k]=ov[k]||v;
 const src=`/tmp/gb/node_modules/flag-icons/flags/4x3/${k.toLowerCase()}.svg`;
 if(fs.existsSync(src)) fs.copyFileSync(src,`${A}/flags/${k}.svg`); else missing.push(k);}
fs.writeFileSync(A+'/data/countries.js','// Bulgarian country names, edit freely\nwindow.COUNTRY_NAMES='+JSON.stringify(out,null,1)+';\n');
console.log('missing flags',missing);
