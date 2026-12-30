'use strict';
// Twin deck wells, in ship coordinates. 1 unit is 1.65 metres.
class Crew {
 static duration=11.6;
 static start=13.13;
 static smooth(t){let x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)}
 static locks(t){return [0,1].map(i=>Crew.smooth((t-.12-.27*i)/.72)*(1-Crew.smooth((t-10.38-.23*i)/.68)))}
 static build(){
  const mesh=[],n=56;
  function vertex(i,j){
   let a=i*Math.PI*2/n,b=(j*2/n-.5)*Math.PI;
   const p=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];
   return [...p,...p,0,0];
  }
  for(let j=0;j<n/2;j++)for(let i=0;i<n;i++){
   let a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
   mesh.push(...a,...b,...c,...a,...c,...d);
  }
  return new Float32Array(mesh);
 }
 static path(id){
  const out=[],dt=1/120,station=[1.19*(1.652+1.032*id),.525,.3237],p=[...station],v=[0,0,0];
  const home=station[0];
  let tilt=0;
  for(let i=0;i<=Math.ceil(Crew.duration*120);i++){
   const t=i*dt,a=t-id*.28;
   const lift=Crew.smooth((a-.92)/.87)*(1-Crew.smooth((a-9.12)/.80));
   const fly=Crew.smooth((a-2.35)/1.51)*(1-Crew.smooth((a-7.12)/1.47));
   const target=[home+((id?2.89:-4.94)-home)*fly,station[1]+lift*.67,station[2]];
   target[2]+=fly*((id?1.078:.68)+.046*Math.sin(a*3.1));
   target[1]+=fly*((id?-.108:-.217)+.048*Math.cos(3.5*a));
   target[0]+=fly*.19*Math.sin(a*2.83);
   // PD guidance with bounded acceleration. The bead keeps its size throughout.
   const acc=p.map((q,k)=>116*(target[k]-q)-20.9*v[k]);
   const g=Math.min(1,19/Math.max(.0001,Math.hypot(...acc)));
   out.push([...p,tilt,...v]);
   for(let k=0;k<3;k++){p[k]+=dt*v[k]+.5*dt*dt*g*acc[k];v[k]+=dt*g*acc[k]}
   tilt+=(-acc[0]*g*.019+lift*.073*Math.sin(a*3.3)-tilt)*(1-Math.exp(-14*dt));
  }
  return out;
 }
 static state(t,id){
  const a=t-id*.28,S=Crew.smooth,scan=S((a-4.18)/.33)*(1-S((a-6.78)/.37));
  if(!Crew.paths)Crew.paths=[Crew.path(0),Crew.path(1)];
  const [x,y,z,tilt]=Crew.paths[id][Math.min(Crew.paths[id].length-1,Math.max(0,Math.round(t*120)))];
  const s=S((a-2.32)/.76)*(1-S((a-7.35)/.75));
  const yaw=-.37+s*(id?-.21:-.17)+.19*Math.sin(a*2.54);
  const target=id?[x+Math.sin(a*4)*.21,.606,1.27]:[x+.24*Math.sin(a*4),.41,.55];
  return [x,y,z,tilt,yaw,.103,scan,...target,S((a-6.26)/.29)*(1-S((a-7.19)/.23)),a];
 }
 static shot(k,ratio=2.35){
  const S=Crew.smooth,a=Crew.state(k,0),b=Crew.state(k,1);
  const move=(start,end,from,to)=>{
   const x=S((k-start)/(end-start));
   return from.map((p,i)=>p+(to[i]-p)*x);
  };
  const head=(s,cam)=>[...cam,s[0],s[1]-.057,s[2]-.039];
  let q;
  if(k<2.46){
   q=move(0,1.57,[-48,57,-9,6.6,2.65,.71,.32],[-26,27,-6,2.41,2.54,.922,.325]);
   q[5]+=.12*S((k-1.51)/.55);
  }else if(k<4.24){
   q=head(a,move(2.46,4.24,[-43,14,-13,3.52],[-22,17,3,2.07]));
   q[4]-=.26*Math.sin((k-2.46)*1.75);q[5]-=.071;
  }else if(k<5.81){
   q=head(a,move(4.24,5.81,[-35,8,-5,1.44],[-23,3,0,.99]));
  }else if(k<7.42){
   q=head(b,move(5.81,7.42,[-43,8,4,1.33],[-19,14,2,1.13]));
  }else if(k<9.25){
   q=move(7.42,9.25,[-21,29,-14,10.5,-.23,.79,.44],[-40,34,-8,3.24,2.55,1.01,.39]);
  }else{
   q=move(9.25,11.6,[-27,35,-6,2.25,2.58,.907,.37],[24,61,6,4.26,2.59,.695,.33]);
  }
  if(k<2.46||k>=7.42)q[3]*=Math.max(1,1.45/ratio);
  else q[3]*=Math.max(1,.72/ratio);
  return q;
 }
 constructor(gl,program,vert,frag){
  this.gl=gl;this.pr=program(vert,frag);
  const data=Crew.build();this.count=data.length/8;
  this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  [3,3,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,[0,12,24][i])});
  gl.bindVertexArray(null);
 }
 draw(mat,t){
  const g=this.gl,p=this.pr;
  p.bind();g.bindVertexArray(this.vao);g.uniformMatrix4fv(p.u('VP'),false,mat);
  for(let i=0;i<2;i++){
   const s=Crew.state(t,i);if(s[5]<.005)continue;
   g.uniform4fv(p.u('root'),s.slice(0,4));g.uniform4fv(p.u('phase'),[s[4],s[5],s[10],s[11]]);
   g.uniform4fv(p.u('focus'),s.slice(6,10));g.uniform1f(p.u('unitID'),i);
   g.uniform1i(p.u('beam'),0);g.drawArrays(g.TRIANGLES,0,this.count);
   if(s[6]>.005){
    g.uniform1i(p.u('beam'),1);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);
    g.drawArrays(g.TRIANGLES,0,9);g.depthMask(true);g.disable(g.BLEND);
   }
  }
  g.bindVertexArray(null);
 }
}
if(typeof module!=='undefined')module.exports=Crew;
