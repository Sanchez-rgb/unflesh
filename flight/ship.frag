
uniform float power,day;
in vec3 world,N,obj,LS;
in vec2 tex;
flat in int surface;
out vec4 frag;
uniform vec3 eye,light;
uniform sampler2D paint;
uniform highp sampler2DShadow shadowMap;
uniform vec2 joints;
uniform float time;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float grid(vec2 p,float t){
 vec2 d=abs(fract(p+.5)-.5),a=max(fwidth(p),vec2(.0001));
 vec2 f=(1.-smoothstep(t-a*.48,t+a*.65,d))*min(vec2(1.),t*1.6/a);
 return max(f.x,f.y);
}
float seam(float p,float width){
 float a=max(.0002,fwidth(p));return (1.-smoothstep(width-.45*a,width+.6*a,abs(p)))*min(1.,width*1.9/a);
}
vec4 decal(vec2 q,vec4 box){
 if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return vec4(0.);
 return texture(paint,mix(box.xy,box.zw,q));
}
vec3 stamp(vec3 base, vec4 d,bool inv){
 vec3 c=inv?vec3(.024,.031,.045):vec3(.95,.957,.962);
 if(d.g<d.r*.56)c=vec3(.20,.65,.94);
 return mix(base,c,d.a);
}
float shade(vec3 n){
 vec3 p=LS;
 p.z-=max(.00135,.0027*(1.-abs(dot(n,light))));
 float s=0.;
 vec2 st=1./vec2(textureSize(shadowMap,0));
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(shadowMap,p+vec3(st*vec2(float(x),float(y))*1.25,0));
 return s/9.;
}
float lead(float z){
 return z<1.05?-2.49+(z-.9)*5.6:z<1.32?-1.65+(z-1.05)*4.037:z<1.65?-.56+(z-1.32)*1.558:z<2.15?-.046+(z-1.65)*1.452:z<3.15?.68+(z-2.15)*1.34:2.02+(z-3.15)*1.156;
}
void main(){
vec3 v=normalize(eye-world),n=normalize(N+vec3(.00001));if(dot(n,v)<0.)n=-n;
 int m=surface;
 float x=obj.x,y=obj.y,z=abs(obj.z),side=sign(obj.z);
 vec2 uv=tex;
 vec3 bone=vec3(.86,.89,.90),black=vec3(.105,.145,.19),gray=vec3(.38,.44,.49),dark=vec3(.064,.087,.12),red=vec3(.19,.49,.55),base=bone;
 float lines=0.,damage=0.,coating=0.,cut=0.;
 if(m==20||m==9){
  uv=vec2(x,z);
  base=mix(vec3(.79,.85,.86),vec3(.91,.93,.92),smoothstep(0.,4.2,z));
  float wave=x-(.33*z*z+.13*z-2.52);
  float arc=seam(wave,.022);
  base=mix(base,vec3(.15,.48,.54),arc*.95*smoothstep(.9,1.22,z)*(1.-smoothstep(3.75,4.13,z)));
  if(m==20){
   // Single small signature label on one wing: a deliberate anchor, not all-over decoration.
   if(side>0.0){
    vec4 label=decal(vec2((x-3.62)/.65+.5,(z-2.96)/.32+.5),vec4(.733,.252,.9,.459));
    base=mix(base,vec3(.26,.39,.44),label.a*.80);
   }else{
    vec4 mark=decal(vec2((x-3.24)/.39+.5,(z-2.70)/.39+.5),vec4(.008,.008,.163,.244));
    base=mix(base,vec3(.28,.45,.49),mark.a*.82);
   }
   float edge=seam(wave-.092,.008);
   base=mix(base,vec3(.45,.58,.60),edge*.5*smoothstep(1.1,1.5,z)*(1.-smoothstep(3.8,4.1,z)));
   lines+=seam(z-3.78,.004)*smoothstep(3.55,3.82,x)*.23;
  }
  if(m==9)base=vec3(.43,.50,.54);
  coating=1.;
 }else if(m==21){
  base=vec3(.75,.83,.84);uv=vec2(x,y);
  coating=1.;
 }else if(m==22||m==24){
  uv=vec2(x,y*.61+z*.4);
  base=mix(vec3(.40,.49,.55),bone,smoothstep(-.48,-.03,y));
  float flow=y-(-.16+.032*(x+5.2)+.018*sin(x*1.5));
  float fade=smoothstep(-7.55,-6.5,x)*(1.-smoothstep(2.6,4.3,x));
  base=mix(base,vec3(.20,.54,.58),seam(flow,.025)*fade*smoothstep(.14,.53,z));
  if(x<-4.7){
    float accent=seam(flow-.055,.007);
    base=mix(base,vec3(.62,.71,.72),accent*.5*fade*smoothstep(.15,.53,z));
  }
  // A quiet marking close to the cabin; no dense text or decorative clutter.
  if(x>-2.8&&x<-2.3&&y>.30&&y<.54&&z>.68){
   vec4 mark=decal(vec2((x+2.55)/.23+.5,(.54-y)/.20),vec4(.008,.008,.163,.244));
   base=mix(base,vec3(.19,.35,.40),mark.a*.72);
  }
  coating=1.;
 }else if(m==23){
  base=bone;
  uv=vec2(x,z+.29-y*.49);
  lines+=seam(z-.27,.004)*.22+seam(y-.61,.004)*.15;
  if(z<.046)base=gray*.92;
  float i=mod(x+1.96,1.032);
  if(i<.014&&z>.376)base*=.96;


  if(y<.12)base*=.61;
  coating=1.;
 }else if(m==26){
  uv=vec2(x,y);
  base=bone;
  base=stamp(base,decal(vec2((x+1.087)*side/1.215+.5,(.097-y)/.207),vec4(.169,.003,.94,.167)),true);
  if(y<-.481||x< -1.993)base*=.77;
  if(y>-.434&&y<-.397&&x> -1.726&&x< -1.475)base=red;
  lines=seam(x+1.863,.006)+seam(x+.432,.007);
  coating=1.;
 }else if(m==27){
  base=vec3(.71,.78,.81);uv=vec2(x,y+z);
  lines+=seam(x-4.99,.008)*.3;
  if(y<.194)base*=.82;

  coating=1.;
 }else if(m==29||m==30||m==31||m==32||m==34){
  // Brushed titanium-like artwork, dark inlays, a warm champagne edge and a cool luminous accent.
  float phi=atan(obj.y-.115,abs(obj.z)-1.466);
  float brush=.975+.024*sin(x*370.+sin(phi*9.)*.8);
  if(m==29)base=vec3(.67,.74,.78)*brush;
  if(m==30)base=vec3(.12,.17,.21);
  if(m==31)base=vec3(.70,.54,.34)*brush;
  if(m==32)base=vec3(.22,.60,.69);
  if(m==34)base=vec3(.30,.38,.42);
  if(m==29&&x>4.90&&x<5.15){
   float segment=seam(sin(phi*12.),.032);
   base=mix(base,vec3(.24,.32,.37),segment*.43);
  }
 }else if(m==8)base=dark*.52;
 else if(m==7||m==19)base=gray*.88;
 else if(m==1){base=(x< -2.85&&y>.0)?vec3(.128,.184,.229):black*.85; if(x>-3.84&&x< -1.96&&y>.075&&z>.53)base=bone*.93;}
 else if(m==3)base=dark;
 else if(m==2||m==25)base=vec3(.542,.545,.59);
 else if(m==5)base=red;
 else if(m==6||m==14||m==15||m==18){
  base=vec3(.78,.52,.21);
  if(m==18){vec2 p=tex*21.;base*=.86+.18*hash(floor(p.xy))+.08*sin(p.x+p.y*2.);lines+=grid(tex*4.,.012)*.35;}
  if(m==15)base*=.82+.21*hash(floor(obj.yz*5.));
 }else if(m==17){base=gray*1.4;lines+=grid(tex*vec2(4.,2.),.033)+grid(tex*vec2(21.,2.),.044)*.47;}

 if(coating>.5){
  // Satin pearl coating. A controlled texture instead of repeating noise or fake scratches.
  vec2 panel=uv*vec2(1.55,1.44);
  base*=.992+.013*hash(floor(panel));
  float fine=hash(floor(uv*vec2(65.,65.)));
  base*=.997+.006*fine;
  if(m==23){
   float i=mod(x+1.96,1.032);
   float f=length(vec2((i-.08)*1.3,z-.69));
   float pin=1.-smoothstep(.009,.015,f);
   base=mix(base,vec3(.52,.62,.64),pin*.25);
  }
 }

 // Porcelain ceramic, machined edge lines and inset inspection panels.
 if(m==35){
  float c=x<2.17?1.652:2.684;
  float dist=abs(x-c);
  base=mix(bone,vec3(.097,.164,.185),smoothstep(.106,.11,dist));
  if(abs(z-.39)<.022&&dist>.069)base=vec3(.18,.82,.92);
  if(abs(z-.39)>.159)base=vec3(.41,.49,.53);
  coating=1.;
 }
 if(m==20||m==21||m==22||m==23||m==24||m==27){
  vec2 plate=uv*vec2(1.39,1.24);
  vec2 f=fract(plate);
  lines+=grid(plate,.004)*.56;
  lines+=seam(length(f-.052)-.009,.004)*.68;
  base*=.965+.052*hash(floor(plate));
  if(m==20){
   float rake=x-1.395*z+3.575;
   if(z>2.38&&rake<.141)base=vec3(.098,.144,.176);
   if(z>2.46&&rake>.19&&rake<.241)base=vec3(.193,.465,.547);
   if(z>4.29)base=mix(base,vec3(.103,.19,.224),.87);
   if(z>4.155&&z<4.201)base=vec3(.17,.51,.55);
   float flap=x-4.51+.49*clamp(z-2.45,0.,1.31)-.236*max(0.,z-3.76);
   lines+=seam(flap+.42,.016)+seam(flap+.38,.006);
   if(flap>-.32&&flap<-.26&&z>2.18)base*=.43;
   if(z>3.43&&z<3.53&&x>2.6&&x<3.36)base*=.29+.71*step(.23,fract(x*16.));
  }
  if(m==21){
   float slash=x-.884*y;
   if(slash<2.482||y>1.79)base=vec3(.084,.165,.189);
   if(y>1.693&&y<1.735)base=vec3(.28,.762,.798);
   lines+=seam(slash-2.93,.008)+seam(x-4.61,.016);
   vec4 wingID=decal(vec2((x-4.266)*side/.48+.5,(1.63-y)/.249),vec4(.733,.252,.9,.459));
   if(side*eye.z>0.)base=mix(base,vec3(.094,.196,.235),wingID.a);
  }
  if(m==23){
   float j=mod(x+1.96,1.032);
   if(j<.019)base*=.24;
   if(j>.04&&j<.142&&z>.72&&z<.753)base=vec3(.045,.12,.17);
   if(j>.088&&j<.115&&z>.755&&z<.779)base=vec3(.78,.962,1.);
  }
  if(m==27){
   float a=atan(y-.115,z-1.466);
   if(x<1.76||x>3.50)base=vec3(.139,.192,.22);
   if(x>1.77&&x<1.824)base=vec3(.168,.545,.588);
   if(x>3.046&&x<3.35)base=mix(vec3(.084,.124,.151),vec3(.295,.357,.39),step(.65,fract(a*9.549)));
   lines+=seam(x-2.069,.01)+seam(x-2.972,.007);
  }
  if((m==22||m==24)&&y<-.39)base*=.46;
 }
 float vis=shade(n);
 float sun=dot(n,light);
 float exposure=(.22+.78*vis)*smoothstep(-.08,.62,sun);
 float sky=smoothstep(-.28,.68,n.y);
 vec3 fill=mix(vec3(.23,.34,.49),vec3(.43,.56,.72),smoothstep(-.876,-.32,n.y));
 fill=mix(fill,vec3(.62,.72,.85),sky);
 vec3 col=base*mix(fill,vec3(1.13,1.04,.91),exposure);
 col+=vec3(.041,.030,.015)*exposure;
 if(sun<-.35)col=mix(col,col*vec3(.79,.77,.87),.52);
 if(y<-.12&&x> -2.1&&x<3.42&&z<1.24&&m!=26)col*=.80;
 col=mix(col,vec3(.031,.021,.061),sat(lines*.25));
 float rim=1.-sat(dot(n,v));
 vec3 refl=reflect(-v,n);
 if(m==4||m==16){
  // Glossy, coherent dark visor with a reflected blue horizon and small warm sky glint.
  float horizon=exp(-pow(abs((refl.y+.13)*5.5),2.));
  float reflectsky=smoothstep(-.48,.57,refl.y);
  col=mix(vec3(.028,.059,.088),vec3(.10,.24,.31),reflectsky);
  col+=vec3(.15,.36,.43)*horizon;
  col+=vec3(.62,.74,.81)*pow(sat(dot(refl,light)),20.)*.55;
  col+=vec3(.09,.15,.19)*pow(rim,2.8);
 }
 if(m==8&&x>1.401&&x<1.52){
  float a=atan(y-.115,z-1.466),r=length(vec2(y-.115,z-1.466));
  col+=vec3(.116,.166,.22)*(seam(r-.442,.009)+seam(r-.29,.01)+seam(r-.121,.017));
  col+=vec3(.095,.144,.186)*step(.73,fract(a*6.049+r*.9))*smoothstep(.13,.34,r);
 }
 if(m==12)col=vec3(.39,.988,1.);
 if(m==28){
  float r=length(vec2(obj.y-.115,abs(obj.z)-1.466));
  float a=atan(obj.y-.115,abs(obj.z)-1.466);
  // Multi-layer animated ornamental light: a quiet cyan perimeter, two counter-moving amber bands,
  // and a luminous white-gold heart. Artistic fiction only.
  float gearA=pow(.5+.5*cos(a*14.-time*1.9),3.);
  float gearB=pow(.5+.5*cos(a*10.+time*1.25),2.);
  float outer=exp(-pow(abs((r-.302)*60.),2.));
  float bandA=exp(-pow(abs((r-.237)*66.),2.));
  float bandB=exp(-pow(abs((r-.164)*71.),2.));
  float heartbeat=.90+.10*sin(time*2.5);
  vec3 dormant=vec3(.055,.10,.14)+vec3(.13,.08,.03)*exp(-r*5.);
  vec3 litDisc=vec3(.024,.045,.064);
  litDisc+=vec3(.035,.32,.47)*outer;
  litDisc+=vec3(.95,.31,.045)*bandA*(.27+.73*gearA);
  litDisc+=vec3(1.,.62,.15)*bandB*(.35+.65*gearB);
  litDisc+=vec3(.90,.55,.18)*exp(-r*r*75.)*heartbeat;
  litDisc+=vec3(.76,.61,.30)*exp(-r*r*265.)*.55*heartbeat;
  litDisc+=vec3(.23,.09,.024)*exp(-pow(abs((r-.205)*7.),2.));
  col=mix(dormant,litDisc,(.245+power*.67)*(1.-smoothstep(0.,.26,joints.x)))+vec3(.62,.91,1.35)*sqrt(power)*exp(-r*r*6.);
 }
 if(m==32)col=mix(vec3(.20,.48,.54),vec3(.24,.70,.83),1.-smoothstep(0.,.4,joints.x));
 if(m==29||m==31||m==34){
  float goldbounce=smoothstep(4.9,5.34,x);
  col+=vec3(.19,.083,.022)*goldbounce*(.20+.80*pow(rim,1.4));
  float phi=atan(obj.y-.115,abs(obj.z)-1.466);
  float env=pow(sat(.5+.5*reflect(-v,n).y),3.);
  col+=vec3(.34,.43,.49)*env*(m==31?.48:.90);
  col+=vec3(.46,.39,.27)*pow(sat(dot(refl,light)),20.)*.65*vis;
  col+=vec3(.17,.22,.27)*pow(rim,2.8);
 }
 if(m==15){col+=vec3(.25,.145,.026)+vec3(.48,.30,.055)*pow(sat(dot(refl,light)),12.);}
 if(m==7||m==2||m==25)col+=vec3(.554,.407,.261)*vis*smoothstep(.844,.86,dot(refl,light));

 float glint=pow(rim,4.)*smoothstep(-.48,.64,sun)*vis;
 col+=glint*vec3(.43,.31,.18);
 if(m==27||m==21||coating>.5){
  col+=vec3(.18,.24,.32)*smoothstep(.68,1.,rim)*smoothstep(.25,1.,-sun);
  col+=vec3(.31,.34,.37)*pow(sat(dot(refl,light)),18.)*vis;
 }

 if(coating>.5){
  float band=exp(-abs(refl.y+.165)*18.);
  col*=mix(vec3(.65,.711,.788),vec3(.995,.985,.976),.18+.82*exposure);
  col+=vec3(.113,.216,.274)*band*(.31+.69*rim);
  col+=vec3(.13,.22,.26)*pow(rim,3.);
  col*=1.-sat(lines)*.48;
  if(m==20)col*=1.-.41*exp(-abs(z-1.53)*2.4);
 }
 if(m==27||m==29||m==34||m==30){
  float phi=atan(y-.115,z-1.466);
  float k=fract(phi*3.82);
  float strip=exp(-abs(refl.y+.33)*7.);
  col*=vec3(.64,.72,.79)*(.83+.17*smoothstep(.0,.26,k));
  col+=vec3(.31,.456,.595)*strip;
  if(x>4.18)col+=vec3(.322,.183,.079)*pow(.5+.5*refl.y,12.);
 }
 if(m==4){
  col=vec3(.012,.042,.062)+vec3(.028,.125,.162)*smoothstep(.09,.37,refl.y);
  col+=vec3(.23,.515,.691)*exp(-abs(refl.y-.25)*7.);
  col+=vec3(.89,.626,.31)*pow(sat(dot(refl,light)),12.);
  col+=vec3(.32,.67,.772)*pow(rim,3.);
 }
 col+=vec3(.006,.013,.022);
 float grain=hash(gl_FragCoord.xy);
 col+=(grain-.5)*.004;
 col=col/(1.+.09*col);
 col*=mix(vec3(.634,.708,.886),vec3(1.),day);
 if(m==28||m==32)col*=1.+1.84*power;
 if(x>3.45){
  float glow=smoothstep(3.45,5.37,x)*exp(-abs(z-1.466)*1.32);
  col+=vec3(.087,.421,.795)*power*glow*(.49+.12*sin(time*32.6));
 }
 frag=vec4(col,1.);
}
