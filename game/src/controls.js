function interaction(s){
  const p=s.p;
  if(p.air||s.path.length)return null;
  if(p.whale)return {action:'glide',label:tr('从鲸背滑翔','Glide from the whale')};
  if(p.riding)return {action:'off',label:xz(p.pos,nearestStation(p.pos).platform)<8.3?tr('下车','Step off'):tr('展开滑翔翼','Glide off')};
  const box=nearBox(s.world,p.pos),d=xz(p.pos,box),near=nearestStation(p.pos);
  if(d<3.24&&inBag(s).length)return {action:'post',label:tr('寄出明信片','Post cards')+' · '+inBag(s).length};
  if(xz(p.pos,near.platform)<5.43)return {action:'board',label:tr('乘环湖列车','Board lake express')};
  for(const [x,z,,,i] of townsfolk)if(hypot(x-p.pos[0],z-p.pos[2])<2.45)
    return {action:'talk-'+i,label:tr('交谈 · ','Talk · ')+locale(letters[i].from)};
  if(d<2.44)return {action:'post',label:tr('打开邮筒','Open postbox')};
  if(!s.path.length&&s.started&&!allSent(s)&&collected(s)<7&&xz(p.pos,destination(s,s.world))<2.1)
    return {action:'camera',label:tr('举起相机','Raise camera')};
  return null;
}
const directions=['KeyW','KeyA','KeyS','KeyD'];
function physicalKey(e){
  if(e.code&&e.code!=='Unidentified')return e.code;
  if(/^[a-z]$/i.test(e.key))return 'Key'+e.key.toUpperCase();
  if(e.key===' '||e.key==='Spacebar')return 'Space';
  if(e.key==='Shift')return e.location===2?'ShiftRight':'ShiftLeft';
  return ({87:'KeyW',65:'KeyA',83:'KeyS',68:'KeyD',32:'Space'})[e.keyCode]||e.key||'';
}
function bindGame(s,scene,draw){
  const held=new Set(),touch={x:0,z:0,run:false};
  let drag,stick,downAt,liftId=null,autoPaused=false,updatedAt=performance.now();
  const playing=()=>s.mode==='play'||s.mode==='camera';
  const down=(...codes)=>codes.some(c=>held.has(c));
  const steerWithArrows=()=>s.mode==='play'&&!s.p.riding&&!s.p.whale&&!stick;
  function sample(){
    const photo=s.mode==='camera',arrows=steerWithArrows();
    const left=down('KeyA')||arrows&&down('ArrowLeft'),right=down('KeyD')||arrows&&down('ArrowRight');
    return {x:right-left+touch.x,z:down('KeyW')-down('KeyS')+touch.z,stick:!!stick,
      turn:down(arrows?'':'ArrowRight',photo?'':'KeyR')-down(arrows?'':'ArrowLeft',photo?'':'KeyQ'),
      tilt:down('ArrowUp')-down('ArrowDown'),run:down('ShiftLeft','ShiftRight')||touch.run,
      climb:down('Space')||liftId!==null};
  }
  // Finish the previous input interval before changing any held key. A slow
  // paint can span both the press and release. Integrate that interval once,
  // in short collision-safe steps, even when no frame landed between them.
  function advance(at=performance.now()){
    const now=performance.now();
    if(!Number.isFinite(at)||at<=0||at>now+1)at=now;
    const dt=clamp((at-updatedAt)*.001,0,3);
    updatedAt=max(updatedAt,at);
    if(!dt||!s.started||s.staged||!playing()||document.hidden)return;
    const m=sample(),n=Math.ceil(dt*90);
    for(let i=0;i<n;i++)update(s,m,dt/n);
  }
  function movementChanged(){
    s.keys=directions.filter(k=>held.has(k)||steerWithArrows()&&
      (k==='KeyA'&&down('ArrowLeft')||k==='KeyD'&&down('ArrowRight'))).map(k=>k[3]).join('');
    showHeldKeys(s);
    const {x,z}=sample();
    if(!x&&!z){
      s.steer=null;
      if(!s.path.length&&!s.p.air)s.p.vx=s.p.vz=0;
    }
  }
  function clearInput(){
    held.clear();touch.x=touch.z=0;drag=stick=null;s.dragLook=false;liftId=null;
    if($('stick'))$('stick').firstChild.style.transform='';
    movementChanged();updatedAt=performance.now();
  }
  function focusScene(){
    if(playing()&&document.activeElement!==scene)scene.focus({preventScroll:true});
  }
  function wake(){
    s.started=true;s.staged=false;
    if(!s.muted)listen(s);
  }
  function show(mode){
    if(mode!=='play'){stick=drag=null;touch.x=touch.z=0;s.dragLook=false;liftId=null}
    s.steer=null;
    s.mode=mode;s.clean=false;s.dirty=true;s.toastTime=0;
    autoPaused=false;
    if(!playing())clearInput();
    if(mode==='play'){s.hold=false;s.selfie=false}
    if(mode==='map'){s.mapPin=s.custom;s.mapPlace=null}
    if(mode==='letter')s.pageLetter=s.pin;
    layout(s);focusScene();
  }
  function openLens(){
    stopWalking(s);
    s.aim=s.yaw;s.tilt=clamp(s.pitch,-1.35,1.35);s.zoom=1;s.hold=false;s.selfie=false;
    show('camera');
    if(detour(s))focus(s);
    else if(s.p.whale)s.tilt=-.164;
    else if(xz(s.p.pos,destination(s,s.world))<5.1&&!s.p.air&&!s.p.riding&&(collected(s)<7||allSent(s)))focus(s,true);
    soundFX('tap');
  }
  function back(){
    if(s.mode==='write'){const previous=s.card.from;s.card=null;show(previous);return}
    if(s.mode==='view'){show(s.fromPhoto||'album');return}
    if(s.mode==='review'){show('camera');return}
    if(s.mode==='time'||s.mode==='pause'){show(s.returnTo||'play');return}
    if(s.mode==='camera'){s.yaw=s.aim;s.pitch=clamp(s.tilt,-.53,-.099);if(s.p.air)s.p.course=s.yaw}
    show('play');
  }
  function depart(target,custom=false){
    show('play');
    if(xz(target,s.p.pos)<2.13&&!custom&&!s.p.whale&&!s.p.air&&!s.p.riding){
      if(collected(s)<7||allSent(s)||xz(target,nearBox(s.world,target))>=3.24)openLens();
      else doAction('post');
      return;
    }
    if(walkTo(s,target,custom))soundFX('paper');
  }
  function zoom(delta){
    if(s.mode==='camera')s.zoom=clamp(s.zoom*Math.exp(delta),.71,6);
    else if(s.mode==='play')s.distance=clamp(s.distance*Math.exp(-delta),3.41,11);
    s.meterTime=-1;
  }
  function doAction(action){
    if(!action)return;
    const [a,param]=action.split('-'),i=Number(param);
    const photo=s.mode==='camera';
    if(a==='lang'){chinese=!chinese;layout(s);saveTrip(s);return}
    if(a==='mute'){
      s.muted=!s.muted;
      if(!s.muted)listen(s);
      soundscape(s);layout(s);saveTrip(s);return;
    }
    if(a==='back'){back();return}
    if(a==='camera'){if(photo)back();else openLens();return}
    if(a==='clean'){s.clean=!s.clean;refreshHud(s);return}
    if(a==='pause'||a==='time'){
      if(s.mode===a)back();else{s.returnTo=photo?'camera':'play';show(a)}
      return;
    }
    if(a==='map'||a==='letter'||a==='album'){
      if(s.mode===a)back();else{show(a);soundFX('paper')}
      return;
    }
    if(a==='shutter'&&photo){
      expose(s,draw,scene);show('review');$('flash').className='';void $('flash').offsetWidth;$('flash').className='active';
      return;
    }
    if(a==='retake'){show('camera');return}
    if(a==='keep'&&s.mode==='review'){
      const p=s.print,l=letters[p.selected-1];
      const first=p.selected&&!isFiled(s,p.selected);
      filePrint(s);show('play');
      const update=collected(s)===7&&!allSent(s)?tr('七封回信已备好 · 前往红邮筒','Seven replies ready · Find a red postbox'):
        first?tr('已收录 · ','Filed · ')+locale(l.title)+'　'+collected(s)+'/7':tr('已收进相册','Print kept');
      say(s,s.temporary?tr('仅本次游玩可见，请下载照片留存','Session only. Download to keep.'):update);
      return;
    }
    if(a==='raw'||a==='write'){
      const index=s.mode==='review'?-1:s.viewing,p=index===-1?s.print:s.photos[index];
      if(a==='raw'){savePicture(s,index,photoSource(s,p,index),'photo');return}
      const souvenir=p.ids.find(i=>i>=16);
      const stamp=p.bonus.includes(p.selected)?p.selected:souvenir?souvenir-8:p.place===10?11:s.best.at(-1)||0;
      s.card={index,p,from:s.mode,stamp,line:''};
      show('write');return;
    }
    if(a==='download'&&s.mode==='write'){
      savePicture(s,s.card.index,$('cardCanvas').toDataURL('image/jpeg',.945),'postcard');return;
    }
    if(a==='view'){s.fromPhoto=s.mode;s.viewing=i;show('view');return}
    if(a==='prev'||a==='next'){s.viewing=wrap(s.viewing+(a==='next'?1:-1),s.photos.length);layout(s);return}
    if(a==='select'){s.pageLetter=i;layout(s);return}
    if(a==='pin'||a==='track'){
      s.pin=i;s.custom=null;saveTrip(s);
      if(a==='pin')show('map');else depart(s.world.on(active(s).x,active(s).z));
      return;
    }
    if(a==='resetPin'){s.mapPin=null;s.mapPlace=null;s.custom=null;layout(s);return}
    if(a==='go'){
      const request=letters.find(l=>l.place===s.mapPlace);
      if(request){s.pin=request.id-1;s.custom=null;saveTrip(s)}
      if(s.mapPlace!=null&&xz(s.p.pos,s.mapPin)<2&&!s.p.air&&!s.p.riding&&!s.p.whale){openLens();return}
      depart(s.mapPin||destination(s,s.world),!request&&(!!s.mapPin||!!s.custom));return;
    }
    if(a==='postRoute'){
      const target=nearBox(s.world,s.p.pos);
      if(xz(target,s.p.pos)<3.24)show('post');else depart(target,true);
      return;
    }
    if(a==='post'){stopWalking(s);show('post');return}
    if(a==='send'&&s.mode==='post'){
      const bag=inBag(s);s.sent.push(...bag.map(l=>l.id));s.custom=null;soundFX('bell');
      if(allSent(s)){s.finale=true;s.hour=20.89;show('ending')}
      else{show('play');say(s,tr('回信已送达 · 按 J 查看','Mail delivered · J to read replies'))}
      saveTrip(s);return;
    }
    if(a==='ending'){show('ending');return}
    if(a==='whale'&&allSent(s)){
      s.hour=20.89;s.time=5.9;rideWhale(s,true);show('play');
      say(s,tr('云鲸夜航 · 拖动环视，试试自拍吧','Whale flight · Drag to look around. Try a portrait.'),3600);
      return;
    }
    if(a==='talk'){
      stopWalking(s);s.friend=i;if(!s.talked.includes(i))s.talked.push(i);
      show('npc');saveTrip(s);return;
    }
    if(a==='hour'){s.hour=times[i][0];back();soundFX('wind');saveTrip(s);return}
    if(a==='quality'){s.quality=(s.quality+1)%3;layout(s);saveTrip(s);return}
    if(a==='follow'){s.autoFollow=!s.autoFollow;s.steer=null;layout(s);return}
    if(a==='home'){
      stopWalking(s);Object.assign(s.p,{air:false,riding:false,whale:false,pos:s.world.on(0,62),bearing:.18,bank:0,wing:0,vy:0,landing:0});
      replaceFox(s);s.place=0;s.yaw=homeAngle();s.pitch=HOME_PITCH;s.distance=6.115;show('play');saveTrip(s);return;
    }
    if(photo){
      if(a==='plus'||a==='minus'){zoom(a==='plus'?.18:-.18);return}
      if(a==='selfie'){
        s.selfie=!s.selfie;s.zoom=1;s.tilt=s.selfie?.083:-.039;
        if(s.p.whale&&s.selfie){s.tilt=-.143;s.aim=s.p.whaleYaw+.392;s.zoom=1.19}
      }
      if(a==='filter')s.filter=(s.filter+1)%filters.length;
      if(a==='find')focus(s,true);
      if(a==='fox')callPip(s);
      if(a==='hold')s.hold=!s.hold;
      if(a==='grid')s.grid=!s.grid;
      s.dirty=true;refreshHud(s);soundFX('tap');return;
    }
    if(s.mode!=='play')return;
    if(a==='rise')return;
    if(a==='stop')stopWalking(s);
    if(a==='glide')gliding(s);
    if(a==='interact'){doAction(interaction(s)?.action);return}
    if(a==='board')board(s,nearestStation(s.p.pos));
    if(a==='off')leaveTrain(s);
    if(a==='fox')callPip(s);
    if(a==='run'){touch.run=!touch.run;s.running=touch.run}
    refreshHud(s);
  }
  function command(code){
    const view=s.mode;
    if(code==='KeyN')return 'mute';
    if(code==='KeyL')return 'lang';
    if(code==='Escape')return view==='play'?'pause':'back';
    if(view==='camera')return ({KeyC:'back',KeyV:'selfie',KeyP:'hold',KeyR:'find',KeyF:'fox',KeyG:'grid',KeyT:'time',KeyH:'clean',
      KeyQ:'filter',Enter:'shutter',Space:'shutter',Equal:'plus',Minus:'minus'})[code];
    if(view==='review')return code==='Enter'||code==='Space'?'keep':code==='KeyR'?'retake':null;
    if(view==='view')return code==='ArrowLeft'?'prev':code==='ArrowRight'?'next':null;
    if(view==='post'&&['Enter','KeyE'].includes(code))return inBag(s).length?'send':'back';
    if(view==='npc'&&['Enter','KeyE'].includes(code))return 'back';
    if(view==='ending'&&code==='Enter')return 'whale';
    if(view==='time')return code==='KeyT'?'back':/^Digit[1-4]$/.test(code)?'hour-'+(Number(code.at(-1))-1):null;
    if(view==='pause'&&code==='Enter')return 'back';
    if(!['play','letter','map','album'].includes(view))return;
    if(code==='KeyM')return 'map';
    if(code==='KeyJ')return 'letter';
    if(code==='KeyB')return 'album';
    if(code==='Enter'&&view==='map')return 'go';
    if(code==='Enter'&&view==='letter')return 'track-'+s.pageLetter;
    if(view==='play')return ({KeyC:'camera',KeyT:'time',KeyF:'fox',KeyH:'clean',
      Space:s.p.air?'rise':'glide',Enter:'interact',KeyE:s.p.air?'glide':'interact',KeyP:'pause'})[code];
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||document.hidden)return;
    const code=physicalKey(e),direction=directions.includes(code)||steerWithArrows()&&['ArrowLeft','ArrowRight'].includes(code);
    if(e.target.isContentEditable||e.target.closest?.('input,textarea,select')){
      if(!e.isComposing&&(code==='Escape'||code==='Enter'))e.target.blur();
      return;
    }
    if(e.isComposing&&!direction&&code!=='Space')return;
    if(code==='Tab'||e.target.closest?.('button')&&['Space','Enter'].includes(code))return;
    if(direction&&autoPaused&&s.mode==='pause')back();
    const continuous=playing()&&(direction||code.startsWith('Shift')||code.startsWith('Arrow')||
      s.mode==='play'&&['KeyQ','KeyR','Space'].includes(code));
    if(continuous||code==='Space')e.preventDefault();
    if(held.has(code)||e.repeat&&!continuous)return;
    if(direction&&!playing())return;
    advance(e.timeStamp);wake();
    if(continuous){
      held.add(code);
      if(direction){
        focusScene();
        if(s.path.length)stopWalking(s);
        if(drag)drag.moved=Infinity;
        movementChanged();
      }
    }
    if(!e.repeat||code==='Space'&&s.mode==='play'&&!s.p.air)doAction(command(code));
  },true);
  window.addEventListener('keyup',e=>{
    const code=physicalKey(e);
    if(!held.has(code))return;
    advance(e.timeStamp);held.delete(code);
    if(directions.includes(code)||code==='ArrowLeft'||code==='ArrowRight')movementChanged();
  },true);
  window.addEventListener('blur',e=>{advance(e.timeStamp);clearInput()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      clearInput();
      if(!s.staged&&s.started&&playing()){doAction('pause');autoPaused=true}
    }
    updatedAt=performance.now();
    soundscape(s);
  });
  window.addEventListener('pagehide',()=>{if(s.started)saveTrip(s)});
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]');
    if(b){advance(e.timeStamp);wake();b.blur();doAction(b.dataset.act);focusScene()}
    else if(e.target===$('overlay'))back();
  });
  function setStick(e){
    if(!stick||e.pointerId!==stick.id)return;
    const dx=e.clientX-stick.x,dy=e.clientY-stick.y;
    const k=max(32,hypot(dx,dy));
    touch.x=dx/k;touch.z=-dy/k;
    const el=$('stick')?.firstChild;
    if(el)el.style.transform='translate('+touch.x*30+'px,'+(-touch.z*30)+'px)';
  }
  document.addEventListener('pointerdown',e=>{
    if(!['play','camera'].includes(s.mode))return;
    advance(e.timeStamp);
    // A second thumb can operate the flight controls while steering.
    // Browsers synthesize click for the primary contact only.
    const button=e.target.closest('button[data-act]');
    if(button?.dataset.act==='rise'||button?.dataset.act==='glide'&&!s.p.air){
      e.preventDefault();wake();liftId=e.pointerId;$('hud').setPointerCapture(e.pointerId);
      if(!s.p.air)doAction('glide');
      return;
    }
    if(button&&e.pointerType==='touch'&&!e.isPrimary&&stick&&s.mode==='play'){
      e.preventDefault();wake();doAction(button.dataset.act);return;
    }
    if(e.target.closest('#stick')){
      wake();const el=$('stick'),r=el.getBoundingClientRect();
      // The HUD shell survives a new set of buttons while gliding.
      stick={x:r.left+r.width/2,y:r.top+r.height/2,id:e.pointerId};$('hud').setPointerCapture(e.pointerId);setStick(e);return;
    }
    if(e.target!==scene)return;
    focusScene();wake();if(e.button===2){if(s.mode==='camera')back();else stopWalking(s);return}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:down(...directions)?Infinity:0};downAt=performance.now();scene.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove',e=>{
    if(e.pointerId===stick?.id){advance(e.timeStamp);setStick(e);return}
    if(e.pointerId!==drag?.id)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    drag.x=e.clientX;drag.y=e.clientY;drag.moved+=hypot(x,y);
    const speed=2.218/max(520,innerHeight);
    if(s.mode==='camera'){
      s.aim+=x*speed/s.zoom;s.tilt=clamp(s.tilt-y*speed/s.zoom,-1.48,1.48);s.dirty=true;
    }else if(s.mode==='play'){
      s.yaw+=x*speed;s.pitch=clamp(s.pitch-y*speed,-1.17,.42);s.manualTurn=2.7;s.dragLook=true;
    }
  });
  function release(e){
    advance(e.timeStamp);
    if(e.pointerId===liftId)liftId=null;
    if(e.pointerId===stick?.id){
      if($('stick'))$('stick').firstChild.style.transform='';
      touch.x=touch.z=0;stick=null;movementChanged();
    }
    if(e.pointerId!==drag?.id)return;
    const tap=drag.moved<5&&performance.now()-downAt<458&&e.type==='pointerup';drag=null;s.dragLook=false;
    if(!tap)return;
    if(s.mode==='camera')doAction('shutter');
    else if(s.mode==='play'&&!s.p.air&&!s.p.riding&&!s.p.whale){
      const p=locateClick(s.world,camera(s),e.clientX/innerWidth,e.clientY/innerHeight);
      if(p)walkTo(s,p,true);
    }
  }
  document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
  document.addEventListener('lostpointercapture',e=>{
    if(e.pointerId===liftId||e.pointerId===stick?.id||e.pointerId===drag?.id)release(e);
  });
  scene.addEventListener('contextmenu',e=>e.preventDefault());
  scene.addEventListener('wheel',e=>{e.preventDefault();wake();zoom(clamp(-e.deltaY*.0013,-.47,.47))},{passive:false});
  focusScene();
  return {act:doAction,sample,advance};
}
