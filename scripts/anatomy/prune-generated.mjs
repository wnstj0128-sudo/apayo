import {readFile,readdir,unlink} from 'node:fs/promises';
import {resolve,relative,join} from 'node:path';
// Only APAYO's hashed generated GLBs under the two explicit model roots.
const root=resolve('public/models/anatomy');const m=JSON.parse(await readFile(join(root,'anatomy-manifest.json'),'utf8'));
const keep=new Set(Object.values(m.models).flatMap(g=>Object.values(g).flatMap(l=>Object.values(l.variants).map(v=>resolve('public'+v.url)))));
let count=0;
for(const gender of ['male','female'])for(const layer of ['skin','muscle','skeleton','organs']){
 const dir=join(root,gender,layer);
 for(const name of await readdir(dir)){
  if(!/^(high|medium|low)\.[a-f0-9]{12}\.glb$/.test(name))continue;
  const file=resolve(dir,name),inside=relative(root,file);
  if(inside.startsWith('..')||inside.includes(':'))throw Error('Invalid generated asset path');
  if(!keep.has(file)){await unlink(file);count++;}
 }
}
console.log('Removed obsolete generated GLBs:',count);
