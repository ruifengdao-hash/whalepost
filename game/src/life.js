function nightAmount(s){return max(smooth(18.25,20,s.hour),1-smooth(4.87,6.2,s.hour))}
function deer(g,p,heading,t,k){
  const tan='c37b41';
  g.push(p,heading,0,0,k);
  g.ball([0,.85,0],[.257,.32,.583],tan,12,7);
  g.ball([0,.723,.034],[.195,.22,.423],cream);
  for(const i of [-1,1]){
    for(let j=0;j<6;j++){
      g.ball([i*.23,.932+.071*sin(j*3),.297-j*.098],.034,cream,6,4);
    }
    for(const j of [-1,1]){
      const a=.178*i,z=j*.361;
      g.rod([a,.88,z],[a,.41,z+.071],.11,.052,tan,7);
      g.rod([a,.43,z+.071],[a,.056,z],.049,.03,tan,7);
      g.ball([a,.058,z],[.045,.071,.061],boot,6,4);
    }
  }
  g.push([0,.861,-.315],.34*sin(t),.44*min(0,cos(t*1.46)));
  g.rod(V0,[0,.634,-.305],.188,.109,tan,10);
  g.push([0,.68,-.319],.24*sin(t),.124*cos(t));
  g.ball(V0,[.162,.168,.214],tan);g.ball([0,-.046,-.16],[.111,.095,.136],cream);
  g.ball([0,-.035,-.277],.044,boot,8,5);
  for(const i of [-1,1]){
    g.ball([i*.129,.029,-.107],.035,sole,8,5);
    g.rod([i*.094,.045,.018],[i*.29,.248,.105],.072,.015,tan,7);
    g.line([i*.085,.121,.065],[i*.203,.441,.126],.024,boot);
    g.rod([i*.197,.434,.115],[i*.161,.604,.05],.027,.004,boot,6);
    g.rod([i*.16,.316,.104],[i*.268,.43,-.055],.026,.004,boot,6);
  }
  g.pop().pop().pop();
}
function crane(g,p,yaw,t,k){
  const beat=t*3.29,plume='fff8df',ink='26344c';
  g.push(p,yaw,.028*sin(beat),.107*sin(t*.68),k);
  g.ball(V0,[.139,.126,.387],plume,10,6);
  g.rod([0,.021,-.207],[0,.078,-.485],.083,.046,plume,7);
  g.rod([0,.078,-.48],[0,.101,-.745],.047,.039,ink,7);
  g.ball([0,.11,-.744],[.068,.074,.098],plume,8,6);
  g.ball([0,.167,-.749],[.054,.034,.062],red,7,4);
  g.rod([0,.109,-.804],[0,.087,-1.07],.031,.001,'cf8436',6);
  g.rod([0,.025,.211],[0,.043,.538],.114,.024,ink,7);
  for(const i of [-1,1]){
    g.ball([i*.063,.124,-.769],.016,ink,5,4);
    g.rod([i*.058,-.021,.218],[i*.078,-.075,.984],.017,.009,ink,5);
    // Propagate each stroke outwards. The wrist trails the shoulder and
    // individual flight feathers fan out behind a curved leading edge.
    let x=.038,y=.063,front=[i*x,y,-.176],ridge=[i*x,y+.018,.098],back=[i*x,y-.007,.302];
    for(let j=1;j<=9;j++){
      const u=j/9,angle=.24+.61*sin(beat-1.27*u*u)-.23*u;
      x+=.149*cos(angle);y+=.149*sin(angle);
      const z=-.18-.127*sin(PI*u)+.30*u*u,depth=(.47+.132*sin(PI*u))*(1-.92*u**4);
      const a=[i*x,y,z],b=[i*x,y+.049*sin(PI*u),z+depth*.48],c=[i*x,y-.042,z+depth];
      const normal=[-i*sin(angle),cos(angle),0];
      g.quad(front,a,b,ridge,j<8?plume:'e2e4da',SOLID,normal);
      const tip=[i*x+.059*i*u,y-.047,z+depth+.047+.05*u];
      const feather=j<4?'f4efe2':j%2?ink:'3e5266';
      g.quad(ridge,b,tip,back,feather,SOLID,normal);
      g.quad(b,c,tip,null,feather,SOLID,normal);
      front=a;ridge=b;back=c;
    }
  }
  g.pop();
}
function lanternGlow(s,g,f){
  const night=nightAmount(s),t=s.time;
  if(!night)return;
  for(let i of [-1,1]){
    f.halo([62+i*4.161,17.78,-34.38],2.8,[.68,.291,.089]);
    for(let k=0;k<6;k++){
      const z=-31+2.51*k;
      f.halo([62+i*2.674,s.world.ground(62+3.614*i,z)+2.87,z+.37],1.96,[.76,.36,.081]);
    }
  }
  for(let i=0;i<(s.finale?148:54);i++){
    const front=i%3===0,stage=s.finale&&i>=54;
    const x=stage?-54+hash(i,2)*99:62+(i%2?-1:1)*(4+hash(i,20)*22);
    const z=stage?hash(i,9)*62-27:front?-40-hash(i,4)*17:-11-hash(i,3)*26;
    const h=(stage?4:10)+wrap(hash(i,5)*32+t*(.331+.51*hash(i,6)),32);
    const p=[x+sin(t*.39+i),h,z],k=(.45+hash(i,7)*.54);
    g.rod(p,add(p,[0,1.12*k,0]),.381*k,.481*k,'ff8542',7,LAMP);
    g.line(p,add(p,[0,.18*k,0]),.315*k,'fff3bb',7,LAMP);
    f.halo(p,k*2.96,[.72,.351,.099]);
  }
}
function animateIsland(w,s,g,f){
  const t=s.time,night=nightAmount(s);
  g.label=1;drawWhale(g,f,t,0,night);
  g.label=10;drawWhale(g,f,t,1,night);drawWhale(g,f,t,2,night);
  g.label=2;sails(w,g,t);
  g.label=3;clockHands(w,g,s.hour);
  g.label=4;train(g,s,f);
  g.label=18;sailing(g,t);
  for(let i=0;i<balloonFleet.length;i++){g.label=i===1?13:5;balloon(g,t,i)}
  g.label=9;drawCompanion(s,g);
  g.label=14;
  for(const [i,[x,z,k]] of [[-11,-73,1],[1,-71,.76],[90,12,1.13],[88,14,.84],[-69,-17,.88]].entries()){
    const near=hypot(s.p.pos[0]-x,s.p.pos[2]-z)<5.5;
    const a=near?atan2(s.p.pos[0]-x,z-s.p.pos[2]):2.45+i*.31;
    deer(g,w.on(x,z),a,t*.6+i,k);
  }
  g.label=15;
  for(let i=0;i<14;i++){
    const a=t*.19+i*.121;
    if(i<9)crane(g,[sin(a)*36,4+sin(a*3)+i*.31,cos(a)*15],atan2(36*cos(a),15*sin(a)),t+i*.52,1.2);
    else crane(g,[62+sin(a*1.44)*16,17.96+i*.171+sin(t*.74+i),-35+cos(a*1.44)*5.12],atan2(16*cos(a*1.44),5.12*sin(a*1.44)),t+i*.6,1.02);
  }
  g.label=0;
  for(const [x,z,yaw,v,idx] of townsfolk){
    if(hypot(x-s.p.pos[0],z-s.p.pos[2])>49)continue;
    const near=hypot(x-s.p.pos[0],z-s.p.pos[2])<4.1;
    g.push(w.on(x,z),near?atan2(s.p.pos[0]-x,z-s.p.pos[2]):yaw,0,0,v===1?1.12:.934);
    traveler(g,t+idx,{pose:near,look:sin(t*.783+idx)*.187},v);g.pop();
  }
  lanternGlow(s,g,f);
  // Petals and fireflies are anchored in repeating world cells, not on the
  // screen. Crossing a cell boundary only wraps the farthest particles.
  const [px,py,pz]=s.p.pos;
  for(let i=0;i<185;i++){
    const x=px+wrap(hash(i,12)*42+t*.93-px,42)-21,z=pz+wrap(hash(i,11)*42+t*.38-pz,42)-21;
    const k=wrap(hash(i,43)*10-t*.41,10);
    const p=[x+.5*sin(t*1.34+i),w.ground(x,z)+k,z];
    if(night>.01){
      const b=night*(.637+.35*sin(i+t*2.4));
      f.halo(p,.18+b*.137,[b,b*.81,b*.29]);
      g.ball(p,.033*b,'ffeb74',5,4,LAMP);
    }else if(i%4===0||px>38||hypot(x+9,z-57)<7){
      const r=.049+.02*sin(t+i);
      g.push(p,t+i,t*1.2+i);
      g.quad([-r,0,0],[0,0,-r*.46],[r,0,0],[0,0,r*.46],i%2?'ffbcb9':'fff6da',PAINT);g.pop();
    }
  }
  if(s.mode==='play'){
    for(let j=2;j<s.path.length&&j<32;j+=2){
      const p=add(s.path[j],[0,.185+.053*sin(t*4-j),0]);
      const r=.066+.041*max(0,sin(t*5-j*.61));
      g.ball(p,r,'fff3bc',6,4,LAMP);f.halo(p,.459,[.59,.56,.3]);
    }
  }
}
