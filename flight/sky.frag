out vec4 frag;
uniform highp sampler2D land,city,clouds;
uniform vec2 res;
uniform bool lunar;
uniform float time;
uniform vec4 orbit; // normalized radial axis, altitude in km, planet spin
uniform vec4 lens;  // bearing, roll, elevation, orbital map distance
uniform vec3 track; // osculating orbit p, ex, ey

const float PI=3.14159265359;
const float R=6371.;
const vec3 sun=vec3(-.323,.646,.691);
float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
vec2 coords(vec3 p,float spin){
 // Equatorial frame, inclination 31 degrees
 vec3 n=vec3(p.x,.857167*p.y-.515038*p.z,.515038*p.y+.857167*p.z);
 return vec2(.5+(atan(n.y,n.x)+1.18682-spin)/(2.*PI),.5-asin(clamp(n.z,-1.,1.))/PI);
}
vec4 sampleWorld(highp sampler2D source,vec2 uv){
 vec2 x=dFdx(uv),y=dFdy(uv);
 x.x-=floor(x.x+.5);y.x-=floor(y.x+.5);
 return textureGrad(source,uv,x,y);
}
float sphere(vec3 o,vec3 d,float radius){
 float b=dot(o,d);
 float disc=b*b-dot(o,o)+radius*radius;
 return disc<0.||b>0.?1.e7:-b-sqrt(max(0.,disc));
}
vec3 stars(vec3 d){
 vec2 p=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*345.;
 float rnd=hash(floor(p));
 vec2 c=fract(p)-.5;
 float dust=step(.965,rnd)*pow(rnd,46.)*exp(-dot(c,c)*27.);
 vec3 s=vec3(.006,.008,.021)+vec3(.56,.735,1.)*dust*.86;
 float halo=max(0.,dot(d,sun));
 return s+vec3(1.,.576,.35)*(.21*pow(halo,45.)+.47*pow(halo,720.)+2.*pow(halo,6200.));
}
// Art-directed apparent angular sizes for the Moon and a distant conjunction.
float rock(vec3 n){
 vec2 a=vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)))*9.;
 vec2 f=fract(a);f=f*f*(3.-2.*f);
 vec2 i=floor(a);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 body(vec3 bg, vec2 at,float r,vec3 hue,float phase){
 vec2 xy=at/r;
 float d=length(xy);
 if(d>1.15)return bg;
 vec3 n=vec3(xy,sqrt(max(.0,1.-dot(xy,xy))));
 float l=dot(n,normalize(vec3(.79,.36,phase)));
 float craters=.695+.315*rock(n)+.13*rock(n*2.14)+.093*rock(n*5.);
 vec3 c=hue*craters*(.105+.991*max(.0,l));
 c+=vec3(.07,.113,.192)*pow(1.-n.z,3.);
 float width=clamp(1.22/(r*res.y),.001,.54);
 return mix(bg,c,1.-smoothstep(1.-width,1.+width,d));
}
void main(){
 vec2 ndc=(gl_FragCoord.xy-.5*res)/res.y;
 float a=res.x/res.y;
 bool farview=lens.w>0.;
 float roll=lens.y;
 vec2 q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*ndc;
 vec3 radial=vec3(orbit.xy,0.),vel=vec3(-orbit.y,orbit.x,0.),pole=vec3(0.,0.,1.);
 vec3 craft=radial*(R+orbit.z),o=craft,ray;
 if(farview){
  vec3 right=vec3(cos(lens.x),sin(lens.x),0.);
  vec3 horizontal=vec3(-right.y,right.x,0.);
  vec3 front=horizontal*cos(lens.z)-pole*sin(lens.z);
  vec3 up=pole*cos(lens.z)+horizontal*sin(lens.z);
  o=-front*lens.w;
  ray=normalize(front+(right*q.x+up*q.y)/min(1.,a));
 }else{
  float c=cos(lens.x),s=sin(lens.x);
  vec3 along=c*pole+s*vel, right=-c*vel+s*pole;
  float dip=acos(R/(R+orbit.z))+.155+lens.z;
  vec3 forward=along*cos(dip)-radial*sin(dip);
  vec3 up=along*sin(dip)+radial*cos(dip);
  float fov=clamp(1.85/a,.77,1.12);
  ray=normalize(forward+fov*(right*q.x+up*q.y));
 }
 float t=sphere(o,ray,R),tc=sphere(o,ray,R+10.);
 vec3 color=stars(ray);
 vec3 limb=o-ray*min(dot(o,ray),0.);
 float height=length(limb)-R;
 vec3 edge=normalize(limb+vec3(.01));
 float day=smoothstep(-.15,.22,dot(edge,sun));
 vec3 air=mix(vec3(.129,.131,.47),vec3(.13,.52,1.1),day);
 float dusk=1.-smoothstep(.0,.23,abs(dot(edge,sun)));
 air+=vec3(1.,.27,.095)*dusk*.8;
 if(tc<1.e6){
  vec3 ground=normalize(o+ray*min(t,tc+300.));
  vec3 cl=normalize(o+ray*tc);
  vec2 uv=coords(ground,orbit.w);
  vec2 flow=coords(cl,orbit.w*1.035);
  float mu=dot(ground,sun);
  float facing=clamp(-dot(ground,ray),0.,1.);
  vec3 daytex=sampleWorld(land,uv).rgb;
  vec3 nighttex=sampleWorld(city,uv).rgb;
  float mist=sampleWorld(clouds,flow).r;
  float fine=texture(clouds,fract(flow*vec2(7.,5.)+vec2(.16,.05))).r;
  float tufts=texture(clouds,fract(flow*vec2(24.,26.)+vec2(.11,.12))).r;
  float closeup=farview?0.:smoothstep(.035,.44,facing);
  float vapor=texture(clouds,fract(flow*vec2(54.,61.)+vec2(.16,.24))).r;
  float detail=.52*fine+.30*tufts+.18*vapor;
  mist=mix(mist,mist*(.68+detail*.92)+.08*vapor,closeup);
  mist=smoothstep(.025,.91,mist*(.89+.34*fine));
  float shadow=sampleWorld(clouds,flow+vec2(.00042,.00085)).r;
  float ocean=smoothstep(.015,.12,daytex.b-daytex.r);
  float spec=max(0.,dot(reflect(ray,ground),sun));
  float glint=pow(spec,115.)*.51+pow(spec,965.)*.42;
  vec3 albedo=mix(daytex*vec3(.78,.84,.87),vec3(.031,.135,.28),ocean*.82);
  vec3 lit=albedo*(.31+.71*sqrt(max(0.,mu)))*(1.-.4*shadow);
  lit+=vec3(1.,.763,.55)*glint*ocean*(.62+.54*fine);
  vec3 dark=vec3(.019,.025,.069)+albedo*.09;
  float lights=max(0.,nighttex.r-.049);
  float twinkle=texture(city,fract(vec2(.735,.282)+uv*vec2(14.,16.))).r;
  float grid=hash(floor(uv*vec2(81741.,40870.)));
  float small=step(.936,grid)*step(.097,lights)*smoothstep(.07,.24,lights);
  dark+=vec3(1.62,.894,.376)*pow(lights,.78)*mix(1.61,.22+2.45*twinkle+grid*.53,closeup);
  dark+=vec3(1.4,.876,.358)*small*closeup*.72;
  float sunset=1.-smoothstep(.0,.27,abs(mu));
  float lightness=smoothstep(-.155,.198,mu);
  vec3 cloudColor=mix(vec3(.044,.09,.157),vec3(.866,.915,.995),lightness)*(.67+.33*smoothstep(.0,.79,mu));
  cloudColor+=vec3(.56,.266,.145)*sunset*.54;
  vec3 planet=mix(dark,lit,lightness);
  planet=mix(planet,cloudColor,mist*.87);
  float haze=pow(1.-facing,3.6);
  planet+=air*haze*(.11+.33*day);
  planet+=vec3(.065,.09,.16)*lightness*(1.-facing);
  color=mix(color,planet,1.-smoothstep(2.,14.,height));
 }
 float h=max(height,0.);
 color+=air*(.49*exp(-abs(height-10.)*.046)+.26*exp(-abs(height-9.)*.012))*(.29+.71*day);
 if(farview){
  float plane=-o.z/ray.z;
  vec3 x=o+ray*plane;
  float l=length(x.xy);
  float line=abs(l-track.x/(1.+dot(normalize(x.xy+vec2(.0001)),track.yz)));
  float pix=1.28*lens.w/min(res.x,res.y);
  if(plane>0.&&plane<t)color+=vec3(.31,.66,1.)*(1.-smoothstep(.18*pix,1.22*pix,line))*.73;
  vec3 rel=craft-o;
  float dist=length(cross(ray,rel))/pix;
  float pulse=1.+.09*sin(time*4.);
  if(dot(rel,ray)<t+pix)color+=vec3(1.,.62,.27)*(.97*exp(-dist*.21)+2.9*exp(-dist*dist*.135))*pulse;
  else color+=vec3(1.,.59,.18)*.82*exp(-abs(dist-4.)*1.34);
 }
 if(!farview){
  float trackAngle=atan(orbit.y,orbit.x);
  // The lunar crescent and star group share a distant direction.
  vec3 axis=normalize(vec3(-.265,.135,1.));
  float dl=dot(ray,axis);
  if(lunar&&tc>=1.e6&&dl>.93){
   vec3 rt=normalize(cross(vec3(1.,0.,0.),axis)),up=cross(axis,rt);
   vec2 m=vec2(dot(ray,rt),dot(ray,up));
   color=body(color,m,.017,vec3(.88,.913,.941),-.39);
   for(int k=1;k<=3;k++){
    float i=float(k);
    float dis=length(m-vec2(-.071*i,.032*i-.003*i*i));
    color+=vec3(.84,.88,1.)*(.85*exp(-dis*984.)+.047*exp(-dis*155.));
   }
  }
  // Lens scatter at the daybreak limb, partially obscured by the globe.
  vec3 sol=normalize(vec3(-.391,.22,.89));
  float dis=length(ray-sol);
  float disc=smoothstep(-31.,11.,height);
  float halo=exp(-dis*5.)*.28+exp(-dis*23.)*1.26+exp(-dis*80.)*2.7;
  float strike=exp(-abs(dot(ray-sol,normalize(vec3(.932,.361,0.))))*564.-dis*7.2);
  color+=vec3(1.,.724,.452)*(halo+strike*.57+(1.-smoothstep(.006,.008,dis))*2.5)*disc;
 }
 float grain=hash(gl_FragCoord.xy);
 color+=(grain-.5)*.009;
 frag=vec4(color,1.);
}
