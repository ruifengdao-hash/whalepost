// Whalepost · A photographic journey under a migrating sky.
function panorama(s,draw,scene){
  const view=params.get('shot');
  if(!['cover','flight','finder','map'].includes(view))return;
  s.preview=s.staged=true;
  if(view==='cover'){s.time=4.06;s.train=14.46}
  if(view==='flight'){
    Object.assign(s.p,{pos:[-37,23,42],air:true,wing:1,airTime:2,clearance:23-s.world.ground(-37,42),bearing:.39,course:.39,bank:-.163});
    s.yaw=.39;s.pitch=-.366;s.place=2;s.time=8;s.hour=17.84;s.pin=3;
  }
  if(view==='finder'){
    s.p.pos=s.world.on(62,-23);s.mode='camera';s.time=38.84;s.hour=21.1;s.pin=5;
    s.place=5;s.aim=0;s.tilt=.334;s.zoom=.83;s.hold=true;
  }
  if(view==='map'){
    // Take the meadow photograph through the same lens as a new player.
    // This preview never reads or writes their personal journal.
    s.mode='camera';s.time=3.9;s.train=15;focus(s);expose(s,draw,scene);filePrint(s);
    s.mode='map';s.pin=5;s.dirty=true;
  }
}
function failure(e){
  console.error(e);$('loading').hidden=false;
  $('loading').innerHTML='<strong>Whalepost</strong><p>'+tr('需要支持 WebGL 2 的浏览器。请开启硬件加速并重新打开。','Use a WebGL 2 browser with hardware acceleration enabled, then reopen.')+'</p>';
}
async function startGame(){
  let scene=$('scene');
  const context=(el,antialias)=>el.getContext('webgl2',{alpha:false,antialias,powerPreference:'high-performance'});
  let gl=context(scene,true);
  if(!gl)throw Error('WebGL 2 unavailable');
  // In embedded browsers the 3D context may be implemented entirely in
  // software. Avoid multisampling every triangle on the CPU in that case.
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=!!info&&/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  if(software&&gl.getContextAttributes().antialias){
    const single=scene.cloneNode(),next=context(single,false);
    if(next){
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      scene.replaceWith(single);scene=single;gl=next;
    }
  }
  const art=await loadIslandArt(),w=createIsland(),s=newTrip(w);
  const draw=makeRenderer(scene,gl,w,art,software);
  s.chart=makeChart(w);panorama(s,draw,scene);restoreTrip(s);
  const controls=bindGame(s,scene,draw);
  let last=0,lastDraw=0,force=true,visibleScreen='',issue=false;
  scene.addEventListener('webglcontextlost',e=>{e.preventDefault();saveTrip(s);issue=true;failure('Graphics context lost')});
  scene.addEventListener('webglcontextrestored',()=>location.reload());
  window.addEventListener('resize',()=>{
    if(!s.started&&!s.staged&&s.place===0&&xz(s.p.pos,START)<.1)s.yaw=homeAngle();
    force=true;
  });
  function frame(now){
    if(issue)return;
    requestAnimationFrame(frame);
    const overlay=!['camera','play'].includes(s.mode);
    const idleStill=software&&!s.started;
    if(!force&&!s.dirty&&s.mode===visibleScreen&&(s.staged||overlay||idleStill||now-lastDraw<(s.started?10.72:21.5))){
      if(overlay||s.staged||idleStill)last=now;
      return;
    }
    const step=last?clamp((now-last)*.001,0,.102):0;
    last=lastDraw=now;force=false;visibleScreen=s.mode;
    controls.advance();
    if(!s.started&&!s.staged){
      // Keep the pod by the first overlook until the traveler sets out.
      s.idle=(s.idle||0)+step;
      s.time=3.93+2.21*sin(s.idle*.14);
      ride(s,step*.196);
    }
    const cam=camera(s);
    draw.paint(s,cam);
    // Compile the ID pass under the initial loading sheet, not while the
    // player is trying to catch a moving train with their first exposure.
    if(!window.__shotReady&&s.mode!=='camera')draw.meter();
    updateHud(s,cam,draw,now);soundscape(s);
    scene.dataset.mode=s.mode;
    scene.dataset.travel=s.p.whale?'whale':s.p.air?'gliding':s.p.riding?'riding':s.path.length?'walking':'free';
    if(!window.__shotReady){
      $('loading').hidden=true;window.__shotReady=true;
    }
  }
  layout(s);requestAnimationFrame(frame);
}
window.addEventListener('load',()=>startGame().catch(failure));
