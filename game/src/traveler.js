// Rowan, a travelling photographer, and Pip, the post fox.
// The feet, head, fringe, coat, straps and scarf each have a local joint.
const boot='66383a',sole='33283a',skin='ffcea4',red='e8382c',honey='ffbe48',cream='fff1cd';
const chestnut='583039',leather='a95b30',metal='274453',teal='207678';
function scarfTails(g,t,run,shade){
  for(let i=0;i<2;i++){
    const steps=14;
    let a,b;
    for(let j=0;j<=steps;j++){
      const f=j/steps,k=f*(i?.79:1),sway=sin(f*6-t*4.8+i)*.1*k;
      const x=-.17-k*(.82+run*.21)+.04*sin(f*4+t*3);
      const z=.15+.32*k+run*k*.45+sway;
      const y=1.17-.23*k+sway+.085*i+.075*sin(6*k+t*3+i)*k+.09*k*run;
      const p=[x,y,z],q=[x-.02,y-(.105+.032*sin(f*7))*(i?.7:1),z-.012+.032*sin(f*8-t*4)];
      if(j)g.quad(a,p,q,b,j===steps-1?'ffb350':blend(shade,'ff7952',.21+.16*sin(f*10+t)),SOLID,[0,.5,1]);
      a=p;b=q;
    }
  }
}
function cameraBody(g){
  g.box(V0,[.35,.218,.116],metal);
  g.box([0,.087,0],[.363,.057,.132],'deb56b');
  g.box([-.068,.127,0],[.14,.052,.12],sole);
  g.box([-.068,.125,-.066],[.071,.03,.014],'84c5c8');
  g.box([.12,.124,-.017],[.064,.034,.052],boot);
  g.box([.142,-.018,-.061],[.059,.14,.027],leather);
  g.rod([0,0,-.054],[0,0,-.146],.11,.107,'c49a63',16);
  g.rod([0,0,-.143],[0,0,-.167],.086,.084,'172638',16);
  g.ball([0,0,-.168],[.063,.063,.014],'1e5365',12);
  g.ball([-.022,.02,-.184],.017,'f9f2cd',8,4,LAMP);
}
function backpack(g){
  g.push([0,.866,.215]);
  g.ball([0,0,.016],[.269,.297,.168],'78412b',12,8);
  g.box([0,-.015,.056],[.442,.446,.205],'bc6c34');
  g.box([0,-.141,.163],[.443,.155,.066],'d89444');
  g.box([0,-.206,.17],[.441,.038,.07],boot);
  g.box([0,.075,.17],[.46,.191,.054],'e7a352');
  for(const q of [-1,1]){
    g.box([q*.165,0,.205],[.047,.42,.026],'743b28');
    g.box([q*.165,-.036,.224],[.066,.065,.021],'ffd875');
    g.box([q*.165,-.035,.24],[.031,.033,.017],boot);
    g.box([q*.235,-.055,.035],[.081,.16,.15],leather);
  }
  g.push([.004,.065,.21],0,0,-.116);
  g.box(V0,[.206,.126,.018],cream);
  for(const i of [-1,1])g.line([i*.096,.054,.011],[0,-.006,.011],.0055,'b47544',5);
  g.ball([0,-.01,.018],.024,red,8,5);
  g.pop();
  // A bedroll and a little enamel travel flask.
  g.rod([-.307,.237,.077],[.307,.237,.077],.083,.083,'499991',12);
  for(const i of [-1,1]){
    g.rod([i*.185,.237,.077],[i*.226,.237,.077],.089,.089,'784526',12);
    g.rod([i*.309,.237,.077],[i*.317,.237,.077],.056,.056,'b3d2bc',12);
  }
  g.line([.267,-.172,.072],[.267,.042,.072],.062,'24677b',10);
  g.line([.267,.041,.072],[.267,.078,.072],.041,'f7bf62',10);g.pop();
}
function traveler(g,t,motion,variant=0){
  const {stride=0,speed=0,wing=0,landing=0,pose=0,look=0}=motion;
  const flying=smooth(.025,.9,wing),crouch=sin(landing*PI);
  const run=clamp(speed*.21)*(1-flying),step=sin(stride)*run,breath=sin(t*2.5)*.011;
  const coat=['ffbc42','508b96','df715e','5bab8c','5c7ab6'][variant];
  const hat=[red,'1f6b76','ebb04d','ea764c','4c6279'][variant];
  const hair=variant===1?'b7a6a2':variant===2?'703a29':variant===3?'332a3b':chestnut;
  const jacket=variant===0?'f9b440':coat;
  const band=variant===0?'ed3725':'ffda8c';
  const bob=step*step*.061+breath-.084*crouch+.024*flying*sin(t*2);
  for(const i of [-1,1]){
    const swing=-step*i;
    const trail=-.26-.22*clamp(speed/10)+i*.084*sin(t*2.42);
    g.push([i*.108,.58+bob*.8,0],0,mix(swing*.69,trail,flying)+.48*crouch,0);
    g.rod(V0,[0,-.286,0],.102,.075,'263c52',9);
    g.push([0,-.24,0],0,mix(min(swing,0)*.52,-.44-.067*sin(t*2.1+i),flying)-.916*crouch);
    g.rod([0,0,0],[0,-.211,0],.075,.06,'354559',9);
    g.line([0,-.05,0],[0,-.154,0],.076,cream,10);
    g.line([0,-.105,0],[0,-.083,0],.078,teal,10);
    g.line([0,-.157,0],[0,-.24,0],.085,leather,10);
    g.ball([0,-.25,-.039],[.096,.079,.136],boot,10,6);
    g.ball([0,-.295,-.038],[.097,.033,.14],sole,10,5);
    g.box([i*.084,-.17,0],[.025,.044,.052],honey);
    g.pop().pop();
  }
  g.push([0,bob,0],0,mix(-run*.113,-.225,flying)-.096*crouch,step*.044);
  g.rod([0,.476,0],[0,.78,0],.299,.19,'1e5669',14);
  g.rod([0,.505,0],[0,.55,0],.293,.284,'30908b',14);
  g.rod([0,.57,0],[0,1.079,0],.278,.194,jacket,16);
  g.ball([0,.997,0],[.227,.19,.206],jacket);
  g.line([0,.61,0],[0,.647,0],.273,leather,16);
  g.box([0,.814,-.24],[.023,.284,.027],'ffda80');
  for(const i of [-1,1]){
    g.line([.155*i,1.071,-.117],[.174*i,.747,-.178],.031,leather);
    const lift=mix(pose&&i===1?2.55+.11*sin(t*4):.18+.07*run,2.5,flying);
    g.push([.181*i,1.026,0],0,step*i*.61, i*lift);
    g.rod(V0,[0,-.237,0],.104,.084,coat,10);
    g.ball(V0,.106,coat);
    g.push([0,-.202,0],0,mix(.34+run*.49,.18,flying));
    g.rod(V0,[0,-.184,0],.085,.073,jacket);
    g.line([0,-.137,0],[0,-.196,0],.078,cream,9);
    g.ball([0,-.224,-.015],[.073,.089,.078],boot);
    g.ball([-.04*i,-.21,-.065],.036,leather,6,5);
    g.pop().pop();
  }
  if(!variant){
    backpack(g);
    for(const q of [-1,1])g.line([q*.175,1.069,-.115],[q*.129,.857,-.291],.0155,boot);
    g.push([0,.804,-.284],step*.2,sin(t*2)*.046);cameraBody(g);g.pop();
    scarfTails(g,t,run,band);
  }
  g.ball([0,1.122,0],[.287,.113,.256],band,16,7);
  g.ball([0,1.174,.023],[.283,.088,.254],band,14,7);
  g.push([0,1.361,0],look,.035+breath*2,-.04+.036*cos(t*1.54));
  g.ball([0,.041,.033],[.341,.316,.337],hair,16,12);
  g.ball([0,-.005,-.085],[.301,.269,.272],skin,18,12,12);
  for(let j=0;j<9;j++){
    const u=j*.461-1.844;
    g.ball([.302*sin(u),-.063,.29*cos(u)+.027],[.093,.226+.036*cos(j*11+t*2),.088],blend(hair,'b45731',.04+.08*sin(j)),9,7);
  }
  for(let j=-2;j<=2;j++)g.ball([j*.097,.174-abs(j)*.008,-.286+.021*j*j],[.084,.109,.065],hair,9,7);
  for(const i of [-1,1]){
    const blink=wrap(t+.47*variant,4.3)>.12;
    g.ball([i*.127,-.011,-.332],[.034,blink?.052:.009,.019],'302538',10,7);
    if(blink)g.ball([i*.127-.009,.009,-.351],.011,'ffffdf',6,5,LAMP);
    g.ball([i*.185,-.073,-.291],[.043,.021,.014],'fa977b',9,5);
    g.ball([i*.299,-.019,-.063],.05,skin,8,6);
    g.line([i*.098,.067,-.335],[i*.152,.075,-.311],.009,hair,5);
    g.line([0,-.094,-.344],[i*.034,-.085,-.344],.0065,boot,6);
  }
  if(variant===1)g.ball([0,-.15,-.23],[.19,.15,.115],'e3dbce');
  // Slouchy wool beret, a daisy pin and a high-contrast two-tone feather.
  g.push([-.017,.225,0],0,.035,.109);
  g.rod([0,-.08,0],[0,-.012,0],.339,.369,variant?hat:'982e31',18);
  g.ball([-.037,.051,.003],[.448,.194,.415],hat,20,11);
  g.ball([-.057,.206,.018],[.077,.09,.071],hat,10,6);
  if(variant)g.rod(V0,[0,.04,0],.49,.45,hat,20);
  g.push([.324,.049,.221],.716,0,-.18);
  g.line(V0,[.153,.316,.011],.011,cream,6);
  for(let j=1;j<7;j++){
    const p=[j*.026,j*.051,.011];
    for(const i of [-1,1])g.line(p,add(p,[.026+i*(7-j)*.012,.082,.005]),.019,i===1?'42c8be':'207688');
  }
  for(let j=0;j<6;j++)g.ball([.061*sin(j*PI/3),.061*cos(j*PI/3),.024],.039,cream,7,5);
  g.ball([0,0,.055],.04,honey,8,5);
  g.pop().pop().pop().pop();
}
function postFox(g,t,walk=0){
  const ginger='e56a29',sock='4a3031',snow='fff2d3';
  g.push([0,.018*abs(sin(t*11))*walk,0]);
  g.ball([0,.295,0],[.156,.188,.289],ginger,11,7);
  for(const i of [-1,1])for(const j of [-1,1]){
    g.push([.094*i,.28,.171*j],0,walk*i*j*sin(t*13)*.62);
    g.rod(V0,[0,-.185,0],.069,.044,ginger,7);
    g.ball([0,-.217,-.014],[.053,.065,.076],sock,8,5);g.pop();
  }
  g.push([0,.26,.24],sin(t*3)*.42,.55+.17*sin(t*2.5));
  g.rod(V0,[0,.01,.22],.055,.135,ginger,10);
  g.rod([0,.01,.22],[0,.06,.377],.135,.117,ginger,10);
  g.rod([0,.06,.377],[0,.147,.563],.118,.016,snow,10);g.pop();
  g.ball([0,.34,-.217],[.146,.161,.119],snow);
  g.ball([0,.433,-.215],[.199,.059,.191],'1d878a');
  g.ball([0,.392,-.398],.041,honey);
  g.push([0,.557,-.229],sin(t*1.17)*.27,.12,-.1+.059*sin(t*1.4));
  g.ball(V0,[.223,.189,.195],ginger,14,8);
  for(const i of [-1,1]){
    g.rod([.114*i,.084,0],[.193*i,.325,.046],.097,.012,sock,7);
    g.rod([.114*i,.078,-.018],[.182*i,.283,.017],.089,.015,ginger,8);
    g.rod([.129*i,.111,-.077],[.181*i,.26,-.018],.051,.005,'ffb586',7);
    g.ball([.114*i,-.049,-.103],[.099,.08,.077],snow);
    g.ball([.09*i,.011,-.168],.026,sole,10,6);
    g.ball([.09*i-.008,.021,-.19],.007,snow,6,4);
  }
  g.ball([0,-.055,-.178],[.089,.071,.072],snow);
  g.ball([0,-.035,-.246],[.035,.022,.021],sole);g.pop().pop();
}
function glider(g,t,open,vy){
  const spread=smooth(.09,.96,open),k=mix(.085,1,spread);
  g.push([0,1.12+1.09*spread,.21*(1-spread)],0,.075+.057*clamp(vy/8,-1,1)+.022*sin(t*1.94),0,1.16*k);
  const nose=[0,.13,-1.49],tail=[0,.035,.75];
  for(const i of [-1,1]){
    const tip=[3.12*i,-.25+.07*sin(t*2),1.05],inside=[.53*i,.035,.46];
    // Sew adjacent panels edge to edge. Single triangles at the tips
    // prevent the cream chevrons from fighting a second coplanar skin.
    const strips=[0,.075,.21,.36,.69,.754,.844,1],colors=[red,'ffaf34',cream,'ed3829',cream,teal,red];
    const panel=(u,v)=>{
      const p=vMix(vMix(nose,inside,v),tip,u);
      p[1]+=(1-u)*(.19*sin(PI*v)*smooth(0,.4,u)+.11*sin(PI*u));
      return p;
    };
    for(let j=0;j<strips.length-1;j++){
      const u=strips[j],w=strips[j+1];
      for(let k=0;k<3;k++){
        const v=k/3,h=(k+1)/3;
        g.quad(panel(u,v),panel(w,v),panel(u,h),null,colors[j],SOLID,Y);
        if(w<1)g.quad(panel(u,h),panel(w,v),panel(w,h),null,colors[j],SOLID,Y);
      }
      g.line(panel(u,1),panel(w,1),.017,boot);
      if(j===3){
        const a=.515,b=.586;
        const badge=(u,v)=>add(panel(u,v),[0,.056,0]);
        g.quad(badge(a,.13),badge(b,.52),badge(a,.88),badge(.438,.52),honey,LAMP,Y);
      }
    }
    g.quad(nose,inside,tail,null,'fff0c0',SOLID,Y);
    g.line(nose,tip,.037,boot);g.line(inside,nose,.022,leather);g.line(inside,tail,.018,boot);
    g.line([i*.36,-.778,-.28],[i*1.64,-.018,0],.025,metal);
    g.line([i*.36,-.778,-.28],[0,.06,-.54],.026,metal);
    let last=tip;
    for(let j=1;j<=12;j++){
      const end=add(tip,[.116*sin(.68*j-t*7),-.042*j+.083*sin(j*.42-t*5),j*.141]);
      g.quad(last,end,add(end,[0,.062,0]),add(last,[0,.062,0]),j<10?red:honey,PAINT);
      last=end;
    }
  }
  g.line([-.538,-.778,-.28],[.538,-.778,-.28],.038,leather);g.pop();
}
function drawTraveler(w,s,g){
  const p=s.p;
  g.label=12;
  const floating=smooth(0,1,p.wing),seat=add(p.pos,[0,floating*.062*sin(s.time*2.18),0]);
  g.push(seat,s.selfie&&s.mode==='camera'?s.aim+PI:p.bearing,floating*.057*clamp(p.vy/8,-1,1),p.bank||0);
  traveler(g,s.time,{...p,pose:s.selfie&&s.mode==='camera'});
  if(p.wing>.08)glider(g,s.time,p.wing,p.vy);
  g.pop();g.label=0;
}
function drawCompanion(s,g){
  if(!s.fox||s.p.air||s.p.riding)return;
  g.push(s.fox.pos,s.p.whale&&s.selfie?s.aim+PI:s.fox.bearing,0,0,1.04);
  postFox(g,s.time,s.fox.run);g.pop();
}
