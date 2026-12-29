import {library,defaults,draw,artwork,svg,dxf} from './geometry.mjs';
const $=id=>document.getElementById(id);
const states=library.map(spec=>({spec,v:defaults(spec),mirror:false}));
let active=states[0],zoom=1,dx=0,dy=0,drag=null,timer;
const query=new URLSearchParams(location.search);
let zh=query.get('lang')==='zh';
const t=(en,cn)=>zh?cn:en;
const incoming=states.find(s=>s.spec.id===query.get('block'));
if(incoming){
  active=incoming;
  for(const [key,,,min,max,step] of active.spec.fields){
    const value=Number(query.get(key));
    if(value>=min&&value<=max&&(value-min)%step===0)active.v[key]=value;
  }
  active.mirror=query.get('mirror')==='1';
}
const model=()=>draw(active.spec,active.v,active.mirror);
const fmt=n=>+n.toFixed(1);
function notice(s){clearTimeout(timer);$('msg').textContent=s;timer=setTimeout(()=>$('msg').textContent='',3800)}
function home(){zoom=1;dx=dy=0;paint()}
function layout(){
  const {spec,v,mirror}=active;
  document.documentElement.lang=zh?'zh-CN':'en';
  document.querySelectorAll('[data-zh]').forEach(elem=>{
    elem.dataset.en??=elem.textContent;
    elem.textContent=t(elem.dataset.en,elem.dataset.zh);
  });
  $('lang').textContent=t('中文','English');
  $('title').textContent=t(spec.en,spec.zh);
  $('flip').checked=mirror;
  $('tiles').innerHTML=states.map(({spec:s})=>{
    const m=draw(s);
    return `<button aria-pressed="${spec===s}"><svg viewBox="0 0 ${m.w} ${m.h}" aria-hidden="true" style="overflow:visible">${artwork(m,1.1,true,true)}</svg>${t(s.en,s.zh)}</button>`;
  }).join('');
  Array.from($('tiles').children).forEach((el,i)=>el.onclick=()=>{active=states[i];dx=dy=0;zoom=1;layout();$('tiles').children[i].focus({preventScroll:true})});
  $('fields').innerHTML=spec.fields.map(([key,en,cn,min,max,step])=>
    `<label for="${key}"><span>${t(en,cn)}</span><output id="o-${key}" for="${key}"></output><input type="range" id="${key}" min="${min}" max="${max}" step="${step}" value="${v[key]}"></label>`).join('');
  for(const [key] of spec.fields)$(key).oninput=()=>{v[key]=+$(key).value;paint()};
  paint();
}
function paint(){
  const {spec,v}=active,m=model();
  for(const [key,,,,,,,unit] of spec.fields){
    $('o-'+key).value=v[key]+(unit==='count'?'':unit||' mm');
    $(key).setAttribute('aria-valuetext',$('o-'+key).value);
  }
  const W=$('plan').clientWidth,H=$('plan').clientHeight;
  if(!W||!H)return;
  const dims=$('dims').checked,narrow=W<510,space=dims?(narrow?39:56):16;
  const scale=Math.min((W-2*space)/m.w,(H-2*space-29)/m.h)*zoom;
  const w=m.w*scale,h=m.h*scale;
  dx=Math.max(-W/2,Math.min(dx,W/2));dy=Math.max(-H/2,Math.min(dy,H/2));
  const x=(W-w)/2+dx-(dims?8:0),y=(H-h-32)/2+dy+(dims?12:0);
  const tick=(x,y)=>`<path d="M${x-4} ${y+4} l8 -8" stroke-width="1.9"/>`;
  const dimension=(n,txt)=>`<g fill="none" stroke="#b74721"><path d="M0 -7 V22 M${n} -7 V22 M0 0 H${n}"/>${tick(0,0)}${tick(n,0)}</g>
  <text x="${n/2}" y="-6" text-anchor="middle" font-family="Mono,monospace" font-size="${narrow?11:13}" stroke="#f9fcfe" paint-order="stroke" stroke-width="4" fill="#a73d1c">${fmt(txt)} mm</text>`;
  $('plan').setAttribute('viewBox',`0 0 ${W} ${H}`);
  $('plan').innerHTML=`<g transform="translate(${x} ${y})"><g transform="scale(${scale})">${artwork(m,narrow?1.45:2,true,true)}</g>
    ${dims?`<g transform="translate(0 -24)">${dimension(w,m.w)}</g><g transform="translate(${w+24} 0) rotate(90)">${dimension(h,m.h)}</g>`:''}</g>`;
  $('plan').setAttribute('aria-label',t(spec.en,spec.zh)+' '+fmt(m.w)+' × '+fmt(m.h)+' mm');
  $('fit').textContent=Math.round(zoom*100)+'%';
  $('measure').textContent=fmt(m.w)+' × '+fmt(m.h)+' mm';
  $('legend').textContent=m.items.length+t(' entities',' 个图元');
  $('filename').textContent=m.id+'.'+$('format').value.toLowerCase();
  $('info').textContent=({DXF:t('Editable R12 block in mm','可编辑的 R12 图块，单位毫米'),PNG:t('Transparent, 2400 px','透明背景，2400 像素'),SVG:t('Scalable vector in mm','矢量图，单位毫米')})[$('format').value];
}
function save(blob,name){
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.download=name;link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function asDXF(rows,name){save(new Blob([dxf(rows)],{type:'application/dxf'}),name)}
$('download').onclick=async()=>{
  const m=model(),format=$('format').value,name=$('filename').textContent;
  if(format==='DXF')return asDXF([m],name);
  const graphic=new Blob([svg(m,format==='PNG'?2400:0)],{type:'image/svg+xml'});
  if(format==='SVG')return save(graphic,name);
  const img=new Image(),url=URL.createObjectURL(graphic);
  try{
    img.src=url;await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    canvas.getContext('2d').drawImage(img,0,0);
    const out=await new Promise(res=>canvas.toBlob(res));
    if(!out)throw Error('image');
    save(out,name);
  }catch{notice(t('PNG export failed. Try SVG.','导出 PNG 失败，请尝试 SVG。'))}finally{URL.revokeObjectURL(url)}
};
$('all').onclick=()=>asDXF(states.map(s=>draw(s.spec,s.v,s.mirror)),'Planloom.dxf');
$('share').onclick=async()=>{
  const url=new URL(location.href);
  url.search=new URLSearchParams({block:active.spec.id,...active.v,mirror:+active.mirror,lang:t('en','zh')});
  try{await navigator.clipboard.writeText(url.href);notice(t('Link to this block copied','已复制当前图块的链接'))}
  catch{window.prompt(t('Copy the block link','请复制图块链接'),url.href)}
};
$('help').onclick=()=>document.querySelector('dialog').showModal();
$('lang').onclick=()=>{zh=!zh;layout()};
$('format').onchange=paint;
$('dims').onchange=paint;
$('grid').onchange=()=>$('stage').classList.toggle('plain',!$('grid').checked);
$('flip').onchange=()=>{active.mirror=$('flip').checked;paint()};
$('reset').onclick=()=>{active.v=defaults(active.spec);active.mirror=false;zoom=1;dx=dy=0;layout()};
$('less').onclick=()=>{zoom=Math.max(.5,zoom-.25);paint()};
$('more').onclick=()=>{zoom=Math.min(4,zoom+.25);paint()};
$('fit').onclick=home;
$('plan').onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag=[e.clientX-dx,e.clientY-dy];$('plan').setPointerCapture(e.pointerId);
};
$('plan').onpointermove=e=>{if(!drag||!e.isPrimary)return;dx=e.clientX-drag[0];dy=e.clientY-drag[1];paint()};
$('plan').onlostpointercapture=()=>{drag=null};
layout();
new ResizeObserver(paint).observe($('stage'));
