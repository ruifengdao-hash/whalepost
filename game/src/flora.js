// Flower drifts and glades are seeded in world space. Wind in the vertex
// shader bends the tips, never the roots. Trunks avoid every marked trail.
function plantIsland(w,props,leaves,garden){
  const rng=stream(29482), white='ffffff';
  const treeUV=[[.001,0,.225,.989],[.233,0,.49,.99],[.499,0,.747,.989],[.753,0,.998,.989]];
  const flowerUV=[[.002,.01,.247,.982],[.255,.008,.494,.98],[.5,.027,.747,.987],[.754,.012,.998,.995]];
  function tree(x,z,h,i,col=white){
    let [a,b,c,d]=treeUV[i],width=h*[.69,.83,.86,.83][i];
    if(rng()>.5)[a,c]=[c,a];
    leaves.sprite(w.on(x,z),width,h,tint(col,.91+rng()*.17),TREE,[a,b,c,d],-.14,h*.006);
    w.obstacle(w.on(x,z),min(.54,h*.056),h*.71,false);
  }
  // Landmark trees deliberately frame clearings and the mouth of the valley.
  for(const [x,z,h,k] of [[-9,57,9,2],[-13,54,7,2],[-8,50,5,3],[11,62,6,3],
    [25,36,8,0],[32,39,6,0],[-35,36,6.3,2],[-55,35,7.9,2],[-46,14,7.5,0],
    [-31,-35,10,0],[-35,-37,8,1],[71,-30,14,2],[52,-36,11,2],[57,-35,8,2],
    [57,-32,7,2],[68,-36,8,2],[-13,92,10,3],[7,97,11,2]])tree(x,z,h,k);
  const trees=[];
  for(let k=0;k<8300;k++){
    const x=rng()*248-124,z=rng()*234-117,y=w.ground(x,z);
    if(y<1.65||w.road(x,z)<2.6||w.blocked[idAt(x,z)]||trackDistance(x,z)<3.65)continue;
    if(z>27&&z<72&&x>-29&&x<25||abs(x+23)<13&&z< -26&&z> -39)continue;
    if(abs(w.ground(x,z+1)-w.ground(x,z-1))>1.7||abs(w.ground(x+1,z)-w.ground(x-1,z))>1.7)continue;
    if(places.some(p=>hypot(x-p[1],z-p[2])<6.1))continue;
    if(obstructed(x,z,3)||trees.some(o=>(o[0]-x)**2+(o[1]-z)**2<5.3))continue;
    const grove=noise(x*.058,z*.069);
    if(rng()>.073+smooth(.43,.81,grove)*.68)continue;
    let i=rng()<.7?0:1;
    if(x>34&&z<0&&y<20)i=rng()<.52?2:3;
    else if(z>20&&rng()<.61)i=rng()<.36?2:3;
    const h=3.3+rng()*5.9;
    trees.push([x,z]);tree(x,z,h,i,y>19?'b4e9ff':i===3&&x>42?'ffb776':white);
  }
  function obstructed(x,z,extra=0){return w.obstacles.some(o=>(x-o.x)**2+(z-o.z)**2<(o.r+extra)**2)}
  for(let i=0;i<900;i++){
    const x=rng()*245-122,z=rng()*230-115,h=w.ground(x,z);
    if(h< -1||w.road(x,z)<2.7||abs(x)<12&&z>44&&z<70||trackDistance(x,z)<2.4||abs(x+23)<11&&z< -27&&z> -39)continue;
    const k=(rng()*.92+.13)*(h>17||h<1.2?2.35:1);
    const col=blend('566f78','a5a7a2',rng());
    props.push([x,h-.13,z],rng()*6,rng()*.36,0,k);
    props.ball(V0,[1.34,.86,1],col,6,4,SOLID,.52);
    if(h>19)props.ball([0,.49,0],[1.13,.46,.88],'e5f4ff',6,4,SOLID,.24);
    props.pop();
  }
  function bouquet(x,z,y,k,i){
    const [a,b,c,d]=flowerUV[i],flip=rng()<.5;
    garden.sprite([x,y,z],k*(.66+.29*rng()),k,tint(white,.92+rng()*.16),FLOWER,
      [flip?c:a,b,flip?a:c,d],-.045,k*.132);
  }
  for(let j=0;j<5100;j++){
    const near=j<920, x=near?rng()*54-27:rng()*232-116,z=near?rng()*36+33:rng()*205-99;
    if(w.ground(x,z)<1.2||w.ground(x,z)>21)continue;
    const i=floor(rng()*4),h=(i===1?.82:.54)*(.45+rng()*.85),n=5+floor(rng()*12);
    for(let k=0;k<n;k++){
      const a=TAU*rng(),r=rng()*(near?2.2:3.7),u=x+cos(a)*r,v=z+sin(a)*r;
      const y=w.ground(u,v);
      if(abs(u+23)<12&&v< -26&&v> -39)continue;
      if(abs(w.ground(u+.5,v)-w.ground(u-.5,v))>.88||abs(w.ground(u,v-.5)-w.ground(u,v+.5))>.88)continue;
      if(y<.8||w.road(u,v)<.98+rng()*.9||w.blocked[idAt(u,v)]||trackDistance(u,v)<1.36)continue;
      bouquet(u,v,y,h*(.75+rng()*.52),i);
    }
  }
  for(let i=0;i<85;i++){
    const x=(1.15+rng()*2.87)*(rng()<.5?1:-1),z=58+rng()*7;
    if(w.road(x,z)>1.05)bouquet(x,z,w.ground(x,z),.36+rng()*.5,floor(rng()*4));
  }
  // Grass blades in loose groups, with a darker join at ground level.
  for(let i=0;i<42500;i++){
    const x=i<7000?rng()*63-31:rng()*240-120,z=i<7000?rng()*39+31:rng()*223-113;
    const y=w.ground(x,z);
    if(y<1.1||y>22||w.road(x,z)<1.31||trackDistance(x,z)<1.4||abs(x+23)<12&&z< -26&&z> -39)continue;
    const size=.09+rng()**1.65*.31;
    const base=blend('367755','8eac38',rng()),tip=blend('8fc440','f9f182',rng());
    for(let j=0;j<4;j++){
      const a=x+rng()*.41-.205,b=z+rng()*.4-.2,h=w.ground(a,b)-.031,v=size*(.54+rng()*.79);
      const r=.02+v*.108,k=garden.count,ax=sin(j*1.8)*r,az=cos(j*1.8)*r;
      garden.vertex([a-ax,h,b-az],Y,base,GRASS);
      garden.vertex([a+ax,h,b+az],Y,base,GRASS);
      garden.vertex([a+(rng()-.34)*v*.85,h+v,b+v*.16],Y,tip,GRASS,v*1.91);
      garden.tri(k,k+1,k+2);
    }
  }
}
