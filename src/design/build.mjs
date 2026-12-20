import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const file=n=>new URL(n,import.meta.url);
const data=JSON.parse(readFileSync(file('tokens.json'),'utf8'));
const {themes:{light,dark},aliases,grid,motion,layout,controls,type,provisionalType,breakpoints:b,responsive:r}=data;
assert.deepEqual(Object.keys(light).sort(),Object.keys(dark).sort());
assert(b.compactMax<b.mobileMax && b.mobileMax<b.desktopMin);
const format=n=>Number(n.toFixed(7));
const sizes={};
for(const [key,{phone,wide,leading}] of Object.entries(provisionalType)){
  const slope=(wide-phone)*16/810;
  sizes['size-'+key]='clamp('+phone+'rem, calc('+format(phone-slope*390/16)+'rem + '+format(100*slope)+'vw), '+wide+'rem)';
  sizes['leading-'+key]=String(leading);
}
const groups=[light,aliases,grid,motion,layout,controls,type,sizes];
const base=Object.assign({},...groups);
const keys=Object.keys(base);
assert.equal(keys.length,groups.reduce((n,x)=>n+Object.keys(x).length,0));
function validate(map){
 function visit(k,path=[]){
  assert(Object.hasOwn(map,k),'Brak tokenu '+k);
  assert(!path.includes(k),'Cykl '+k);
  for(const [,name] of map[k].matchAll(/var\(--z-([\w-]+)\)/g))visit(name,[...path,k]);
 }
 for(const k of Object.keys(map)){assert(keys.includes(k));visit(k)}
}
for(const theme of [light,dark])for(const extra of [{},r.compact,r.tablet,{...r.tablet,...r.desktop}])validate({...base,...theme,...extra});
const lines=o=>Object.entries(o).map(([k,v])=>'  --z-'+k+': '+v+';').join('\n');
const block=(query,values)=>'@media '+query+' {\n  :root {\n'+lines(values).replace(/^/gm,'  ')+'\n  }\n}\n';
const tablet='(width > '+b.mobileMax+'px)',desktop='(width >= '+b.desktopMin+'px)';
const reduced=Object.fromEntries(['feedback','reveal','panel-time'].map(k=>[k,'0ms']));
const css='/* zakrzewski.ai '+data.version+' | źródło: tokens.json */\n:root {\n  color-scheme: light;\n'+lines(base)+'\n}\nhtml[data-theme="dark"] {\n  color-scheme: dark;\n'+lines(dark)+'\n}\n'
+block('(width <= '+b.compactMax+'px)',r.compact)+block(tablet,r.tablet)+block(desktop,r.desktop)
+block('(prefers-reduced-motion: reduce)',reduced)+'html[data-motion="off"] {\n'+lines(reduced)+'\n}\n'
+'@media '+desktop+' {\n  .z-lab, .z-archive[data-count="2"] { --z-columns: 2; }\n}\n';
const refs=Object.fromEntries(keys.map(k=>[k,'var(--z-'+k+')']));
const ts='// zakrzewski.ai • generated from tokens.json\nexport const tokens = '+JSON.stringify(refs,null,2)+' as const;\nexport type TokenName = keyof typeof tokens;\nexport const breakpoints = '+JSON.stringify(b,null,2)+' as const;\nexport const media = '+JSON.stringify({tablet,desktop},null,2)+' as const;\n';
for(const [name,out] of [['tokens.css',css],['tokens.ts',ts]]){
 if(process.argv.includes('--check'))assert.equal(readFileSync(file(name),'utf8'),out,name+' wymaga aktualizacji');
 else writeFileSync(file(name),out);
}
console.log(keys.length+' tokenów, 2 motywy, 4 zakresy walidacji');
