// Model space uses millimetres, +Y up. Angles are counterclockwise degrees.
export const library = [
  ['table','Dining set','餐桌椅',[
    ['width','Table width','桌宽',1200,3200,50,1800],
    ['depth','Table depth','桌深',750,1400,25,900],
    ['pairs','Pairs of seats','座椅对数',1,4,1,3,'count']]],
  ['door','Swing door','平开门',[
    ['width','Clear opening','净宽',650,1500,25,900],
    ['depth','Wall thickness','墙厚',100,400,10,180],
    ['angle','Opening angle','开启角度',30,120,5,90,'°']]],
  ['window','Window','窗户',[
    ['width','Opening width','洞口宽度',600,3600,50,1800],
    ['depth','Wall thickness','墙厚',100,400,10,220],
    ['bays','Glazed bays','分格数',1,5,1,3,'count']]],
  ['stairs','Straight stair','直跑楼梯',[
    ['width','Flight width','梯段宽度',800,2200,50,1200],
    ['going','Tread depth','踏步进深',200,400,10,270],
    ['steps','Treads','踏面数',5,20,1,10,'count']]],
  ['sofa','Sofa','沙发',[
    ['width','Overall width','总宽度',1350,3400,50,2250],
    ['depth','Seat & back','总进深',650,1150,25,900],
    ['seats','Cushions','坐垫数',2,4,1,3,'count']]],
  ['tree','Shade tree','乔木',[
    ['diameter','Canopy span','冠幅',1500,9000,100,4200],
    ['trunk','Trunk diameter','树干直径',80,600,20,280],
    ['lobes','Branch groups','枝组数',6,16,1,10,'count']]]
].map(([id,en,zh,fields])=>({id,en,zh,fields}));

export const defaults = spec => Object.fromEntries(spec.fields.map(f=>[f[0],f[6]]));
export const rad = a => a * Math.PI / 180;
export const xy = (x,y,r,a) => [x+r*Math.cos(rad(a)),y+r*Math.sin(rad(a))];
export const short = n => String(+n.toFixed(5));
const norm = a => (a%360+360)%360;
export function bounds(items){
  const pts=[];
  for(const {k,x,y,r,a,b,u,v} of items){
    if(k==='L') pts.push([x,y],[u,v]);
    else if(k==='C') pts.push([x-r,y-r],[x+r,y+r]);
    else {
      const angles=[a,b,...[0,90,180,270].filter(d=>norm(d-a)<=norm(b-a))];
      for(const deg of angles) pts.push(xy(x,y,r,deg));
    }
  }
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const x=Math.min(...xs), y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
}

