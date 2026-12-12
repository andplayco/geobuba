const fs=require('fs');
const topo=JSON.parse(fs.readFileSync('/tmp/gb/node_modules/world-atlas/countries-50m.json'));
const c=require('/tmp/gb/node_modules/i18n-iso-countries');
const fix={'Somaliland':'SO','Kosovo':'XK','N. Cyprus':'CY','Indian Ocean Ter.':'AU'};
const dn=new Intl.DisplayNames(['bg'],{type:'region'});
const out={};
for(const g of topo.objects.countries.geometries){
  let a2=g.id?c.numericToAlpha2(g.id):fix[g.properties.name];
  g.properties={code:a2||null};
  delete g.id;
  if(a2) out[a2]=dn.of(a2);
}
fs.writeFileSync(process.argv[2]+'/world.json',JSON.stringify(topo));
fs.writeFileSync('/tmp/names.json',JSON.stringify(out,null,0));
console.log(Object.keys(out).length);
console.log(Object.entries(out).map(e=>e.join('=')).join('; '));
