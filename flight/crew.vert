layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
uniform mat4 VP;
uniform vec4 root,phase,focus;
uniform int beam;
out vec3 N,P;
mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 if(beam==1){
  int k=gl_VertexID;
  vec3 a=root.xyz+vec3(0.,-.09,0.),b=focus.yzw;
  float x=k==0?0.:k==1?-.18:k==2?.18:k==3||k==6||k==8?-.18:.18;
  vec3 q=k==0?a:b+vec3(x,0.,0.);
  if(k>=3)q.y+=k==3||k==4||k==6?-.004:.004;
  P=vec3(k==0?0.:1.,k>=3?1.:0.,x/.18);N=vec3(0.,0.,1.);
  gl_Position=VP*vec4(q,1.);return;
 }
 vec3 p=pos;N=normal;P=pos;
 mat2 turn=rotation(-phase.x),bank=rotation(root.w);
 p.xz=turn*p.xz;N.xz=turn*N.xz;p.xy=bank*p.xy;N.xy=bank*N.xy;
 gl_Position=VP*vec4(root.xyz+phase.y*p,1.);
}
