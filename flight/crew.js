'use strict';
// Starboard cassette, in ship coordinates. 1 unit is 1.65 metres.
class Crew {
 static duration=29.6;
 static count=12;
 static start=13.13;
 static smooth(t){let x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)}
 static build(){
  const mesh=[],n=42;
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
 static home(i){return [(.202+.167*(i%6))*1.19,i>5?.444:.269,.566]}
 static release(i){return [1.04,1.56,1.41,1.69,2.29,2.57,1.18,1.92,2.04,2.36,2.53,2.81][i]}
 static locks(t){return [Crew.smooth((t-.1)/.97)*(1-Crew.smooth((t-28.55)/.85)),Crew.ramp(t,3.42,4.18)*(1-Crew.ramp(t,9.12,9.83))]}
 static ramp(t,a,b){return Crew.smooth((t-a)/(b-a))}
 static blend(a,b,u){return a.map((q,k)=>q+(b[k]-q)*u)}
 static drawer(t){return Crew.ramp(t,4.26,5.29)*(1-Crew.ramp(t,8.1,9.1))}
 static part(t){
  const S=Crew.ramp,B=Crew.blend;
  // A single continuous transform from the service drawer to the dorsal mount.
  let p=[-.49028,.28,.599+.455*S(t,4.26,5.29)];
  p=B(p,[-.49028,.462,1.407],S(t,7.45,8.57));
  p=B(p,[.29,1.093,1.837],S(t,8.37,10.71));
  p=B(p,[1.38,1.596,1.538],S(t,10.21,14.56));
  p=B(p,[2.016,1.272,.3204],S(t,14.31,16.64));
  return B(p,[2.016,.756,.3204],S(t,16.71,17.52));
 }
 static seam(t,id){
  const a=id===6?18.87:20.56,b=id===6?20.31:22.05;
  const u=Crew.ramp(t,a,b);
  const x=id===6?3.113+.389*u:3.507+.354*u;
  const z=2.635+.19*(x-3.113);
  return [x,Crew.height(Crew.wing,x,z)+.012,z];
 }
 static height(tris,x,z){
  let y=-5;
  for(const f of tris){
   const u=(x-f[0])*f[3]+(z-f[2])*f[4],v=(x-f[0])*f[5]+(z-f[2])*f[6];
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)y=Math.max(y,f[1]+f[7]*u+f[8]*v);
  }
  return y;
 }
 static target(t,i){
  const S=Crew.ramp,B=Crew.blend,h=Crew.home(i),s=t-Crew.release(i),a=i*2.39996;
  const j=i%6,k=i>=6?1:-1,sign=i%2?1:-1;
  const off=1.028+.089*(i%3)+.085*(i>5);
  const gate=[h[0],h[1]-.011,off];
  let p=B(h,gate,S(s,0,.54));
  const fan=[h[0]+(j-2.5)*.287,.474+.379*k+.079*Math.sin(a),1.813+.31*Math.cos(a)];
  p=B(p,fan,S(s,.46,1.41));
  // Curved split into teams. Every craft has its own phase, lane and braking distance.
  const out=S(t,Math.min(3.86,Crew.release(i)+1.08),i===0?6.25:i===1?7.03:6.15+.11*(i%3));
  const u=Crew.progress(t,i);
  const sin=Math.sin,cos=Math.cos;
  const drift=[.119*sin(t*1.85+a),.094*cos(t*2.5+a),.139*sin(t*1.4-a)];
  let goal=[
    [-4.64-.45*u,1.082,.406],[2.39+.7*u,1.083,1.243],
    [.42,.385,1.48],[1.07,.416,1.48],[2.435,1.17,.76],[1.56,1.28,.544],
    [2.983,.367,2.77],[3.925,.39,3.03],[3.58,.158,2.395],[-3.94,1.198,.21],
    [-2.68,.673,1.38],[4.34,.925,2.328]
  ][i];
  let trim=(i<2?.47:1.);
  if(i===2||i===3)trim=.07;
  if(i===0&&t>12.31)goal=B(goal,[-2.51,1.354,1.066],S(t,12.31,14.26));
  if(i===1&&t>14.47)goal=B(goal,[3.41,1.25,1.263],S(t,14.47,16.5));
  if(i===4||i===5){
   const dock=S(t,15.83,17.46)*(1-S(t,18.71,20.04));
   goal=B(goal,[2.016-sign*.226,.935,.39],dock);trim*=1.-.94*dock;
  }
  if(i===6||i===7){
   const b=i===6?18:19.72,job=S(t,b-1,b+.66)*(1-S(t,b+2.38,b+3.42));
   let [x,y,z]=Crew.seam(t+.16,i);
   goal=B(goal,[x+sign*.128,y+.225,z-.092],job);trim*=1.-.921*job;
  }
  if(i===8){
   const b=S(t,16.72,18.42)*(1-S(t,22.22,23.74));
   goal=B(goal,[3.52,.034,2.295],b);trim*=1-.98*b;
  }
  goal=goal.map((v,k)=>v+trim*drift[k]);
  const arc=Math.sin(Math.PI*out);
  p=B(p,goal,out);
  p[1]+=(.171+.328*(i%3)+.21*(i<2))*arc;
  p[2]+=arc*(.155+.129*(i%4));
  // The two carriers remain mechanically coupled to the same pallet.
  if(i===2||i===3){
   const hold=S(t,3.04,5.19)*(1-S(t,17.86,18.93));
   const r=Crew.part(Math.max(5.29,t+.144));
   const q=[r[0]+sign*.189,r[1]+.186,r[2]-.032];
   if(t>17.82)p=[2.016+sign*.572+drift[0],1.302+drift[1],.226+drift[2]];
   p=B(p,q,hold);
  }
  const back=23.56+(i%4)*.33+.091*j;
  const arrive=26.29+((j*3+i)%7)*.149+(i>5?.06:0);
  const turn=S(t,back,arrive);
  p=B(p,fan,turn);
  p[1]+=Math.sin(Math.PI*turn)*(.27+.127*(i%5)+(i===10?.67:0));
  p[2]+=Math.sin(Math.PI*turn)*(.37+.13*(i%4));
  p=B(p,gate,S(t,arrive-.13,arrive+.54));
  p=B(p,h,S(t,arrive+.49,arrive+1.074));
  return p;
 }
 static simulate(){
  const dt=1/120,n=Crew.count,P=Array.from({length:n},(_,i)=>Crew.home(i));
  const V=P.map(()=>[0,0,0]),out=P.map(()=>[]),tilt=P.map(()=>0);
  for(let tick=0;tick<=Math.ceil(Crew.duration*120);tick++){
   const t=tick*dt;
   const A=P.map((p,i)=>{
    const target=Crew.target(t,i);
    return target.map((q,k)=>161*(q-p[k])-24.6*V[i][k]);
   });
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const d=P[i].map((v,k)=>v-P[j][k]),l=Math.hypot(...d);
    if(l>=.219)continue;
    const closing=Math.min(0,d.reduce((v,x,k)=>v+x*(V[i][k]-V[j][k]),0)/Math.max(l,.001));
    const force=(Math.max(0,.17-l)*1060-10.5*closing)*Crew.smooth((.219-l)/.05);
    for(let k=0;k<3;k++){const impulse=force*d[k]/Math.max(.001,l);A[i][k]+=impulse;A[j][k]-=impulse}
   }
   for(let i=0;i<n;i++){
    const p=P[i],v=V[i],a=A[i],lim=Math.min(1,18.9/Math.max(.001,Math.hypot(...a)));
    out[i].push([...p,tilt[i],...v,...a.map(w=>w*lim)]);
    for(let k=0;k<3;k++){p[k]+=dt*v[k]+.5*dt*dt*lim*a[k];v[k]+=dt*lim*a[k]}
    tilt[i]+=(-a[0]*lim*.017-v[0]*.113-tilt[i])*(1-Math.exp(-12*dt));
   }
  }
  for(let i=0;i<n;i++){
   let yaw=0,pitch=0;
   for(let k=0;k<out[i].length;k++){
    const row=out[i][k],future=out[i][Math.min(k+34,out[i].length-1)];
    const [aim,elevation]=Crew.attention(k*dt+.094,i,row,future);
    const dx=aim-yaw,dy=elevation-pitch;
    yaw+=Math.max(-.052,Math.min(.052,dx*.057));
    pitch+=Math.max(-.031,Math.min(.031,dy*.085));
    row.push(yaw,pitch,Math.tanh(dx*2.6)*.154,Math.tanh(dy*3.1)*.086);
   }
  }
  Crew.paths=out;
 }
 // Servo target is selected from the active station, grip or next waypoint.
 static attention(t,i,p,next){
  const S=Crew.ramp,B=Crew.blend,u=Crew.progress(t,i);
  const sign=i%2?1:-1,work=Crew.part(t);
  const point=[
   [-5.57+1.189*u,.52,.591],[2.225+1.249*u,.61,1.554],
   [work[0]-.105,work[1],work[2]],[work[0]+.105,work[1],work[2]],
   [2.158,.729,.354],[1.874,.729,.354],
   Crew.seam(t,6),Crew.seam(t,7),[3.506,-.27,2.55],
   [-4.84,.48,.36],[-3.82,.323,.72],[3.79,.165,2.633]
  ][i];
  if(i===2||i===3){
   const check=S(t,7.49,8.51)*(1-S(t,15.87,16.66));
   const socket=[2.016,.762,.3204];
   const lead=Crew.part(t+.68);
   const aim=B(lead,socket,S(t,10.74,12.25));
   for(let j=0;j<3;j++)point[j]+=(aim[j]-point[j])*check*.48;
  }
  const focus=S(t,i===2||i===3?3.77:4.99,i===2||i===3?4.94:6.09);
  const fly=next.slice(0,3).map((x,k)=>x-p[k]);
  let d=B(fly,point.map((x,k)=>x-p[k]),focus);
  const back=S(t,23.33+.18*(i%4),24.08+.18*(i%4));
  d=B(d,fly,back);
  const active=S(t,Crew.release(i)-.32,Crew.release(i)+.47)*(1-S(t,26.32+.14*((i%6*3+i)%7),27.15+.14*((i%6*3+i)%7)));
  const yaw=Math.atan2(d[0],d[2]+.38*Math.abs(d[1])+.037);
  const pitch=Math.atan2(-d[1],Math.hypot(d[0],d[2])+.001);
  // The optical gimbal has hard stops. Aft docking is tail first.
  const steer=back>.01?Math.atan2(d[0],Math.abs(d[2])+.065):yaw;
  return [active*Math.max(-1.44,Math.min(1.44,steer)),active*Math.max(-.46,Math.min(.7,pitch))];
 }
 static arm(t,i){
  const spans={2:[5.41,6.64,17.81,18.49],3:[5.57,6.84,17.88,18.56],
   4:[16.78,17.68,18.16,18.81],5:[16.97,17.82,18.33,18.96],
   6:[17.82,18.84,20.36,21.06],7:[19.47,20.53,22.08,22.83],8:[17.61,18.49,22.17,22.87]};
  if(!spans[i])return 0;
  const [a,b,c,d]=spans[i];
  return Math.max(0,Math.min(1,(t-a)/(b-a),(d-t)/(d-c)));
 }
 // Diagonal jets in opposing banks. Solve in the local frame.
 // Opposite ports cancel before firing, so at most four valves open.
 static jets(t,i,s){
  const row=Crew.path(i)[Math.round(t*120)],a=row.slice(7,10);
  const c=Math.cos(s[4]),q=Math.sin(s[4]);
  const local=[a[0]*c-a[2]*q,a[1],a[0]*q+a[2]*c];
  const result=[],D=[.643,.584,Math.sqrt(1-.643**2-.584**2)];
  for(let j=0;j<8;j++){
   const n=D.map((v,k)=>(j&(1<<k))?v:-v);
   const demand=Math.max(0,n.reduce((v,x,k)=>v-local[k]/x*.25,0));
   result.push({dir:[c*n[0]+q*n[2],n[1],c*n[2]-q*n[0]],demand});
  }
  return result;
 }
 static path(i){if(!Crew.paths)Crew.simulate();return Crew.paths[i]}
 static progress(t,id){
  const u=Math.min(1,Math.max(0,(t-(id?12.31:9.98))/(id?1.86:2.04)));
  return u*.39+.61*Crew.smooth(u);
 }
 static state(t,id){
  const S=Crew.ramp,p=Crew.path(id),[x,y,z,tilt,vx,vy,vz,ax,ay,az,face,pitch,eyeX,eyeY]=p[Math.min(p.length-1,Math.max(0,Math.round(t*120)))];
  const start=id?12.31:9.98,end=id?14.17:12.02;
  const scan=id<2?S(t,start-.18,start)*(1-S(t,end,end+.16)):0;
  const done=id<2?end:5+[12.52,12.52,13.29,13.72,15.31,17.05,17.14,7.02,7.19,9.23][id-2];
  const confirm=S(t,done+.013,done+.139)*(1-S(t,done+.37,done+.56));
  const u=Crew.progress(t,id);
  const target=id?[2.225+u*1.249,1.312,.308]:[-5.57+u*1.189,.267,.37];
  return [x,y,z,tilt,face,.055,scan,...target,confirm,t,u,pitch-confirm*.167,eyeX,eyeY,Crew.arm(t,id)];
 }
 static shot(real,ratio=2.35){
  const t=real<3.42?real:real-5;
  const S=Crew.ramp,B=Crew.blend;
  const dolly=(a,b,p,q)=>B(p,q,S(t,a,b));
  const track=(shot,point,offset)=>shot.concat(point.map((x,i)=>x+offset[i]));
  const carrier=Crew.part(real);
  let q;
  if(real<2.43)q=dolly(0,2.43,[-34,16,8,3.34,.763,.306,.927],[-14,1,3,1.865,.615,.363,1.019]);
  else if(real<3.42)q=track(dolly(2.43,3.42,[42,9,-3,.65],[23,11,-3,.934]),Crew.state(real,3).slice(0,3),[.006,.008,-.037]);
  else if(real<5.36)q=B([17,9,3,2.12,-.411,.345,.726],[-19,21,3,1.163,-.49,.333,1.008],S(real,3.42,5.36));
  else if(real<6.81)q=B([35,-34,-3,.328,-.681,.438,1.027],[15,-5,-1,.626,-.666,.359,1.071],S(real,5.36,6.81));
  else if(real<8.24)q=track(B([3,8,1,.967],[-17,11,4,1.139],S(real,6.81,8.24)),carrier,[0,.083,0]);
  else if(real<9.86)q=track(B([55,4,4,1.28],[29,11,7,2.195],S(real,8.24,9.86)),carrier,[0,.031,0]);
  else if(t<6.49)q=dolly(4.86,6.49,[-53,19,9,2.61,-5.024,.635,.477],[-32,26,8,2.19,-5.01,.637,.43]);
  else if(t<7.22)q=dolly(6.49,7.22,[17,16,2,1.52,-4.914,.829,.431],[32,12,3,1.56,-4.935,.847,.417]);
  else if(t<9.57)q=dolly(7.22,9.57,[-28,33,7,2.26,2.723,.823,1.408],[19,18,2,1.767,2.915,.869,1.385]);
  else if(t<11.52)q=track(dolly(9.57,11.52,[-48,14,8,2.12],[9,24,3,1.65]),carrier,[0,-.033,0]);
  else if(t<13.87)q=dolly(11.52,13.87,[-25,12,6,2.045,2.016,1.126,.32],[-42,20,8,1.163,2.016,.853,.32]);
  else if(t<15.48)q=track(dolly(13.87,15.48,[21,17,5,1.194],[8,26,2,.933]),Crew.seam(real,6),[-.07,.112,-.032]);
  else if(t<17.03)q=dolly(15.48,17.03,[26,24,2,1.442,3.58,-.129,2.665],[-22,9,6,1.288,3.737,-.128,2.714]);
  else if(t<17.89)q=track(dolly(17.03,17.89,[12,-5,1,.646],[-11,-20,1,.466]),Crew.state(real,7).slice(0,3),[-.019,-.051,.015]);
  else if(t<19.38)q=dolly(17.89,19.38,[-32,17,7,1.386,2.018,.909,.323],[17,8,2,2.068,2.018,1.026,.323]);
  else if(t<21.34)q=dolly(19.38,21.34,[-27,22,12,9.83,.812,.729,1.282],[12,19,2,5.32,.776,.711,1.589]);
  else if(t<22.41)q=track(dolly(21.34,22.41,[-55,11,5,1.457],[-18,7,2,.738]),Crew.state(real,1).slice(0,3),[0,0,-.068]);
  else if(t<23.58)q=dolly(22.41,23.58,[29,10,4,3.45,.718,.431,1.238],[8,0,1,2.087,.751,.36,.889]);
  else q=dolly(23.58,24.6,[8,0,1,2.087,.751,.36,.889],[-27,19,13,6.451,1.,.448,.753]);
  const span=real>=5.36&&real<6.81?.94:t<3.87||t>19.38?1.52:t>=9.57&&t<13.87?1.24:1.074;
  q[3]*=Math.max(1,Math.pow(span/ratio,.9));
  if(ratio<1&&t>=13.87&&t<17.31){q[3]*=1+.33*(1-ratio);if(t<15.48)q[4]+=.046}
  return q;
 }
 // Build two projection patches from the same transformed triangles used by WebGL.
 // For each sample the ray is cast down the local vertical to the first surface.
 static prepare(data){
  const [nv,ni]=new Uint32Array(data,0,2),points=new Int16Array(data,8,nv*10);
  const tris=nv>65535?new Uint32Array(data,8+nv*20,ni):new Uint16Array(data,8+nv*20,ni);
  const v=i=>{
   const x=points[i*10]/4096,y=points[i*10+1]/4096,z=points[i*10+2]/4096;
   return [x*1.19+Crew.smooth((-x-4.7)/3.2)*.76,(y+Crew.smooth((-x-4.83)/3.06)*.14)*.83,z*(.83+.20*Crew.smooth((Math.abs(z)-.85)/2.75))];
  };
  const zones=[[],[],[]];
  for(let i=0;i<ni;i+=3){
   const x0=points[tris[i]*10]/4096;
   const wing=points[tris[i]*10+8]===20;
   if(!wing&&(x0< -7.6||x0>4.2||x0> -2.2&&x0<1))continue;
   const [x,y,z]=v(tris[i]),b=v(tris[i+1]),c=v(tris[i+2]),id=wing?2:+(x>0);
   if(!wing&&(Math.max(y,b[1],c[1])<.04||Math.max(z,b[2],c[2])<(id?.92:-.15)))continue;
   if(!wing&&(Math.max(x,b[0],c[0])<(id?2.14:-5.7)||Math.min(x,b[0],c[0])>(id?3.6:-4.27)))continue;
   const ax=b[0]-x,az=b[2]-z,bx=c[0]-x,bz=c[2]-z,d=ax*bz-az*bx;
   if(Math.abs(d)<1e-9)continue;
   zones[id].push([x,y,z,bz/d,-bx/d,-az/d,ax/d,b[1]-y,c[1]-y,points[tris[i]*10+8]]);
  }
  Crew.wing=zones[2];Crew.paths=null;
  return zones;
 }
 static trace(patch,s){
  const row=new Float32Array(49*3),x=s[7];let hits=0;
  for(let i=0;i<=48;i++){
   const z=s[8]+s[9]*(i/24-1);
   const y=Crew.height(patch,x,z);
   if(y>0)hits++;
   row[3*i]=x;row[3*i+1]=y+.002;row[3*i+2]=z;
  }
  return {row,hits};
 }
 constructor(gl,program,vert,frag,mesh){
  this.patches=Crew.prepare(mesh);
  this.gl=gl;this.pr=program(vert,frag);
  const data=Crew.build();this.count=data.length/8;
  this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  [3,3,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,[0,12,24][i])});
  gl.bindVertexArray(null);
 }
 illuminate(g,ship,t){
  const loc=ship.u;
  if(t>=0){
   const points=new Float32Array(30);
   for(let id=2;id<Crew.count;id++)points.set(Crew.state(t,id).slice(0,3),(id-2)*3);
   g.uniform3fv(loc('helpers[0]'),points);
  }
  for(let i=0;i<2;i++){
   const s=Crew.state(t,i);
   g.uniform4fv(loc('drone'+i),t<0?[0,-5,0,0]:[...s.slice(0,3),s[6]]);
   g.uniform4fv(loc('sweep'+i),t<0?[0,0,0,0]:[s[7],s[12],s[10],t]);
  }
 }
 draw(mat,t,eye,arc){
  const g=this.gl,p=this.pr;
  p.bind();g.bindVertexArray(this.vao);g.uniformMatrix4fv(p.u('VP'),false,mat);
  g.uniform3fv(p.u('eye'),eye);g.uniform4fv(p.u('arc'),arc);
  for(let i=0;i<Crew.count;i++){
   const s=Crew.state(t,i);
   g.uniform4fv(p.u('root'),s.slice(0,4));g.uniform4fv(p.u('phase'),[s[4],s[5],s[10],s[11]]);
   g.uniform4fv(p.u('focus'),s.slice(6,10));g.uniform1f(p.u('unitID'),i);g.uniform4fv(p.u('servo'),s.slice(13,17));
   g.uniform1i(p.u('beam'),0);g.drawArrays(g.TRIANGLES,0,this.count);
   if(i<2&&(s[6]>.001||s[10]>.001)){
    const hit=Crew.trace(this.patches[i],s);
    g.uniform3fv(p.u('lineHits[0]'),hit.row);
    g.uniform1i(p.u('beam'),1);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.depthMask(false);
    g.drawArrays(g.TRIANGLES,0,48*3+6);g.depthMask(true);g.disable(g.BLEND);
   }
  }
  g.bindVertexArray(null);
 }
}
if(typeof module!=='undefined')module.exports=Crew;
