(() => {
  "use strict";
  const q = (sel) => document.querySelector(sel);
  let lang = "en";
  try { lang = localStorage.getItem("unflesh-language") === "zh" ? "zh" : "en"; } catch {}
  
  let autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let exploded = true;
  let yaw = .78, pitch = .48, explosion = 1;
  const canvas = q("#model"), ctx = canvas.getContext("2d");
  const rotation = q("#rotation");
  const assembleBtn = q("#assembled"), explodeBtn = q("#exploded");
  const setRotation = active => {
    autoRotate = active;
    rotation.setAttribute("aria-pressed", String(active));
    rotation.textContent = lang === "zh" ? (active ? "暂停" : "旋转") : (active ? "Pause" : "Rotate");
  };
  const setExploded = active => {
    exploded = active;
    assembleBtn.setAttribute("aria-pressed", String(!active));
    explodeBtn.setAttribute("aria-pressed", String(active));
  };
  assembleBtn.addEventListener("click", () => setExploded(false));
  explodeBtn.addEventListener("click", () => setExploded(true));
  rotation.addEventListener("click", () => setRotation(!autoRotate));
  setRotation(autoRotate);
  if (!ctx) { canvas.style.display="none"; return; }
  let width = 1, height = 1, dpr = 1;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(rect.width, 1); height = Math.max(rect.height, 1);
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width*dpr); canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render();
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(x, hi)); }
  let dragging = false, lastX = 0,lastY = 0;
  canvas.addEventListener("pointerdown", e => {
    dragging=true; lastX=e.clientX;lastY=e.clientY;setRotation(false);
    try{canvas.setPointerCapture(e.pointerId);}catch{}
  });
  canvas.addEventListener("pointermove", e => {
    if(!dragging) return;
    yaw+=(e.clientX-lastX)*.009; pitch=clamp(pitch+(e.clientY-lastY)*.006,.12,1.2);
    lastX=e.clientX;lastY=e.clientY; render();
  });
  canvas.addEventListener("pointerup",()=>dragging=false);
  canvas.addEventListener("pointercancel",()=>dragging=false);
  canvas.addEventListener("keydown", e => {
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    e.preventDefault();setRotation(false);
    if(e.key==="ArrowLeft")yaw-=.16;
    if(e.key==="ArrowRight")yaw+=.16;
    if(e.key==="ArrowUp")pitch=clamp(pitch-.09,.12,1.2);
    if(e.key==="ArrowDown")pitch=clamp(pitch+.09,.12,1.2);
    render();
  });

  const palettes = {
    base:["#1a2b3b","#26394a","#26425b","#172331","#33495b","#15232f"],
    metal:["#506b83","#63819a","#415c73","#334a60","#718da2","#283849"],
    rim:["#253a4d","#436078","#2b465d","#1c3044","#63809b","#1c2d3b"],
    blue:["#216cba","#398bd8","#245b9d","#184b82","#79beff","#1d4b7b"],
    board:["#183a51","#2b5777","#1d3c52","#122b39","#396b86","#102e3c"],
    darkchip:["#14273d","#203e5b","#142633","#112332","#37566e","#132337"],
    pins:["#6388a6","#9cb9ce","#53758e","#456278","#c1d8e7","#394b5c"],
    shell:["#263b4d","#456075","#294153","#213347","#678297","#26384b"]
  };
  const facesIdx = [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[0,3,2,1]];
  function project(x,y,z) {
    const cy=Math.cos(yaw),sy=Math.sin(yaw), cp=Math.cos(pitch),sp=Math.sin(pitch);
    const nx = x*cy+z*sy;
    const nz = -x*sy+z*cy;
    const ny = y*cp-nz*sp;
    const depth=y*sp+nz*cp;
    const scale=Math.min(width/6.7,height/5.3);
    return [width*.50+nx*scale, height*.49-ny*scale,depth];
  }
  function path(points) {ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]); for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();}
  function line(a,b,color,weight=1,dash=[]) {const p=project(...a),q=project(...b);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
  function block(array,x,y,z,sx,sy,sz,type,edge) {
    const a=x-sx/2,b=x+sx/2,c=y-sy/2,d=y+sy/2,e=z-sz/2,f=z+sz/2;
    const pts=[[a,c,e],[b,c,e],[b,c,f],[a,c,f],[a,d,e],[b,d,e],[b,d,f],[a,d,f]].map(v=>project(...v));
    facesIdx.forEach((idx,i)=>{
      const poly=idx.map(j=>pts[j]);
      const normal=(poly[1][0]-poly[0][0])*(poly[2][1]-poly[0][1])-(poly[1][1]-poly[0][1])*(poly[2][0]-poly[0][0]);
      // Cull faces whose screen-space winding faces away.
      if(normal<0.001)return;
      const depth=poly.reduce((acc,p)=>acc+p[2],0)/4;
      array.push({poly,depth,fill:palettes[type][i],edge:edge||"#78a2c34d",type});
    });
  }
  function modelParts(array) {
    const e=explosion;
    const base=-1.25, tray=-.95+e*.42, board=-.70+e*.95, core=board+.20, top=-.38+e*1.95;
    block(array,0,base,0,3.9,.24,2.43,"base","#7094b46d");
    block(array,0,base+.15,0,3.68,.10,2.23,"metal");
    // Mounting rails and symmetrical screws.
    [-1.6,1.6].forEach(x=>{
      block(array,x,base+.23,0,.15,.17,1.98,"rim");
      [-.88,.88].forEach(z=>block(array,x,base+.26,z,.13,.1,.13,"pins"));
    });
    block(array,0,tray,0,3.45,.12,2.0,"rim");
    block(array,0,tray+.1,0,3.18,.09,1.73,"metal");
    // Circuit board with visible interface connectors and chip.
    block(array,0,board,0,3.14,.10,1.69,"board","#5984aa8c");
    block(array,-.05,core,0,1.14,.26,.95,"blue","#9ccaffb0");
    block(array,-.05,core+.16,0,.86,.07,.68,"darkchip","#78b8ff");
    for(let i=0;i<6;i++){const z=-.37+i*.15;block(array,-.68,core-.06,z,.19,.12,.055,"pins");block(array,.60,core-.06,z,.19,.12,.055,"pins");}
    for(let i=0;i<5;i++){const x=-.41+i*.18;block(array,x,core-.05,-.58,.065,.1,.15,"pins");block(array,x,core-.05,.58,.065,.1,.15,"pins");}
    [-1.20,1.18].forEach(x=>{block(array,x,board+.13,-.43,.28,.17,.43,"darkchip");block(array,x,board+.12,.43,.24,.14,.36,"pins");});
    [-.8,.6].forEach(x=>block(array,x,board+.10,.72,.33,.12,.13,"pins"));
    // The top is a metallic heat-sink frame instead of a solid plate.
    block(array,-1.50,top,0,.19,.22,1.95,"shell");
    block(array,1.50,top,0,.19,.22,1.95,"shell");
    block(array,0,top,-.88,2.86,.22,.19,"shell");
    block(array,0,top,.88,2.86,.22,.19,"shell");
    for(let i=0;i<5;i++) block(array,-.98+i*.49,top+.035,-.08,.14,.27,1.36,"metal");
    if(e>.04) {
      // Assembly guide lines are drawn behind the components.
      [-1.49,1.49].forEach(x=>[-.88,.88].forEach(z=>line([x,base+.15,z],[x,top-.12,z],"#7aa9ce70",.9,[3,5])));
    }
  }
  function render(){
    if(width<2||height<2)return;
    ctx.clearRect(0,0,width,height);
    // Technical ground grid and axis line; non-interactive decorative geometry.
    for(let i=-5;i<=5;i++){line([i*.5,-1.55,-2.5],[i*.5,-1.55,2.5],"#53728f26",.65);line([-2.5,-1.55,i*.5],[2.5,-1.55,i*.5],"#53728f26",.65);}
    line([-2.5,-1.55,0],[2.5,-1.55,0],"#466e9847",.9);
    const parts=[];modelParts(parts);
    parts.sort((a,b)=>a.depth-b.depth);
    for(const f of parts){path(f.poly);ctx.fillStyle=f.fill;ctx.fill();ctx.strokeStyle=f.edge;ctx.lineWidth=.75;ctx.stroke();}
    // Fine engineering caption, independent of device scale.
    ctx.fillStyle="#64829f";ctx.font="10px Consolas,monospace";ctx.textAlign="right";ctx.fillText("X / Y / Z",width-12,19);ctx.textAlign="left";
  }
  let visible=true;
  if (typeof IntersectionObserver !== "undefined") new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)render();}).observe(canvas);
  let last=performance.now();
  function step(now){
    const delta=Math.min(50,now-last);last=now;
    const target=exploded?1:0;
    const diff=target-explosion;
    const animate=matchMedia("(prefers-reduced-motion: reduce)").matches?1:Math.min(1,delta*.012);
    const transitioning = Math.abs(diff)>.001;
    if(transitioning){ explosion+=diff*animate;}
    else{explosion=target;}
    if(visible){
      if(autoRotate&&!dragging){yaw+=delta*.0002;}
      if(autoRotate||transitioning||dragging) render();
    }
    requestAnimationFrame(step);
  }
  resize();requestAnimationFrame(step);
})();

