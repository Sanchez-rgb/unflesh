layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec2 uv;
layout(location=3) in vec2 kind;
uniform mat4 VP,LVP;
uniform vec2 joints,locks;
uniform int pass;
out vec3 world,N,obj;
out vec2 tex;
out vec3 LS;
flat out int surface;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
 vec3 p=pos/4096.0;obj=p;N=norm/32760.;tex=uv/2300.;surface=int(kind.x);
 int r=int(kind.y);
 if(r==5||r==6){p.x+=(r==5?-1.:1.)*.234*locks.y;r=1;}
 if(r==1||r==2){
  float side=r==1?1.:-1.;
  vec2 axis=vec2(.02,side*.915);
  mat2 turn=rot(side*joints.x*2.115);
  p.yz=turn*(p.yz-axis)+axis;N.yz=turn*N.yz;
 }else if(r==4){
  vec2 pin=vec2(.655,.776);
  mat2 openHatch=rot(-2.32*locks.x);
  p.yz=openHatch*(p.yz-pin)+pin;
  mat2 turn=rot(joints.x*2.115);
  p.yz=turn*(p.yz-vec2(.02,.915))+vec2(.02,.915);
  N.yz=turn*openHatch*N.yz;
 }else if(r==3){
  mat2 tilt=rot(-1.21*joints.y);
  p.x=(p.x+1.505)*.72-1.505;
  vec2 pivot=vec2(.876,.025);
  p.xy=tilt*(p.xy-pivot)+pivot;N.xy=tilt*N.xy;
 }
 // Graphic sculpture pass: more elongated, lowered and softly tapered.
 float breadth=mix(.83,1.03,smoothstep(.85,3.6,abs(p.z)));
 p.y+=smoothstep(4.83,7.89,-p.x)*.14;
 p=vec3(p.x*1.19+smoothstep(4.7,7.9,-p.x)*.76,p.y*.83,p.z*breadth);
 N=normalize(N/vec3(1.19,.83,breadth)+vec3(.000001));
 world=p;
 vec4 s=LVP*vec4(p,1.0);LS=s.xyz*.5+.5;
 gl_Position=pass==1?s:VP*vec4(p,1.);
}
