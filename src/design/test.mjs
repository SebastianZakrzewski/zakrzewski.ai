import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {tokens,breakpoints,media} from './tokens.ts';
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8');
const css=read('tokens.css'),data=JSON.parse(read('tokens.json'));
assert.deepEqual(breakpoints,data.breakpoints);
for(const query of Object.values(media))assert(css.includes('@media '+query));
for(const [k,v] of Object.entries(tokens)){
 assert.equal(v,'var(--z-'+k+')');assert(css.includes('--z-'+k+': '));
}
for(const [,k] of read('example.css').matchAll(/var\(--z-([\w-]+)\)/g))assert(Object.hasOwn(tokens,k),k);
for(const [k,t] of Object.entries(data.provisionalType)){
 const line=css.split('\n').find(x=>x.startsWith('  --z-size-'+k+':'));
 const [lo,a,b,hi]=line.match(/[\d.]+/g).map(Number);
 for(const [w,target] of [[390,t.phone],[1200,t.wide]])assert(Math.abs(Math.min(hi*16,Math.max(lo*16,a*16+b*w/100))-target*16)<0.001);
}
const lum=h=>h.slice(1).match(/../g).reduce((sum,p,i)=>{
 const c=parseInt(p,16)/255;
 return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
},0);
for(const theme of Object.values(data.themes)){
 function check(a,b,n=4.5){
 const [x,y]=[lum(theme[a]),lum(theme[b])].sort((a,b)=>a-b);
 assert((y+.05)/(x+.05)>=n,a+' / '+b);
 }
 for(const bg of ['page','panel']){
 for(const fg of ['heading','text','muted','accent','hover','pressed'])check(fg,bg);
 for(const fg of ['border','accent','error'])check(fg,bg,3);
 }
 for(const bg of ['heading','button-hover','button-pressed'])check('page',bg);
 check('accent','selected');check('disabled','disabled-bg');check('error','page');
 for(const k of ['info','success','warning','error'])check(k,k+'-bg');
}
console.log('OK • CSS, TypeScript, typografia i kontrast');
