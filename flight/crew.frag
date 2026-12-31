in vec3 N,P,W;
flat in int kind;
uniform float unitID;
uniform vec4 servo,root;
uniform vec4 arc;
uniform vec4 phase,focus;
uniform vec3 eye;
out vec4 frag;
float sat(float x){return clamp(x,0.,1.);}
float ink(float d,float w){
 float dx=max(.0007,fwidth(d));
 return (1.-smoothstep(w-.52*dx,w+.56*dx,abs(d)))*min(1.,2.*w/dx);
}
void main(){
 float t=phase.w,black=mod(unitID,2.);
 vec3 ice=mix(vec3(.042,.735,1.),vec3(.115,.47,1.),black);
 vec3 led=mix(ice,vec3(.149,1.,.626),phase.z);
 if(kind==1){
  float u=P.y/max(.001,P.x);
  float rib=ink(fract(u*8.+.5)-.5,.023);
  float edge=exp(-abs(abs(u)-.995)*110.);
  float end=exp(-abs(P.x-1.)*126.);
  float flash=pow(max(0.,cos(u*33.+t*11.)),12.);
  float fan=.022+.076*rib+.32*edge+.071*flash+.015*sin(24.*u+t*8.);
  float a=.47+.47*P.x+.61*pow(1.-P.x,3.);
  frag=vec4((ice*(fan*a+end*.8)+vec3(.15,.57,.77)*end)*focus.x,0.);return;
 }
 if(kind==2){
  float r=length(P.xy);
  float d=exp(-r*6.4)*1.86+exp(-abs(P.y)*66.-abs(P.x)*3.)*.61;
  frag=vec4((led*d+vec3(.92,.97,1.)*exp(-r*r*195.))*(focus.x+.74*phase.z),0.);return;
 }
 vec3 n=normalize(N),p=normalize(P),v=normalize(eye-W);
 if(dot(n,v)<-.025){frag=vec4(.022,.03,.038,1.);return;}
 vec3 L=normalize(vec3(-.72,.52,-.97));
 vec3 R=reflect(-v,n);
 float h=dot(n,L),f=pow(1.-sat(dot(v,n)),3.);
 float spec=pow(sat(dot(n,normalize(L+v))),56.);
 float coat=pow(sat(dot(n,normalize(vec3(.43,.88,.54)))),17.);
 float sky=smoothstep(-.6,.45,n.y),lamp=smoothstep(-.27,.72,h);
 // Diffuse enamel and anodised titanium. The access seam and rings are
 // in local coordinates, so they rotate with the attitude of each probe.
 vec3 porcelain=mix(vec3(.287,.328,.385),vec3(.702,.736,.756),sky);
 porcelain+=vec3(.191,.163,.102)*lamp;
 vec3 carbon=mix(vec3(.034,.049,.067),vec3(.113,.145,.175),sky);
 carbon+=vec3(.039,.05,.058)*coat+vec3(.045,.058,.077)*lamp;
 vec3 col=mix(porcelain,carbon,black);
 float line=exp(-abs(R.y+.237)*22.);
 col+=vec3(.05,.082,.121)*line*(.28+.72*black);
 col+=vec3(.085,.127,.177)*pow(max(0.,-R.y),7.)*(.27+.75*black);
 col+=vec3(1.,.884,.733)*spec*(.136+.27*black);
 col+=vec3(.045,.07,.083)*f+vec3(.43,.395,.344)*f*sat(.41+h);
 float pitch=servo.x*.69, bank=.33*root.w;
 vec3 mask=p;
 mask.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*mask.yz;
 mask.xy=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*mask.xy;
 float rimBand=mask.z-.556;
 col*=1.-.73*ink(rimBand,.008);
 col+=vec3(.142,.158,.167)*ink(rimBand+.022,.006);
 float slot=abs(p.x)-.548;
 if(p.z<.546){
  col*=1.-.62*ink(slot,.008);
  col*=1.-.66*ink(p.y-.535,.009);
  float socket=length(vec2(abs(p.x)-.651,p.y-.426));
  col*=1.-.83*ink(socket-.038,.013);
  col+=.162*ink(socket-.058,.009);
  if(abs(p.y+.28)<.074&&abs(p.z-.19)<.181){
   col*=1.-.66*ink(fract(p.z*16.)-.5,.23);
  }
 }
 float az=atan(p.y,p.x);
 float belt=abs(p.z+.296);
 col=mix(col,vec3(.033,.051,.088)+.23*sky,ink(belt,.061));
 col+=vec3(.41,.507,.582)*ink(belt-.084,.005)*sky;
 col*=1.-.66*ink(belt-.104,.009);
 if(belt<.056){
  col*=.37+.63*smoothstep(.07,.11,fract(az*14.006));
  col+=led*ink(belt,.013)*step(.18,fract(az*1.91))*.83;
 }
 float r=length(p.yz-vec2(.018,.069));
 if(r<.243){
  col*=1.-.73*ink(r-.226,.01);
  col=mix(col,vec3(.07,.118,.158),1.-smoothstep(.15,.16,r));
  col+=led*ink(r-.125,.012)*.65;
  col+=vec3(.37,.43,.48)*ink(r-.177,.014);
 }
 float port=length(p.xz);
 if(p.y<-.86&&unitID>=2.&&unitID<=8.){
  if(port<.389)discard;
  col*=1.-.66*ink(port-.436,.014);
  col+=vec3(.2,.234,.267)*ink(port-.472,.01);
 }else if(p.y<-.86){
  col*=1.-.67*ink(port-.44,.011);
  col=mix(col,vec3(.022,.044,.079),1.-smoothstep(.32,.37,port));
  col+=led*(ink(port-.255,.026)+exp(-port*port*20.)*(.68+focus.x*1.55));
 }
 if(mask.z>.52){
  float blink=.055+.945*smoothstep(.008,.082,abs(t-1.49-unitID*.137))*smoothstep(.0,.08,abs(t-6.48-unitID*.67))*smoothstep(.0,.08,abs(t-12.09-unitID*.76));
  vec2 q=vec2(abs(mask.x-servo.y)-.286,mask.y-.018+.21*servo.x+servo.z);
  float d=length(vec2(q.x,max(abs(q.y)-.145*blink,0.)/blink))-.092;
  float smile=length(vec2(max(0.,abs(q.x)-.123),q.y-.122+4.22*q.x*q.x))-.047;
  d=mix(d,smile,phase.z);
  float aa=max(.003,fwidth(d)*.62);
  vec3 litEyes=mix(vec3(.93,.985,1.),vec3(.48,1.,.843),phase.z*.77);
  col+=vec3(.078,.113,.15)*ink(d-.01,.009);
  col=mix(col,mix(vec3(.004,.013,.022),litEyes,black),1.-smoothstep(-aa,aa,d));
  col+=vec3(.51,.84,1.)*black*.32*exp(-max(0.,d)*12.);
  col+=vec3(.107,.18,.23)*ink(d+.013,.007)*sat(q.y*7.)*(1.-black);
 }
 col+=led*pow(sat(-n.y),3.)*(.05+.23*focus.x);
 if(arc.w>0.){
  vec3 flash=arc.xyz-W;
  col+=vec3(.19,.52,.86)*arc.w*exp(-length(flash)*3.3)*sat(dot(n,normalize(flash)));
 }
 frag=vec4(col,1.);
}
