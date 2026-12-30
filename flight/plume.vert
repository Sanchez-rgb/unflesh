uniform vec3 eye;
uniform mat4 VP;
uniform float time,thrust;
out vec2 ray;
out float energy;
out float seed;
flat out int part;
float rnd(float n){return fract(sin(n*14.921)*4389.453);}
void main(){
 int id=gl_VertexID;
 int k=id%6;
 int group=id/6;
 float u=k==1||k==2||k==4?1.:0.;
 float w=k==0||k==1||k==3?-1.:1.;
 float side=group%2==0?-1.:1.;
 vec3 base=vec3(6.366,.09545,1.255*side);
 vec3 V=normalize(eye-base);
 vec3 across=normalize(cross(vec3(1.,0.,0.),V)+vec3(0.,0.,.00001));
 vec3 other=cross(across,V);
 float angle=smoothstep(.009,.39,1.-V.x*V.x);
 seed=side;
 part=group<2?0:group<4?1:2;
 vec3 p=base;
 if(part==0){
  float len=4.8+15.4*thrust;
  ray=vec2(u*len,w*2.12);
  p+=vec3(ray.x,0.,0.)+across*ray.y;
  energy=angle;
 }else if(part==1){
  ray=vec2(u*2.-1.,w);
  p+=(across*w+other*ray.x)*(1.45+.85*thrust)+vec3(.142,0.,0.);
  energy=1.33-.38*angle;
 }else{
  float n=float(group);
  float life=fract(rnd(n*5.7)+time*(.41+.45*rnd(n)));
  float spread=(.122+.259*rnd(n*1.32))*(1.+life*1.9);
  float a=6.2831853*rnd(n+16.5)+life*.44;
  p+=vec3(life*(7.+thrust*9.),cos(a)*spread,sin(a)*spread);
  p+=vec3(u*(.14+rnd(n+74.)*.87)*(.41+thrust),0.,0.)+across*w*(.004+.013*rnd(n+18.7));
  ray=vec2(u,w);
  energy=(1.-life)*(1.-life)*angle*rnd(n*2.11);
 }
 gl_Position=VP*vec4(p,1.);
}
