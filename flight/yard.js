'use strict';
// Instanced tapered links. Shared by the interactive renderer and offline film.
class Yard {
 static build(t,C){
  const S=C.ramp,B=C.blend,pi=Math.PI,cos=Math.cos,sin=Math.sin;
  const white=[.869,.894,.903],metal=[.415,.478,.532],ink=[.061,.082,.103],brass=[.678,.477,.231],light=[.19,.845,1.];
  const rods=[],glow=[],arc=[0,0,0,0];
  const mul=(a,f)=>a.map(x=>x*f),sub=(a,b)=>a.map((x,k)=>x-b[k]);
  const add=(a,...b)=>a.map((x,k)=>x+b.reduce((s,v)=>s+v[k],0));
  const len=a=>Math.hypot(...a);
  const unit=a=>mul(a,1/Math.max(.00001,len(a)));
  const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i];
  const rod=(p,q,r,color,r2=r,e=0)=>{
   if(len(sub(p,q))>.00004)rods.push(...p,r,...q,r2,...color,e);
  };
  const hot=(p,r,col)=>glow.push(...p,r,...add(p,[.001,0,0]),0,...col,-1);
  function disc(c,n,r,h,m,e=0){
   rod(add(c,mul(n,-h*.5)),add(c,mul(n,h*.5)),r,m,r,e);
  }
  const up=[0,1,0],z=[0,0,1];
  function joint(p,r){
   disc(p,z,r,r*1.59,ink);disc(p,z,.74*r,1.77*r,metal);
   disc(p,z,.42*r,1.94*r,brass);
  }
  const now=t;
  // Every port is bolted to the hull. A cold-gas pulse disperses after cutoff.
  if(t<C.duration){
   for(let i=0;i<C.count;i++){
    const s=C.state(t,i),p=s.slice(0,3),ports=C.jets(t,i,s);
    const duty=S(t,C.release(i)-.031,C.release(i)+.11)*(1-S(t,28.02,28.43));
    for(let j=0;j<ports.length;j++){
     const {dir,demand}=ports[j];
     const at=r=>add(p,mul(dir,r));
     rod(at(.0524),at(.0558),.0071,ink,.0061);
     rod(at(.0558),at(.0586),.004,metal,.005);
     disc(at(.0588),dir,.00385,.00052,ink);
     if(demand<.013||duty<.001)continue;
     const phase=(t*8.25+.217*i+.29*(j%3))%1;
     const gain=Math.min(1,Math.sqrt(demand/2.43));
     const gate=S(phase,0,.081)*(1-S(phase,.12+.58*gain,.33+.66*gain));
     const v=gain*duty*(.15+.85*gate);
     if(v<.062)continue;
     hot(at(.0606),.022+.023*v,mul([.23,.701,1.09],v));
     glow.push(...at(.059), .0044,...at(.096+.168*v),.015+.04*v,.512*v,.893*v,1.18*v,-2-phase);
    }
    if(i<2||i>8)continue;
    // Split belly shutter over a recessed tool socket. The pivot can only
    // clear the shell after both leaves have moved into the side pockets.
    const angle=s[4],axis=[cos(angle),0,-sin(angle)];
    const spread=S(s[16],.01,.273);
    const at=d=>add(p,[0,-d,0]);
    disc(at(.039),up,.022,.003,ink);
    disc(at(.041),up,.016,.002,metal);
    disc(at(.042),up,.012,.002,ink);
    for(let k=0;k<16;k++){
     const a=pi*k/8,b=pi*(k+1)/8;
     const rim=q=>add(at(.0503),[.022*cos(q),0,.022*sin(q)]);
     rod(rim(a),rim(b),.00176,k%4?metal:brass);
    }
    for(const sign of [-1,1]){
     const center=add(at(.0508-spread*.0062),mul(axis,sign*(.00051+spread*.0205)));
     rods.push(...center,.021,...axis,sign,...(i%2?metal:white),5);
    }
   }
  }
  function tool(i,target,side,on,weld=false){
   const s=C.state(now,i);
   const f=s[16];
   if(f<=.24)return;
   const pos=s.slice(0,3);
   const drop=S(f,.245,.436),unfold=S(f,.382,.724),reach=S(f,.594,1);
   const base=add(pos,[0,-.032-.038*drop,0]);
   const stow=add(pos,[0,-.028,0]);
   const axis=unit(sub(target,base));
   const dir=unit(B([0,-1,0],axis,unfold));
   const spread=unit(cross(dir,z));
   const tip=B(add(base,mul(dir,.056*drop+.048*unfold)),target,reach);
   const elbow=add(B(base,tip,.467),mul(spread,side*drop*(.007+.048*sin(pi*unfold)+.035*unfold)),[0,0,.011*unfold]);
   const wrist=B(elbow,tip,.731);
   // A short piston emerges from the fixed recess, then the elbow and
   // telescopic links unfold, followed by the two opposing gripper jaws.
   rod(stow,base,.009,ink,.008);
   rod(B(stow,base,.32),B(stow,base,.76),.0108,metal);
   joint(base,.0118);joint(elbow,.0104);joint(wrist,.0078);
   function sleeve(a,b,r){
    const d=len(sub(b,a));
    const split=Math.min(.78,.034/Math.max(.001,d));
    rod(a,b,.57*r,metal,.48*r);
    rod(a,B(a,b,split),r,white,.921*r);
    rod(B(a,b,split*.78),B(a,b,split),r,ink);
    if(split<.73){
     rod(B(a,b,split),B(a,b,Math.min(.85,split*1.73)),.747*r,metal);
     rod(B(a,b,split),B(a,b,split+.03),r,brass);
    }
   }
   sleeve(base,elbow,.0098);sleeve(elbow,wrist,.0076);
   rod(add(elbow,[0,0,.009]),add(wrist,[0,0,.007]),.0015,brass);
   rod(wrist,tip,.0052,weld?brass:metal,.003);
   const finger=unit(cross(unit(sub(tip,wrist)),z));
   if(!weld){
    for(const sign of [-1,1]){
     const spread=sign*unfold;
     const knuckle=add(B(wrist,tip,.449),mul(finger,spread*(.018+.006*(1-on))));
     rod(wrist,knuckle,.0039,ink);
     const pad=add(tip,mul(finger,spread*(.013+.012*(1-on))));
     rod(knuckle,pad,.0042,white,.0032);
     rod(pad,add(pad,mul(finger,-spread*.0045)),.0033,brass);
    }
   }else{
    rod(B(wrist,tip,.29),B(wrist,tip,.69),.0075,ink);
    rod(B(wrist,tip,.7),tip,.0059,brass,.0026,on*.63);
    if(on>.001){
     const a=add(tip,[.0,.004,0]);
     const pulse=.76+.17*sin(t*156)+.12*cos(t*332);
     arc.splice(0,4,...a,on*pulse);
     hot(a,.218,mul([.49,.76,1.32],on*pulse));
     hot(a,.067,mul([1.56,1.88,2.03],on*pulse));
    }
   }
  }
  // Twin runners withdraw empty only after the antenna has cleared the stops.
  const shift=C.drawer(now),rail=.599+.455*shift;
  if(now<C.duration){
   const release=S(now,7.17,7.34);
   for(let sign of [-1,1]){
    const x=-.49028+.122*sign;
    rod([x,.221,.543],[x,.221,rail+.076],.0105,ink);
    rod([x,.221,.556],[x,.221,rail-.008],.0061,metal);
    rod([x,.231,rail-.075],[x,.231,rail+.074],.0094,metal);
    rod([x,.239,rail-.038],[x,.257,rail-.038],.0082,brass);
    rod([x,.239,rail+.029],[x,.257,rail+.029],.0082,brass);
    const stop=[-.49028+sign*(.084+.048*release),.258,rail+.062];
    rod(stop,add(stop,[sign*.001,.041-.027*release,0]),.009,metal);
    disc(add(stop,[0,.042-.027*release,0]),up,.008,.003,release>.93?light:brass,.66);
   }
   for(let k of [-1,1])rod([-.618,.248,rail+.059*k],[-.362,.248,rail+.059*k],.009,metal);
   disc([-.49028,.259,rail],up,.089,.014,ink);
   disc([-.49028,.265,rail],up,.064,.004,metal);
   rod([-.585,.245,rail+.086],[-.395,.245,rail+.086],.008,white);
   for(let j=-2;j<=2;j++)disc([-.49+j*.028,.245,rail+.094],z,.004,.002,light,.82);
  }
  t=now-5;
  {
   const pivot=C.part(now);
   const open=S(t,17.41,18.71),raise=S(t,17.35,18.09);
   const mount=S(t,12.32,12.61);
   disc(pivot,up,.095,.027,ink);
   disc(add(pivot,[0,.014,0]),up,.082,.013,metal);
   disc(add(pivot,[0,.022,0]),up,.071,.005,light,mount*.79);
   const swivel=add(pivot,[0,.044+.184*raise,0]);
   rod(pivot,swivel,.025,metal,.017);
   rod(pivot,B(pivot,swivel,.53),.038,ink,.032);
   if(raise>.03)rod(B(pivot,swivel,.53),B(pivot,swivel,.60),.034,brass);
   const yaw=-.61*S(t,18.56,19.45)+.073*sin(t*1.59)*open;
   const tilt=1.112*S(t,17.76,18.75);
   const N=[sin(yaw)*sin(tilt),cos(tilt),cos(yaw)*sin(tilt)];
   const X=[cos(yaw),0,-sin(yaw)],Y=unit(cross(N,X));
   disc(swivel,N,.056,.019,metal);
   disc(add(swivel,mul(N,.014)),N,.044,.015,ink);
   const span=.085+.127*open;
   const dish=(a,r,b=0)=>add(swivel,mul(X,r*cos(a)),mul(Y,r*sin(a)),mul(N,b+.054*open*(r/span)**2));
   for(let j=0;j<16;j++){
    const a=j*pi/8,b=(j+1)*pi/8;
    rod(dish(a,.032),dish(a,span*.56),.0057,metal,.0046);
    rod(dish(a,span*.56),dish(a,span),.0047,white,.0035);
    rod(dish(a,span),dish(b,span),.005,white);
    rod(dish(a,span*.645),dish(b,span*.645),.003,brass);
    {
     for(let k=0;k<4;k++){
      const r=span*(.412+k*.166);
      rod(dish(a,r),dish(b,r),.0017,metal);
     }
     rod(dish(a,span*.56),dish(b,span),.0015,metal);
    }
    if(j%4===0)rod(dish(a,.04),dish(a,span*.943),.0037,brass);
   }
   const hub=add(swivel,mul(N,.023+.122*open));
   rod(swivel,hub,.009,brass,.005);
   disc(hub,N,.019,.025,metal);
   disc(add(hub,mul(N,.015)),N,.013,.006,light,.66+open);
   for(let j=0;j<3;j++)rod(dish(j*2*pi/3,span*.83),hub,.0028,ink);
   for(let k of [-1,1]){
    const grip=add(pivot,[k*.105,.003,0]);
    rod(pivot,grip,.008,metal);
    disc(grip,z,.015,.023,brass);
    const lock=S(now,k<0?6.65:6.86,k<0?6.85:7.06)*(1-S(now,17.73,17.87));
    disc(add(grip,[0,0,.012]),z,.006,.002,lock>.94?light:brass,.7);
    tool(k<0?2:3,grip,-k,lock);
    const lug=[2.016+.142*k,.728,.354];
    const a=k>0?12.47:12.66;
    const go=S(t,a,a+.22)*(1-S(t,a+.61,a+.82));
    tool(k>0?4:5,lug,k,go);
    if(go>0)hot(lug,.064,mul([.27,.8,1.],go));
    // Captive studs ship in the mounting socket, then seat flush.
    disc(add(lug,[0,.015-.013*S(t,a,a+.41),0]),up,.012,.016,metal);
   }
  }
  // Each hot particle inherits a distinct impulse and coasts in local free fall.
  const rnd=i=>{const r=sin(i*17.374+1.57)*4317.915;return r-Math.floor(r)};
  if(t>12.41){
   for(const i of [6,7]){
    const a=i===6?13.87:15.56,b=i===6?15.31:17.05;
    const q=C.seam(now,i),on=S(t,a,a+.061)*(1-S(t,b-.055,b));
    tool(i,q,i===6?1:-1,on,true);
    if(t>a){
     const start=C.seam(a+5,i);
     rod(add(start,[0,-.003,0]),add(q,[0,-.003,0]),.0063,metal);
     const hotEdge=C.seam(5+Math.max(a,Math.min(t,b)-.22),i);
     rod(hotEdge,q,.0047,[.89,.31,.067],.005,on*1.19);
     for(let j=0;j<22;j++){
      const st=a+(b-a)*j/22;
      if(t<st)break;
      const p=C.seam(st+5,i);
      disc(p,up,.0062,.0032,metal);
     }
     if(t<b+.49)for(let j=0;j<116;j++){
      const birth=t-((t*2.013+j/116)%1)/2.013;
      if(birth<a||birth>b)continue;
      const seed=j+Math.floor(birth*2.013)*116;
      const age=t-birth,life=.084+.36*rnd(seed-22);
      if(age>=life)continue;
      const u=1.-age/life,ang=2*pi*rnd(seed);
      const v=mul([cos(ang),.085+1.18*rnd(seed+116),sin(ang)],.225+1.28*rnd(seed+31));
      const source=C.seam(birth+5,i),p=add(source,mul(v,age));
      const c=[1.73,.354+.572*u,.076+.32*u*u];
      rod(add(p,mul(v,-Math.min(age,.017+.022*rnd(seed+7)))),p,.00034,c,.0015,.2+u*2.4);
      if(j%3===0)hot(p,.014,mul(c,u*.86));
     }
    }
   }
   const point=[3.506,C.height(C.wing,3.506,2.55)+.011,2.55];
   tool(8,point,-1,1);
  }
  return {rods,glow,arc};
 }
 constructor(g,program,vert,frag){
  this.g=g;this.p=program(vert,frag);
  this.vao=g.createVertexArray();g.bindVertexArray(this.vao);
  this.buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.buf);
  for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,48,i*16);g.vertexAttribDivisor(i,1)}
  g.bindVertexArray(null);
 }
 draw(mat,eye,frame){
  const g=this.g,p=this.p;
  p.bind();g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.buf);
  g.uniformMatrix4fv(p.u('VP'),false,mat);
  g.uniform3fv(p.u('eye'),eye);g.uniform4fv(p.u('arc'),frame.arc);
  const batch=(data,n)=>{
   if(!data.length)return;
   g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STREAM_DRAW);
   g.drawArraysInstanced(g.TRIANGLES,0,n,data.length/12);
  };
  batch(frame.rods,192);
  if(frame.glow.length){
   g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);batch(frame.glow,6);
   g.depthMask(true);g.disable(g.BLEND);
  }
  g.bindVertexArray(null);
 }
}
if(typeof module!=='undefined')module.exports=Yard;
