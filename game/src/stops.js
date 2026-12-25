// Each outlying stop has a picture for the stamp book, beyond the letters.
const sideTrips=[
  {id:16,place:7,subject:[-14,11.82,89.6],goal:['拍下车站旁的红水塔','Frame the red water tower']},
  {id:17,place:8,subject:[93.2,7.21,25.4],goal:['拍下果园的橘子摊','Find the citrus cart']},
  {id:18,place:9,subject:[-123,3.25,46],goal:['拍下海岸的白帆','Catch the sails offshore']}
];
function detour(s){
  if(s.p.air||s.p.riding||s.p.whale||s.place<7||s.path.length)return;
  const a=sideTrips[s.place-7],b=places[s.place];
  if(hypot(b[1]-s.p.pos[0],b[2]-s.p.pos[2])>8||s.photos.some(p=>p.ids.includes(a.id)))return;
  if(active(s).id===4&&s.place===7&&s.trainPause)return;
  return a;
}
function terminus(w,g){
  const p=w.on(-14,89.6);
  w.obstacle(p,1.86,9.12);g.push(p);
  for(const i of [-1,1])for(const j of [-1,1]){
    g.line([i*1.43,-.64,j*1.43],[i*1.147,4.31,j*1.147],.164,timber,7);
    g.line([i*1.39,.73,j*1.39],[i*1.161,3.91,-j*1.161],.083,cedar,6);
  }
  g.line([0,3.963,0],[0,4.335,0],2.347,metal,16);
  g.line([0,4.335,0],[0,7.51,0],2.076,'d1352c',18);
  for(const h of [4.65,5.471,6.344,7.259])g.line([0,h,0],[0,h+.089,0],2.14,honey,18);
  g.rod([0,7.46,0],[0,9.33,0],2.581,.26,teal,16);
  g.ball([0,9.34,0],.221,brass);
  g.line([1.979,5.91,0],[2.162,5.91,0],.652,cream,16);
  g.line([2.164,5.91,0],[2.182,5.91,0],.423,teal,16);
  g.line([0,4.416,-1.43],[0,4.395,-4.37],.169,'b2753b');
  g.line([0,4.496,-4.37],[0,3.673,-4.37],.18,brass);g.pop();
}
function citrus(w,g){
  for(const [x,z] of [[86,13],[93.6,16],[97,21],[97.3,26],[94.6,31],[87,32],[85,18],[101,22]]){
    const p=w.on(x,z);w.obstacle(p,.33,3.58);
    g.push(p,hash(x,z)*5);
    g.rod([0,-.5,0],[0,2.3,0],.206,.125,cedar,7);
    for(let j=0;j<5;j++){
      const a=j*TAU/5,c=[sin(a)*.96,2.363+hash(x,j)*.76,cos(a)*.96];
      g.line([0,1.4,0],c,.097,timber,6);
      g.ball(c,[1.28,1.15,1.167],blend('327949','8cb439',hash(j,z)),8,6,SOLID,.5);
      for(let l=0;l<5;l++){
        const b=a+(l-2)*.61,k=hash(l,x+j)*1.35-1.18;
        g.ball(add(c,[sin(b)*cos(k)*1.212,sin(k),cos(b)*cos(k)*1.173]),.163,l%2?honey:'ff7726',7,5);
      }
    }
    g.pop();
  }
  const p=w.on(93.2,25.4);w.obstacle(p,1.243,3.1);
  g.push(p,1.298);
  g.box([0,.779,0],[3.37,.679,1.72],teal);
  for(const i of [-1,1]){
    for(const j of [-1,1])g.line([i*1.58,.4,j*.699],[i*1.58,2.566,j*.699],.077,cedar,6);
    g.line([i*1.19,.455,.856],[i*1.19,.455,1.043],.487,timber,14);
    g.line([i*1.19,.455,1.043],[i*1.19,.455,1.151],.272,brass,12);
  }
  for(let j=-4;j<=4;j++){
    const color=j%2?cream:'dd492d';
    g.push([j*.434,2.58,0],0,.159);
    g.box(V0,[.439,.111,2.234],color);
    g.ball([0,0,1.112],[.216,.173,.093],color,7,5);g.pop();
  }
  for(let j=0;j<3;j++){
    g.box([(j-1)*1.1,1.168,0],[1.051,.193,1.634],leather);
    for(let k=0;k<18;k++){
      const x=(j-1)*1.1+k%3*.313-.3,z=-.643+floor(k/3)*.254;
      g.ball([x,1.274+.124*cos(z*4),z],.156,j===1?'ee5531':'ffad29',7,5);
    }
  }
  g.pop();
}
function beach(w,g){
  for(const [x,z,color] of [[-108,39,'d85741'],[-104,49,teal],[-111,35,'f9b32b'],[-98,53,'dc5541']]){
    const p=w.on(x,z);w.obstacle(p,.123,2.18);g.push(p,.22);
    g.line(V0,[0,2.94,0],.055,cream);
    for(let j=0;j<12;j++){
      const a=j*PI/6,b=(j+1)*PI/6;
      const rim=v=>[cos(v)*2.077,2.012,sin(v)*2.077];
      g.quad([0,2.894,0],rim(a),rim(b),null,j%2?cream:color,SOLID,Y);
    }
    g.ball([0,2.934,0],.107,honey);
    for(const i of [-1,1]){
      g.push([.058,.082,i*.676],PI*.5);
      g.box([0,.131,.08],[.715,.113,1.73],color);
      for(const j of [-1,1])g.line([j*.36,-.013,.971],[j*.36,.206,-.977],.037,timber);
      g.pop();
    }
    g.pop();
  }
}
function sailing(g,t){
  for(const [j,[x,z,yaw,k,color]] of [[-123,46,.26,1,red],[-121,63,.75,.82,teal],[-132,18,-.52,.91,honey]].entries()){
    g.push([x+.734*sin(t*.39+j),.24+.122*sin(t*1.7+j),z],yaw,.047*cos(t+j),.057*sin(t*1.13+j),k);
    g.ball(V0,[1.21,.746,4],color,14,7);
    g.ball([0,.23,0],[1.29,.571,4.107],cream,14,7);
    g.line([0,.384,0],[0,8.23,0],.069,timber);
    g.quad([0,7.866,.088],[.497,1.219,.138],[.576,1.381,3.648],null,cream,PAINT);
    g.quad([0,6.738,-.196],[.48,1.438,-.198],[.549,1.211,-3.373],null,'ffcb69',PAINT);
    g.quad([0,8.177,0],[0,7.527,0],[.134,7.844,1.699],null,color,PAINT);
    g.pop();
  }
}