export function draw(spec,values=defaults(spec),mirror=false){
  for(const [key,,,min,max,step] of spec.fields){
    if(!Number.isFinite(values[key]) || values[key]<min || values[key]>max || (values[key]-min)%step)
      throw new RangeError('Outside the allowed range or increment for '+key);
  }
  const items=[];
  let layer='OUTLINE';
  const line=(x,y,u,v)=>{if(Math.hypot(x-u,y-v)>1e-6)items.push({k:'L',layer,x,y,u,v})};
  const arc=(x,y,r,a,b)=>items.push({k:'A',layer,x,y,r,a:norm(a),b:norm(b)});
  const circle=(x,y,r)=>items.push({k:'C',layer,x,y,r});
  function rect(x,y,w,h,r=0){
    r=Math.min(w/2,h/2,r);
    line(x+r,y,x+w-r,y);line(x+w,y+r,x+w,y+h-r);
    line(x+w-r,y+h,x+r,y+h);line(x,y+h-r,x,y+r);
    if(r>0){
      arc(x+w-r,y+r,r,270,360);arc(x+w-r,y+h-r,r,0,90);
      arc(x+r,y+h-r,r,90,180);arc(x+r,y+r,r,180,270);
    }
  }
  const poly=(points,closed=false)=>{
    for(let j=1;j<points.length;j++)line(...points[j-1],...points[j]);
    if(closed)line(...points.at(-1),...points[0]);
  };
  const {width:w,depth:d}=values;
  switch(spec.id){
    case 'table':{
      const n=values.pairs,slot=w/n,cw=Math.min(470,slot*.84),ch=cw*.89;
      rect(0,0,w,d,Math.min(180,d*.17));
      layer='DETAIL';rect(23,23,w-46,d-46,Math.min(180,d*.17)-23);
      for(let i=0;i<n;i++){
        const x=slot*(i+.5);
        for(const side of [1,-1]){
          const center=(side===1?d:0)+side*(ch/2+36);
          layer='OUTLINE';
          rect(x-cw/2,center-ch/2,cw,ch,cw*.16);
          layer='DETAIL';
          rect(x-cw*.426,center-ch*.39,cw*.852,ch*.78,cw*.11);
          const cy=center+side*(ch*.5+39);
          rect(x-.47*cw,cy-23,cw*.94,46,23);
          for(const dir of [-1,1])line(x+dir*cw*.29,cy-side*23,x+dir*cw*.29,center+side*ch/2);
          const r=Math.min(109,slot*.24),py=(side>0?d:0)-side*(r+76);
          circle(x,py,r);circle(x,py,.79*r);
          circle(x+side*r*1.25,py-side*r*.96,.268*r);
          for(const dir of [-1,1]){
            const cx=x+dir*side*1.31*r;
            line(cx,py-r*.72,cx,py+.39*r);
            if(dir<0){
              for(const m of [-.09,0,.09])line(cx+r*m,py+.39*r,cx+r*m,py+.68*r);
              line(cx-.09*r,py+.39*r,cx+.09*r,py+.39*r);
            }else arc(cx,py+.55*r,.16*r,270,90);
          }
        }
      }
      break;
    }
    case 'door':case 'window':{
      for(const x of [-170,w]){
        layer='OUTLINE';rect(x,-d,170,d);
        layer='DETAIL';
        for(let i=48;i<=d+169;i+=48)
          line(x+Math.max(i-d,0),-d+Math.min(i,d),x+Math.min(170,i),-d+Math.max(i-170,0));
      }
      if(spec.id==='door'){
        const t=values.angle,h=38;
        layer='OUTLINE';const end=xy(0,0,w,t),off=xy(0,0,h,t+90);
        poly([[0,0],end,[end[0]+off[0],end[1]+off[1]],off],true);
        layer='DETAIL';arc(0,0,w,0,t);
        line(0,-d*.45,w,-d*.45);line(0,-d,w,-d);
      }else{
        const slot=w/values.bays,half=Math.min(d*.28,48);
        for(let i=0;i<values.bays;i++){
          layer='OUTLINE';rect(slot*i+1,-d/2-half,slot-2,half*2);
          layer='DETAIL';rect(slot*i+18,-d/2-half+12,slot-36,half*2-24);
          line(slot*i+18,-d/2,slot*(i+1)-18,-d/2);
        }
        line(0,-d,w,-d);line(0,0,w,0);
      }break;
    }
    case 'stairs':{
      const {going:g,steps:n}=values,run=g*n;
      rect(0,0,w,run);
      for(const x of [0,w-48])line(x===0?48:x,0,x===0?48:x,run);
      layer='DETAIL';
      for(let i=1;i<n;i++){
        line(48,i*g,w/2-54,i*g);line(w/2+54,i*g,w-48,i*g);
      }
      layer='OUTLINE';circle(w/2,.5*g,24);
      line(w/2,.5*g+24,w/2,run-.5*g);
      poly([[w/2-67,run-1.2*g],[w/2,run-.5*g],[w/2+67,run-1.2*g]]);
      break;
    }
    case 'sofa':{
      const n=values.seats,a=Math.min(.1*w,166),slot=(w-2*a)/n;
      rect(0,0,w,d,85);layer='DETAIL';
      for(const x of [14,w-a+6])rect(x,28,a-20,d-56,58);
      for(let i=0;i<n;i++){
        const x=a+slot*i;
        rect(x+6,18,slot-12,d*.72-28,51);
        rect(x+6,d*.72+6,slot-12,d*.28-23,59);
        line(x+slot*.2,d*.85,x+slot*.8,d*.85);
      }
      break;
    }
    case 'tree':{
      const {diameter:D,trunk:T,lobes:n}=values,R=D/2,step=360/n;
      const pts=[],inner=[];
      for(let i=0;i<n;i++){
        for(let j=0;j<6;j++){
          const a=step*(i+j/6);
          // Organic edge, bounded by a nominal canopy circle.
          const radius=R*(.787+.149*Math.sin(Math.PI*j/6)+.046*Math.sin(i*3.1+j*1.2));
          pts.push(xy(0,0,radius,a));
          inner.push(xy(0,0,radius*.92,a+1.4));
        }
      }
      poly(pts,true);circle(0,0,T/2);layer='DETAIL';circle(0,0,T*.35);
      for(let i=0;i<n;i++){
        const a=step*(i+.22),fork=xy(0,0,R*.425,a-8);
        poly([xy(0,0,T/2,a),fork,xy(0,0,.71*R,a)]);
        line(...fork,...xy(0,0,R*.62,a-13));
        poly(inner.slice(i*6+1,i*6+5));
      }
      break;
    }
    default:throw new Error('Unknown drawing');
  }
  if(mirror)for(const obj of items){
    obj.x=-obj.x;
    if(obj.k==='L')obj.u=-obj.u;
    if(obj.k==='A')[obj.a,obj.b]=[norm(180-obj.b),norm(180-obj.a)];
  }
  const box=bounds(items);
  // All files use the lower left corner of the visible extent as the base point.
  for(const o of items){
    o.x-=box.x;o.y-=box.y;
    if(o.k==='L'){o.u-=box.x;o.v-=box.y;}
  }
  const id=['PL',spec.id.toUpperCase(),...spec.fields.map(([key])=>values[key]),mirror?'M':'A'].join('_');
  return {id,items,w:box.w,h:box.h,spec,values:{...values},mirror};
}

