layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
uniform mat4 VP;
uniform vec3 eye,lineHits[49];
uniform vec4 root,phase;
uniform int beam;
out vec3 N,P,W;
flat out int kind;
mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 kind=0;
 if(beam==1){
  int k=gl_VertexID;
  vec3 source=root.xyz+vec3(0.,-.054,0.);
  N=vec3(0.,-1.,0.);
  if(k<144){
   int j=k/3;
   float u=float(j)/24.-1.;
   int h=j+(k%3==2?1:0);
   bool tip=k%3==0;
   W=tip?source:lineHits[h];
   P=vec3(tip?0.:1.,tip?0.:float(h)/24.-1.,u);
   kind=1;
  }else{
   int i=k-144;
   vec2 uv=vec2(i==0||i==3||i==5?-1.:1.,i==0||i==1||i==3?-1.:1.);
   vec3 Z=normalize(eye-source),X=normalize(cross(vec3(0.,1.,.0001),Z));
   W=source+.086*(uv.x*X+uv.y*cross(Z,X));
   P=vec3(uv,0.);
   kind=2;
  }
 }else{
  vec3 p=pos;N=normal;P=pos;
  mat2 turn=rotation(-phase.x),bank=rotation(root.w);
  p.xz=turn*p.xz;N.xz=turn*N.xz;
  // Damped lean of the pod. The stabilised optical port remains underneath.
  float k=smoothstep(-.99,-.43,p.y);
  p.xy=mix(p.xy,bank*p.xy,k);N.xy=mix(N.xy,bank*N.xy,k);
  W=root.xyz+phase.y*p;
 }
 gl_Position=VP*vec4(W,1.);
}
