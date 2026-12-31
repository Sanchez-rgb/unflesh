in vec3 N,W;
in vec2 uv;
flat in vec4 paint;
uniform vec3 eye;
uniform vec4 arc;
out vec4 frag;
void main(){
 if(paint.w< -1.5){
  float u=uv.x,v=uv.y;
  float age=-paint.w-2.;
  float eddy=sin(17.*u+4.*v-18.*age)*.088+sin(u*31.-age*13.)*.048;
  v+=eddy*smoothstep(.09,.89,u);
  float gas=(exp(-v*v*4.)+.24*exp(-v*v*1.85))*(1.-smoothstep(.03,.956,u));
  gas*=.76+.24*exp(-abs(u-.26-.22*age)*7.);
  float core=exp(-v*v*12.-u*8.4);
  float noise=.92+.08*sin(u*42.-age*19.+3.*v);
  frag=vec4((paint.rgb*gas*noise+vec3(.39,.56,.62)*core*paint.b)*(.94-.53*u),0.);return;
 }
 if(paint.w<-.5){
  float r=length(uv);
  float v=exp(-r*7.5)*1.32+exp(-abs(uv.y)*78.-abs(uv.x)*3.8)*.48+exp(-r*r*190.);
  frag=vec4(paint.rgb*v,0.);return;
 }
 vec3 n=normalize(N),v=normalize(eye-W);
 vec3 l=normalize(vec3(-.72,.52,-.97));
 float h=max(0.,dot(n,l)),f=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float spec=pow(max(0.,dot(reflect(-v,n),l)),35.);
 vec3 c=paint.rgb*(vec3(.29,.344,.388)+.23*n.y+vec3(.74,.671,.55)*h);
 c+=vec3(.32,.407,.49)*(.37*f+.24*exp(-abs(reflect(-v,n).y+.27)*12.));
 c+=vec3(1.,.933,.82)*spec*.64+paint.rgb*paint.w;
 c+=arc.w*vec3(.22,.512,.89)*exp(-length(W-arc.xyz)*13.);
 frag=vec4(c,1.);
}
