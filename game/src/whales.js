// The island's mail is carried by a small pod. The animal has a tapered
// backbone, ribbed throat, articulated flukes and two swinging pectorals.
function whalePath(t,which=0){
  const a=t*.035-.071-which*.175;
  const x=-60*sin(a),z=-18+24*cos(a)-which*9;
  const y=26.2+1.58*sin(t*.46+which)+13*smooth(.4,-.7,cos(a))+(which===1?-5.3:which?2.9:0);
  return {pos:[x,y,z],yaw:atan2(24*sin(a),60*cos(a)),pitch:.08*sin((t*1.27+which)*.5),
    bank:.092*sin(a*3.3+.6)+.032*cos(t*.5),size:[1,.38,.23][which]};
}
// The cabin, deck, travelers and camera share one rolling frame.
function rideWhale(s,board=false){
  const {pos,yaw,pitch,bank}=whalePath(s.time),p=s.p;
  const [x,y,z]=axes(yaw,pitch,-bank);
  const deck=(u,v)=>along(along(along(pos,x,u),y,4.61),z,v);
  if(board){
    stopWalking(s);p.air=p.riding=false;p.whale=true;p.wing=p.vy=0;
    s.yaw=yaw+.307;s.pitch=-.329;s.distance=8.37;s.called=null;
    soundFX('whale');
  }else if(p.whaleYaw!==undefined)s.yaw+=delta(p.whaleYaw,yaw);
  p.whaleYaw=yaw;p.bearing=yaw-1.4;p.pos=deck(-7.92,.39);p.bank=0;
  s.fox={pos:deck(-8.61,-.52),bearing:s.selfie?s.aim+PI:yaw-1.94,run:0};
}
const whaleShape=[
  [-14.6,.17,.32,-.29],[-14.36,1.19,1.44,-.14],[-13.68,2.31,2.41,.08],[-12.62,3.11,3.35,.22],
  [-11.02,3.74,4.05,.28],[-8.6,4.15,4.45,.28],[-5.9,4.36,4.43,.13],[-3,4.24,4.25,.02],
  [-.1,3.83,3.85,.05],[2.8,3.13,3.18,.09],[5.1,2.41,2.42,.1],[7.1,1.84,1.88,.18],
  [9.2,1.32,1.31,.51],[11.2,.89,1.02,.93],[12.9,.58,.95,1.44],[13.9,.42,1.13,1.86]
];
function drawWhale(g,sparks,t,index,night){
  const {pos,yaw,bank,pitch,size}=whalePath(t,index),adult=!index;
  const phase=t*1.27+index,k=adult?28:16;
  const body=whaleShape.map(([x,a,b,h])=>[x,a,b,h+(sin(phase-x*.115)*1.73+.41)*smooth(1,14,x)]);
  const blue=adult?'124580':'2588b5',aqua='4dcad4',pearl='fff5d2',gold='ffca61';
  g.push(pos,yaw,pitch,-bank,size);sparks.push(pos,yaw,pitch,-bank,size);
  const at=(i,v,r=1)=>{const [x,a,b,h]=body[i];return [x,h+a*sin(v)*r,b*cos(v)*r]};
  for(let i=0,base=g.count;i<body.length;i++){
    const back=body[max(0,i-1)],front=body[min(i+1,body.length-1)];
    const slope=(back[1]-front[1])/(front[0]-back[0]);
    for(let j=0;j<k;j++){
      const a=TAU*j/k,y=sin(a),z=cos(a);
      let color=blend('369ebf',blue,(y+.29)*1.7);
      color=blend(color,'1a3166',smooth(.35,1,y));
      if(y<-.18)color=blend('8ccac9',pearl,smooth(-.18,-.39,y));
      if(y>-.28&&y<.02)color=blend(aqua,blue,.46);
      const v=base+i*k+j,next=base+i*k+(j+1)%k;
      g.vertex(g.point(at(i,a)),g.dir([slope,y,z]),color,INK);
      if(i)g.face(v-k,v,next,next-k);
    }
  }
  for(const i of [0,body.length-1])g.ball([body[i][0],body[i][3],0],[.08,body[i][1],body[i][2]],'35597c',8,5,INK);
  const wing=(points,top,base,edge)=>{
    // Each section has a leading and trailing edge plus a curved ridge.
    let prev;
    for(const [x,y,z,w,tilt] of points){
      const row=[[x-w,y+tilt,z],[x-w*.37,y+.26*w,z],[x+w*.67,y-.04*w,z],[x+w,y-tilt,z]];
      if(prev){
        for(let n=0;n<3;n++)g.quad(prev[n],row[n],row[n+1],prev[n+1],[top,base,edge][n],INK,[.1,.45,.82]);
        g.line(prev[0],row[0],.044,gold,5,LAMP);
      }
      prev=row;
    }
  };
  for(const side of [-1,1]){
    const arc=(j,v,r=1.017)=>{const p=at(j,v,r);p[2]*=side;return p};
    // Smile, ventral grooves and the eye with a golden iris.
    let point=arc(0,-.17);
    for(let i=1;i<=5;i++){
      const q=arc(i,-.28-.2*sin(i*.72),1.02);
      g.line(point,q,.06,'193354',6);point=q;
    }
    if(adult)for(let j=0;j<6;j++){
      let a=arc(1,-.53-j*.183,1.02);
      for(let i=2;i<=9;i++){
        const b=arc(i,-.56-j*.189-.084*(i-2),1.014);
        g.line(a,b,.033,'83afb4',5);a=b;
      }
    }
    const eye=arc(5,-.04,1.007);
    g.ball(eye,[.49,.504,.137],gold,11,8);
    g.ball(add(eye,[0,0,side*.071]),[.39,.411,.15],'102241',12,8);
    g.ball(add(eye,[-.13,.145,side*.211]),.119,'fff7ce',8,5,LAMP);
    if(adult){
      for(let j=0;j<32;j++){
        const i=2+floor(hash(j,14)*11),a=.01+hash(j,18)*.84;
        const p=arc(i,a,1.009);p[0]+=.17*(hash(j,12)-.5);
        const r=.034+.094*hash(j,35);
        g.ball(p,r,j%5?'a6eed9':gold,6,4,LAMP);
      }
      const constellation=[[4,.38],[5,.23],[6,.42],[7,.28],[8,.47],[9,.02],[10,.38],[11,.12],[12,.41],[13,.11]];
      let prev=null;
      for(const [i,a] of constellation){
        const p=arc(i,a,1.022);
        if(prev)g.line(prev,p,.032,'ffe39b',5,LAMP);
        const r=i%3?.135:.237;
        g.ball(p,r,gold,7,5,LAMP);
        if(i%3===0){
          g.ball(p,[r*1.72,r*.46,r*.45],pearl,7,5,LAMP);
          g.ball(p,[r*.41,r*2,r*.44],pearl,7,5,LAMP);
          sparks.halo(p,.94,scale([.65,.43,.12],.37+night));
        }
        prev=p;
      }
      for(const x of [-5.95,-5.49]){
        let prev;
        for(let j=0;j<=12;j++){
          const v=-.217+j*.15,p=[x,.14+4.43*sin(v),4.5*cos(v)*side];
          if(prev)g.line(prev,p,.073,gold,6,LAMP);prev=p;
        }
      }
    }
    const flap=sin(phase-.43),h=body[15][3];
    wing([[-4.94,-.97,side*3.42,1.34,.1],[-4.36,-1.56,side*4.7,1.75,-.2],
      [-2.75,-2.82+flap*.5,side*6.27,1.68,.016],[-.6,-4.46+flap,side*7.73,1.31,.24],
      [1.49,-5.4+1.56*flap,side*8.69,.74,.2],[3.14,-5.61+flap*1.79,side*9.2,.044,.06]],
      '308eb3','1c4881','98e9dc');
    wing([[13.5,h,0,.98,.14],[13.82,h+.26,side*1.51,2.18,-.43],
      [14.28,h+.86+side*.97,side*2.77,2.02,-.71],[15.42,h+1.47+side*1.97,side*4.01,1.43,-.92],
      [17.37,h+2.5+side*2.78,side*5.39,.067,-.16]],aqua,blue,'b7ede0');
  }
  if(adult){
    // A tiny wooden mail cabin travels with the pod, lashed to a saddle.
    g.label=0;
    g.box([-5.76,4.27,0],[7.57,.33,3.54],'683747');
    g.box([-5.76,4.49,0],[7.61,.13,3.67],gold);
    for(let i=0;i<13;i++)g.box([-9.23+i*.58,4.551,0],[.55,.106,3.61],i%2?'bb6243':'c77b48');
    g.box([-4.87,5.21,0],[2.58,1.67,2.16],cream);
    g.rod([-4.9,6,0],[-4.9,7.35,0],2.31,.17,'d94428',4);
    for(const i of [-1,1]){
      g.box([-4.84,5.24,i*1.103],[1.21,1.19,.062],'472b31');
      g.box([-4.84,5.24,i*1.141],[1.04,.97,.06],'ffba49',LAMP);
      g.box([-4.84,5.24,i*1.172],[1.11,.067,.033],boot);
      g.box([-4.84,5.24,i*1.172],[.061,1.004,.033],boot);
      for(let j=0;j<4;j++){
        const a=[-9.38+j*2.36,5.29,i*1.722];
        g.line(add(a,[0,-.699,0]),a,.055,boot);
        g.ball(a,.096,gold,8,5,LAMP);
        if(j<3)for(let k=0;k<8;k++){
          const rope=u=>add(a,[u*2.36,-.226*sin(u*PI)-.031,0]);
          g.line(rope(k/8),rope((k+1)/8),.025,cream,5);
        }
        if(!j){lantern(g,add(a,[0,.433,0]),.68);sparks.halo(add(a,[0,.43,0]),1.64,scale([.87,.33,.08],night))}
      }
    }
    g.box([-6.177,5.21,0],[.1,1.39,.93],teal);
    g.ball([-6.244,5.163,-.31],.063,gold);
    g.box([-6.249,5.49,0],[.038,.44,.609],cream);
    for(const i of [-1,1])g.line([-6.276,5.695,.3*i],[-6.276,5.457,0],.022,red);
    g.ball([-6.299,5.47,0],.065,red);
    g.line([-4.9,6.9,0],[-4.9,8.67,0],.06,'734024');
    g.quad([-4.9,8.59,0],[-2.94,8.23,.04],[-4.9,7.81,.04],null,red);
    for(let i=0;i<2;i++){
      const x=-3+i*.77;
      g.rod([x,4.57,0],[x,6.94-.8*i,0],.71,.06,'286860',7);
    }
    for(let j=0;j<56;j++){
      const f=wrap(j/56+t*.12,1),x=9+f*19;
      const p=[x,body[13][3]+(hash(j,4)-.39)*(1.73+f*4.1)-f,7*(hash(j,3)-.5)];
      const a=(1-f)*(.6+.39*sin(j*31+t*2));
      sparks.halo(p,.17+a*.38,[a*.9,a*.79,a*.36]);
    }
  }
  g.pop();sparks.pop();
}
