// The postal circuit runs around an alpine caldera. Heights, path costs,
// shore foam, collision and the relief map all sample this same survey.
const EDGE=144, GRID=EDGE*2+1, CELLS=GRID*GRID,START=[0,0,62], RAIL_Y=7.4;
const idAt=(x,z)=>round(x)+EDGE+(round(z)+EDGE)*GRID;
const gx=i=>i%GRID-EDGE,gz=i=>floor(i/GRID)-EDGE;
const hz=(a,x,z)=>{
  x=clamp(x,-EDGE,EDGE-.001);z=clamp(z,-EDGE,EDGE-.001);
  let i=idAt(floor(x),floor(z));
  x-=floor(x); z-=floor(z);
  return mix(mix(a[i],a[i+1],x),mix(a[i+GRID],a[i+GRID+1],x),z);
};
const rail=a=>[-4+82*sin(a),RAIL_Y,29-53*cos(a)];
const railYaw=a=>atan2(82*cos(a),-53*sin(a));
const trackDistance=(x,z)=>abs(hypot((x+4)/82,(z-29)/53)-1)*67;
const places=[
  ['meadow',  0, 62, '云铃花坡','Bellflower Rise'],
  ['mill',   20, 42, '风信磨坊','Windsong Mill'],
  ['port',  -45, 33, '杏桃邮港','Apricot Quay'],
  ['falls', -38,-33, '流光瀑布','Prism Falls'],
  ['dome',   -4,-81, '摘星天文台','Starcap Observatory'],
  ['shrine', 64,-29, '绯灯神社','Ember Shrine'],
  ['balloon',-83,-19,'晴空气球港','Skysail Field'],
  ['depot',  -5, 91, '南风车站','Southwind Station'],
  ['oak',    87, 24, '蜜糖果园','Honey Orchard'],
  ['cove', -105, 44, '暮金海岸','Sundrop Coast']
];
const railStops=[0,.5*PI,PI,1.5*PI].slice(1);
const falls=[-23,0,-31], mill=[20,0,41], tower=[-43,0,26], shrine=[62,0,-35], dome=[-4,0,-87];
const harborHouses=[
  [-52,23,1.22,.3],[-51,32,1,-.9],[-56,14,.94,.25],[-59,25,.9,1.5],
  [-37,34,.83,-.27],[-30,36,.82,.09],[-63,22,.85,.32],[-48,15,.8,-.18],
  [-43,41,.82,2.7],[29,43,.83,-.72],[37,34,.88,-.2],[80,36,.88,1.31],
  [89,20,.86,.12],[-79,39,.83,2.6],[6,90,.9,.28],[-18,88,.71,.48]
];
const postboxes=[[3,58],[-42,32],[52,-25],[-9,-80],[-80,-19],[19,48],[-6,87],[-37,-35]];
function createIsland(){
  const heights=new Float32Array(CELLS),roads=new Float32Array(CELLS).fill(30);
  const shade=new Float32Array(CELLS).fill(1),blocked=new Uint8Array(CELLS),obstacles=[],trails=[];
  const ground=(x,z)=>hz(heights,x,z),road=(x,z)=>hz(roads,x,z);
  const on=(x,z,h=0)=>[x,ground(x,z)+h,z];
  function trail(knots,loop=false,width=1){
    const points=[],stop=knots.length-(loop?0:1);
    const knot=i=>knots[loop?wrap(i,knots.length):clamp(i,0,stop)];
    for(let k=0;k<stop;k++){
      const [a,b,c,d]=[k-1,k,k+1,k+2].map(knot),n=round(hypot(c[0]-b[0],c[1]-b[1])*5);
      for(let j=0;j<n;j++){
        const t=j/n;
        const q=i=>b[i]+.5*t*(c[i]-a[i]+t*(2*a[i]-5*b[i]+4*c[i]-d[i]+t*(3*(b[i]-c[i])+d[i]-a[i])));
        const x=q(0),z=q(1);points.push([x,z]);
        for(let l=round(z)-4;l<=z+4;l++)for(let m=round(x)-4;m<=x+4;m++){
          const i=idAt(m,l);roads[i]=min(roads[i],hypot(x-m,z-l)/width);
        }
      }
    }
    trails.push(points);
  }
  trail([[0,62],[1,56],[8,52],[15,46],[15,40],[26,35],[38,28],[49,18],[53,6],[48,-7],
    [51,-19],[61,-26],[57,-43],[43,-52],[26,-50],[9,-55],[-6,-65],[-22,-61],[-37,-50],
    [-43,-36],[-51,-24],[-62,-14],[-65,1],[-61,15],[-55,19],[-47,23],[-46,32],
    [-42,37],[-33,41],[-21,44],[-11,52],[-2,56]],true);
  trail([[0,62],[-4,70],[-7,77],[-4,85],[3,93]]);
  trail([[28,34],[42,44],[57,42],[72,30],[81,28],[91,35]]);
  trail([[61,-26],[79,-27],[90,-11],[94,2],[91,16],[82,28]]);
  trail([[-62,-14],[-77,-20],[-88,-14],[-94,0],[-92,14],[-85,27],[-82,36],[-75,44],[-56,39],[-46,32]]);
  trail([[-6,-65],[1,-72],[-7,-78],[-4,-82]]);
  trail([[-43,-36],[-38,-33],[-34,-31]],false,.7);
  trail([[48,-7],[62,-14],[61,-26],[62,-35]],false,.9);
  trail([[-4,85],[-26,85],[-48,74],[-65,57],[-75,44]],false,.84);
  trail([[-4,85],[28,81],[59,69],[67,51],[72,30]],false,.85);
  trail([[-82,36],[-89,39],[-96,41],[-106,44],[-114,43]],false,.84);
  trail([[84,29],[87,24],[90,24],[93,26]],false,.78);
  const plateaus=[[0,62,12.15,3,9],[20,41,10.3,4,10],[-43,26,3.4,4,8],[-4,-87,30,6,15],
    [62,-35,13,12,20],[-82,-19,10,8,14],[-38,-33,3.2,4,8],[-4,87,6,7,11],
    [-85,29,6,6,9],[78,29,6,6,10],[89,20,6,5,10],[93,25,5.88,3.4,5.9]];
  for(let i=0;i<CELLS;i++){
    const x=gx(i),z=gz(i),hill=(a,b,w,d)=>exp(-(((x-a)/w)**2+((z-b)/d)**2));
    const n=noise(x*.055,z*.055),r=noise(x*.16,z*.16),crags=noise(x*.29,z*.33);
    const edge=1-hypot(x/127,(z+1)/119)+.11*(n-.5)+.035*(r-.5)-.12*hill(-89,63,20,16)-.08*hill(95,-51,21,22);
    const lake=hypot((x+7)/50,z/34)-1+.09*(n-.5)+.033*(r-.5)+.28*hill(-42,17,13,17);
    const ridge=hill(-4,-84,47,30);
    const base=2.9+n*3+r*.85+crags*.27
      +7.7*hill(0,65,26,18)+4*hill(19,42,16,12)+5*hill(67,-33,22,28)
      +4.3*hill(-82,-18,25,23)+27*ridge+10*hill(96,-20,18,21)+10*hill(-76,-55,17,19)
      +4*hill(-61,64,25,10)+4*hill(54,65,13,20);
    const cliff=smooth(-29,-38,z)*smooth(15,6,abs(x+23))*smooth(-76,-51,z);
    let h=min(base,edge*72,lake*21);
    h=mix(h,6.05,(1-smooth(1.9,7,trackDistance(x,z)))*smooth(2,5,h));
    h=mix(h,21+3*n,cliff);
    h+=ridge*2.6*(n+r+crags-1.5);
    for(const [a,b,y,u,v] of plateaus){
      if(abs(x-a)>v||abs(z-b)>v)continue;
      h=mix(h,y,1-smooth(u,v,hypot(x-a,z-b)));
    }
    const track=trackDistance(x,z);
    h=mix(h,7.166,(1-smooth(1.63,5.8,track))*smooth(2.1,5,h));
    heights[i]=max(-6,h);
  }
  // A modest clearing under each building, with no cliff at the footprint.
  for(const [a,b,s] of harborHouses){
    const h=max(2.7,ground(a,b));
    for(let x=a-6;x<=a+6;x++)for(let z=b-6;z<=b+6;z++){
      const i=idAt(x,z);heights[i]=mix(h,heights[i],smooth(2.4*s,5.4*s,hypot(x-a,z-b)));
    }
  }
  function obstacle(p,r,h,cover=true){
    const [x,y,z]=p;
    if(cover)obstacles.push({x,y,z,r,h});
    for(let l=round(z-r*2-1);l<=z+r*2+1;l++)for(let m=round(x-r*2-1);m<=x+r*2+1;m++){
      const i=idAt(m,l),d=hypot(x-m,z-l);
      if(cover&&d<r+.35)blocked[i]=1;
      shade[i]=min(shade[i],mix(.62,1,smooth(r*.6,max(1.7,r*1.8),d)));
    }
  }
  const walkable=(x,z)=>abs(x)<EDGE-1&&abs(z)<EDGE-1&&ground(x,z)>.1&&!blocked[idAt(x,z)];
  function clearView(a,b,margin=.18){
    const dir=sub(b,a),d=hypot(...dir);
    for(let t=1;t<d-.45;t+=max(.6,d/170)){
      const p=along(a,dir,t/d);
      if(ground(p[0],p[2])>p[1]+margin)return false;
    }
    for(const o of obstacles){
      if(xz(b,[o.x,0,o.z])<o.r+1)continue;
      const t=clamp(((o.x-a[0])*dir[0]+(o.z-a[2])*dir[2])/(dir[0]**2+dir[2]**2+.0001));
      if(t*d<.2||t>.99)continue;
      const p=along(a,dir,t);
      if(p[1]<o.y+o.h&&p[1]>o.y-.4&&hypot(p[0]-o.x,p[2]-o.z)<o.r)return false;
    }
    return true;
  }
  return {heights,roads,shade,blocked,obstacles,trails,ground,road,on,obstacle,walkable,clearView};
}

