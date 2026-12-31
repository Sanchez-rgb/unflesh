'use strict';
// SI units. Orbital station and orbiter share the same initial state.
// Local station axes are prograde/normal. 1 model unit = 1.65 m.
class Departure {
 static solve(){
  if(Departure.cache)return Departure.cache;
  const mu=398600.4418e9, R=6796000, angle=.263, dt=1/240, scale=1.65;
  const body=()=>({x:R*Math.cos(angle),y:R*Math.sin(angle),u:-Math.sin(angle)*Math.sqrt(mu/R),v:Math.cos(angle)*Math.sqrt(mu/R)});
  const station=body(),craft=body();
  const frames=[];
  let mass=21400,throttle=0,progress=0,slip=0,temp=292,lag=0,lagV=0,gas=0;
  function advance(b,thrust){
   function kick(){
    const r=Math.hypot(b.x,b.y),g=-mu/(r*r*r),h=dt/2;
    b.u+=h*(b.x*g-b.y/r*thrust);b.v+=h*(b.y*g+b.x/r*thrust);
   }
   kick();b.x+=dt*b.u;b.y+=dt*b.v;kick();
  }
  for(let k=0;k<=240*40;k++){
   const t=k*dt;
   const firing=(t>=2.38&&t<7.82)||(t>=37.73&&t<39.84);
   const spool=t>=1.03&&t<2.38;
   throttle+=((firing?1:0)-throttle)*(1-Math.exp(-dt/(firing?.39:.19)));
   const held=t<2.38, onrail=progress<210;
   const main=345000*throttle;
   const rail=onrail&&!held?159000*Math.min(1,(t-2.38)*2.8):0;
   const brakeForce=onrail&&!held?1800:0;
   const density=onrail?.024*Math.exp(-Math.max(0,t-1.25)/1.6):0;
   const drag=.5*density*4.85*slip*Math.abs(slip);
   const acc=held?0:(main+rail-brakeForce-drag)/mass;
   // Waste heat in a small sacrificial shoe. After release only radiative cooling.
   temp+=dt*(.16*brakeForce*Math.abs(slip)-.00000000092*(temp**4-292**4))/74;
   lagV+=dt*(acc/scale-27*lag-7.4*lagV);lag+=dt*lagV;
   const power=Math.max(throttle,spool?.212*(1-Math.exp(-(t-1.03)*14)):0);
   gas+=dt*(.42+power*1.85);
   if(k%2===0)frames.push([progress/scale,slip,acc,power,lag,lagV,temp,gas,craft.x/1000,craft.y/1000,craft.u/1000,craft.v/1000,mass]);
   advance(station,0);advance(craft,acc);
   mass-=dt*main/4140;
   const x=station.x/R,y=station.y/R;
   progress=(craft.y-station.y)*x-(craft.x-station.x)*y;
   slip=(craft.v-station.v)*x-(craft.u-station.u)*y;
  }
  return Departure.cache=frames;
 }
 static at(t){return Departure.solve()[Math.max(0,Math.min(Math.round(t*120),4800))]}
}
if(typeof module!=='undefined')module.exports=Departure;
