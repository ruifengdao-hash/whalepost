// The north face has three cascades. The lip follows the surveyed cliff
// and falls away from it in a parabola before it meets the lake.
function waterfall(g,w){
  const rnd=stream(3256);
  for(const [x,r] of [[-28,1.83],[-23,2.53],[-17.6,1.59]]){
    for(let j=0;j<16;j++){
      const u=(j/16-.5)*2,o=u*r,a=x+o,b=a+r/8;
      function pt(f,l){
        const top=w.ground(l,-38),end=-28.24+.21*sin(l*2.7);
        const z=mix(-39,end,f);
        return [l+f*.42*(l-x)/r,max(w.ground(l,z)+.126,top+.1-f*f*(top+.11))+.122*sin(f*4),z];
      }
      for(let k=0;k<15;k++){
        const f=k/15,p=(k+1)/15;
        g.quad(pt(f,a),pt(f,b),pt(p,b),pt(p,a),'beebff',FALL);
      }
    }
  }
  g.label=0;
  for(let j=0;j<78;j++){
    const x=[-31.35,-26.01,-19.78,-14.53][j%4]+rnd()*.55-.28;
    const z=-30.8-rnd()*7.3,r=.4+rnd()*1.17,h=w.ground(x,z);
    g.ball([x,h-.25,z],[r,r*1.59,r],blend('435e6e','819394',rnd()),6,5,SOLID,.63);
  }
  for(let i=0;i<86;i++){
    const x=-23+(rnd()-.5)*16.3,z=-28.74+rnd()*1.85;
    g.ball([x,.275+rnd()*.53,z],[.78,.456+rnd()*.55,.87],'c3ebef',8,5,PAINT,.37);
  }
}
function observatory(g,w){
  const p=w.on(-4,-87);w.obstacle(p,5.27,10);
  g.push(p);
  g.line([0,-.75,0],[0,4.35,0],5.133,cream,24);
  for(const [y,h,c] of [[.31,.54,slate],[3.72,.16,brass],[4.08,.38,metal],[4.48,.14,brass]])
    g.line([0,y,0],[0,y+h,0],5.43,c,24);
  for(let j=0;j<14;j++){
    g.push(V0,j*PI/7);
    g.box([0,2.414,5.126],[1.177,1.795,.125],slate);
    g.box([0,2.414,5.193],[.936,1.58,.057],'ffb855',LAMP);
    g.box([0,2.623,5.22],[1,.088,.06],metal);g.pop();
  }
  g.ball([0,4.413,0],[4.944,4.556,4.944],'266488',24,14);
  for(let j=0;j<12;j++){
    g.push(V0,j*TAU/12);
    const pt=a=>[0,4.428+4.57*sin(a),4.979*cos(a)];
    for(let k=0;k<9;k++)g.line(pt(k*PI/18),pt((k+1)*PI/18),.061,brass);
    g.pop();
  }
  g.line([0,8.83,0],[0,10.82,0],.086,brass);
  g.ball([0,10.76,0],.346,'ffda5d',10,7,LAMP);
  g.push([0,6.51,0],.716,-.363);
  g.rod(V0,[0,0,6.786],.807,1.056,slate,16);
  for(const z of [3.962,5.481,6.794])g.line([0,0,z-.23],[0,0,z+.17],1.161,brass,16);
  g.line([0,0,6.962],[0,0,7.169],.91,'80e4ec',16,LAMP);g.pop();
  g.pop();
}
function lantern(g,p,k=1){
  g.push(p,0,0,0,k);
  g.ball(V0,[.31,.418,.31],'fc6341',10,8,LAMP);
  for(const i of [-1,1]){
    g.line([0,i*.377,0],[0,i*.446,0],.162,timber,10);
    g.line([0,i*.221,0],[0,i*.252,0],.27,honey,10,LAMP);
  }
  g.line([0,-.436,0],[0,-.678,0],.017,honey,5);
  g.rod([0,-.63,0],[0,-.89,0],.04,.078,red,8);
  g.pop();
}
function sanctuary(g,w){
  const p=w.on(62,-35);
  for(const x of [-1,1])w.obstacle(add(p,[x*2.87,0,0]),.396,7.2);
  g.push(p);
  for(const i of [-1,1]){
    g.rod([i*2.894,-.5,0],[i*2.621,7.43,0],.412,.292,red,12);
    g.line([i*2.89,0,0],[i*2.851,1.13,0],.443,metal,12);
    g.line([i*2.85,1.121,0],[i*2.85,1.278,0],.452,honey,12);
    g.box([i*2.602,6.819,0],[1.396,.252,.956],red);
    for(let k=0;k<9;k++){
      const pt=(j,h)=>[i*j*.633,7.27+h+.69*pow(j/9,3.7),0];
      g.line(pt(k,-.258),pt(k+1,-.258),.309,red,8);
      g.line(pt(k,.094),pt(k+1,.094),.37,metal,8);
      g.line(pt(k,.446),pt(k+1,.446),.063,honey);
    }
    const x=i*4.161;
    g.line([x,6.99,0],[x,5.481,0],.036,brass);lantern(g,[x,4.78,0],1.695);
  }
  g.box([0,5.699,0],[8.37,.415,.618],red);
  g.box([0,6.184,.391],[1.09,1.693,.142],honey);
  g.box([0,6.187,.464],[.943,1.532,.057],metal);
  g.ball([0,6.155,.534],[.274,.285,.061],honey);
  const rope=u=>[u*5.3-2.65,5.49-sin(u*PI)*.993,.14];
  for(let j=0;j<16;j++){
    const a=rope(j/16),b=rope((j+1)/16);
    g.line(a,b,.068,'ce8841');
    if(j%2)g.quad(a,along(a,X,.17),add(a,[.081,-.68,.13]),add(a,[-.14,-.581,.14]),cream,CLOTH);
  }
  g.pop();
  g.label=0;
  for(const i of [-1,1]){
    for(let j=0;j<6;j++){
      const x=62+3.614*i,z=-31+2.51*j,p=w.on(x,z);
      g.push(p);
      g.line([0,-.21,0],[0,3.722,0],.087,timber);
      g.line([0,3.517,0],[-i*1.172,3.517,0],.09,red);
      lantern(g,[-i*.94,2.867,0],1.22);
      g.box([0,.395,0],[.497,.835,.5],slate);g.pop();
    }
  }
  // Elevated timber hall with two deep eaves.
  const h=w.on(62,-45);w.obstacle(h,4.26,8.41);g.push(h);
  g.box([0,.037,0],[10.1,4.89,6.437],timber);
  g.box([0,3.727,0],[8.321,3.979,5.717],plaster);
  for(let j=-3;j<=3;j++){
    g.box([j*1.296,4.103,2.906],[.198,4.193,.26],roof);
    if(j<3)g.box([j*1.296+.66,4.026,2.903],[.946,2.174,.08],'ffbb59',LAMP);
  }
  for(let j=0;j<2;j++){
    g.push([0,5.794+j*1.754,0],0,0,0,1-j*.23);
    g.box([0,.154,0],[10.791,.38,7.921],roof);
    g.push([0,.405,0],PI*.25);
    g.rod(V0,[0,2.21,0],7.911,3.739,metal,4);g.pop().pop();
  }
  g.pop();
}
const balloonFleet=[[-84,-25,16,1,'e44d35'],[-72,-37,28,.86,'139c9a'],[-93,-45,25,.7,'ff9f39'],[-54,-62,31,.6,'e76365'],[43,-52,29,.65,'e4582a']];
function balloonPose(t,i){
  const [x,z,h,k]=balloonFleet[i];
  return [x+2.41*sin(.32*t+i),h+3.38*sin(.29*t+i*4.1)+7.31*k,z+1.412*sin(.31*t+i*.21)];
}
function balloon(g,t,i){
  const [,,,k,color]=balloonFleet[i],p=balloonPose(t,i);
  g.push(p,t*.056,.043*sin(.83*t),.065*cos(t*.42),k);
  const rings=[[-5.9,1.12],[-5.16,1.58],[-3.4,2.98],[-1.32,4.275],[.713,4.613],
    [2.273,4.291],[3.622,3.499],[4.496,2.094],[4.874,.114]];
  function at(j,u){const [y,r]=rings[j];return [r*cos(u),y,r*sin(u)]}
  for(let j=0;j<16;j++){
    const a=j*PI/8,b=(j+1)*PI/8;
    for(let n=1;n<rings.length;n++){
      const tint=n===2||n===7?(j%2?honey:color):(j%2?color:cream);
      g.quad(at(n-1,a),at(n,a),at(n,b),at(n-1,b),tint);
    }
  }
  g.line([0,-6,0],[0,-5.78,0],1.193,leather,16);
  g.ball([0,-6.369,0],[.32,.718,.32],'ffbe4c',7,5,LAMP);
  g.rod([0,-8.876,0],[0,-7.446,0],.978,1.209,cedar,8);
  g.line([0,-7.639,0],[0,-7.444,0],1.27,timber,8);
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    g.line([1.16*cos(a),-7.47,1.16*sin(a)],at(2,a),.037,timber,5);
  }
  g.pop();
}
function buildHamlets(w,g){
  market(w,g);railway(g,w);g.label=8;waterfall(g,w);g.label=7;observatory(g,w);
  g.label=6;sanctuary(g,w);
  g.label=16;terminus(w,g);g.label=17;citrus(w,g);g.label=0;beach(w,g);
}