function terrainBatch(w){
  const b=new Batch(CELLS);
  for(let i=0;i<CELLS;i++){
    const x=gx(i),z=gz(i),y=w.heights[i],k=noise(x*.13,z*.13),n=noise(x*.058,z*.059);
    const normal=unit([w.ground(x-1,z)-w.ground(x+1,z),2,w.ground(x,z-1)-w.ground(x,z+1)]);
    let c=blend('408f66','b8d84b',n*.69+.47*k);
    c=blend(c,'2b7d67',smooth(.3,.98,n)*smooth(30,-35,z)*.6);
    c=blend(c,'d89846',smooth(38,72,x)*smooth(11,-28,z)*(.48+.5*k));
    c=blend(c,'65778a',smooth(.89,.47,normal[1]));
    c=blend(c,'efe1ad',smooth(2,.45,y));
    c=blend(c,'def1ff',smooth(19,26,y+4*k));
    c=blend(c,'3cbea9',smooth(.4,-1.4,y));
    const trail=(1-smooth(.98,1.95,w.roads[i]+(k-.5)*.4))*smooth(.18,1.2,y);
    c=blend(c,blend('e4ad6e','ffdf9b',n),trail);
    b.vertex([x,y,z],normal,tint(c,w.shade[i]*(.94+.09*hash(x,z))),EARTH,trail,y);
    if(i>=GRID&&x>-EDGE)b.face(i-1-GRID,i-1,i,i-GRID);
  }
  return b;
}

