// Carpenter's kit. The cottages have opening shutters, a deep tiled roof,
// flower boxes and chimneys. The vanes and the paper pennants move with time.
const timber='764035',cedar='af6336',plaster='ffefc7',roof='ca3f2c',brick='90412e',slate='33506a',brass='e89c3b';
function roofTop(g,x,y,z,width,depth,rise,color){
  g.push([x,y,z]);
  const length=hypot(width,rise);
  for(const i of [-1,1]){
    g.push([i*width*.5,rise*.5,0],0,0,-i*atan2(rise,width));
    g.box(V0,[length+.16,.26,depth*2],color);
    for(let j=0;j<6;j++)g.box([i*length*(.49-j/6),.131,0],[.095,.061,depth*2+.05],tint(color,.86));
    for(const a of [-1,1]){
      g.box([0,-.096,a*depth],[length+.18,.228,.18],timber);
      g.box([0,.01,a*(depth+.1)],[length+.18,.081,.08],cream);
    }
    g.pop();
  }
  g.line([0,rise+.09,-depth-.13],[0,rise+.09,depth+.13],.14,tint(color,1.15),8);
  g.pop();
}
function windowBox(g,p,s=1,shutter=teal,blooms=true){
  g.push(p,0,0,0,s);
  g.box(V0,[.91,1.2,.08],timber);
  g.box([0,0,.047],[.75,1,.035],'ffce75',LAMP);
  g.box([0,-.027,.08],[.06,1,.05],timber);
  g.box([0,.09,.08],[.78,.073,.04],timber);
  for(const i of [-1,1]){
    g.box([i*.581,.015,.037],[.23,1.04,.069],shutter);
    for(const j of [-1,1])g.box([i*.581,.39*j,.084],[.245,.07,.032],tint(shutter,.76));
  }
  if(blooms){
    g.box([0,-.502,.134],[1.06,.25,.29],cedar);
    for(let j=0;j<6;j++){
      g.ball([j*.177-.44,-.34,.167],.137,'398358',5,4);
      g.ball([j*.168-.42,-.234+.075*sin(j*2),.254],.084,j%2?'ff8c92':'fff59d',5,4);
    }
  }
  g.pop();
}
function cottage(g,w,x,z,k,yaw,i){
  const p=w.on(x,z),col=[roof,'e6592e','337d91','d34b2c','456288'][i%5];
  w.obstacle(p,2.87*k,5.2*k);g.push(p,yaw,0,0,k);
  g.box([0,.87,0],[5.2,4.18,4.56],i%4?plaster:'f4bf75');
  g.box([0,.08,0],[5.45,.55,4.78],'948677');
  g.box([0,2.86,0],[5.45,.28,4.69],timber);
  for(const q of [-1,1]){
    g.push(V0,q===1?0:PI);
    g.quad([-2.59,2.92,2.28],[2.59,2.92,2.28],[0,5.16,2.28],null,plaster);
    for(const j of [-1,1]){
      g.box([j*2.488,1.5,2.248],[.187,3.28,.201],timber);
      g.box([j*.846,1.51,2.288],[.136,2.67,.13],cedar);
      windowBox(g,[j*1.63,1.64,2.297],.89,i%2?'547d7c':'2e6a7f',q===1);
    }
    windowBox(g,[0,3.82,2.303],.75,brick,false);
    g.pop();
  }
  g.box([0,1.23,2.32],[1.29,2.35,.14],timber);
  g.box([0,1.16,2.408],[1.082,2.14,.084],teal);
  g.box([0,1.665,2.46],[.732,.642,.028],'ffe692',LAMP);
  g.ball([.377,.96,2.512],.063,brass,7,4);
  g.box([0,.148,2.675],[1.682,.32,.66],'b7a295');
  g.box([0,.06,3.073],[1.92,.168,.4],'ad9a89');
  for(const q of [-1,1]){
    g.push([q*2.62,0,0],-q*PI/2);
    for(const j of [-1,1])windowBox(g,[j*1.12,1.56,0],1,col,false);
    g.pop();
  }
  roofTop(g,0,2.82,0,3.057,2.79,2.46,col);
  g.box([1.54,4.77,-.9],[.662,1.9,.67],brick);
  g.box([1.54,5.626,-.9],[.822,.339,.854],plaster);
  if(i%3===0){
    g.push([0,2.45,2.94],.0,.24);
    for(let j=0;j<11;j++){
      const c=j%2?cream:'ed6638';
      g.box([j*.44-2.2,0,0],[.442,.088,1.53],c);
      g.ball([j*.44-2.2,-.066,.737],[.222,.169,.092],c,6,4);
    }
    g.pop();
  }
  g.pop();
}
function townClock(w,g){
  const base=w.on(tower[0],tower[2]);w.obstacle(base,2.44,14);
  g.push(base,-.32);
  g.box([0,4.82,0],[4.07,11.32,4.05],plaster);
  for(let j=0;j<4;j++){
    g.push(V0,j*PI/2);
    g.box([-1.802,5.37,2.03],[.26,10.93,.216],timber);
    g.box([0,6.54,2.052],[4,.225,.193],cedar);
    g.rod([0,8.48,2.035],[0,8.48,2.237],1.467,1.467,'263c53',24);
    g.line([0,8.48,2.244],[0,8.48,2.267],1.272,cream,24);
    for(let i=0;i<12;i++)g.ball([1.077*sin(i*PI/6),8.48+1.077*cos(i*PI/6),2.3],.077,brick,6,4);
    windowBox(g,[0,4.38,2.051],1.43,teal);
    g.pop();
  }
  g.box([0,10.32,0],[4.8,.42,4.8],timber);
  g.push(V0,PI/4);
  g.rod([0,10.52,0],[0,12.8,0],3.73,1.09,roof,4);
  g.rod([0,12.8,0],[0,14.54,0],1.15,1,slate,8);
  g.rod([0,14.3,0],[0,17.57,0],1.84,.057,teal,8);
  g.ball([0,17.55,0],.22,honey);g.pop().pop();
}
// Anzu's grandfather left five minutes for her at every hour.
function clockHands(w,g,hour){
  g.push(w.on(tower[0],tower[2]),-.32);
  const t=hour-5/60;
  for(let j=0;j<4;j++){
    g.push([0,8.48,0],j*PI/2);
    for(const [a,l,z,r] of [[t*TAU,.926,2.329,.06],[t*PI/6,.648,2.38,.087]]){
      g.line([0,0,z],[l*sin(a),l*cos(a),z],r,metal,8);
    }
    g.ball([0,0,2.433],.092,brick,8,5);g.pop();
  }
  g.pop();
}
function windmill(w,g){
  const base=w.on(mill[0],mill[2]);w.obstacle(base,2.47,10.2);
  g.push(base,.56);
  g.rod([0,-1,0],[0,7.32,0],2.768,1.824,plaster,20);
  for(const [h,r,c] of [[.29,2.686,timber],[3.92,2.236,timber],[6.86,1.998,cedar],[7.19,2.189,timber]])
    g.line([0,h-.13,0],[0,h+.117,0],r,c,20);
  g.rod([0,7.29,0],[0,10.01,0],2.415,.21,roof,16);
  g.ball([0,9.99,0],.25,honey);
  for(let i=0;i<8;i++){
    g.push(V0,i*PI/4);
    if(i)windowBox(g,[0,2.33,2.461],.91,teal);
    else{
      g.box([0,1.24,2.619],[1.428,2.502,.256],timber);
      g.box([0,1.14,2.73],[1.206,2.342,.153],teal);
      g.line([0,1.648,2.815],[0,1.648,2.844],.322,cream,14);
      g.ball([.37,.848,2.867],.092,honey);
    }
    g.pop();
  }
  for(let i=0;i<24;i++){
    g.push(V0,i*PI/12);
    g.box([0,4.013,2.64],[.872,.151,1.14],cedar);
    g.box([0,4.533,3.11],[.091,1.018,.091],timber);
    g.box([0,4.988,3.121],[.85,.096,.099],timber);
    g.pop();
  }
  g.line([0,7.135,0],[0,7.135,3.74],.272,timber,12);g.pop();
}
function sails(w,g,t){
  g.push(w.on(mill[0],mill[2]),.56).push([0,7.135,3.615],0,0,t*.252+.197);
  for(let j=0;j<4;j++){
    g.push(V0,0,0,j*PI*.5);
    g.box([0,3.17,0],[.184,6.34,.218],timber);
    g.box([.695,4.256,-.05],[1.302,4.03,.096],'fff2cc');
    g.box([.703,5.949,.016],[1.287,.583,.045],roof);
    g.box([.707,5.348,.016],[1.264,.168,.041],roof);
    g.box([1.342,4.223,.031],[.085,4.17,.098],cedar);
    for(let k=0;k<7;k++)g.box([.696,2.217+k*.67,.017],[1.402,.065,.105],timber);
    g.pop();
  }
  g.rod([0,0,-.14],[0,0,.45],.611,.413,timber,12);g.ball([0,0,.463],.272,brass);
  g.pop().pop();
}
function pillarbox(g,w,x,z){
  const p=w.on(x,z);
  g.push(p,.36);
  g.line([0,-.106,0],[0,1.292,0],.343,'c5302b',12);
  g.line([0,.02,0],[0,.205,0],.411,'303845',12);
  g.line([0,.215,0],[0,.267,0],.364,brass,12);
  g.ball([0,1.352,0],[.428,.263,.428],red,14,6);
  g.line([0,1.217,0],[0,1.33,0],.429,'a12f27',14);
  g.box([0,1.023,.347],[.475,.149,.079],'512834');
  g.box([0,1.137,.366],[.492,.066,.119],honey);
  g.box([0,.747,.349],[.325,.216,.032],cream);
  for(const i of [-1,1])g.line([i*.15,.827,.372],[0,.723,.372],.012,brick,5);
  g.ball([0,.739,.379],.047,red,6,4);
  g.line([.278,1.37,0],[.278,2.148,0],.028,metal);
  g.quad([.278,2.145,0],[.767,2.057,0],[.761,1.762,0],[.278,1.866,0],teal);
  g.ball([.278,2.15,0],.05,honey);
  g.pop();w.obstacle(p,.365,1.48);
}
function signpost(w,g,x,z,yaw){
  g.push(w.on(x,z),yaw);
  g.box([0,.951,0],[.148,2.107,.148],timber);
  g.ball([0,2.075,0],.121,honey);
  for(let i=0;i<2;i++){
    const q=i?1:-1;
    g.push([0,1.685-.442*i,.116],0,0,.054*q);
    g.box(V0,[1.443,.337,.088],i?teal:cedar);
    g.quad([q*.711,-.165,.041],[q*1.007,0,.041],[q*.711,.17,.041],null,i?teal:cedar);
    g.box([q*.339,0,.061],[.571,.04,.029],cream);
    for(let j of [-1,1])g.line([q*.497,.096*j,.08],[q*.653,0,.08],.024,cream);
    if(i)g.line([-.362,0,.059],[-.362,0,.081],.094,honey,8);
    else g.quad([.23,-.095,.069],[.371,.105,.069],[.543,-.095,.069],null,cream);
    g.pop();
  }
  g.pop();w.obstacle(w.on(x,z),.152,1.91);
}
function fence(w,g,points){
  let prev;
  for(const [x,z] of points){
    const p=w.on(x,z);
    g.push(p);g.box([0,.45,0],[.153,1.11,.153],cedar);g.box([0,1,0],[.161,.086,.161],plaster);g.pop();
    if(prev)for(const h of [.312,.777])g.line(add(prev,[0,h,0]),add(p,[0,h,0]),.067,'a05d38',5);
    prev=p;
  }
}
function bunting(g,a,b,count,drop=.7){
  const tone=[red,'149491','ec9c31',cream,'e96d66','428eb7'];
  function point(t){const p=vMix(a,b,t);p[1]-=drop*t*(1-t)*4;return p}
  for(let i=0;i<count;i++){
    const l=point(i/count),r=point((i+1)/count);
    g.line(l,r,.016,timber,4);
    const m=add(vMix(l,r,.5),[0,-.53,.091]);
    g.quad(vMix(l,r,.1),vMix(l,r,.9),m,null,tone[i%6],CLOTH,[0,.4,1]);
  }
}
function market(w,g){
  for(let i=0;i<harborHouses.length;i++)cottage(g,w,...harborHouses[i],i);
  g.label=3;townClock(w,g);g.label=2;windmill(w,g);
  g.label=11;
  for(const p of postboxes)pillarbox(g,w,...p);
  g.label=0;
  for(const a of [[-2.86,58,.078],[14,48,.31],[-41.3,38,-.72],[-67,-14,.42],[52,-18,.13],[1,84,-.56],[-11,-69,.2]])signpost(w,g,...a);
  fence(w,g,[[-4,57],[-6,57.4],[-8,57.82],[-10,58.42],[-12,59.1]]);
  fence(w,g,[[4.09,58.6],[6,58],[8,57.2],[10,56.3],[12,55.6],[14,54.9]]);
  fence(w,g,[[19,47.3],[21,47.5],[23,47.44],[25,46.68],[27,46]]);
  fence(w,g,[[-44,44],[-42,44.2],[-40,44.23],[-38,44.41],[-36,44.56]]);
  for(const [ax,az,bx,bz] of [[-52,24,-40,34],[-59,25,-49,32],[-42,41,-37,34],[21,41,29,43],[79,36,88,20]]){
    bunting(g,w.on(ax,az,4.48),w.on(bx,bz,4.32),18,1.12);
  }
}
