
uniform float power,day;
in vec3 world,N,obj,LS;
in vec2 tex;
flat in int surface;
out vec4 frag;
uniform vec3 eye,light;
uniform sampler2D paint,mirrorClouds;
uniform float spinMap;
uniform highp sampler2DShadow shadowMap;
uniform vec2 joints;
uniform float time;
uniform vec4 arc;
uniform vec3 helpers[10];
uniform vec4 drone0,drone1,sweep0,sweep1;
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
// Contact shadow plus the reflected probe on the clear canopy and titanium.
vec3 probeLight(vec3 c,vec3 r,vec4 probe,float reflectivity){
 vec3 delta=probe.xyz-world;
 float d=length(delta),u=dot(delta,light);
 float shadow=length(delta-light*max(u,0.));
 float beamShadow=(1.-smoothstep(.034,.058+.028*d,shadow))*smoothstep(0.,.084,u);
 float ao=exp(-9.*max(d-.10,0.));
 c*=1.-.37*ao-.43*beamShadow;
 float e=length(delta-r*max(0.,dot(delta,r)));
 float ambient=(1.-smoothstep(.037,.085,e))*reflectivity;
 c=mix(c,vec3(.071,.183,.261),ambient);
 c+=vec3(.018,.281,.412)*probe.w*exp(-d*3.8);
 return c;
}
vec3 inspectSurface(vec3 c,vec4 pod,vec4 s,bool engine){
 float strength=pod.w,done=s.z,t=s.w;
 vec2 center=engine?vec2(2.8495,1.312):vec2(-4.9755,.267);
 vec2 e=engine?vec2(.6245,.308):vec2(.5945,.37);
 vec2 p=world.xz-center,q=p/e;
 float live=strength+done;
 if(live<.0001||world.y<.095||abs(q.x)>1.35||abs(q.y)>1.41)return c;
 float dist=world.x-s.x;
 float front=1.-smoothstep(-.008,.006,dist);
 float bound=(1.-smoothstep(.94,1.,max(abs(q.x),abs(q.y))))*smoothstep(.144,.35,world.y);
 float sweep=exp(-abs(dist)*33.);
 float edge=seam(dist,.0042)+.61*seam(dist+.021,.0016);
 vec3 read=mix(vec3(.027,.811,1.),vec3(.055,.644,1.),float(engine));
 vec3 pigment=mix(read,vec3(.108,1.,.67),done);
 vec2 cells=p*vec2(18.,18.);
 float lines=grid(cells,.011)+.43*grid(cells*.25,.009);
 float dots=1.-smoothstep(.027,.067,length(fract(cells+.5)-.5));
 float parity=hash(floor(cells));
 float mesh=.335*lines+.56*dots+.087*parity;
 float reveal=front*(.68+.32*exp(-abs(dist)*4.));
 float y=abs(q.y);
 float bars=seam(y-1.036,.007)*step(.16,fract(q.x*24.));
 bars+=seam(abs(q.x)-1.033,.004)*step(.43,fract(q.y*13.));
 vec2 xx=abs(q)-vec2(1.093,1.137);
 float corners=seam(xx.x,.006)*step(-.23,xx.y)*step(xx.y,.0)+seam(xx.y,.011)*step(-.135,xx.x)*step(xx.x,.0);
 float ring=0.;
 if(engine){
  vec2 h=p*vec2(1.,1.12);float r=length(h),ang=atan(h.y,h.x);
  float marker=step(.52,fract(ang*9.55))*step(.289,r)*step(r,.313);
  float grow=seam(r-.27,.0038)*smoothstep(-.09,.02,6.284*s.y-mod(ang+1.57,6.284));
  ring=marker*.53+grow+seam(r-.319,.0013)*.56;
  ring+=seam(r-.229,.0019)*smoothstep(.02,.5,sin(ang*4.+t*5.))*.62;
 }else{
  float band=seam(abs(q.y)-.762,.0042)*step(.64,fract(q.x*31.));
  ring=band+.56*seam(abs(q.x)-.78,.004)*step(.6,fract(q.y*12.));
 }
 float meters=(.35*bars+corners+ring)*min(1.,live);
 vec3 shaded=mix(c,c*vec3(.076,.252,.33)+vec3(.005,.041,.057),bound*sat(.059*live+.198*reveal*live));
 shaded=mix(shaded,vec3(.009,.069,.112),sat(meters*.44));
 shaded+=pigment*(meters*.52+bound*(reveal*mesh*live*.63+.335*sweep*strength));
 shaded+=vec3(.59,.952,1.)*edge*strength*bound;
 shaded+=pigment*exp(-abs(dist)*7.)*.112*strength*(1.-smoothstep(.97,1.38,y));
 if(done>.01){
  float radius=length(p*vec2(1.,1.2));
  shaded+=pigment*(.165*exp(-abs(radius-.31*done)*18.)+.07*bound)*done;
 }
 return shaded;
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
 if(m==36){
  uv=vec2(x,y);coating=1.;
  float s=abs(x+.412);
  base=bone*.94;
  if(s<.021)base=vec3(.062,.104,.13);
  if(s>.036&&s<.17&&abs(y-.319)<.024)base=mix(vec3(.25,.35,.37),bone,step(.4,fract(42.*x+28.*y)));
  lines=seam(s-.19,.003)+seam(abs(y-.425)-.171,.003);
  if(abs(y-.51)<.032&&s>.053&&s<.108)base=vec3(.031,.11,.14);
 }
 if(m==35){
  base=bone*.931;uv=vec2(x,y);
  lines=seam(abs(x-.62)-.463,.006)+seam(abs(y-.431)-.18,.005);
  if(abs(y-.298)<.01)base=vec3(.206,.451,.48);
  if(abs(x-.62)<.30&&abs(y-.453)<.058)
   base=stamp(base,decal(vec2((x-.62)/.55+.5,(.453-y)/.09+.5),vec4(.648,.463,.991,.523)),true);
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
 // Lighting is integrated in linear RGB. Unpolished alumina, clear
 // glazing and the bare alloy rings share the same sun / Earth model.
 float vis=shade(n);
 float sun=dot(n,light);
 float exposure=max(0.,sun)*vis;
 float nv=max(.002,dot(n,v));
 float rim=1.-min(1.,nv);
 vec3 refl=reflect(-v,n);
 float sky=smoothstep(-.84,.97,n.y);
 bool alloy=m==29||m==30||m==31||m==34||m==2||m==7||m==25||m==6||m==15;
 bool window=m==4||m==16;

 if(m==27||alloy)uv=vec2(x,atan(y-.115,z-1.466)*.577);
 float footprint=max(length(dFdx(uv)),length(dFdy(uv)));
 float close=1.-smoothstep(.004,.031,footprint);
 vec2 panels=uv*vec2(1.39,1.24);
 float variation=hash(floor(panels));
 float etch=hash(floor(uv*vec2(306.,16.)));
 float grit=hash(floor(uv*384.));
 float brush=(etch-.5)*close;
 float specks=(grit-.5)*(1.-smoothstep(.0012,.007,footprint));
 // Localized grime and recessed gaskets, kept at a fixed scale in object space.
 if(coating>.5&&m!=27){
  vec2 f=fract(panels);
  vec2 gap=min(f,1.-f);
  float lip=min(gap.x,gap.y);
  float wear=exp(-lip*54.);
  base*=1.-(.10+.055*variation+.08*brush)*wear;
  base+=.034*seam(lip-.007,.0015);
  if(m!=35){
   float rivet=length(vec2(fract(f.x*6.+.5)-.5,(gap.y-.023)*6.));
   base*=1.-.63*seam(rivet-.031,.014);
   base+=.114*seam(rivet-.053,.009);
  }
  base*=1.+.04*specks+.023*brush;
 }
 if(m==23){
  float k=mod(x+1.96,1.032);
  if(x>1.14&&obj.z>0.){
   float rail=abs(z-.39)-.213;
   base*=1.-.14*exp(-abs(rail)*32.)*(1.-smoothstep(.31,.36,abs(k-.516)));
  }
  float joint=min(k,1.032-k);
  base*=1.-.36*exp(-joint*41.);
  float latch=length(vec2(joint-.038,abs(z-.42)-.242));
  base*=1.-.66*seam(latch-.012,.004);
 }
 if(m==27){
  float axis=atan(y-.115,z-1.466);
  float s=fract(axis*3.819718);
  base*=.94+.075*hash(vec2(floor(axis*3.819718),floor(x*1.8)))+.068*brush;
  base*=1.-.53*seam(min(s,1.-s),.009);
  base*=1.-.39*seam(length(vec2((s-.09)*.166,abs(x-2.65)-.574))-.007,.003);
  base*=1.-.25*exp(-abs(x-2.972)*36.);
  if(x>3.6)base*=vec3(.79,.78,.74);
 }
 if(m==20||m==9){
  float dist=length(vec2((y-.115)*.94,z-1.466))-.595;
  base*=1.-.49*exp(-max(0.,dist)*6.)*smoothstep(1.,2.,x);
  base*=1.-.36*exp(-max(0.,z-.91)*3.75);
 }
 if(m==9||((m==22||m==24)&&y<-.347)){
  vec2 tile=vec2(x*.86,abs(n.y)>.57?z:y)*7.2;
  tile.x+=.5*mod(floor(tile.y),2.);
  base*=.74+.19*hash(floor(tile));
  base*=1.-.53*grid(tile,.018);
 }
 base*=1.-.61*sat(lines);
 if(alloy)base*=.94+.146*brush+.052*specks;
 float metal=alloy?.87:(m==27?.56:0.);
 float rough=alloy?.32:(m==27?.39:.66);
 rough=clamp(rough+.063*(variation-.5)+.064*brush,.23,.89);
 if(window){base=vec3(.035,.065,.103);rough=.144;}
 vec3 albedo=pow(max(vec3(.001),base),vec3(2.2));
 vec3 H=normalize(light+v);
 float nh=sat(dot(n,H)),vh=sat(dot(v,H));
 vec3 F0=mix(vec3(window?.062:.034),albedo,metal);
 vec3 F=F0+(1.-F0)*pow(1.-vh,5.);
 float a2=rough*rough*rough*rough;
 float dd=nh*nh*(a2-1.)+1.;
 float D=a2/(3.141593*dd*dd+.00001);
 float k=(1.+rough)*(1.+rough)*.125;
 float nl=sat(sun);
 float G=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
 vec3 irradiance=vec3(2.36,2.13,1.82)*exposure;
 vec3 ambient=mix(vec3(.062,.094,.139),vec3(.19,.24,.308),sky);
 if(y<-.12&&x> -2.1&&x<3.42&&z<1.24&&m!=26)ambient*=.61;
 if(m==27)ambient*=.83+.17*smoothstep(1.,1.5,z);
 vec3 energy=albedo*(1.-metal)*(ambient+irradiance*(1.-F));
 energy+=min(vec3(2.2),D*G*F*irradiance);
 if(alloy||window||m==27){
  float roll=dot(refl,vec3(.13,.986,-.103));
  float limb=exp(-abs(roll+.27)/(window?.018:.133));
  float facing=1.-smoothstep(-.36,-.15,roll);
  vec2 eUV=vec2(.765+.15*refl.x+.05*refl.z+spinMap,.411+.136*roll);
  float fog=textureLod(mirrorClouds,eUV,window?1.8:4.4).r;
  vec3 planet=mix(vec3(.054,.111,.214),vec3(.63,.699,.77),fog);
  vec3 env=mix(vec3(.021,.034,.057),planet,facing)+vec3(.116,.252,.401)*limb;
  env+=vec3(.22,.258,.289)*smoothstep(.6,1.,roll);
  vec3 grazing=F0+(max(vec3(1.-rough),F0)-F0)*pow(rim,5.);
  energy+=env*grazing*(window?1.52:.79);
  if(window){
   energy+=vec3(.003,.012,.022)+vec3(.21,.147,.079)*pow(sat(dot(refl,light)),22.)*vis;
   energy+=vec3(.147,.299,.373)*smoothstep(.0,.53,refl.y)*(.076+.924*fog)*.54;
  }
 }else{
  energy+=vec3(.023,.033,.049)*pow(rim,4.)*sky;
 }
 // Filmic shoulder. Preserve the value differences in sunlit white paint.
 vec3 linearRGB=max(energy,vec3(.00003));
 vec3 col=pow((linearRGB*(1.+.16*linearRGB))/(1.+.9*linearRGB),vec3(1./2.2));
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
 if(m==15)col+=vec3(.27,.133,.021);
 if(m==22||m==24){
  if(x< -4.57&&y>-.19){
   float hit=seam(x+5.84,.006)+seam(x+6.87,.007)+seam(x+4.92,.004);
   col*=1.-hit*.48;
   if(z>.42&&x> -5.85&&x< -5.19&&y>-.09&&y<-.024){
    col=mix(vec3(.04,.084,.106),vec3(.24,.65,.78),step(.79,fract(x*19.)));
   }
  }
 }
 if(m==4){
  vec2 u=world.xz;
  float seal=seam(u.x+5.246,.009)+seam(u.x+4.814,.009)+seam(abs(u.y)-.236,.004);
  col*=1.-.62*sat(seal);
  col+=vec3(.14,.41,.53)*grid(u*vec2(31.,26.),.004)*.144;
 }
 if(drone0.y>0.){
  float reflectivity=m==4?.63:.08;
  for(int j=0;j<10;j++){
   vec3 vj=helpers[j]-world;
   float h=dot(vj,light);
   float dist=length(vj);
   float radius=length(vj-light*max(.0,h));
   float castShade=(1.-smoothstep(.031,.06+.04*min(2.,dist),radius))*smoothstep(0.,.055,h);
   float occlusion=1.-smoothstep(.05,.305,dist);
   col*=1.-.32*castShade-.33*occlusion;
  }
  col=probeLight(col,refl,drone0,reflectivity);
  col=probeLight(col,refl,drone1,reflectivity);
  col=inspectSurface(col,drone0,sweep0,false);
  col=inspectSurface(col,drone1,sweep1,true);
 }
 col+=vec3(.006,.013,.022);
 float grain=hash(gl_FragCoord.xy);
 col+=(grain-.5)*.004;
 col=col/(1.+.033*col);
 col*=mix(vec3(.775,.835,.954),vec3(1.),day);
 if(m==28||m==32)col*=1.+1.84*power;
 if(x>3.45){
  float glow=smoothstep(3.45,5.37,x)*exp(-abs(z-1.466)*1.32);
  col+=vec3(.087,.421,.795)*power*glow*(.49+.12*sin(time*32.6));
 }
 // The repair strip follows the wing. The unfinished joint is visible before the pass.
 if(m==20&&obj.z>0.){
  vec2 u=world.xz-vec2(3.113,2.635);
  float crossline=u.y-u.x*.19;
  float edge=abs(crossline);
  if(u.x>-.053&&u.x<.802&&edge<.089){
   float zone=1.-smoothstep(.069,.074,edge);
   col*=1.-zone*.17;
   col*=1.-seam(edge-.069,.003)*.74;
   col*=1.-seam(edge-.077,.0018)*.56;
   col+=vec3(.163,.188,.201)*seam(edge-.064,.0015);
   float rivet=length(vec2(fract((u.x+.016)*10.)-.5,(edge-.046)*10.));
   col*=1.-seam(rivet-.068,.032)*.79;
   col*=1.-.41*seam(crossline,.0047);
   col*=1.-.25*exp(-edge*91.)*(.6+.4*hash(floor(world.xz*109.)));
  }
  vec2 mark=vec2((u.x-.17)/.32+.5,(crossline+.128)/.059+.5);
  col=stamp(col,decal(mark,vec4(.648,.463,.991,.523)),true);
 }
 if(arc.w>0.){
  float falloff=exp(-length(world-arc.xyz)*9.85);
  col+=vec3(.31,.58,.916)*arc.w*falloff*(.6+.4*abs(n.y));
 }
 frag=vec4(col,1.);
}
