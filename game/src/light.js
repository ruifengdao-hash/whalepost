// Painterly forward lighting. All views, including the shutter and the lake,
// use the same world and time. The sky texture only supplies distant peaks.
const atmosphere=`
precision highp float;
precision highp int;
uniform vec3 eye,camX,camY,camZ;
uniform vec2 lensScale;
uniform float time,sundown,night,phase,celebrate;
uniform vec3 sun;
uniform int film;
uniform sampler2D skyArt;
const float TAU=6.283185307;
float random(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float clouds(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(random(i),random(i+vec2(1,0)),f.x),
             mix(random(i+vec2(0,1)),random(i+1.),f.x),f.y);
}
vec3 mood(vec3 day,vec3 gold,vec3 blue){return mix(mix(day,gold,sundown),blue,night);}
vec3 mist(){return mood(vec3(.67,.877,.98),vec3(1.,.68,.52),vec3(.16,.31,.54));}
vec3 sky(vec3 d){
  float longitude=atan(d.x,-d.z);
  float altitude=asin(clamp(d.y,-1.,1.));
  vec2 st=vec2(longitude*2./TAU+.521,.775-altitude*.98);
  st.x+=sin(.013*time)*.007*(1.-smoothstep(.45,.72,st.y));
  vec3 paint=textureLod(skyArt,vec2(st.x,clamp(st.y,.001,.998)),.06).rgb;
  float height=smoothstep(.62,.804,altitude);
  paint=mix(paint,vec3(.034,.28,.68),height);
  vec3 warmth=mix(vec3(.94,.36,.34),vec3(.23,.16,.49),smoothstep(-.08,.63,altitude));
  float light=dot(paint,vec3(.21,.65,.14));
  vec3 dusk=mix(warmth,vec3(1.,.81,.5),pow(light,3.));
  dusk=mix(dusk,vec3(.34,.24,.49)*.57+paint*vec3(.68,.44,.44),smoothstep(.73,.84,st.y));
  float ang=dot(d,sun);
  dusk+=vec3(.61,.245,.09)*pow(max(0.,ang),13.);
  dusk+=vec3(1.,.9,.62)*smoothstep(.9973,.9978,ang);
  vec3 midnight=vec3(.024,.041,.146)+vec3(.021,.09,.17)*(1.-smoothstep(-.1,.5,altitude));
  midnight+=paint*vec3(.10,.166,.26)*(.25+.75*smoothstep(.44,.85,st.y));
  vec3 tint=mood(paint,dusk,midnight);
  tint+=vec3(.94,.83,.55)*pow(max(0.,ang),55.)*.23;
  if(night>.001||celebrate>.0){
    float ribbon=sin(longitude*3.1+time*.06)*.05+.255;
    float shift=sin(altitude*5.+time*.06)*.124+longitude;
    float spires=.18+.82*clouds(vec2(shift*47.,time*.14))*.8+
      .18*clouds(vec2(shift*151.,time*.24));
    float low=ribbon+.066*sin(shift*6.1+time*.2)+.075*clouds(vec2(shift*7.,time*.12));
    float rays=exp(-max(0.,altitude-low)*7.)*smoothstep(low-.055,low+.02,altitude)*spires;
    tint+=mix(vec3(.1,.88,.76),vec3(.64,.22,.85),smoothstep(.02,.23,altitude-low))*rays*night;
    vec2 stars=vec2(longitude,altitude)*146.;
    float seed=random(floor(stars));
    float s=(1.-smoothstep(.0,.061+.124*pow(seed,18.),length(fract(stars)-.5)));
    tint+=vec3(1.,.94,.77)*s*step(.875,seed)*(.8+.2*sin(time*2.+seed*91.))*smoothstep(-.06,.12,altitude)*night;
    float moon=dot(d,normalize(vec3(-.176,.676,-.88)));
    tint+=(vec3(.36,.64,1.)*pow(max(0.,moon),64.)*.64+
      vec3(1.,.97,.79)*smoothstep(.9975,.99795,moon))*night;
  }
  return mix(tint,mist(),.7*smoothstep(.94,1.17,st.y));
}
vec3 finishColor(vec3 c,vec2 screen){
  if(film==1)c=mix(vec3(.055,.08,.155),pow(max(c,vec3(0.)),vec3(.87,1.01,1.11)),.95)*vec3(1.09,1.,.88);
  if(film==2)c=mix(c,vec3(dot(c,vec3(.28,.52,.2))),.22)*vec3(.85,.97,1.03)+vec3(.04,.064,.071);
  if(film==3)c=vec3(dot(c,vec3(.27,.60,.13)))*vec3(1.04,1.,.94)*1.08-.04;
  vec2 q=screen-.5;
  c*=1.-.29*dot(q,q);
  return c+(random(screen*vec2(1720.,920.))-.5)*.012;
}
`;
const skyVS=`#version 300 es
out vec2 vScreen;
void main(){
  vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  vScreen=p;gl_Position=vec4(p*2.-1.,.99999,1.);
}`;
const skyFS='#version 300 es\n'+atmosphere+`
in vec2 vScreen;
out vec4 color;
void main(){
  vec2 p=(vScreen*2.-1.)*lensScale;
  vec3 r=normalize(camZ+camX*p.x+camY*p.y);
  color=vec4(finishColor(sky(r),vScreen),1.);
}`;
const common=`
precision highp float;
uniform vec3 keyLight,lightX,lightY;
uniform sampler2D trees,flowers;
uniform float shadowSize;
vec3 shadowCoord(vec3 w){
  w.y-=9.;
  return vec3(dot(w,lightX),dot(w,lightY),-dot(w,keyLight))/vec3(151.,151.,200.);
}
`;
const worldVS=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 pigment;
layout(location=3) in vec3 detail;
out vec3 p,n,c;
out vec2 uv;
flat out int kind;
flat out int label;
void main(){
  label=int(detail.z+.5)/16;kind=int(detail.z+.5)%16;uv=detail.xy;c=pigment;p=pos;n=normal;
  if(kind==4||kind==5||kind==9){
    vec3 r=camX;
#ifdef SHADE
    r=lightX;
#endif
    p+=normal.x*r+normal.y*(kind==9?camY:vec3(0,1,0));
    p.x+=normal.z*(.42+sin(p.z*.48+p.x*.74+time*1.82)*.58);
    n=vec3(0,1,0);
    if(kind==5){
      float k=1.-smoothstep(52.,68.,distance(eye,pos));
      p.y-=normal.y*(1.-k);
    }
  }
  if(kind==2||kind==10){
    float wind=sin(pos.x*.68+pos.z*.51+time*2.14)+.4*sin(pos.z*1.4+time*4.65);
    p.x+=detail.x*wind*.1;p.z+=detail.x*wind*.042;
  }
#ifdef SHADE
  gl_Position=vec4(shadowCoord(p),1.);
#else
  vec3 d=p-eye;
  float z=dot(d,camZ);
  gl_Position=vec4(vec2(dot(d,camX),dot(d,camY))/lensScale,1.00014*z-.16,z);
#endif
}`;
const varyings=`
in vec3 p,n,c;
in vec2 uv;
flat in int kind;
out vec4 color;
`;
const shadeFS=varyings+`
void main(){
  if(kind==4&&texture(trees,uv).a<.5)discard;
  if(kind==5&&texture(flowers,uv).a<.55)discard;
  color=vec4(1.);
}`;
const focusFS=varyings+`
flat in int label;
void main(){
  if(kind==4&&(distance(p,eye)<2.2||(uv.x>.5&&uv.x<.747&&uv.x>.721+.073*uv.y)||texture(trees,uv).a<.41))discard;
  if(kind==5&&texture(flowers,uv).a<.41)discard;
  color=vec4(float(label)/255.,0.,0.,1.);
}`;
const worldFS=varyings+`
flat in int label;
uniform highp sampler2DShadow shadowMap;
uniform sampler2D mirrorMap,relief;
uniform vec2 viewport;
uniform vec3 foot,paws;
uniform float clearance;
uniform bool reflecting;
float shade(vec3 norm){
  vec3 s=shadowCoord(p+norm*.046)*.5+.5;
  if(any(greaterThan(abs(s.xy-.5),vec2(.498))))return 1.;
  s.z-=.00035;
  vec2 u=vec2(.42,.79)/shadowSize;
  float a=texture(shadowMap,vec3(s.xy+u,s.z));
  float b=texture(shadowMap,vec3(s.xy-u,s.z));
  return (a+b)*.5;
}
vec3 lake(vec2 screen,vec3 dir,float dist){
  vec2 ref=vec2(screen.x,1.-screen.y);
  float a=clouds(p.xz*vec2(.52,2.3)+time*.39);
  float b=clouds(p.xz*vec2(1.61,9.7)-time*.67);
  float wave=a*.66+b*.34-.5;
  ref+=vec2(.13,.76)*wave*.092;
  float h=texture(relief,(p.xz+144.5)/289.).r*48.-8.;
  float shore=1.-smoothstep(-.9,.23,h+wave*.55);
  vec3 deep=mood(vec3(.073,.59,.727),vec3(.47,.29,.46),vec3(.037,.156,.3));
  vec3 shallow=mood(vec3(.34,.91,.82),vec3(.98,.61,.44),vec3(.075,.39,.5));
  vec3 water=mix(shallow,deep,smoothstep(.3,5.3,-h+wave*2.2));
  vec3 sunMoon=mix(sun,normalize(vec3(-.176,.676,-.88)),night);
  float glint=pow(max(0.,dot(reflect(dir,vec3(0.,1.,0.)),sunMoon)),36.);
  vec3 reflection=texture(mirrorMap,clamp(ref,.002,.998)).rgb;
  water=mix(water,reflection,.19+pow(1.-abs(dir.y),2.)*.48);
  float ripple=sin((h*1.7+wave)*12.+time*3.);
  float foam=(1.-smoothstep(.02,.135,abs(h+.18+wave*.47)))+.6*step(.86,ripple)*(1.-shore);
  water+=vec3(.73,.94,1.)*(foam*.58+smoothstep(.292,.435,wave)*.62)*mix(1.,.43,night);
  water+=mix(vec3(1.,.75,.41),vec3(.42,.72,.95),night)*glint*(.26+smoothstep(.02,.21,wave))*(.41+sundown*.76);
  return water;
}
void main(){
  if(reflecting&&p.y<-.028)discard;
  vec2 screen=gl_FragCoord.xy/viewport;
  vec3 view=p-eye;float dist=length(view);view/=max(.001,dist);
  if(clearance>0.&&!reflecting&&label!=12&&label!=9&&kind!=3&&kind!=7&&dot(view,camZ)*dist<clearance)discard;
  if(kind==9){
    float q=length(uv*2.-1.);
    color=vec4(c*pow(max(1.-q,0.),2.45),1.);
    return;
  }
  vec3 col=c,N=normalize(n);
  if(kind==4||kind==5){
    if(kind==4&&dist<2.2)discard;
    if(kind==4&&uv.x>.5&&uv.x<.747&&uv.x>.721+.073*uv.y)discard;
    vec4 texel=kind==4?texture(trees,uv):texture(flowers,uv);
    if(texel.a<.41)discard;
    col*=texel.rgb;
    if(kind==5)col=mix(col,vec3(.39,.536,.26),.105);
  }
  if(kind==7)col=lake(screen,view,dist);
  else if(kind==8){
    float water=clouds(vec2(p.x*3.,p.y*.25+time*3.))*.68+clouds(vec2(p.x*12.,p.y*.52+time*6.))*.32;
    col=mix(vec3(.14,.65,.82),vec3(.89,1.,1.),water+(1.-smoothstep(.5,4.,p.y))*.6);
    col*=mood(vec3(1.),vec3(1.,.74,.75),vec3(.34,.78,.97));
  }else if(kind==6){
    col*=1.+night*vec3(.44,.196,.32);
  }else{
    float ndl=dot(N,keyLight);
    float direct=.22+.78*smoothstep(-.17,.94,ndl);
    float sh=shade(N);
    if(kind==4||kind==5||kind==1||kind==2)direct=.99;
    if(kind==4)sh=sh*.42+.58;
    if(kind==2)sh=sh*.68+.32;
    if(kind==3){
      float grain=clouds(p.xz*4.5);
      float stroke=clouds(p.xz*vec2(1.5,3.2)+grain*.73);
      col*=.924+grain*.086+stroke*.093;
      if(uv.x>.25)col+=vec3(.071,.065,.038)*step(.825,grain);
    }
    float lit=direct*(.18+.82*sh);
    if(kind==12)lit=.53+.47*lit;
    vec3 fill=mood(vec3(.53,.614,.76),vec3(.58,.411,.57),vec3(.148,.213,.403));
    vec3 sunlit=mood(vec3(1.15,1.081,.972),vec3(1.37,.84,.576),vec3(.39,.57,.84));
    col*=mix(fill,sunlit,lit);
    col+=vec3(.012,.024,.058)*(1.-lit);
    if(kind==0||kind==11){
      float rim=pow(1.-abs(dot(N,view)),3.);
      col+=rim*max(0.,ndl)*vec3(.19,.146,.076);
      if(kind==11)col+=vec3(.063,.226,.294)*night;
    }
    vec3 df=p-foot;
    if(night>.001){
      // Warm light falls off around the lantern walk, the lodge and the
      // photographer's pin. Give faces a little fill in a night portrait.
      vec3 lamp=vec3(abs(p.x-62.)-2.69,p.y-15.32,(p.z+25.)*.26);
      float ember=.88/(1.+dot(lamp,lamp)*.32);
      vec3 cabin=p-(foot+vec3(0.,1.26,0.));
      if(label==12||label==9||kind==12)ember+=.295;
      if(label==1||label==9||label==12)ember+=.26/(1.+dot(cabin,cabin)*.27);
      col+=night*ember*(c*vec3(.98,.602,.319)+vec3(.043,.019,.006));
    }
    if(kind==2||kind==3){
      col*=.51+.49*smoothstep(.02,.49,length(df*vec3(1.,2.,1.)));
      col*=.48+.52*smoothstep(.05,.48,length((p-paws)*vec3(1.,2.,1.)));
    }
    if(kind==4||kind==3||kind==2||kind==5){
      float dapple=clouds(p.xz*.025+vec2(time*.012,0.));
      col*=.88+.13*smoothstep(.16,.56,dapple);
    }
  }
  float haze=1.-exp(-pow(max(0.,dist-8.)*.0065,1.62));
  if(kind==6)haze*=.48;
  if(kind==7)haze*=.53;
  if(kind==11)haze*=.55;
  col=mix(col,mist(),haze);
  if(kind==7&&dist>174.)col=mix(col,sky(view),smoothstep(174.,544.,dist));
  color=vec4(finishColor(col,screen),1.);
}`;

// A small forward shader for software-only previews. Keep the island,
// silhouettes, time of day, contact shadows and filters in the viewfinder.
// The shutter always switches back to the full lighting and reflection.
const previewFS=varyings+`
flat in int label;
uniform vec2 viewport;
uniform vec3 foot,paws;
uniform float clearance;
void main(){
  vec3 view=p-eye;
  float dist=length(view);
  if(clearance>0.&&label!=12&&label!=9&&kind!=3&&kind!=7&&dot(view,camZ)<clearance)discard;
  if(kind==9){
    float a=max(0.,1.-length(uv*2.-1.));
    color=vec4(c*a*a,1.);
    return;
  }
  vec3 col=c;
  if(kind==4||kind==5){
    if(kind==4&&(dist<2.2||(uv.x>.5&&uv.x<.747&&uv.x>.721+.073*uv.y)))discard;
    vec4 texel=kind==4?texture(trees,uv):texture(flowers,uv);
    if(texel.a<.41)discard;
    col*=texel.rgb;
  }
  if(kind==7){
    float ripple=clouds(p.xz*vec2(1.36,7.)+vec2(time*.24,time*.9));
    col=mood(vec3(.18,.72,.79),vec3(.63,.42,.52),vec3(.08,.21,.39));
    col+=.075*ripple+.24*step(.84,ripple);
  }else if(kind==6)col+=night*vec3(.44,.16,.06);
  else if(kind==8)col=mood(vec3(.68,.91,.98),vec3(1.,.71,.6),vec3(.14,.46,.71))*(.79+.26*clouds(p.xy*vec2(4.,.35)+vec2(0.,time*2.9)));
  else{
    float k=kind==0||kind==11?.22+.78*smoothstep(-.17,.94,dot(normalize(n),keyLight)):kind==3?.85:.94;
    vec3 shade=mood(vec3(.54,.64,.77),vec3(.58,.41,.57),vec3(.145,.21,.41));
    vec3 sunlit=mood(vec3(1.12,1.04,.97),vec3(1.35,.83,.57),vec3(.43,.57,.86));
    col*=mix(shade,sunlit,k);
    if(kind==3){
      col*=.55+.45*smoothstep(.03,.5,distance(p,foot));
      col*=.5+.5*smoothstep(.04,.48,distance(p,paws));
    }
    if(night>.01){
      vec3 q=vec3(abs(p.x-62.)-2.69,p.y-15.32,(p.z+25.)*.26);
      col+=night*c*vec3(.84,.47,.29)*(.88/(1.+dot(q,q)*.32)+(label==12||label==9?.3:0.));
    }
  }
  col=mix(col,mist(),smoothstep(5.,176.,dist)*.86);
  if(kind==7&&dist>174.)col=mix(col,sky(view/dist),smoothstep(174.,544.,dist));
  color=vec4(finishColor(col,gl_FragCoord.xy/viewport),1.);
}`;
