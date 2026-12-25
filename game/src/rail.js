// A single continuous narrow gauge circuit. Use arc length for coach spacing
// and velocity, including on the tight bends at the two side platforms.
const railStep=TAU/1024;
const arcLengths=[0];
for(let i=1;i<=1024;i++)arcLengths.push(arcLengths[i-1]+xz(rail(i*railStep),rail((i-1)*railStep)));
const trackLength=arcLengths[1024];
function trainPose(distance){
  const d=wrap(distance,trackLength);
  let l=0,r=1024;
  while(l+1<r){const m=(l+r)>>1;if(arcLengths[m]>d)r=m;else l=m}
  const a=(l+(d-arcLengths[l])/(arcLengths[l+1]-arcLengths[l]))*railStep;
  return {pos:rail(a),yaw:railYaw(a),a};
}
const stationData=railStops.map((a,i)=>{
  const {pos,yaw}=trainPose((i+1)*trackLength/4),b=along(pos,right(yaw),-4.15);
  return {a,at:(i+1)*trackLength/4,platform:b,pos,yaw,index:[8,7,9][i]};
});
function stoneArch(g,w,a,b){
  const center=vMix(a,b,.5),L=xz(a,b),angle=atan2(b[2]-a[2],b[0]-a[0]);
  const stone='a4785d',top='d0a27a',s=L*.435;
  g.push(center,angle);
  for(const i of [-1,1]){
    g.box([i*L*.5,-4.65,0],[L*.137,7.4,2.963],stone);
    g.box([i*L*.5,-6.959,0],[L*.194,1.63,3.18],'7e6963');
    g.box([i*L*.5,-4.43,0],[L*.185,.273,3.11],top);
    for(let j=0;j<3;j++)g.box([i*L*.5,-5.45+j*.353,0],[L*.148,.061,3.05],'c09a7e');
  }
  const edge=(t,z,r)=>[cos(t)*s*r,-4.346+sin(t)*2.973*r,z];
  for(let j=0;j<11;j++){
    const p=j*PI/11,q=(j+1)*PI/11;
    for(const i of [-1,1]){
      const z=i*1.468,A=edge(p,z,1),B=edge(q,z,1);
      g.quad(A,B,[B[0],-.62,z],[A[0],-.62,z],stone,SOLID,[0,0,i]);
      g.quad(edge(p,i*1.502,1),edge(q,i*1.502,1),edge(q,i*1.502,1.196),edge(p,i*1.502,1.196),j%2?top:'e4b782',SOLID,[0,0,i]);
    }
    g.quad(edge(p,-1.47,1),edge(q,-1.47,1),edge(q,1.47,1),edge(p,1.47,1),'69535a');
  }
  g.box([0,-.621,0],[L+.11,.44,3.147],top);g.pop();
  if(w.ground(a[0],a[2])<4.6)w.obstacle([a[0],0,a[2]],.641,7.1);
}
function railway(g,w){
  const N=round(trackLength/9.53);
  for(let i=0;i<N;i++){
    const a=trainPose(i*trackLength/N).pos,b=trainPose((i+1)*trackLength/N).pos,mid=vMix(a,b,.5);
    if(w.ground(mid[0],mid[2])<4.64||w.ground(a[0],a[2])<4.64||w.ground(b[0],b[2])<4.64)stoneArch(g,w,a,b);
  }
  for(let j=0;j<N*4;j++){
    const {pos,yaw}=trainPose((j+.5)*trackLength/(N*4)),L=trackLength/(N*4);
    g.push(pos,yaw);
    g.box([0,-.499,0],[2.922,.539,L+.09],'685755');
    for(const q of [-1,1]){
      g.box([q*.716,-.119,0],[.137,.163,L+.078],'464353');
      g.box([q*.716,-.028,0],[.172,.048,L+.077],'c09a74');
      g.box([0,-.203,q*L*.24],[2.231,.096,.292],timber);
    }
    if(w.ground(pos[0],pos[2])<3){
      for(const i of [-1,1]){
        g.box([i*1.423,.18,0],[.092,1.14,.09],slate);
        g.box([i*1.42,.651,0],[.082,.08,L+.093],slate);
        if(j%4===0)g.ball([i*1.42,.809,0],.146,'ffbd66',7,5,LAMP);
      }
    }
    g.pop();
  }
  for(const st of stationData){
    g.push(st.platform,st.yaw);
    g.box([0,-1.041,0],[5,2.234,13.864],'a77850');
    for(let i=-7;i<=7;i++)g.box([0,.093,i*.923],[5,.087,.896],i%2?'d59962':'d19562');
    g.box([2.026,.155,0],[.163,.065,13.884],honey);
    for(const q of [-1,1]){
      for(const k of [-1,1])g.box([k*1.7,1.828,q*5.7],[.214,3.525,.214],timber);
      g.box([-.45,2.73,q*5.7],[2.514,.446,.089],teal);
      g.line([-.47,2.7,q*5.7],[-.47,2.7,q*5.77],.156,cream,12);
      g.box([-.4,3.31,q*5.7],[4.43,.187,.181],timber);
      g.box([-1.52,.504,q*2.57],[.707,.136,2.705],teal);
      for(const j of [-1,1])g.box([-1.52,.287,q*2.57+j*1.105],[.637,.404,.23],timber);
      g.ball([.75,2.998,q*3.855],.239,'ffcc78',8,6,LAMP);
    }
    roofTop(g,-.31,3.416,0,2.69,6.754,1.08,teal);g.pop();
  }
}
function engine(g){
  // Round boiler, brass bands, headlamp, smoke stack and cab.
  g.rod([0,1.443,-2.61],[0,1.443,.724],.797,.801,slate,14);
  for(const z of [-2.58,-1.72,-.23])g.rod([0,1.443,z],[0,1.443,z+.135],.83,.83,brass,14);
  g.line([0,1.443,-2.626],[0,1.443,-2.683],.676,'243343',14);
  g.line([0,1.411,-2.67],[0,1.411,-2.78],.341,brass,14);
  g.line([0,1.411,-2.78],[0,1.411,-2.85],.259,'fff4b1',14,LAMP);
  g.rod([0,2,-1.694],[0,3.222,-1.694],.235,.44,slate,10);
  g.line([0,3.022,-1.694],[0,3.214,-1.694],.467,brass,10);
  g.ball([0,2.125,-.743],.343,honey);
  g.box([0,1.474,1.537],[2.152,1.371,2.25],roof);
  g.box([0,2.378,1.537],[1.985,.906,2.233],'ffcf77',LAMP);
  for(const x of [-1,1])for(const z of [.458,1.52,2.579])g.box([x,2.383,z],[.142,1.127,.164],red);
  g.box([0,2.946,1.52],[2.434,.29,2.694],slate);
}
function train(g,s,sparks){
  const d=s.train??9;
  for(let i=0;i<4;i++){
    const {pos,yaw}=trainPose(d-6.113*i);
    g.push(pos,yaw);
    g.box([0,.569,0],[2.24,.46,5.912],i?metal:brick);
    g.box([0,.811,0],[2.365,.146,5.99],honey);
    for(const z of [-1.964,1.964]){
      g.line([-1.088,.434,z],[1.088,.434,z],.46,'252b39',12);
      for(const x of [-1,1])g.line([x*1.089,.434,z],[x*1.18,.434,z],.29,red,12);
    }
    if(i===0)engine(g);
    else if(i===1){
      // The observation wagon is open to the sky.
      g.box([0,.916,0],[2.236,.151,5.735],cedar);
      for(const q of [-1,1]){
        g.box([q*1.06,1.236,0],[.117,.649,5.754],roof);
        g.box([q*1.053,1.675,0],[.102,.11,5.728],brass);
        for(let j=-2;j<=2;j++)g.box([q*1.062,1.36,j*1.346],[.067,.68,.076],brass);
        g.box([0,1.293,q*2.863],[2.181,.744,.11],roof);
      }
    }else{
      g.box([0,1.338,0],[2.233,.959,5.78],red);
      g.box([0,2.22,0],[2.081,.86,5.538],'ffd57d',LAMP);
      g.box([0,2.705,0],[2.234,.2,5.776],cream);
      for(let j=-3;j<=3;j++)g.box([0,2.179,j*.918],[2.184,1.056,.165],red);
      g.box([0,2.919,0],[2.371,.249,5.966],slate);
      g.box([0,3.132,0],[1.186,.193,4.556],teal);
    }
    g.pop();
  }
  g.label=0;
  for(let i=0;i<12;i++){
    const f=wrap(s.time*.36+i/12,1),{pos,yaw}=trainPose(d+1.69-f*(s.trainPause>0?3:18));
    const p=add(pos,[cos(yaw)*f*2+f*sin(i),3.34+f*5.11,2*f]);
    const r=(.334+f*.815)*(1-smooth(.74,1,f));
    g.ball(p,max(.001,r),'f9efd9',7,5,PAINT,.295);
  }
}
