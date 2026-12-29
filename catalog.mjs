// Batch renderer. A short JSON file drives both vector formats and the schedule.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {library,defaults,draw,dxf,svg,short} from './geometry.mjs';
const [file='samples/collection.json',directory='build']=process.argv.slice(2);
const spec=JSON.parse(readFileSync(file,'utf8'));
if(!Array.isArray(spec)||!spec.length||spec.length>500)throw Error('Provide 1 to 500 blocks.');
const ids=new Set();
const models=spec.map(({block,mirror=false,params={}},i)=>{
  const def=library.find(s=>s.id===block);
  if(!def||typeof mirror!=='boolean'||!params||typeof params!=='object'||Array.isArray(params))throw Error('Invalid row '+(i+1));
  const keys=def.fields.map(f=>f[0]);
  for(const k of Object.keys(params))if(!keys.includes(k))throw Error('Unexpected parameter '+k);
  const m=draw(def,{...defaults(def),...params},mirror);
  if(ids.has(m.id))throw Error('Duplicate '+m.id);
  ids.add(m.id);
  return m;
});
mkdirSync(directory,{recursive:true});
const rows=['Block,Width_mm,Height_mm,Entities,Base_x_mm,Base_y_mm'];
let x=0;
for(const m of models){
  writeFileSync(join(directory,m.id+'.svg'),svg(m)+'\n');
  rows.push([m.id,short(m.w),short(m.h),m.items.length,short(x),0].join(','));
  x+=m.w+500;
}
writeFileSync(join(directory,'collection.dxf'),dxf(models));
writeFileSync(join(directory,'schedule.csv'),rows.join('\n')+'\n');
console.log('Exported '+models.length+' symbols to '+directory);
