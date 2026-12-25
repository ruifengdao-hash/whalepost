const HOME_YAW=.056,HOME_PITCH=-.119;
function homeAngle(){return innerWidth<innerHeight*.92?-.085:HOME_YAW}
function newTrip(world){
  return {
    world,mode:'play',time:3.93,hour:10.62,train:9.6,trainPause:0,station:null,
    p:{pos:world.on(0,62),bearing:.176,speed:0,stride:.06,air:false,bank:0,riding:false,whale:false,
       vx:0,vy:0,vz:0,wing:0,airTime:0,landing:0,drop:false,clearance:0},
    fox:{pos:world.on(.926,61.52),bearing:-2.602,run:0},
    path:[],custom:null,visits:[0],pin:0,sent:[],filed:{},best:[],photos:[],talked:[],
    yaw:homeAngle(),pitch:HOME_PITCH,distance:6.115,aim:HOME_YAW,tilt:0,zoom:1,filter:0,
    selfie:false,hold:false,dirty:true,quality:2,muted:false,grid:true,started:false,autoFollow:true,steer:null,
    finale:false,staged:false,toast:'',toastTime:0,place:0,called:null,walked:0,flown:0,rode:0
  };
}
function nearestStation(pos){
  return stationData.reduce((a,b)=>xz(a.platform,pos)<xz(b.platform,pos)?a:b);
}
function floorAt(w,x,z){
  let h=w.ground(x,z);
  if(h>4.6)h=max(h,mix(h,7.34,smooth(1.65,1.27,trackDistance(x,z))));
  for(const st of stationData){
    if(xz(st.platform,[x,0,z])>8.7)continue;
    const off=sub([x,0,z],st.platform),dx=abs(dot(right(st.yaw),off)),dz=abs(dot(forward(st.yaw),off));
    if(dx<2.46&&dz<6.89)h=max(h,7.538);
  }
  return h;
}
const footAt=(w,x,z)=>[x,floorAt(w,x,z),z];
function safeLanding(s){
  const w=s.world,[x,,z]=s.p.pos;
  if(w.walkable(x,z))return footAt(w,x,z);
  let best=Infinity,p;
  for(let j=0;j<w.heights.length;j++){
    if(w.heights[j]<.65||w.blocked[j])continue;
    const d=(gx(j)-x)**2+(gz(j)-z)**2;
    if(d<best){best=d;p=footAt(w,gx(j),gz(j))}
  }
  return p;
}
function replaceFox(s){
  const [x,,z]=s.p.pos;
  s.fox={pos:footAt(s.world,x+.84,z+.45),bearing:s.p.bearing,run:0};s.called=null;
}
function gliding(s){
  const p=s.p;
  if(p.air){p.drop=!p.drop;return}
  const high=p.whale||p.riding;
  if(p.whale){p.whale=false;s.distance=6.115}
  p.riding=false;s.path=[];s.custom=null;s.called=null;
  p.air=true;p.vy=high?2.05:5.74;p.airTime=0;p.drop=false;p.landing=0;
  p.launchPitch=s.pitch;p.climbing=false;p.overWater=false;p.course=s.steer?.base??s.yaw;
  soundFX('wind');
}
// Hold to climb. Without lift the wing sinks, with enough inertia for
// banking and a short flare just above the ground. Never warp to shore.
function flightSurface(w,x,z){
  const h=w.ground(x,z);
  let land=w.walkable(x,z),height=land?floorAt(w,x,z):max(.81,h+.42);
  if(trackDistance(x,z)<1.69&&h<4.6){height=max(height,8.81);land=false}
  for(const o of w.obstacles){
    if((o.x-x)**2+(o.z-z)**2>o.r*o.r)continue;
    height=max(height,o.y+o.h+.56);land=false;
  }
  return {height,land,water:h<=.1};
}
function fly(s,m,dt,dx,dz){
  const p=s.p,w=s.world,[x,y,z]=p.pos,photo=s.mode==='camera';
  let u=clamp(x+dx,-133,133),b=clamp(z+dz,-133,133);
  // Slide along walls when the wing is too low to clear a roof.
  const pass=(a,b)=>flightSurface(w,a,b).height<=y+.23;
  if(!pass(u,z)){u=x;p.vx=0}
  if(!pass(u,b)){b=z;p.vz=0}
  const surface=flightSurface(w,u,b);
  let height=y;
  if(!photo){
    p.airTime+=dt;
    p.climbing=!!m.climb;
    if(p.climbing)p.drop=false;
    const rising=p.climbing||p.airTime<.32&&!p.drop;
    const gap=y-surface.height;
    const target=rising?min(8.71,max(0,(54-y)*3.6)):-(p.drop?8.13:2.12)*(.48+.52*smooth(.13,2.3,gap));
    const response=!rising&&p.vy>0?11:6.35;
    p.vy=mix(p.vy,target,1-exp(-dt*response));
    height=min(54,y+p.vy*dt);
    if(height>=54)p.vy=0;
    if(p.airTime<.62&&!s.dragLook&&!m.tilt&&!s.manualTurn)
      s.pitch=mix(p.launchPitch??s.pitch,-.252,smooth(0,.62,p.airTime));
  }
  p.overWater=surface.water;p.clearance=max(0,height-max(0,w.ground(u,b)));
  s.flown+=hypot(u-x,b-z);
  if(height<=surface.height&&p.vy<=0&&!photo){
    height=surface.height;p.vy=0;
    if(surface.land){
      p.air=p.drop=p.climbing=false;p.landing=1;p.clearance=0;
      p.vx*=.39;p.vz*=.39;p.pos=[u,height,b];
      replaceFox(s);soundFX('step');s.dirty=true;
      return;
    }
  }
  p.pos=[u,height,b];
}
function board(s,st){
  s.p.air=false;s.p.riding=true;s.p.vy=s.p.wing=s.p.bank=0;s.trainPause=2.25;
  s.train=st.at+6.113;s.station=st;s.yaw=st.yaw-PI*.35;s.pitch=-.222;
  stopWalking(s);ride(s,0);soundFX('bell');
}
function leaveTrain(s){
  const p=s.p,st=nearestStation(p.pos);
  if(xz(p.pos,st.platform)<8.3){
    p.pos=footAt(s.world,st.platform[0],st.platform[2]);p.riding=false;
    s.yaw=st.yaw+PI*.5;replaceFox(s);soundFX('step');
  }else gliding(s);
}
function ride(s,dt){
  if(s.trainPause>0)s.trainPause=max(0,s.trainPause-dt);
  else{
    s.station=null;
    let d=dt*8.39;
    for(const st of stationData){
      const to=wrap(st.at+6.113-s.train,trackLength);
      if(to>.00001&&to<=d){d=to;s.station=st;s.trainPause=4.8;soundFX('bell');break}
    }
    s.train=wrap(s.train+d,trackLength);if(s.p.riding)s.rode+=d;
  }
  if(s.p.riding){
    const seat=trainPose(s.train-6.113);
    if(s.p.railYaw!==undefined&&dt)s.yaw+=delta(s.p.railYaw,seat.yaw);
    s.p.railYaw=seat.yaw;s.p.pos=add(seat.pos,[0,.991,0]);s.p.bearing=seat.yaw;
  }
}
function stopWalking(s){s.path=[];s.custom=null;s.p.speed=s.p.vx=s.p.vz=0;s.steer=null}
function walkTo(s,target,personal=false){
  const w=s.world,p=s.p;
  const aboard=p.air||p.riding||p.whale,origin=aboard?safeLanding(s):p.pos;
  const trail=route(w,origin,target);
  if(!trail.length&&xz(origin,target)>2.1){say(s,tr('这里走不到，空格打开滑翔翼','No footpath here. Try gliding with Space.'));return false}
  if(aboard){p.pos=origin;p.air=p.riding=p.whale=false;p.vy=p.bank=p.wing=0;replaceFox(s)}
  s.path=trail;s.custom=personal&&trail.length?trail.at(-1):null;s.called=null;
  if(trail.length)s.manualTurn=0;
  return true;
}
function turnTo(s,b,immediate=false){
  const d=sub(b,s.p.pos),a=atan2(d[0],-d[2]);
  if(immediate)s.yaw=a;
  else s.yaw+=delta(s.yaw,a)*.077;
}
// A/D steer continuously. The heading is integrated in radians per second,
// independently of frame rate, key repeat and camera follow. Touch and
// viewfinder movement retain their directional, camera-relative gestures.
function steering(s,m,dt){
  const p=s.p,active=hypot(m.x,m.z)>=.08;
  if(s.mode==='camera'){
    s.steer=null;
    return active?forward(s.aim+atan2(m.x,m.z)):V0;
  }
  if(!active){
    s.steer=null;
    return p.air?forward(p.course??s.yaw):V0;
  }
  if(m.stick){
    if(!s.steer?.stick||s.dragLook||m.turn)s.steer={base:s.yaw,stick:true};
    return forward(s.steer.base+atan2(m.x,m.z));
  }
  if(!s.steer||s.steer.stick)s.steer={base:s.yaw,rate:0,reverse:false};
  const helm=s.steer;
  if(s.dragLook||m.turn){helm.base=s.yaw;helm.reverse=false}
  if(m.x){
    if(!helm.rate&&helm.reverse)helm.base=p.air?p.course:s.yaw;
    helm.reverse=false;
    const rate=clamp(m.x,-1,1)*(p.air?1.53:1.87);
    if(rate*helm.rate<0)helm.rate=0;
    helm.rate=mix(helm.rate,rate,1-exp(-dt*19));
    const arc=helm.rate*dt;
    helm.base+=arc;
    if(s.autoFollow&&!s.dragLook&&!m.turn)s.yaw+=arc;
  }else{
    helm.rate=0;
    if(m.z<0&&!helm.reverse){helm.base+=PI;helm.reverse=true}
    if(m.z>0&&helm.reverse){helm.base=s.yaw;helm.reverse=false}
  }
  return forward(helm.base);
}
// A postbox or sign occupies a whole navigation cell. When a held key
// pushes into its flat side, spend the blocked step towards the nearer
// corner. Large solids, cliffs and water still stop the traveler.
function walkStep(w,x,z,dx,dz){
  const safe=(a,b)=>w.walkable(a,b)&&abs(w.ground(a,b)-w.ground(x,z))<.42;
  let u=safe(x+dx,z)?x+dx:x,b=safe(u,z+dz)?z+dz:z;
  const stride=hypot(dx,dz);
  if(!stride||hypot(u-x,b-z)>.57*stride)return [u,b];
  const i=idAt(x+dx,z+dz);
  if(!w.blocked[i])return [u,b];
  const ox=gx(i),oz=gz(i);
  if(!w.obstacles.some(o=>o.r<=.6&&hypot(ox-o.x,oz-o.z)<o.r+.35))return [u,b];
  if(abs(dx)>abs(dz)){
    const side=Math.sign(z-oz)||Math.sign(dz)||1;
    if(safe(x,z+side*stride))return [x,z+side*stride];
  }else{
    const side=Math.sign(x-ox)||Math.sign(dx)||1;
    if(safe(x+side*stride,z))return [x+side*stride,z];
  }
  return [u,b];
}
function stepPlayer(s,m,dt){
  const w=s.world,p=s.p;
  if(p.riding||p.whale)return;
  const photo=s.mode==='camera';
  let v=steering(s,m,dt);
  const cruising=p.air&&!photo&&hypot(m.x,m.z)<.08;
  if(p.air&&!photo){
    p.course??=s.yaw;
    if(!cruising){
      const angle=atan2(v[0],-v[2]);
      p.course+=clamp(delta(p.course,angle),-dt*2.45,dt*2.45);
    }
    v=forward(p.course);
  }
  if(v!==V0){s.path=[];s.custom=null;s.called=null}
  while(s.path.length&&xz(p.pos,s.path[0])<.123)s.path.shift();
  if(s.path.length&&!photo){
    v=sub(s.path[0],p.pos);v[1]=0;
    if(s.manualTurn<=0){
      const dir=sub(s.path[min(7,s.path.length-1)],p.pos);
      s.yaw+=delta(s.yaw,atan2(dir[0],-dir[2]))*(1-exp(-dt*3.36));
      s.pitch=mix(s.pitch,-.243,1-exp(-dt*4));
    }
  }
  const mag=hypot(...v);
  const moving=mag>.005;
  v=unit(v);
  const power=m.stick&&!s.path.length?clamp(hypot(m.x,m.z)):1;
  const flightSpeed=cruising?4.35:m.run?15.4:m.stick?mix(4.35,10.42,power):m.z?10.42:7.2;
  const speed=!moving?0:photo?2.24*power:p.air?flightSpeed:s.path.length?5.968:(m.run?8.66:4.6)*power;
  // Release stops a walk. A glider retains its course and bleeds excess
  // airspeed gradually, so it can never hover during ordinary flight.
  const ramp=!moving||s.path.length?1:1-exp(-dt*(cruising&&p.speed>4.35?1.68:p.air?6.2:15));
  if(p.air&&!photo||s.steer?.rate||moving&&dot([p.vx,0,p.vz],v)>p.speed*.68){
    const pace=mix(hypot(p.vx,p.vz),speed,ramp);
    p.vx=v[0]*pace;p.vz=v[2]*pace;
  }else{
    p.vx=mix(p.vx,v[0]*speed,ramp);p.vz=mix(p.vz,v[2]*speed,ramp);
  }
  p.speed=moving?hypot(p.vx,p.vz):p.speed*exp(-dt*15);
  if(!moving&&p.speed<.046)p.speed=0;
  p.wing=clamp(p.wing+(p.air?2.56:-3.39)*dt);
  p.landing=max(0,p.landing-3.23*dt);
  let lean=0;
  if(moving){
    const a=atan2(v[0],-v[2]),diff=delta(p.bearing,a);
    p.bearing+=clamp(diff*(1-exp(-dt*(p.air?6.71:11))),-dt*8.82,dt*8.82);
    lean=clamp(-diff*(p.air?.68:.085)-(s.steer?.rate||0)*(p.air?.156:.026),p.air?-.53:-.083,p.air?.53:.083);
    if(s.steer&&s.autoFollow&&!s.dragLook&&!m.turn){
      let error=delta(s.yaw,a);
      if(abs(error)>PI-.0001&&delta(s.yaw,p.bearing)>0)error=PI;
      const turn=error*(1-exp(-dt*(p.air?4.9:6.8)));
      s.yaw+=clamp(turn,-dt*4.55,dt*4.55);
      if(!m.tilt)s.pitch=mix(s.pitch,clamp(s.pitch,-.46,-.087),1-exp(-dt*3));
    }
  }
  p.bank=mix(p.bank,lean,1-exp(-dt*(p.air?6.8:10)));
  const [x,,z]=p.pos;
  const dx=p.vx*dt,dz=p.vz*dt;
  if(p.air){
    fly(s,m,dt,dx,dz);
  }else{
    let u=x,b=z;
    if(s.path.length&&!photo){
      // A* has already checked both side cells of every diagonal.
      u+=dx;b+=dz;
      if(s.path.length===1&&hypot(s.path[0][0]-u,s.path[0][2]-b)<.16){
        stopWalking(s);
        if(xz([u,0,b],destination(s,w))<2)turnTo(s,targetOf(s,active(s).id),true);
        say(s,tr('到了 · 按 C 举起相机','Arrived · C to raise the camera'));
      }
    }else if(moving)[u,b]=walkStep(w,x,z,dx,dz);
    p.pos=footAt(w,u,b);
    const moved=hypot(u-x,b-z);s.walked+=moved;
    const phase=floor(p.stride/PI);p.stride+=moved*3.799;
    if(moved>0&&phase!==floor(p.stride/PI))soundFX('step');
    if(!moving)p.stride=mix(p.stride,round(p.stride/PI)*PI,1-exp(-dt*11));
  }
  const distance=hypot(p.pos[0]-x,p.pos[2]-z);
  if(moving&&!s.path.length&&distance<speed*dt*.18){
    s.blockedTime=(s.blockedTime||0)+dt;
    if(s.blockedTime>=.38&&!s.blockHint){
      s.blockHint=true;
      const coast=!p.air&&w.ground(x+v[0],z+v[2])<=.1;
      say(s,p.air?tr('前方受阻 · 按住空格升高或换个方向','Blocked · Hold Space to climb or change direction'):
        coast?tr('到水边了 · 按住空格飞过去','Water ahead · Hold Space to fly across'):
        tr('前方受阻 · 绕行或按住空格起飞','Blocked · Turn or hold Space to fly'));
    }
  }else{s.blockedTime=0;s.blockHint=false}
}
function callPip(s){
  if(s.p.whale){s.fox.bearing=s.aim+PI;soundFX('call');return}
  if(s.p.air||s.p.riding){say(s,tr('小柚在地面等你','Pip is waiting on land.'));return}
  const a=s.mode==='camera'?s.aim:s.yaw,w=s.world;
  for(const d of [4.73,3.85,3.28,2.41]){
    for(const k of [-.68,.74,.02,-1.32,1.48]){
      const [x,,z]=along(along(s.p.pos,forward(a),d),right(a),k);
      if(w.walkable(x,z)&&w.road(x,z)<2.92){
        s.called=footAt(w,x,z);s.hold=false;soundFX('call');return;
      }
    }
  }
  say(s,tr('换个开阔些的地方吧','Try calling from open ground.'));
}
function followFox(s,dt){
  const p=s.p,f=s.fox;if(p.air||p.riding||p.whale)return;
  const to=s.called||(xz(f.pos,p.pos)>1.86||f.run>.12?
    along(along(p.pos,forward(p.bearing),-.83),right(p.bearing),.74):f.pos);
  const d=xz(f.pos,to);
  const a=sub(d>.121?to:p.pos,f.pos),yaw=atan2(a[0],-a[2]);
  if(d>0||s.called)f.bearing+=delta(f.bearing,yaw)*(1-exp(-dt*9));
  const step=min(d,(s.called?7.22:max(4.8,p.speed*1.34))*dt);
  f.run=mix(f.run,d>.104?1:0,1-exp(-dt*14));
  if(d>.005){
    const [x,,z]=vMix(f.pos,to,step/d);
    if(s.world.ground(x,z)>.12)f.pos=footAt(s.world,x,z);
    else if(s.world.walkable(to[0],to[2]))f.pos=to;
  }
}
function update(s,m,dt){
  if(s.mode!=='camera'&&s.mode!=='play'||s.staged||!s.started)return;
  s.manualTurn=max(0,(s.manualTurn||0)-dt);
  if(s.mode==='play'){
    s.yaw+=m.turn*dt*1.915;s.pitch=clamp(s.pitch+m.tilt*dt*1.28,-1.166,.41);
    if(m.turn)s.manualTurn=2.3;
  }else{
    s.aim+=m.turn*dt*1.48/s.zoom;s.tilt=clamp(s.tilt+m.tilt*dt*1.35/s.zoom,-1.467,1.467);
  }
  if(!s.hold){
    s.time+=dt;s.hour=wrap(s.hour+dt/22.5,24);
    ride(s,dt);if(s.p.whale)rideWhale(s);
    stepPlayer(s,m,dt);followFox(s,dt);
    const place=nearestPlace(s.p.pos);s.place=place;
    const a=places[place];
    if(!s.p.whale&&!s.visits.includes(place)&&hypot(a[1]-s.p.pos[0],a[2]-s.p.pos[2])<16){
      s.visits.push(place);say(s,tr('发现 · ','Discovered · ')+placeName(place));soundFX('bell');saveTrip(s);
    }
  }
}
function locateClick(w,cam,x,y){
  const ray=cam.ray(x,y);
  for(let i=.35;i<=210;i+=.235){
    const q=along(cam.eye,ray,i);
    if(q[1]<max(0,w.ground(q[0],q[2])))return q;
  }
}
// Try to maintain a clear boom over slopes, then retract before a wall.
function followCamera(s,portrait){
  const w=s.world,p=s.p,offset=portrait?.89:.382;
  s.cutaway=false;
  if(p.whale){
    const target=add(p.pos,[0,.55,0]);
    return along(target,forward(s.yaw,min(-.114,s.pitch)),-s.distance*2.49);
  }
  const dir=forward(s.yaw),r=right(s.yaw),d=s.distance*(p.riding?1.11:1+.34*smooth(0,1,p.wing));
  const from=add(p.pos,[0,1.26,0]);let eye=along(along(p.pos,dir,-d),r,offset);
  eye[1]+=max(1.04,1.719+d*.118-Math.tan(s.pitch)*d);
  const ray=sub(eye,from);
  for(const o of w.obstacles){
    // A low post in front of the traveler must never push the camera
    // into their head. Only a solid behind them can retract the boom.
    if(o.h<2.3)continue;
    const t=clamp(((o.x-from[0])*ray[0]+(o.z-from[2])*ray[2])/(d*d+offset*offset));
    if(t===0)continue;
    const near=along(from,ray,t),side=hypot(near[0]-o.x,near[2]-o.z);
    if(near[1]<o.y+o.h+.35&&side<o.r+.54){
      const edge=t-sqrt((o.r+.54)**2-side**2)/d;
      const k=clamp(edge,3.38/d,1);
      if(edge<k)s.cutaway=true;
      if(xz(eye,from)>d*k)eye=along(from,ray,k);
    }
  }
  eye[1]=max(w.ground(eye[0],eye[2])+.56,eye[1]);
  return eye;
}
function camera(s){
  const aspect=innerWidth/innerHeight,portrait=aspect<.92;
  if(s.mode==='camera'){
    let eye=add(s.p.pos,[0,1.469,0]);
    if(s.selfie){
      eye=along(along(eye,forward(s.aim),-3.383),right(s.aim),.646);
      eye[1]=max(eye[1],s.world.ground(eye[0],eye[2])+.685);
    }
    const fov=2*Math.atan((portrait?.893:.603)/s.zoom);
    return lens(eye,s.aim,s.tilt,fov,aspect);
  }
  const cam=lens(followCamera(s,portrait),s.yaw,s.p.whale?min(-.114,s.pitch):s.pitch,portrait?1.22:1.014,aspect);
  if(s.cutaway)cam.clearance=cam.project(add(s.p.pos,[0,1.16,0])).depth-.35;
  return cam;
}
function focus(s,wait=false){
  const id=active(s).id,p=s.p.pos;
  const side=detour(s);
  if(side){
    const d=sub(side.subject,p);
    s.aim=atan2(d[0],-d[2]);s.tilt=atan2(d[1]-1.47,hypot(d[0],d[2]));
    s.zoom=side.id===18?1.46:1;s.dirty=true;return;
  }
  if(wait&&id===4&&!s.p.riding){
    s.train=wrap(hypot(p[0]+49,p[2]+27)<15?-16:nearestStation(p).at+6.113,trackLength);
    s.trainPause=3.82;s.dirty=true;soundFX('bell');
  }
  const a=targetOf(s,id),dx=a[0]-p[0],dz=a[2]-p[2],d=hypot(dx,dz);
  s.aim=atan2(dx,-dz);s.tilt=clamp(atan2(a[1]-p[1]-1.47,d),-1.28,1.28);
  const portrait=innerWidth<innerHeight;
  s.zoom=clamp(d/[1,37,17,25,22,19,14,14][id],1,4.86);
  if(id===1&&portrait)s.zoom=.72;
  if(id===2&&d<22){s.tilt-=.084;s.zoom=.76;callPip(s)}
  if(id===3&&d<19){s.zoom=.75;s.tilt-=.111}
  if(id===6&&d<15)s.zoom=.89;
  if(id===4&&wait)s.zoom=max(.91,s.zoom*.83);
  if(s.selfie){s.zoom=.99;s.tilt=.068}
  s.dirty=true;
}