// A binary heap drives A* on the actual relief. Footpaths cost less than
// cross-country walks. No diagonal cutting through buildings or water.
function route(w,start,target){
  function snap(p,range){
    let best=Infinity,cell=-1;
    for(let z=round(p[2])-range;z<=round(p[2])+range;z++)for(let x=round(p[0])-range;x<=round(p[0])+range;x++){
      const d=(p[0]-x)**2+(p[2]-z)**2;
      if(d<best&&w.walkable(x,z)){cell=idAt(x,z);best=d}
    }
    return cell;
  }
  const first=snap(start,5),last=snap(target,9);
  if(first<0||last<0)return [];
  const open=[],prev=new Int32Array(CELLS).fill(-1),cost=new Float64Array(CELLS).fill(Infinity);
  function offer(i,value){
    let k=open.length;
    while(k&&open[(k-1)>>1][1]>value){open[k]=open[(k-1)>>1];k=(k-1)>>1}
    open[k]=[i,value];
  }
  function take(){
    const i=open[0][0],tail=open.pop();
    if(open.length){
      let k=0;
      while(2*k+1<open.length){
        let j=2*k+1;
        if(j+1<open.length&&open[j+1][1]<open[j][1])j++;
        if(open[j][1]>=tail[1])break;
        open[k]=open[j];k=j;
      }
      open[k]=tail;
    }
    return i;
  }
  cost[first]=0;offer(first,0);
  const valid=i=>w.heights[i]>.25&&!w.blocked[i];
  while(open.length){
    const i=take();
    if(i===last){
      const line=[];
      for(let j=last;j!==first;j=prev[j])line.push([gx(j),w.heights[j],gz(j)]);
      return line.reverse();
    }
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const j=i+a+b*GRID;
      if((!a&&!b)||!valid(j)||a&&b&&(!valid(i+a)||!valid(i+b*GRID)))continue;
      const slope=abs(w.heights[i]-w.heights[j]);
      if(slope>1.28)continue;
      const g=cost[i]+(a&&b?1.4143:1)*(1+.26*min(3.7,w.roads[j])+slope*.6);
      if(g>=cost[j])continue;
      cost[j]=g;prev[j]=i;offer(j,g+hypot(gx(j)-gx(last),gz(j)-gz(last)));
    }
  }
  return [];
}
