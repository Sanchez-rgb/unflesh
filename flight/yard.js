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
  function tool(i,target,side,lift,on,weld=false){
   if(lift<.001)return;
   const pos=C.state(t,i).slice(0,3);
   const axis=unit(sub(target,pos));
   const base=add(pos,mul(axis,.039),[.013*side,0,.004]);
   const tip=B(add(base,mul(axis,.017)),target,lift);
   const shaft=unit(sub(tip,base));
   const spread=unit(cross(shaft,z));
   const elbow=add(B(base,tip,.482),mul(spread,side*(.028+.047*lift)),[0,0,.023*lift]);
   const wrist=B(elbow,tip,.769);
   joint(base,.015);joint(elbow,.014);joint(wrist,.011);
   rod(base,elbow,.0105,metal,.009);
   rod(B(base,elbow,.147),B(base,elbow,.76),.014,white,.012);
   rod(elbow,wrist,.009,metal,.007);
   rod(B(elbow,wrist,.26),B(elbow,wrist,.56),.011,ink);
   rod(add(elbow,[0,0,.011]),add(wrist,[0,0,.009]),.0028,brass);
   rod(wrist,tip,.0071,weld?brass:metal,.0031);
   const finger=unit(cross(unit(sub(tip,wrist)),z));
   if(!weld){
    for(const sign of [-1,1]){
     const knuckle=add(B(wrist,tip,.51),mul(finger,sign*.016));
     rod(wrist,knuckle,.0042,ink);
     rod(knuckle,add(tip,mul(finger,sign*(.005+.011*(1-on)))),.0048,white,.0032);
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
  if(t>=3.85){
   const pivot=C.part(t);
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
    if(open>.06){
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
   if(open>.14)for(let j=0;j<3;j++)rod(dish(j*2*pi/3,span*.83),hub,.0028,ink);
   for(let k of [-1,1]){
    const grip=add(pivot,[k*.105,.003,0]);
    rod(pivot,grip,.008,metal);
    disc(grip,z,.015,.023,brass);
    const lock=S(t,4.59,4.84)*(1-S(t,12.59,12.81));
    tool(k<0?2:3,grip,-k,S(t,4.46,4.9)*(1-S(t,12.58,12.951)),lock);
    const lug=[2.016+.142*k,.728,.354];
    const a=k>0?12.47:12.66;
    const go=S(t,a,a+.22)*(1-S(t,a+.61,a+.82));
    tool(k>0?4:5,lug,k,S(t,a-.14,a+.21)*(1-S(t,a+.67,a+.972)),go);
    if(go>0)hot(lug,.064,mul([.27,.8,1.],go));
    if(t>a+.4)disc(lug,up,.013,.016,metal);
   }
  }
  // Each hot particle inherits a distinct impulse and coasts in local free fall.
  const rnd=i=>{const r=sin(i*17.374+1.57)*4317.915;return r-Math.floor(r)};
  if(t>12.41){
   for(const i of [6,7]){
    const a=i===6?13.87:15.56,b=i===6?15.31:17.05;
    const q=C.seam(t,i),on=S(t,a,a+.061)*(1-S(t,b-.055,b));
    const extend=S(t,a-.48,a-.02)*(1-S(t,b+.024,b+.32));
    tool(i,q,i===6?1:-1,extend,on,true);
    if(t>a){
     const start=C.seam(a,i);
     rod(add(start,[0,-.003,0]),add(q,[0,-.003,0]),.0063,metal);
     const hotEdge=C.seam(Math.max(a,Math.min(t,b)-.22),i);
     rod(hotEdge,q,.0047,[.89,.31,.067],.005,on*1.19);
     for(let j=0;j<22;j++){
      const st=a+(b-a)*j/22;
      if(t<st)break;
      const p=C.seam(st,i);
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
      const source=C.seam(birth,i),p=add(source,mul(v,age));
      const c=[1.73,.354+.572*u,.076+.32*u*u];
      rod(add(p,mul(v,-Math.min(age,.017+.022*rnd(seed+7)))),p,.00034,c,.0015,.2+u*2.4);
      if(j%3===0)hot(p,.014,mul(c,u*.86));
     }
    }
   }
   const point=[3.506,C.height(C.wing,3.506,2.55)+.011,2.55];
   tool(8,point,-1,S(t,12.76,13.6)*(1-S(t,17.09,17.61)),1);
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
