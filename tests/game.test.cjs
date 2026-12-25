// Run with node --test tests/game.test.cjs. No browser or package download needed.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=path.join(__dirname,'..','game','src');
const memory=new Map();
const page=vm.createContext({
  innerWidth:1280,innerHeight:720,URLSearchParams,location:{search:'?lang=zh'},navigator:{language:'zh-CN'},
  performance:{now:()=>clock},window:{},document:{getElementById:()=>null},
  localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
});
let clock=1;
for(const name of ['geometry','island','letters','travel','darkroom','controls','stops','traveler','whales','rail','village','highlands','flora','life','sound','hud']){
  vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),page,{filename:name+'.js'});
}
const game=vm.runInContext(`(()=>{
  const world=createIsland();
  buildHamlets(world,new Batch(180000));
  return {world,places,letters,stationData,trackLength,create:()=>newTrip(world),route,stepPlayer,update,gliding,board,
    leaveTrain,interaction,bindGame,assess,saveTrip,restoreTrip,walkTo,footAt,delta,xz,ride,rideWhale};
})()`,page);
const {world:w,xz}=game;
page.layout=page.refreshHud=()=>{};
function setup(){
  clock=1;
  const listeners={};
  const listen=(name,fn)=>{listeners[name]=fn};
  page.document.hidden=false;page.document.addEventListener=listen;page.window.addEventListener=listen;
  const canvas={addEventListener:listen,focus(){page.document.activeElement=this}};
  const s=game.create();s.preview=true;s.muted=true;
  const controls=game.bindGame(s,canvas,{});
  const event=(type,props={})=>{
    const e={type,timeStamp:clock,target:canvas,preventDefault(){this.prevented=true},...props};
    listeners[type](e);return e;
  };
  const key=(code,props={})=>event('keydown',{code,...props});
  const up=(code,props={})=>event('keyup',{code,...props});
  function elapse(ms,frames=1){
    if(!frames){clock+=ms;return}
    for(let i=0;i<frames;i++){clock+=ms/frames;controls.advance()}
  }
  return {s,controls,key,up,event,elapse};
}
for(const flying of [false,true]){
  for(const chord of ['W','A','S','D','WA','WD','SA','SD']){
    test((flying?'glide ':'walk ')+chord+' keeps moving and steering until release',()=>{
      const {s,elapse,key,up}=setup();
      if(flying){key('Space');elapse(620,42)}
      const start=s.p.pos,yaw=s.yaw,codes=[...chord].map(l=>'Key'+l);
      for(const code of codes)assert.ok(key(code).prevented);
      elapse(400,29);const a=s.p.pos,turn1=s.yaw-yaw;
      for(const code of codes)key(code,{repeat:true});
      elapse(470,3);const b=s.p.pos,turn2=s.yaw-yaw;
      elapse(480,36);const c=s.p.pos,turn3=s.yaw-yaw;
      const sign=+chord.includes('D')-chord.includes('A');
      if(sign){
        assert.ok(turn1*sign>.36);assert.ok((turn2-turn1)*sign>.5);assert.ok((turn3-turn2)*sign>.5);
        elapse(3750,225);
        assert.ok((s.yaw-yaw)*sign>Math.PI*2);
      }
      const release=s.p.pos,heading=s.yaw;
      for(const code of codes)up(code);
      elapse(500,30);
      for(const d of [xz(start,a),xz(a,b),xz(b,c)])assert.ok(d>(flying?2:1),'continuous displacement '+d);
      assert.equal(s.yaw,heading);assert.equal(s.p.air,flying);
      if(flying){
        assert.ok(xz(s.p.pos,release)>2);
        elapse(2700,125);assert.ok(Math.abs(s.p.speed-4.35)<.05);
      }else{
        assert.equal(xz(s.p.pos,release),0);assert.equal(s.p.vx,0);assert.equal(s.p.vz,0);
      }
    });
  }
}
test('the same hold lasts 2.2 seconds even when paint skips both key events',()=>{
  const distances=[0,3,12,66,132,360].map(n=>{
    const {s,elapse,key,up}=setup();
    key('KeyW');elapse(2200,n);up('KeyW');const d=s.walked;
    elapse(500);assert.equal(s.walked,d);return d;
  });
  assert.ok(Math.min(...distances)>9.7);
  assert.ok(Math.max(...distances)-Math.min(...distances)<.03,distances);
});
test('physical IME keys, missing code, capital letters, legacy key and missed initial down',()=>{
  for(const props of [{code:'KeyW',key:'Process',isComposing:true},{key:'w'},{key:'W',code:'Unidentified'},
    {keyCode:87},{code:'KeyW',repeat:true}]){
    const {s,event,elapse}=setup();
    event('keydown',props);elapse(520,3);event('keyup',props);
    assert.ok(s.walked>1.9);assert.equal(s.keys,'');
  }
});
test('combined key release, cancellation and focus loss',()=>{
  const {key,up,s,event,elapse,controls}=setup();
  key('KeyW');key('KeyD');elapse(350);
  up('KeyD');assert.equal(controls.sample().z,1);
  key('KeyS');const pos=s.p.pos;elapse(450);assert.equal(xz(s.p.pos,pos),0);
  up('KeyW');elapse(530);assert.ok(xz(s.p.pos,pos)>1.5);
  event('blur');const stop=s.p.pos;elapse(500);assert.equal(xz(s.p.pos,stop),0);
  assert.equal(controls.sample().z,0);
  assert.ok(!key('KeyW',{ctrlKey:true}).prevented);
  assert.ok(!key('KeyD',{target:{isContentEditable:true}}).prevented);
  assert.equal(s.keys,'');
});
test('auto pause can recover on a new hold, manual pause stays paused',()=>{
  const {key,up,s,event,elapse}=setup();
  key('KeyW');elapse(310);page.document.hidden=true;event('visibilitychange');
  const pos=s.p.pos;elapse(30000);page.document.hidden=false;event('visibilitychange');
  assert.equal(s.mode,'pause');assert.equal(s.keys,'');assert.equal(xz(s.p.pos,pos),0);
  key('KeyA');elapse(440);up('KeyA');assert.equal(s.mode,'play');assert.ok(xz(pos,s.p.pos)>1.5);
  key('Escape');key('KeyW');elapse(330);assert.equal(s.mode,'pause');
});
test('a held key takes over a planned walk and can pass the first red postbox',()=>{
  const {key,up,s,elapse}=setup();
  game.walkTo(s,w.on(-46,36),true);assert.ok(s.path.length);
  key('KeyW');assert.equal(s.path.length,0);elapse(930,60);up('KeyW');
  s.yaw+=Math.PI/2;key('KeyW');
  for(let i=0;i<120;i++){
    elapse(12);assert.ok(w.walkable(s.p.pos[0],s.p.pos[2]));
  }
  up('KeyW');assert.ok(s.p.pos[0]>5.5);assert.equal(s.path.length,0);
});
test('Space holds lift, releases to sink and allows another climb and soft landing',()=>{
  const {s,key,up,elapse}=setup();
  s.yaw=Math.PI/2;
  const ground=s.p.pos[1];key('Space');elapse(1400);const high=s.p.pos[1];
  assert.ok(s.p.air&&high>ground+9);up('Space');elapse(820);
  assert.ok(s.p.pos[1]<high&&s.p.vy<0);
  key('Space');elapse(640);assert.ok(s.p.vy>4);
  up('Space');key('KeyE');elapse(3400,83);
  assert.ok(!s.p.air);assert.equal(s.p.pos[1],game.footAt(w,s.p.pos[0],s.p.pos[2])[1]);assert.equal(s.p.wing,0);
  const landing=s.p.pos;elapse(600);assert.equal(xz(s.p.pos,landing),0);
});
test('launching with Space alone travels forward on both climb and descent at different frame rates',()=>{
  for(const fps of [6,30,60,144]){
    const {s,key,up,elapse}=setup();
    const start=s.p.pos,yaw=s.yaw;
    key('Space');elapse(1500,Math.round(fps*1.5));
    const high=s.p.pos;
    assert.ok(high[1]>start[1]+9&&xz(start,high)>5);
    up('Space');elapse(1700,Math.round(fps*1.7));
    const end=s.p.pos;
    assert.ok(s.p.air&&end[1]<high[1]&&s.p.vy<0);
    assert.ok(Math.abs(xz(high,end)-4.35*1.7)<.05);
    assert.ok(Math.abs(game.delta(yaw,Math.atan2(end[0]-start[0],start[2]-end[2])))<.001);
  }
});
test('after a hands-free gliding turn, actual displacement follows the final heading',()=>{
  for(const turn of ['KeyA','KeyD','ArrowLeft','ArrowRight']){
    const {s,key,up,elapse}=setup();
    key('Space');elapse(2050,123);up('Space');
    key(turn);elapse(1410,80);up(turn);
    const from=s.p.pos,heading=s.p.course;
    elapse(1740,105);
    const to=s.p.pos;
    assert.ok(xz(from,to)>7&&to[1]<from[1]);
    assert.equal(s.p.course,heading);
    assert.ok(Math.abs(game.delta(heading,Math.atan2(to[0]-from[0],from[2]-to[2])))<.001);
  }
});
test('the glider skims water without warping to land',()=>{
  const {s,key,up,elapse}=setup();
  s.p.pos=[-9,5,0];s.yaw=Math.PI/2;key('Space');up('Space');elapse(7600,40);
  assert.ok(s.p.air&&s.p.overWater);assert.ok(s.p.pos[0]>21);assert.ok(Math.abs(s.p.pos[2])<.001);
  assert.ok(s.p.pos[1]>.5&&s.p.pos[1]<1.2);
});
test('releasing only the turn key preserves forward travel on the last heading',()=>{
  for(const airborne of [false,true])for(const side of ['KeyA','KeyD','ArrowLeft','ArrowRight']){
    const {s,key,up,elapse}=setup(),sign=side==='KeyA'||side==='ArrowLeft'?-1:1;
    if(airborne){key('Space');elapse(730)}
    key('KeyW');const start=s.yaw;
    key(side);elapse(1450,100);const a=s.yaw;elapse(1790,100);const b=s.yaw;
    assert.ok((a-start)*sign>1.9);assert.ok((b-a)*sign>2.4);
    up(side);const pos=s.p.pos;elapse(540,30);
    assert.ok(Math.abs(s.yaw-b)<.001);assert.ok(xz(pos,s.p.pos)>1.8);
  }
});
test('a glider coasts, loses speed smoothly, sinks and stops for a photograph',()=>{
  const {s,key,up,elapse}=setup();
  key('Space');key('KeyW');elapse(1480,86);up('KeyW');up('Space');
  const a=s.p.pos,speed=s.p.speed;elapse(580,30);const b=s.p.pos,slowing=s.p.speed;elapse(1670,96);
  assert.ok(xz(a,b)>3&&xz(b,s.p.pos)>6);assert.ok(s.p.pos[1]<a[1]);
  assert.ok(speed>slowing&&slowing>s.p.speed&&Math.abs(s.p.speed-4.35)<.21);
  s.mode='camera';const pos=s.p.pos;elapse(650);assert.equal(xz(pos,s.p.pos),0);assert.equal(s.p.pos[1],pos[1]);
});
test('walking routes connect all letters and all ten named stops',()=>{
  const points=[...game.letters.map(l=>[l.x,l.z]),...game.places.map(p=>p.slice(1,3))];
  let pos=w.on(0,62);
  for(const [x,z] of points){
    const goal=w.on(x,z),line=game.route(w,pos,goal);
    assert.ok(line.length||xz(pos,goal)<1.6);
    for(const p of line){
      assert.ok(w.walkable(p[0],p[2]));assert.ok(xz(pos,p)<1.5);
      assert.ok(Math.abs(pos[1]-p[1])<1.29);pos=p;
    }
    assert.ok(xz(pos,goal)<3.2,'destination '+[x,z]);
  }
});
test('all rail platforms have boarding and a safe exit, a moving train allows gliding',()=>{
  for(const st of game.stationData){
    const {s}=setup();s.p.pos=game.footAt(w,st.platform[0],st.platform[2]);
    assert.equal(game.interaction(s).action,'board');game.board(s,st);
    assert.ok(s.p.riding);game.leaveTrain(s);assert.ok(!s.p.riding&&!s.p.air);
    game.board(s,st);game.ride(s,3);game.ride(s,3);game.leaveTrain(s);assert.ok(s.p.air);
  }
});
test('photos are judged by visible subjects, companions, and light',()=>{
  const {s}=setup();
  const lens=(...ids)=>new Map(ids.map(key=>[key,{key,area:.06,x:.5,y:.5}]));
  s.pin=1;assert.ok(!game.assess(s,lens(2)).selected);
  s.hour=17.8;assert.ok(game.assess(s,lens(2,9)).bonus.includes(2));
  s.pin=5;assert.ok(!game.assess(s,lens(6)).selected);
  s.hour=21;assert.ok(game.assess(s,lens(6,15)).bonus.includes(6));
  assert.equal(game.assess(s,lens()).matched.length,0);
});
test('local journal round-trip, preview isolation and storage failure',()=>{
  const {s}=setup();s.preview=false;s.pin=3;s.sent=[1];s.filed={1:0};
  s.photos=[{src:'data:image/jpeg;base64,AA==',ids:[1],selected:1,bonus:[]}];
  game.saveTrip(s);s.preview=true;s.pin=5;game.saveTrip(s);
  const r=game.create();game.restoreTrip(r);
  assert.equal(r.pin,3);assert.equal(r.photos.length,1);assert.equal(r.sent[0],1);
  const original=page.localStorage.setItem;
  try{
    page.localStorage.setItem=()=>{throw Error('quota')};game.saveTrip(r);
    assert.ok(r.temporary);assert.equal(r.photos.length,1);
  }finally{page.localStorage.setItem=original}
});
