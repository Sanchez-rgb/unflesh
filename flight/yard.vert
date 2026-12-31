layout(location=0) in vec4 foot;
layout(location=1) in vec4 head;
layout(location=2) in vec4 finish;
uniform mat4 VP;
uniform vec3 eye;
out vec3 N,W;
out vec2 uv;
flat out vec4 paint;
void main(){
 paint=finish;
 int k=gl_VertexID,j=k%6;
 bool top=j==1||j==2||j==4;
 bool plus=j==2||j==4||j==5;
 vec3 d=normalize(head.xyz-foot.xyz);
 vec3 x=normalize(cross(d,abs(d.y)<.92?vec3(0.,1.,0.):vec3(0.,0.,1.)));
 vec3 y=cross(d,x);
 float a=(float((k%96)/6)+(plus?1.:0.))*.392699082;
 vec3 n=cos(a)*x+sin(a)*y;
 uv=vec2(top?1.:0.,a);
 if(finish.w>4.){
  // A pair of real semicircular leaves, recessed behind the rim.
  vec3 X=head.xyz*head.w,Y=cross(vec3(0.,1.,0.),X);
  bool face=k<96;
  float t=face?float(k/3)+float(k%3==2):float((k-96)/6)*2.+(plus?2.:0.);
  float angle=t*.09817477-1.570796327;
  vec3 radial=X*cos(angle)+Y*sin(angle);
  N=face?vec3(0.,-1.,0.):radial;
  W=foot.xyz+radial*(face&&k%3==0?0.:foot.w)+vec3(0.,!face&&top?.003:0.,0.);
  paint.w=0.;
 }else if(finish.w< -1.5){
  vec3 side=normalize(cross(d,normalize(eye-foot.xyz))+vec3(.00001));
  float signY=plus?1.:-1.;
  uv=vec2(top?1.:0.,signY);
  W=(top?head.xyz:foot.xyz)+side*signY*(top?head.w:foot.w);
  N=d;
 }else if(finish.w<-.5){
  d=normalize(eye-foot.xyz);
  x=normalize(cross(d,vec3(.0001,1.,0.)));
  uv=vec2(top?1.:-1.,plus?1.:-1.);
  N=d;W=foot.xyz+foot.w*(x*uv.x+cross(d,x)*uv.y);
 }else if(k<96){
  W=(top?head.xyz:foot.xyz)+n*(top?head.w:foot.w);
  N=normalize(n-d*(head.w-foot.w)/length(head.xyz-foot.xyz));
 }else{
  bool hi=j>=3;
  N=hi?d:-d;
  a=(float((k-96)/6)+(j%3==2?1.:0.))*.392699082;
  W=hi?head.xyz:foot.xyz;
  if(j%3!=0)W+=(x*cos(a)+y*sin(a))*(hi?head.w:foot.w);
 }
 gl_Position=VP*vec4(W,1.);
}
