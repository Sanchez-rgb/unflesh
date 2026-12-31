in vec2 ray;
in float energy;
in float seed;
flat in int part;
out vec4 frag;
uniform float time,thrust;

float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(h(a),h(a+vec2(1.,0.)),b.x),mix(h(a+vec2(0.,1.)),h(a+vec2(1.)),b.x),b.y);
}
void main(){
 vec3 blue=vec3(.094,.263,.512);
 vec3 cyan=vec3(.231,.562,.858);
 vec3 white=vec3(1.28,1.22,1.);
 float power=thrust;
 if(part==1){
  float r2=dot(ray,ray);
  vec3 glow=blue*.47*exp(-r2*5.6)+vec3(1.,.55,.22)*1.1*exp(-r2*24.);
  glow+=vec3(.48,.81,1.54)*exp(-r2*53.);
  frag=vec4(glow*energy*sqrt(power),0.);return;
 }
 if(part==2){
  float cut=sin(3.14159*ray.x)*(1.-abs(ray.y));
  frag=vec4((cyan*.75+blue*.4)*cut*power*energy*.91,0.);return;
 }
 float x=ray.x;
 float t=time*9.;
 float extent=4.8+power*15.4;
 float v=x/extent;
 float jitter=noise(vec2(x*.795-t*.66,seed*9.25+ray.y*4.))-.5;
 float r=ray.y-jitter*(.072+.21*v)*smoothstep(0.,2.,x);
 vec2 p=vec2(x*1.21-t+seed*7.6,r*11.+seed);
 float turb=noise(p)*.55+noise(p*vec2(2.6,1.97)+41.)*.3+noise(p*vec2(4.3,3.2))*.15;
 float width=.308+.109*(1.-exp(-x*.54))+.28*v;
 float cell=.5+.5*cos(5.3*log(1.+x*.45)*3.21-.47+turb*.58);
 float skirt=smoothstep(.0,.92,x);
 width*=1.+.17*skirt*cell+.29*skirt*(turb-.5);
 float y=abs(r)/width;
 float core=exp(-pow(y*(1.25+.148*x),3.5))*exp(-x/(.71+2.06*power));
 float jet=exp(-y*y*(1.12+.21*x))*exp(-x/(1.56+power*5.92));
 float outer=exp(-y*y*.324)*exp(-x/(1.42+6.45*power));
 float spark=exp(-abs(y-.835)*6.)*exp(-x*.55);
 float wave=.5+.5*sin(5.67*x-1.04*t+seed*.51+turb*.86);
 vec3 result=white*(.79+.25*power)*core*(.63+.34*turb+.79*cell);
 result+=cyan*jet*(.21+.63*turb+.16*wave+.48*cell)+blue*outer*(.39+.67*turb);
 result+=vec3(1.,.45,.187)*exp(-x*1.68)*exp(-y*y*1.94);
 result+=vec3(.41,.73,1.)*spark*wave;
 result+=blue*exp(-r*r*1.82-x*.273)*.26;
 float filament=exp(-abs(y-(.79+.32*turb+.12*wave))*16.)*exp(-x*.29);
 result+=cyan*.54*filament+vec3(.215,.139,.435)*outer*.41*(1.-cell);
 result*=energy*pow(max(.00001,power),.64)*(1.-smoothstep(.54,1.,v));
 frag=vec4(result,0.);
}
