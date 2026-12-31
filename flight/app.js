'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$('#stage'), movie=$('dialog'), video=$('video'), bay=$('#bay'), hint=$('#hint');
const flight=new Orbit();
flight.speed=24;
let crewTime=-1,autoCrew=false,ride=false,enterOrbit=null,movieTick=0,carry=false;
const inspect=$('#inspect');
const route=new URLSearchParams(location.search);
let map=false;
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let paused=reduced,dirty=true,angle=0,tilt=.73,range=20650,advance=0;
const boost=$('#boost'),pause=$('#pause'),speedBtn=$('#speed'),globe=$('#globe');
const labels=$$('[data-cn]').map(e=>[e,e.textContent]);
const embedded=new URLSearchParams(location.search).has('embed');
let embedPaused=false;
if(embedded)document.body.classList.add('embedded');
let chinese=false, loaded=false, broken=false, deploy=0, openBay=false, watching=false;
const tr=(a,b)=>chinese?b:a;
let fitted=false,soundOn=false,lastStatus='';
const serviceAudio=new Audio(), soundBtn=$('#sound');
serviceAudio.preload='none';
serviceAudio.src="service.m4a?p=14";
serviceAudio.volume=.76;
function syncServiceAudio(){
 const yes=crewTime>=0&&!document.hidden&&!watching&&!paused&&soundOn;
 if(!yes){serviceAudio.pause();return}
 if(Math.abs(serviceAudio.currentTime-crewTime)>.18)serviceAudio.currentTime=crewTime;
 if(serviceAudio.paused&&crewTime<Crew.duration-.12)serviceAudio.play().catch(()=>{});
}
document.addEventListener('visibilitychange',syncServiceAudio);
soundBtn.onclick=()=>{soundOn=!soundOn;syncServiceAudio();caption()};
function operation(t){
 if(t<1.06)return tr('Opening the starboard hatch','右舷舱门开启');
 if(t<3.42)return tr('Service crew deploying','维修蜂群出舱');
 if(t<4.26)return tr('Antenna locker opening','雷达备件舱开启');
 if(t<5.41)return tr('Carriage extending','折叠雷达滑出');
 if(t<6.73)return tr('Extending manipulators','开启腹舱 · 展开机械臂');
 if(t<7.43)return tr('Grippers locking','双侧夹爪锁紧');
 if(t<9.91)return tr('Lifting antenna clear','双机提取雷达 · 托盘回收');
 t-=5;
 if(t<7.22)return tr('Canopy scan','座舱玻璃扫描')+' · '+Math.round(Crew.progress(t+5,0)*100)+'%';
 if(t<9.57)return tr('Engine casing scan','引擎外壳扫描')+' · '+Math.round(Crew.progress(t+5,1)*100)+'%';
 if(t<11.84)return tr('Carrying the folded antenna','协同搬运折叠雷达');
 if(t<13.87)return tr('Securing the mount','锁紧雷达基座');
 if(t<17.03)return tr('Wing seam weld','机翼补焊')+' · '+(t<15.48?'01':'02')+' / 02';
 if(t<17.89)return tr('Stowing welding arm','焊枪折回腹舱');
 if(t<19.38)return tr('Deploying the reflector','雷达天线展开');
 if(t<23.55)return tr('Crew returning','蜂群回舱');
 return tr('Hatch closing','舱门闭合');
}
function updateService(){
 const show=crewTime>=0&&!map;
 document.body.classList.toggle('service',show);
 soundBtn.hidden=!show;
 soundBtn.textContent=soundOn?tr('Mute','静音'):tr('Sound','音效');
 soundBtn.setAttribute('aria-pressed',String(soundOn));
 if(show&&!paused)hint.textContent=operation(crewTime);
}
function caption(){
 hint.textContent=broken?tr('3D unavailable on this device. Watch the film instead.','此设备无法显示 3D，可点右上角观看短片。'):
 !loaded?tr('Loading flight model…','正在加载飞机模型…'):
 deploy!==Number(openBay)?(openBay?tr('Deploying telescope…','正在展开望远镜…'):tr('Stowing telescope…','正在收回望远镜…')):
 tr('Drag to orbit  ·  Scroll or pinch to zoom','拖动旋转  ·  滚轮或双指缩放');
 $('#pause').ariaLabel=paused?tr('Resume simulation','继续模拟'):tr('Pause simulation','暂停模拟');
 $('#pause').textContent=paused?'▶':'Ⅱ';
 $('#speed').ariaLabel=tr('Simulation rate','模拟倍速')+' ×'+flight.rate;
 $('#speed').textContent=flight.rate+'×';
 updateService();
 inspect.setAttribute('aria-pressed',crewTime>=0);
 if(crewTime>=0&&autoCrew)$$('.view').forEach(b=>b.setAttribute('aria-pressed','false'));
 inspect.disabled=openBay||deploy>0;
 if(crewTime>=0)inspect.textContent=autoCrew?tr('Exit','退出'):tr('Follow','跟拍');
 else inspect.textContent=tr('Service','检修');
 bay.disabled=crewTime>=0;
 $$('.view')[3].disabled=crewTime>=0;
 if(map)hint.textContent=tr('Drag Earth to rotate · dot marks UF–01','拖动地球旋转 · 光点为飞船位置');
 if(paused&&loaded)hint.textContent=tr('Paused · Press play to resume','模拟已暂停 · 点播放继续');
 boost.disabled=openBay||deploy>0||crewTime>=0||flight.mass<=flight.dry;
 if(embedded&&location.origin!=='null')parent.postMessage({daybreak:'state',readyToBurn:!boost.disabled},location.origin);
 bay.setAttribute('aria-pressed',openBay);
 $('#bay span').textContent=openBay?tr('Stow telescope','收回望远镜'):tr('Deploy telescope','展开望远镜');
}
function syncAddress(remember=false){
 $('#home').href='../?lang='+tr('en','zh');
 $('#commission').href='../?lang='+tr('en','zh')+'&service=motion#contact';
 if(remember&&!embedded&&location.protocol!=='file:'){
  const u=new URL(location.href);u.searchParams.delete('look');u.searchParams.set('lang',tr('en','zh'));history.replaceState(null,'',u);
 }
}
function lang(zh){
 chinese=zh;document.documentElement.lang=zh?'zh-CN':'en';
 labels.forEach(([e,en])=>e.textContent=zh?e.dataset.cn:en);
 $('#lang').textContent=tr('中文','EN');
 $('#reset').ariaLabel=tr('Reset view','恢复初始视角');
 $('#close').ariaLabel=tr('Close film','关闭短片');
 syncAddress();
 canvas.ariaLabel=tr('UF–01. Drag or use arrow keys to orbit. Plus and minus zoom.','拖动或用方向键旋转，按加减号缩放。');
 try{localStorage.setItem('unflesh-language',tr('en','zh'))}catch{}
 caption();
}
let initial;try{initial=localStorage.getItem('unflesh-language')}catch{}
lang((new URLSearchParams(location.search).get('lang')||initial)==='zh');
$('#lang').onclick=()=>{lang(!chinese);syncAddress(true)};
function animatePanel(){
 if(!watching||!ride)return;
 const t=video.currentTime, sample=Departure.at(t);
 const title=t<2.38?tr('HANGAR   /   IGNITION','机库   /   点火'):t<6.91?tr('RAIL   /   RELEASE','导轨   /   加速'):t<13.13?tr('FREE FLIGHT','脱离空间站'):t<42.73?operation(t-Crew.start):tr('ORBIT INSERTION','入轨');
 $('#phase').textContent=title;
 $('#meters').textContent=tr('REL  ','相对空间站 ')+sample[1].toFixed(1)+' m/s  ·  '+tr('ECI  ','地心 ')+Math.hypot(sample[10],sample[11]).toFixed(3)+' km/s';
 $('#thrust').textContent=tr('ACC  ','切向加速度 ')+sample[2].toFixed(1)+' m/s²';
 movieTick=requestAnimationFrame(animatePanel);
}
function play(launch,auto=false){
 ride=launch;
 const src=ride?'porcelain-launch.mp4':'daybreak.mp4';
 video.poster=ride?'porcelain-launch.jpg':'cinema.jpg';
 video.src=src+"?p=14";video.muted=auto||!ride;
 $('#close span').textContent=ride?tr('Skip','跳过'):tr('Close','关闭');
 $('.strip').hidden=!ride;
 movie.showModal();watching=true;syncServiceAudio();video.play().catch(()=>{video.muted=true;video.play().catch(()=>{})});
 animatePanel();
}
$('#watch').onclick=e=>{e.preventDefault();play(true)};
$('#reel').onclick=()=>play(false);
video.onended=()=>{
 if(ride){
  if(enterOrbit)enterOrbit();else carry=true;
 }
 movie.close();
};
$('#close').onclick=()=>movie.close();
movie.onclose=()=>{watching=false;syncServiceAudio();cancelAnimationFrame(movieTick);video.pause();video.currentTime=0;dirty=true;caption()};
if(!embedded&&route.has('launch')&&!reduced)play(true,true);
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const unit=v=>v.map(x=>x/Math.hypot(...v)),dot=(a,b)=>a.reduce((s,q,i)=>s+q*b[i],0);
const scale=(v,s)=>v.map(q=>q*s),sum=(a,b)=>a.map((q,i)=>q+b[i]);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
function basis(eye,center,roll){
 const z=unit(sum(eye,scale(center,-1))),x=unit(cross([0,1,0],z)),y=cross(z,x);
 const c=Math.cos(roll),s=Math.sin(roll);
 return [sum(scale(x,c),scale(y,s)),sum(scale(y,c),scale(x,-s)),z].map(axis=>[...axis,-dot(axis,eye)]);
}
function columns(...rows){return new Float32Array(rows[0].flatMap((_,i)=>rows.map(row=>row[i])))}
const sun=unit([-.72,.52,-.97]);
const [sx,sy,sz]=basis(scale(sun,10),[0,0,0],0);
const lightVP=columns(scale(sx,1/9.5),scale(sy,1/9.5),scale(sz.slice(0,3).concat(0),-1/20),[0,0,0,1]);
function camera([pan,pitch,bank,range,...center],ratio){
 const rad=Math.PI/180,a=pan*rad,b=pitch*rad,c=Math.cos(b);
 const eye=sum(center,scale([Math.sin(a)*c,Math.sin(b),Math.cos(a)*c],range));
 const [x,y,z]=basis(eye,center,bank*rad),q=1/Math.tan(14.5*rad);
 return [eye,columns(scale(x,q/ratio),scale(y,q),sum(scale(z,-1.00143),[0,0,0,-.200143]),scale(z,-1))];
}
async function asset(name){
 const r=await fetch(name+"?p=14");if(!r.ok)throw Error(name);
 return name.endsWith('.bin')?r.arrayBuffer():r.text();
}
async function start(){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL 2');
 const make=kind=>gl['create'+kind]();
 function program(vertex,fragment){
  const p=make('Program');
  for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(kind);
   gl.shaderSource(shader,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+text);
   gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc={};return {bind:()=>gl.useProgram(p),u:n=>loc[n]??=gl.getUniformLocation(p,n)};
 }
 const readImg=async url=>{const im=new Image();im.src=url+"?p=14";await im.decode();return im};
 const [v,f,skyF,pv,pf,data,paint,cloudImg,landImg,cityImg]=await Promise.all([...['ship.vert','ship.frag','sky.frag','plume.vert','plume.frag','daybreak.bin'].map(asset),readImg('livery.png'),readImg('clouds.webp'),readImg('daymap.webp'),readImg('nightmap.webp')]);
 const [cv,cf,yv,yf]=await Promise.all(['crew.vert','crew.frag','yard.vert','yard.frag'].map(asset));
 const crew=new Crew(gl,program,cv,cf,data);
 const yard=new Yard(gl,program,yv,yf);
 const finished=Yard.build(Crew.duration,Crew);
 const ship=program(v,f),depth=program(v,'void main(){}'),flame=program(pv,pf);
 const sky=program('void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,.999,1.);}',skyF);
 const [vc,ic]=new Uint32Array(data,0,2);
 const body=make('VertexArray');gl.bindVertexArray(body);
 gl.bindBuffer(gl.ARRAY_BUFFER,make('Buffer'));gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(data,8,20*vc),gl.STATIC_DRAW);
 [3,3,2,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.SHORT,false,20,[0,6,12,16][i])});
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,make('Buffer'));gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(data,8+20*vc),gl.STATIC_DRAW);
 function model(){gl.bindVertexArray(body);gl.drawElements(gl.TRIANGLES,ic,vc>65535?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);gl.bindVertexArray(null)}
 function texParam(k,v){gl.texParameteri(gl.TEXTURE_2D,k,v)}
 function bindTex(i){
  gl.activeTexture(gl.TEXTURE0+i);const t=make('Texture');gl.bindTexture(gl.TEXTURE_2D,t);
  texParam(gl.TEXTURE_MIN_FILTER,gl.LINEAR);texParam(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  texParam(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);texParam(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return t;
 }
 const size=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),shadow=bindTex(0);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
 texParam(gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);texParam(gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
 const target=make('Framebuffer');gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Shadow buffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 [paint,cloudImg,landImg,cityImg].forEach((image,i)=>{
  bindTex(i+1);if(i>0)texParam(gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  texParam(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  if(aniso)texParam(aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
 });
 [ship,depth].forEach((pr,i)=>{pr.bind();gl.uniformMatrix4fv(pr.u('LVP'),false,lightVP);gl.uniform1i(pr.u('pass'),i)});
 ship.bind();gl.uniform1i(ship.u('shadowMap'),0);gl.uniform1i(ship.u('paint'),1);gl.uniform1i(ship.u('mirrorClouds'),2);gl.uniform3fv(ship.u('light'),sun);
 sky.bind();gl.uniform1i(sky.u('lunar'),route.get('sky')==='moon'?1:0);gl.uniform1i(sky.u('clouds'),2);gl.uniform1i(sky.u('land'),3);gl.uniform1i(sky.u('city'),4);
 let lastDep=-1,lastLocks="";
 function render(pose,t){
  const w=canvas.width,h=canvas.height,[eye,VP]=camera(pose,w/h);
  const joints=[ease(deploy/.54),ease((deploy-.46)/.54)];
  const locks=Crew.locks(crewTime),lockKey=locks.join(',');
  if(lastDep!==deploy||lockKey!==lastLocks){
   lastLocks=lockKey;
   depth.bind();gl.uniform2fv(depth.u('locks'),locks);
   ship.bind();gl.uniform2fv(ship.u('locks'),locks);
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,size,size);
   gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
   depth.bind();gl.uniform2fv(depth.u('joints'),joints);model();
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);lastDep=deploy;
  }
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const orbit=flight.state();
  const power=flight.level*(1-ease(deploy/.18));
  gl.disable(gl.DEPTH_TEST);sky.bind();
  const ang=flight.p[0]*flight.v[1]-flight.p[1]*flight.v[0];
  gl.uniform3f(sky.u('track'),ang*ang/flight.mu,flight.v[1]*ang/flight.mu-orbit[0],-flight.v[0]*ang/flight.mu-orbit[1]);
  gl.uniform4fv(sky.u('orbit'),orbit);
  const rad=Math.PI/180;
  gl.uniform4fv(sky.u('lens'),map?[angle,0,tilt,range]:[pose[0]*rad*.68,pose[2]*rad*.19,(pose[1]-24)*rad*.29,0]);
  gl.uniform1f(sky.u('time'),t);gl.uniform2f(sky.u('res'),w,h);gl.drawArrays(gl.TRIANGLES,0,3);if(map)return;
  gl.enable(gl.DEPTH_TEST);
  function view(pr){pr.bind();gl.uniformMatrix4fv(pr.u('VP'),false,VP);gl.uniform3fv(pr.u('eye'),eye)}
  const work=crewTime>=0?Yard.build(crewTime,Crew):fitted?finished:null;
  view(ship);gl.uniform4fv(ship.u('arc'),work?work.arc:[0,0,0,0]);gl.uniform1f(ship.u('spinMap'),orbit[3]*.15915494);crew.illuminate(gl,ship,crewTime);gl.uniform1f(ship.u('day'),ease((-.323*orbit[0]+.646*orbit[1]+.4)/.46));gl.uniform1f(ship.u('power'),power);gl.uniform2fv(ship.u('joints'),joints);gl.uniform1f(ship.u('time'),t);model();
  if(crewTime>=0)crew.draw(VP,crewTime,eye,work.arc);
  if(work)yard.draw(VP,eye,work);
  if(power>.008){
   view(flame);gl.uniform1f(flame.u('time'),flight.gas);gl.uniform1f(flame.u('thrust'),power);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
   gl.drawArrays(gl.TRIANGLES,0,1176);gl.depthMask(true);gl.disable(gl.BLEND);
  }
 }

 const views=$$('.view');
 let current=0,pose,goal,last=0,t=0,idle=true;
 const pointers=new Map();
 function preset(n){
  const ratio=canvas.width/canvas.height,portrait=ratio<.97;
  const poses=portrait?[
   [-45,28,36.6,27.6,-1.22,-.21,.03],
   [-50,17,21,8.65,-4.78,.29,.15],
   [72,13,12,12.6,5.05,.23,0],
   [-43,41,31,19.1,-.85,.85,0]
  ]:[
   [-33,26,26.6,25.5,-1.42,-.235,0],
   [-46,15,18,7.25,-4.82,.227,.18],
   [72,16,9,10.9,5.13,.21,0],
   [-32,39,24,19.6,-.8,.84,0]
  ];
  const p=poses[n];
  if(embedded&&n===0){p[0]=-31;p[1]=24;p[2]=24.6;p[3]=24.15;p[4]=-1.35;p[5]=-.32}
  p[3]*=Math.max(1,(portrait?[1.01,.82,1.02,.95]:[1.46,1.18,1.26,1.24])[n]/ratio);
  return p;
 }
 function fit(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(2550000/(w*h)));
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  if(current>=0)pose=[...(goal=preset(current))];
  dirty=true;
 }
 function mode(n){
  current=n;autoCrew=false;
  map=false;globe.setAttribute('aria-pressed','false');
  views.forEach((b,i)=>b.setAttribute('aria-pressed',n===i));
  if(n<0){idle=false;caption();return}
  goal=preset(n);idle=n===0;
  goal[0]+=360*Math.round((pose[0]-goal[0])/360);
  if(n===3){openBay=true;flight.pulse=0}
  if(n===2){openBay=false;idle=false}
  caption();dirty=true;
 }
 views.forEach((b,i)=>b.onclick=()=>mode(i));
 globe.onclick=()=>{
   if(map)return mode(0);
   map=true;idle=false;
   angle=Math.atan2(flight.p[1],flight.p[0])+Math.PI*.5;
   range=20650;tilt=.73;
   globe.setAttribute('aria-pressed','true');views.forEach(b=>b.setAttribute('aria-pressed','false'));
   dirty=true;caption();
 };
 function burn(){
  if(openBay||deploy>0||crewTime>=0||flight.mass<=flight.dry)return;
  if(!map&&current!==2)mode(0);
  if(flight.pulse>0)flight.pulse=0;else flight.ignite();paused=false;dirty=true;caption();
 }
 boost.onclick=burn;
 function finishService(){
  fitted=fitted||crewTime>=17.56;
  crewTime=-1;autoCrew=false;dirty=true;syncServiceAudio();caption();
 }
 inspect.onclick=event=>{
  if(crewTime>=0){
   if(!autoCrew||map){map=false;mode(0);idle=false;autoCrew=true;caption();return}
   finishService();mode(0);return;
  }
  soundOn=event.isTrusted&&!embedded;
  mode(0);crewTime=0;autoCrew=true;flight.intro=false;paused=false;idle=false;flight.pulse=0;caption();syncServiceAudio();
 };
 pause.onclick=()=>{paused=!paused;syncServiceAudio();caption();dirty=true};
 speedBtn.onclick=()=>{flight.speed=flight.speed===1?24:flight.speed===24?120:1;paused=false;caption();dirty=true};
 if(embedded)window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent)return;
  if(typeof e.data?.paused==='boolean')embedPaused=e.data.paused;
  if(typeof e.data?.chinese==='boolean')lang(e.data.chinese);

  if(e.data?.daybreakMode===0){openBay=false;mode(0)}
  else if(e.data?.daybreakMode===3){mode(3)}
  else if(e.data?.daybreakMode===4){if(!openBay&&deploy===0)burn()}
 });
 $('#reset').onclick=()=>{if(crewTime>=0)finishService();openBay=false;mode(0)};
 bay.onclick=()=>{openBay=!openBay;mode(openBay?3:0)};
 function zoom(f){
  if(map){range=clamp(range*f,9300,39500);dirty=true;return}
  mode(-1);goal[3]=clamp(goal[3]*f,crewTime>=0?.59:2.2,Math.max(preset(0)[3]*1.6,36));dirty=true
 }
 function turn(dx,dy){
  if(map){angle+=dx*.017;tilt=clamp(tilt+dy*.017,.04,1.54);dirty=true;return}
  mode(-1);goal[0]+=dx;goal[1]=clamp(goal[1]+dy,-84,84);dirty=true
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  idle=false;
 };
 const span=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const pinch=pointers.size===2?span():0;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch)zoom(pinch/Math.max(span(),1));
  else if(pointers.size===1)turn((prev[0]-e.clientX)*.32,(e.clientY-prev[1])*.27);
 };
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
 canvas.addEventListener('wheel',e=>{if(embedded)return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0011,-.35,.35)))},{passive:false});
 canvas.ondblclick=()=>mode(0);
 canvas.onkeydown=e=>{
  const keys={' ':burn,ArrowLeft:()=>turn(-9,0),ArrowRight:()=>turn(9,0),ArrowUp:()=>turn(0,6),ArrowDown:()=>turn(0,-6),'+':()=>zoom(.9),'=':()=>zoom(.9),'-':()=>zoom(1.11),Home:()=>mode(0)};
  if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
 };
 fit();window.addEventListener('resize',fit);
 function frame(now){
  if(broken)return;
  requestAnimationFrame(frame);
  if(watching||document.hidden||embedPaused){last=now;return}
  const dt=clamp((now-last)/1000,0,.16);
  if(last&&dt<.015)return;
  last=now;
  if(!paused){
   flight.manual=crewTime>=0||deploy!==+openBay;
   flight.tick(dt,!openBay&&deploy===0&&crewTime<0,current===2||current===1);
   if(crewTime>=0){
    crewTime+=dt;
    if(crewTime>=Crew.duration){
     const follow=autoCrew&&!map;
     finishService();if(follow)mode(0);
    }
   }
   t=flight.clock;
   dirty=true;
  }
  if(dirty&&(now-advance>90||paused)){
   advance=now;
   if(crewTime>=0){
    const status=operation(crewTime);
    if(!paused&&!map&&status!==lastStatus)hint.textContent=status;
    lastStatus=status;
    if(soundOn)syncServiceAudio();
   }
   $('#alt').textContent=flight.state()[2].toFixed(1);
   $('#velocity').textContent=Math.hypot(...flight.v).toFixed(3);
   const firing=flight.pulse>0&&!openBay;
   if(flight.mass<=flight.dry&&!boost.disabled)caption();
   speedBtn.disabled=flight.burning||flight.manual;
   speedBtn.textContent=flight.rate+'×';
   speedBtn.ariaLabel=tr('Simulation rate','模拟倍速')+' ×'+flight.rate;
   const info=$('#detail');
   info.hidden=!(map||flight.burning);
   if(!info.hidden)info.textContent=(map?tr('APOGEE ','远地点 ')+flight.apoapsis.toFixed(1)+' km  ·  ':'')+flight.acceleration.toFixed(1)+' m/s²  ·  '+tr('FUEL ','燃料 ')+Math.round(flight.mass-flight.dry)+' kg';
   if(!map&&crewTime>=0){
    const k=crewTime-5;
    info.hidden=false;
    const bots=Array.from({length:Crew.count},(_,i)=>Crew.state(crewTime,i));
    const docked=bots.filter((p,i)=>Math.hypot(...Crew.home(i).map((q,j)=>q-p[j]))<.012).length;
    let read=tr('DOCKED  ','在舱 ')+String(docked).padStart(2,'0')+' / 12';
    if(crewTime>2.43&&crewTime<3.42||k>=21.34&&k<22.41){
     const id=crewTime<5?3:1;
     const a=Crew.path(id)[Math.round(crewTime*120)].slice(7,10);
     read='RCS  0'+(id+1)+'   ·   '+(1.65*Math.hypot(...a)).toFixed(1)+' m/s²';
    }else if(k>=17.03&&k<17.89)read=tr('ARM  ','机械臂 ')+Math.round(Crew.arm(crewTime,7)*100)+'%';
    else if(crewTime>=4.26&&crewTime<9.91)read=tr('GRIP  ','锁紧 ')+(+ (crewTime>=6.85)+ +(crewTime>=7.06))+' / 2';
    else if(k>=4.91&&k<9.57){
     const id=+(k>=7.22),s=bots[id],q=Crew.trace(crew.patches[id],s);
     const m=Math.hypot(q.row[72]-s[0],q.row[73]-s[1]+.054,q.row[74]-s[2])*1.65;
     read=tr('RANGE  ','测距 ')+m.toFixed(2)+' m   ·   '+q.hits+' / 49';
    }else if(k>=9.57&&k<12.5)read=tr('MOUNT GAP  ','距基座 ')+(Math.hypot(...Crew.part(crewTime).map((q,j)=>q-Crew.part(18)[j]))*1.65).toFixed(2)+' m';
    else if(k>=13.87&&k<17.31)read=tr('SEAM  ','焊缝 ')+((Crew.seam(crewTime,k<15.48?6:7)[0]-3.113)*1.65*Math.hypot(1,.19)).toFixed(2)+' m';
    info.textContent=read;
   }
   boost.classList.toggle('firing',firing);
   $('#pulse').style.transform='scaleX('+(openBay?0:flight.level)+')';
   $('#boost span').textContent=flight.mass<=flight.dry?tr('Fuel spent','燃料耗尽'):firing?tr('Cut thrust','关机滑行'):tr('Boost','点火加速');
  }
  if(deploy!==Number(openBay)){
   deploy=(paused||reduced)?+openBay:clamp(deploy+dt*(openBay?1:-1)/3.6);
   if(deploy===+openBay)caption();
   dirty=true;
  }
  if(autoCrew&&crewTime>=0&&!map){
   const ratio=canvas.width/canvas.height;
   const a=Crew.shot(crewTime,ratio);
   a[0]+=360*Math.round((pose[0]-a[0])/360);goal=a;
  }
  const blend=reduced||autoCrew&&!map&&crewTime>.46?1:autoCrew&&!map?1-Math.exp(-dt*11.):1-Math.exp(-dt*(current===-1?21:5.65));
  pose=pose.map((q,i)=>{
   const d=goal[i]-q;
   if(Math.abs(d)<.00015)return goal[i];
   dirty=true;return q+d*blend;
  });
  if(!dirty)return;
  const v=flight.pose(pose,idle&&!reduced?1:0);
  if(current===2&&!map){
   const k=ease((flight.level-.14)/.86);
   v[0]-=28*k;v[1]+=6*k;v[3]+=10*k;v[4]-=2.85*k;
  }
  render(v,t);dirty=false;
  if(!loaded){
   const code=gl.getError();if(code!==gl.NO_ERROR){fail(Error('WebGL frame '+code));return}
   loaded=true;$('.flight').hidden=false;document.body.classList.add('ready');caption();if(embedded&&location.origin!=='null')parent.postMessage({daybreak:'ready'},location.origin);
  }
 }
 enterOrbit=()=>{
  const sample=Departure.at(44.5);
  flight.p=sample.slice(8,10);flight.v=sample.slice(10,12);
  flight.mass=sample[12];flight.level=sample[3];flight.elapsed=44.5;flight.spin=44.5*2*Math.PI/86164.0905;
  flight.intro=false;flight.lag=sample[4];flight.lagV=sample[5];flight.gas=sample[7];flight.clock=44.5;flight.pulse=.34;flight.deltaV=0;
  crewTime=-1;fitted=true;syncServiceAudio();openBay=false;deploy=0;paused=false;mode(0);pose=goal.slice();dirty=true;
 };
 if(carry)enterOrbit();
 if(route.has('inspect')&&!reduced&&!embedded&&!watching)inspect.click();
 frame(performance.now());
}
function fail(err){
 console.warn('Daybreak viewer',err);broken=true;
 document.body.classList.remove('ready');$('.flight').hidden=true;
 canvas.hidden=true;caption();
 if(embedded)parent.postMessage({daybreak:'fallback'},location.origin);
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(Error('Context lost'))});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
start().catch(fail);
