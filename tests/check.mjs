import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {bounds,library,defaults,draw,svg,dxf} from '../geometry.mjs';
let n=0;
for(const s of library){
  for(let mask=0;mask<8;mask++){
    const v=Object.fromEntries(s.fields.map(([key,,,lo,hi],i)=>[key,(mask>>i)&1?lo:hi]));
    const one=draw(s,v),two=draw(s,v,true);
    for(const m of [one,two]){
      const box=bounds(m.items);
      assert(Math.min(m.w,m.h)>0 && Math.max(Math.abs(box.x),Math.abs(box.y))<1e-6);
      assert(Math.abs(one.w-m.w)+Math.abs(one.h-m.h)<1e-6);
      assert(m.items.length>4 && m.id.length<=31);
      assert(!/NaN|undefined|Infinity/.test(svg(m)+dxf([m])));
      n++;
    }
  }
  assert.throws(()=>draw(s,{}),RangeError);
}
const models=library.map(s=>draw(s,defaults(s)));
assert.equal(models[0].w,1800);
assert.equal(models[3].h,2700);
assert.equal(models[1].w,1240);
const set=dxf(models);
assert.equal(set.match(/\r\nINSERT\r\n/g).length,6);
if(process.argv.includes('--samples')){
  mkdirSync('samples',{recursive:true});
  for(const model of models)writeFileSync('samples/'+model.spec.id+'.svg',svg(model)+'\n');
  writeFileSync('samples/Planloom.dxf',set);
}
console.log(n+' corner cases passed, six named blocks.');