export function dxf(models){
  const s=[];
  function add(...pairs){for(const x of pairs)s.push(typeof x==='number'?short(x):x)}
  const point=(n,x,y)=>add(n,x,n+10,y,n+20,0);
  add(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$MEASUREMENT',70,1,0,'ENDSEC');
  add(0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,
    0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,0,0,'ENDTAB',
    0,'TABLE',2,'LAYER',70,3);
  for(const [l,color] of [['0',7],['OUTLINE',7],['DETAIL',8]])
    add(0,'LAYER',2,l,70,0,62,color,6,'CONTINUOUS');
  add(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'BLOCKS');
  for(const {id,items} of models){
    add(0,'BLOCK',8,'0',2,id,70,0);point(10,0,0);add(3,id,1,'');
    for(const o of items){
      add(0,({L:'LINE',C:'CIRCLE',A:'ARC'})[o.k],8,o.layer);point(10,o.x,o.y);
      if(o.k==='L')point(11,o.u,o.v);
      else add(40,o.r);
      if(o.k==='A')add(50,o.a,51,o.b);
    }
    add(0,'ENDBLK',8,'0');
  }
  add(0,'ENDSEC',0,'SECTION',2,'ENTITIES');
  let x=0;
  for(const m of models){add(0,'INSERT',8,'0',2,m.id);point(10,x,0);x+=m.w+500}
  add(0,'ENDSEC',0,'EOF');return s.join('\r\n')+'\r\n';
}

export function paths(m,layer){
  let p='';
  const pos=(x,y)=>short(x)+' '+short(m.h-y);
  for(const o of m.items.filter(v=>v.layer===layer)){
    const {k,x,y,u,v,r,a,b}=o;
    if(k==='L')p+='M'+pos(x,y)+'L'+pos(u,v);
    else if(k==='C')p+='M'+pos(x-r,y)+'a'+short(r)+' '+short(r)+' 0 1 0 '+short(2*r)+' 0a'+short(r)+' '+short(r)+' 0 1 0 '+short(-2*r)+' 0';
    else p+='M'+pos(...xy(x,y,r,a))+'A'+short(r)+' '+short(r)+' 0 '+(norm(b-a)>180?1:0)+' 0 '+pos(...xy(x,y,r,b));
  }
  return p;
}
export function artwork(m,lineWidth=1.6,detail=true,screen=false){
  return ['OUTLINE','DETAIL'].map((layer,i)=> i&&!detail?'':`<path d="${paths(m,layer)}" stroke="${i?'#416685':'#112f49'}" stroke-width="${short(lineWidth*(i?.68:1))}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${screen?'vector-effect="non-scaling-stroke"':''}/>`).join('');
}
export function svg(m,pixels=0){
  const width=Math.max(m.w,m.h)/440, pad=width*1.15;
  const w=m.w+2*pad,h=m.h+2*pad,units=x=>pixels?Math.round(x*pixels/Math.max(w,h)):short(x)+'mm';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-${short(pad)} -${short(pad)} ${short(w)} ${short(h)}" width="${units(w)}" height="${units(h)}"><title>${m.id}</title>${artwork(m,width)}</svg>`;
}
