in vec3 N,P;
uniform float unitID;
uniform vec4 phase,focus;
uniform int beam;
out vec4 frag;
float sat(float x){return clamp(x,0.,1.);}
void main(){
 vec3 led=vec3(.19,.87,1.);
 if(beam==1){
  float rays=.5+.5*sin(P.z*76./max(.01,P.x));
  frag=vec4(led*focus.x*(.018+.061*rays+.155*P.x+.59*step(.5,P.y)),0.);return;
 }
 vec3 n=normalize(N),p=normalize(P);
 vec3 L=normalize(vec3(-.54,.79,-.31));
 float h=dot(n,L),key=smoothstep(-.2,.6,h);
 float spec=max(0.,dot(n,normalize(vec3(-.47,.73,.49))));
 float stripe=exp(-abs(n.y-.58)*33.);
 float t=phase.w,black=unitID;
 vec3 shell=mix(vec3(.975,.947,.897),vec3(.051,.062,.091),black);
 vec3 col=shell*mix(vec3(.41,.51,.64),vec3(1.08,1.05,1.),key);
 col+=vec3(.43,.54,.62)*pow(spec,37.)*.53+vec3(.74,.86,.99)*pow(spec,214.)*.36;
 col+=vec3(.30,.53,.67)*stripe*(.11+.29*black);
 col+=vec3(.088,.149,.224)*smoothstep(.37,.92,-n.y);
 float rim=smoothstep(.64,.90,abs(n.x));
 col+=vec3(.19,.24,.315)*rim+vec3(1.,.65,.33)*pow(max(0.,h),12.)*.61;
 float seam=1.-smoothstep(.006,.016,abs(p.z+.305));
 col*=1.-seam*.7;
 float band=abs(p.z+.36);
 col=mix(col,vec3(.083,.136,.19),1.-smoothstep(.027,.034,band));
 if(band<.015&&abs(p.y)<.106)col=led;
 // Eyes follow the curved shell. Two blink independently and squint on completion.
 if(p.z>.56){
  float blink=.09+.91*smoothstep(.019,.09,abs(t-1.84-unitID*.27))*smoothstep(.018,.081,abs(t-5.16-unitID*.49));
  vec2 q=vec2(abs(p.x)-.304,p.y-.028);
  q.y+=.14*focus.x;
  float d=length(vec2(q.x,max(abs(q.y)-.167*blink,0.)/blink))-.098;
  float smile=length(vec2(max(0.,abs(q.x)-.124),q.y-.117+4.25*q.x*q.x))-.047;
  d=mix(d,smile,phase.z);
  float aa=max(.007,fwidth(d)*.62);
  col=mix(col,mix(vec3(.014,.019,.029),vec3(1.,.995,.972),black),1.-smoothstep(-aa,aa,d));
  col+=vec3(.51,.84,1.)*black*.20*exp(-max(0.,d)*10.);
 }
 frag=vec4(col,1.);
}
