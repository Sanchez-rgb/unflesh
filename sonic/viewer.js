(()=>{
'use strict';
const $=id=>document.getElementById(id),stage=document.querySelector('.stage'), surface=$('surface'),photo=$('photo');
const panel=window.S1Panel, dialog=document.querySelector('dialog'),video=document.querySelector('video');
const embedded=parent!==self, offline=location.protocol==='file:';
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let zh=document.documentElement.lang==='zh-CN',spec=panel.get(),unit,fail=false,active='front',zoom=1,animation=0;
const view={yaw:.56,pitch:.215,spread:0};
const tr=(en,cn)=>zh?cn:en,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const strings=Array.from(document.querySelectorAll('[data-cn]'),el=>[el,el.textContent]);
const labels=Array.from(document.querySelectorAll('[data-alt]'),el=>[el,el.ariaLabel||el.getAttribute('aria-label')]);
function mode(){
 $('mode').textContent=unit?tr('Drag to rotate','拖动旋转'):fail?tr('Still views','静态视图'):tr('Loading 3D','加载 3D');
}
function language(){
 document.documentElement.lang=zh?'zh-CN':'en';
 for(const [el,en] of strings)el.textContent=tr(en,el.dataset.cn);
 for(const [el,en] of labels)el.setAttribute('aria-label',tr(en,el.dataset.alt));
 $('lang').textContent=tr('中文','EN');
 mode();panel.setLang(zh?'zh':'en');
}
$('lang').onclick=()=>{zh=!zh;language()};
language();
function draw(){
 $('out').disabled=zoom<=.8;$('in').disabled=zoom>=1.8;
 if(!unit){
   const path=spec.finish+Number(spec.stand)+Number(active==='inside')+'.webp';
   if(photo.getAttribute('src')!==path)photo.src=path;
   photo.style.transform='scale('+zoom+')';return;
 }
 const w=surface.clientWidth,h=surface.clientHeight;
 if(w<1||h<1)return;
 const mobile=matchMedia('(max-width:815px)').matches;
 const ratio=Math.min(mobile?1.5:2,devicePixelRatio,1660/Math.max(w,h));
 const W=Math.round(w*ratio),H=Math.round(h*ratio);
 if(surface.width!==W || surface.height!==H){surface.width=W;surface.height=H}
 const base=(spec.stand?5.38:4.68)+view.spread*.52;
 const fit=Math.max(base,(3.94+view.spread*1.64)*h/w);
 unit.draw({...spec,...view,height:fit/zoom,z:view.spread*.91});
}
function update(value){
 spec=value;draw();
 if(embedded){
   const dest=offline?'*':document.referrer?new URL(document.referrer).origin:location.origin;
   if(dest!=='null')parent.postMessage({sonicConfig:{finish:spec.finish,stand:Number(spec.stand),qty:spec.qty}},dest);
 }
}
document.addEventListener('s1:change',ev=>update(ev.detail));update(spec);
function change(target,snap=false){
 cancelAnimationFrame(animation);active=target;
 for(const id of ['front','inside','rear'])$(id).setAttribute('aria-pressed',id===active);
 const dest={yaw:active==='rear'?Math.PI+.4:active==='inside'?1.03:.56,pitch:active==='inside'?.18:.215,spread:Number(active==='inside')};
 const start={...view}, t0=performance.now();
 const delta=dest.yaw-start.yaw;
 dest.yaw=start.yaw+Math.atan2(Math.sin(delta),Math.cos(delta));
 function step(now){
   const t=reduce.matches||snap||!unit?1:Math.min(1,(now-t0)/610), k=t*t*(3-2*t);
   for(const prop in dest)view[prop]=start[prop]+(dest[prop]-start[prop])*k;
   draw();
   if(t<1)animation=requestAnimationFrame(step);
 }
 step(t0);
}
for(const id of ['front','inside','rear'])$(id).onclick=()=>{zoom=1;change(id)};
$('home').onclick=()=>{zoom=1;change('front')};
$('reset').onclick=()=>{panel.reset();$('home').click()};
function scale(n){zoom=clamp(Math.round(10*(zoom+n))/10,.8,1.8);draw()}
$('in').onclick=()=>scale(.2);$('out').onclick=()=>scale(-.2);
function turn(dx,dy){
 cancelAnimationFrame(animation);view.yaw+=dx;view.pitch=clamp(view.pitch+dy,-.41,1.14);view.spread=active==='inside'?1:0;draw();
}
surface.onkeydown=e=>{
 const actions={ArrowLeft:()=>turn(-.2,0),ArrowRight:()=>turn(.2,0),ArrowUp:()=>turn(0,.13),ArrowDown:()=>turn(0,-.13),Home:()=>$('home').click(),'+':()=>scale(.2),'=':()=>scale(.2),'-':()=>scale(-.2)};
 if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
};
let drag;
surface.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;surface.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
surface.onpointermove=e=>{
 if(!drag||!surface.hasPointerCapture(e.pointerId))return;
 const dx=drag[0]-e.clientX,dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
 turn(dx*.011,dy*.008);
};
surface.onlostpointercapture=()=>drag=null;
function fallback(){
 fail=true;unit?.dispose();unit=null;surface.hidden=true;$('rear').hidden=true;
 stage.classList.remove('live');mode();if(active==='rear')change('front',true);else draw();
}
surface.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
function mount(){
 try{
   surface.hidden=false;unit=Forma.mount(surface);draw();
   stage.classList.add('live');$('rear').hidden=false;mode();
 }catch{fallback()}
}
surface.addEventListener('webglcontextrestored',mount);
new ResizeObserver(()=>draw()).observe(surface.parentNode);
const script=document.createElement('script');script.src='model.js';script.onload=mount;script.onerror=fallback;
requestAnimationFrame(()=>requestAnimationFrame(()=>document.head.append(script)));
$('film').onclick=()=>{
 dialog.showModal();
 if(!video.hasAttribute('src'))video.src='forma.mp4';
 video.play().catch(()=>{});
};
$('end').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>video.pause());
if(offline&&embedded)document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open&&!document.fullscreenElement&&!e.defaultPrevented)parent.postMessage({studioViewer:'close'},'*');
});
})();
