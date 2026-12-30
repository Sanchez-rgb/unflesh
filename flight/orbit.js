'use strict';
// Two-body orbit in km and seconds. Kick / drift / kick (velocity Verlet).
// The orbital plane is fixed for prograde thrust. Render in the inclined 3D frame.
class Orbit {
 constructor(){
  this.mu=398600.4418; this.radius=6371; this.spin=0;
  const start=.263, r=this.radius+425, v=Math.sqrt(this.mu/r);
  this.p=[r*Math.cos(start),r*Math.sin(start)];
  this.v=[-v*Math.sin(start),v*Math.cos(start)];
  this.elapsed=0; this.clock=0; this.level=0; this.pulse=0;
  this.gas=0;this.deltaV=0; this.mass=21400;this.dry=17200; this.speed=24;
  this.lag=0;this.lagV=0;this.acceleration=0;this.intro=true;this.manual=false;
  this.main=345000;this.exhaust=4140;
 }
 gravity(dt){
  const k=-this.mu*dt/Math.hypot(...this.p)**3;
  this.v[0]+=k*this.p[0]; this.v[1]+=k*this.p[1];
 }
 move(step,acceleration){
  const dt=step/Math.max(1,Math.ceil(step/.75));
  for(let todo=step;todo>1e-9;todo-=dt){
   this.gravity(dt*.5);
   const dv=acceleration*dt, f=dv/Math.hypot(...this.v);
   this.deltaV+=dv;
   for(let j=0;j<2;j++){
    this.p[j]+=dt*this.v[j]*(1+.5*f);
    this.v[j]*=1+f;
   }
   this.gravity(dt*.5);
  }
  this.elapsed+=step;
  this.spin=(this.elapsed*2*Math.PI/86164.0905)%(2*Math.PI);
 }
 get burning(){return this.pulse>0||this.level>.001}
 get rate(){return this.burning||this.manual?1:this.speed}
 get apoapsis(){
  const [x,y]=this.p,[u,v]=this.v,r=Math.hypot(x,y);
  const h=x*v-y*u,e=Math.hypot(v*h/this.mu-x/r,-u*h/this.mu-y/r);
  return h*h/this.mu/(1-e)-this.radius;
 }
 ignite(){
  if(this.mass>this.dry)this.pulse=4.5;
  this.intro=false;
 }
 tick(dt,enabled=true,inspect=false){
  if(!enabled||this.mass<=this.dry)this.pulse=0;
  if(this.intro&&this.clock+dt>=.68){
   this.intro=false;if(enabled&&!inspect)this.ignite();
  }
  this.clock+=dt;
  // Keep burns and docking operations in real time regardless of coast time warp.
  // The same nominal engine, throttle and mass-flow law drives the rail sequence.
  for(let left=dt;left>1e-9;){
   let h=Math.min(left,1/240);
   if(this.pulse>0)h=Math.min(h,this.pulse);
   left-=h;
   const on=this.pulse>0;
   this.pulse=Math.max(0,this.pulse-h);
   const target=+on,tau=on?.39:.19;
   const delta=(target-this.level)*(1-Math.exp(-h/tau));
   const integral=Math.max(0,target*h-tau*delta);
   const used=Math.min(this.mass-this.dry,this.main*integral/this.exhaust);
   const dv=this.exhaust*Math.log(this.mass/(this.mass-used));
   this.mass-=used;
   this.level+=delta;
   if(this.mass<=this.dry||(!on&&this.level<.001))this.level=0;
   this.gas+=.42*h+1.85*integral;
   const warp=this.level>0||on||used>0||this.manual?1:this.speed;
   this.acceleration=dv/h;
   this.move(h*warp,dv/(1000*h*warp));
   this.lagV+=h*(this.acceleration/1.65-27*this.lag-7.4*this.lagV);
   this.lag+=h*this.lagV;
  }
 }
 state(){
  const r=Math.hypot(...this.p);
  return [this.p[0]/r,this.p[1]/r,r-this.radius,this.spin];
 }
 pose(source,amount=1){
  const v=source.slice(),t=this.clock;
  const push=this.lag*2.74*amount;
  const shake=amount*(.039*this.acceleration+.16*Math.abs(this.lagV));
  v[0]+=amount*2.6*Math.sin(t*.43)+push*7.5;
  v[1]+=amount*1.4*Math.sin(t*.59)-push*3.7;
  v[2]+=amount*1.04*Math.sin(t*.93)+push*3.5+.36*shake*Math.sin(t*53.);
  v[1]+=shake*(.125*Math.sin(t*72.)+.088*Math.sin(t*42.));
  v[3]*=1+push*.048;
  v[4]+=.96*push;
  v[5]+=.04*amount*Math.sin(t*1.2)+push*.12;
  return v;
 }
}
if(typeof module!=='undefined')module.exports=Orbit;
