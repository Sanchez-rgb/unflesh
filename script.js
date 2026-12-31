'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const scene=$('#scene'), dialog=$('dialog'), media=$('#media'), alt=$('#alternative');
const input=$('#brief'), service=$('#service'), statusLine=$('#status');
let zh=false,selected=0,live=null,inView=true,view='';
const copy=(en,cn)=>zh?cn:en;
const title=document.title;
$('[data-yard]').onclick=()=>location.href='flight/?inspect=1&lang='+copy('en','zh');
function flightLinks(){
 all('[data-flight-link]').forEach(a=>a.href='flight/?lang='+copy('en','zh'));
 $('[data-launch]').href='flight/?launch=1&lang='+copy('en','zh');
}
const messages=all('[data-zh]').map(e=>[e,e.textContent]);
function language(isChinese){
 zh=isChinese;tell({chinese:zh});
 document.documentElement.lang=zh?'zh-CN':'en';
 document.title=copy(title,'Unflesh Studio — 交互网站与三维体验');
 messages.forEach(([e,en])=>e.textContent=copy(en,e.dataset.zh));
 $('#lang span').textContent=copy('中文','EN');
 flightLinks();
 syncCases();
 $('#timeline').placeholder=copy('e.g. within two weeks','例：两周内');
 $('#budget').placeholder=copy('Currency and range','货币及预算范围');
 $('#lang').ariaLabel=copy('切换中文','Switch to English');
 $('#close').ariaLabel=copy('Close','关闭');
 input.placeholder=copy('What would you like people to see or do?','希望访客看到什么，或者完成什么操作？');
 input.setCustomValidity('');
 try{localStorage.setItem('unflesh-language',copy('en','zh'))}catch{}
}
let pref;
try{pref=localStorage.getItem('unflesh-language')}catch{}
language(new URLSearchParams(location.search).get('lang')==='zh'||(!location.search.includes('lang=en')&&pref==='zh'));
const requestedService=new URLSearchParams(location.search).get('service');
if(['web','motion','tools'].includes(requestedService))service.value=requestedService;
$('#lang').onclick=()=>{
 language(!zh);
 if(location.protocol!=='file:'){const u=new URL(location.href);u.searchParams.set('lang',copy('en','zh'));history.replaceState(null,'',u)}
};
function syncCases(){
 all('[data-case]').forEach(root=>{
  const active=root.querySelector('[data-stage][aria-pressed="true"]');if(!active)return;
  const image=root.querySelector('.case-image'), note=root.querySelector('.case-note');
  if(image.getAttribute('src')!==active.dataset.image)image.src=active.dataset.image;
  image.alt=copy(active.dataset.alt,active.dataset.altZh);root.dataset.format=active.dataset.format;
  note.textContent=copy(active.dataset.note,active.dataset.noteZh);
 });
}
all('[data-stage]').forEach(button=>button.onclick=()=>{
 const root=button.closest('[data-case]');
 root.querySelectorAll('[data-stage]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
 syncCases();
});
function tell(payload){if(live?.contentWindow&&location.origin!=='null')live.contentWindow.postMessage(payload,location.origin)}
function pauseHero(){tell({paused:!inView||dialog.open||document.hidden})}
all('[data-daybreak-mode]').forEach(b=>b.onclick=()=>{all('[data-daybreak-mode]').forEach(x=>x.setAttribute('aria-pressed',String(b.dataset.daybreakMode==='4'?x.dataset.daybreakMode==='0':x===b)));tell({daybreakMode:Number(b.dataset.daybreakMode)})});
function fallback(){scene.classList.remove('live');$('#drag').hidden=true;$('#flight-actions').hidden=true;live?.remove();live=null}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin)return;
 if(e.source===live?.contentWindow&&e.data?.daybreak==='state'){
  $('[data-daybreak-mode="4"]').disabled=!e.data.readyToBurn;
  return;
 }
 if(e.source===live?.contentWindow&&e.data?.daybreak==='ready'){scene.classList.add('live');tell({chinese:zh});$('#drag').hidden=false;$('#flight-actions').hidden=false;pauseHero();return}
 if(e.source===live?.contentWindow&&e.data?.daybreak==='fallback')return fallback();
 if(!e.data?.camera)return;
 if(e.source===live?.contentWindow){
   if(e.data.camera==='still')return fallback();
   if(e.data.camera==='ready'){
    scene.classList.add('live');tell({chinese:zh});$('#drag').hidden=false;tell({mode:selected});pauseHero();
   }
 }else if(e.source===media.querySelector('iframe')?.contentWindow&&e.data.camera==='close')dialog.close();
});
function gpu(){
 try{
  const ctx=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true});
  if(!ctx)return false;
  ctx.getExtension('WEBGL_lose_context')?.loseContext();return true;
 }catch{return false}
}
const canRender=location.protocol!=='file:'&&gpu();
function embed(url,label){const frame=document.createElement('iframe');frame.src=url;frame.title=label;frame.allowFullscreen=true;return frame}
if(canRender&&!navigator.connection?.saveData){
 live=embed('flight/?v=flight12&embed=1&lang='+copy('en','zh'),'UF-01 Daybreak — drag the spaceplane to orbit');
 scene.append(live);
 setTimeout(()=>{if(!scene.classList.contains('live'))fallback()},14000);
 if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;pauseHero()}).observe(scene);
 document.addEventListener('visibilitychange',pauseHero);
}
const titles={camera:'Orbital Darkroom',film:'Orbital Darkroom',orbit:'Orbit 06',reel:'Unflesh Studio',rings:'What if Earth had rings?',assembly:'Modular assembly'};
function show(id){
 if(!Object.hasOwn(titles,id))return;
 if(id==='camera'&&!canRender)id='film';
 view=id;
 const label=({rings:copy(titles.rings,'如果地球也有环'),reel:copy('Studio showreel','工作室作品集'),assembly:copy(titles.assembly,'模块化组件')})[id]||titles[id];
 $('#viewer-title').textContent=label;
 alt.hidden=!['camera','film'].includes(id)||!canRender;
 alt.textContent=id==='camera'?copy('Watch film','播放短片'):copy('Explore in 3D','查看 3D');
 if(!dialog.open)dialog.showModal();
 pauseHero();
 if(['camera','assembly','rings'].includes(id)){
  const frame=embed(id==='camera'?'orbital.html?v=portfolio13&lang='+copy('en','zh'):id+'.html'+(zh?'?zh':''),label);
  frame.addEventListener('load',()=>{
    try{
     const w=frame.contentWindow;
     w.addEventListener('keydown',e=>{if(e.key==='Escape')dialog.close()});
     if(id==='camera'&&selected!==0)w.document.querySelectorAll('nav button')[selected]?.click();
    }catch{}
  });
  media.replaceChildren(frame);
 }else{
  const video=document.createElement('video');
  video.controls=true;video.playsInline=true;video.loop=id!=='reel';video.muted=true;
  video.poster='media/'+(id==='orbit'?'keys':'s01')+'.jpg';
  video.src='media/'+(id==='film'?'camera':id)+'.mp4';
  video.addEventListener('error',()=>{const link=document.createElement('a');link.href=video.src;link.className='direct';link.textContent=copy('Open the MP4 file','打开 MP4 视频');if(media.contains(video))media.replaceChildren(link)});
  media.replaceChildren(video);video.play().catch(()=>{});
 }
 $('#close').focus({preventScroll:true});
}
all('[data-view]').forEach(b=>b.onclick=()=>{if(b.hasAttribute('data-camera-open'))selected=Number($('[data-case=\"camera\"] [data-stage][aria-pressed=\"true\"]').dataset.stage)||0;show(b.dataset.view)});
alt.onclick=()=>show(view==='camera'?'film':'camera');
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>{media.replaceChildren();pauseHero()};
all('[data-service]').forEach(b=>b.onclick=()=>{
 service.value=b.dataset.service;
 $('#contact').scrollIntoView();input.focus({preventScroll:true});
});
function getBrief(){
 const txt=input.value.trim();
 input.setCustomValidity(txt?'':copy('Please add a short description.','请先写下项目简述。'));
 if(!input.reportValidity())return;
 const timeline=$('#timeline').value.trim(), budget=$('#budget').value.trim();
 const meta=[timeline&&copy('Target date: ','交付期：')+timeline,budget&&copy('Budget: ','预算：')+budget].filter(Boolean);
 return [copy('Hi Stellar,','你好，Stellar！'),'',service.selectedOptions[0].textContent,...meta,'',txt].join('\n');
}
input.oninput=()=>{input.setCustomValidity('');statusLine.textContent=copy(messages.find(([e])=>e===statusLine)[1],statusLine.dataset.zh)};
service.onchange=input.oninput;
$('#timeline').oninput=$('#budget').oninput=input.oninput;
$('#brief-form').onsubmit=e=>{
 e.preventDefault();
 const text=getBrief();if(!text)return;
 const subject=encodeURIComponent('Unflesh Studio / '+service.selectedOptions[0].textContent);
 statusLine.textContent=copy('If your mail app did not open, copy the brief and email unflesh.studio@proton.me.','若邮件应用没有打开，请复制需求并发到 unflesh.studio@proton.me。');
 location.href='mailto:unflesh.studio@proton.me?subject='+subject+'&body='+encodeURIComponent(text);
};
$('#copy').onclick=async()=>{
 const text=getBrief();if(!text)return;
 try{await navigator.clipboard.writeText(text)}
 catch{
  const temp=document.createElement('textarea');temp.value=text;temp.readOnly=true;
  statusLine.after(temp);temp.select();
  let success=false;try{success=document.execCommand('copy')}catch{}
  if(!success){statusLine.textContent=copy('Select and copy the draft below.','请手动复制下方的项目简述。');temp.onblur=()=>temp.remove();return}
  temp.remove()
 }
 statusLine.textContent=copy('Brief copied. Paste it into an email or X message to Stellar.','已复制，请粘贴到邮件或 X 私信中发送给 Stellar。');
};
