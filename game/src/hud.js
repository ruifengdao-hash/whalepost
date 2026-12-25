const $=id=>document.getElementById(id);
const lines={
 camera:'M2 8h4l2-3h8l2 3h4v12H2z M16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 10.6h.1',
 picture:'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M17 8.5a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 moon:'M20 16a9 9 0 1 1-12-13 10 10 0 0 0 12 13z M17 3v6m-3-3h6',
 album:'M3 4h18v17H3z M6 4V2m4 2V2m4 2V2m4 2V2 M7 8h10v8H7z M7 14l3-3 3 3 2-2 2 2',
 map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2z M9 3v16m6-14v16',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16.5 7.5l-2.8 6.2-6.2 2.8 2.8-6.2z',
 letter:'M2 5h20v14H2z M2 6l10 8L22 6 M2 19l7-7m6 0 7 7',
 close:'M5 5l14 14M5 19 19 5',
 play:'M7 4l12 8-12 8z', pause:'M8 5v14M16 5v14',
 check:'M4 12l5 5L20 6',right:'M5 12h14m-6-6 6 6-6 6',
 back:'M19 12H5m6 6-6-6 6-6',
 tag:'M12 22Q4 14 4 9a8 8 0 1 1 16 0q0 5-8 13z M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 sunup:'M3 17h18M7 17a5 5 0 1 1 10 0 M12 3v5m-3-2 3-3 3 3M3 10l1 1m16 0 1-1M5 21h14',
 sundown:'M3 17h18M7 17a5 5 0 1 1 10 0 M12 3v5m-3-3 3 3 3-3 M3 10l1 1m16 0 1-1M5 21h14',
 route:'M4 21l7-8-7-2 17-8-5 18-5-8 10-10',
 sound:'M2 9h4l6-5v16l-6-5H2z M16 8q4 4 0 8 M19 5q6 7 0 14',
 mute:'M2 9h4l6-5v16l-6-5H2z M16 9l6 6m-6 0 6-6',
 down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 flight:'M2 17L12 5l10 12-10-4zM12 5v8m-4 2 4 5 4-5',
 refresh:'M20 9a8 8 0 1 0 0 6M20 4v5h-5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 menu:'M5 6h14M5 12h14M5 18h14',
 target:'M2 8V3h5m10 0h5v5m0 8v5h-5M7 21H2v-5 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 lens:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l6 6M10 7v6m-3-3h6',
 paw:'M6 15q6-9 12 0 4 8-6 5-10 3-6-5z M5 10a1.5 2.1 0 1 0-3 0 1.5 2.1 0 0 0 3 0 M10 6a1.5 2.1 0 1 0-3 0 1.5 2.1 0 0 0 3 0 M17 6a1.5 2.1 0 1 0-3 0 1.5 2.1 0 0 0 3 0 M22 10a1.5 2.1 0 1 0-3 0 1.5 2.1 0 0 0 3 0',
 portrait:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21q0-6 8-6t8 6z',
 film:'M12 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M22 9a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M17 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 train:'M5 18V5Q5 2 12 2t7 3v13zM5 11h14M5 6h14M12 6v5M9 14h.2M15 14h.2M8 18l-3 4m11-4 3 4',
 leaf:'M4 18C2 5 15 7 21 3c-1 10-3 18-15 16M2 22 15 10',
 star:'M12 2l2.6 7.2L22 12l-7.4 2.5L12 22l-2.7-7.5L2 12l7.3-2.8z',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14'
};
function icon(name,size=22){
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+lines[name]+'"/></svg>';
}
function seal(){
  return `<svg viewBox="0 0 64 68" class="whaleSeal" aria-hidden="true">
    <path fill="#fdf0c8" d="M0 0H64V68H0z"/><path fill="#477c83" d="M4 4H60V64H4z"/>
    <circle cx="23" cy="23" r="12" fill="#ffcd75"/>
    <path d="M4 42l11-12 6 5 8-15 13 13 8-7 10 12v26H4" fill="#8cc4b4"/>
    <path d="M7 42C14 35 22 31 35 38Q46 44 50 33q-4-3-5-8 5 0 8 5l6-5-3 10Q46 53 25 53 13 53 7 42" fill="#143e54"/>
    <path d="M9 43q16 7 34 2-24 17-34-2" fill="#fff6e2"/>
    <path d="M28 41q3 8 15 11l-7-8" fill="#28657b"/><circle cx="17" cy="41" r="1.35" fill="#ffe1a1"/>
    <path d="M32 34v-8h7v9M24 20l2-3 2 3" fill="#fff4c9"/>
    <path d="M30 27l5-6 6 6" fill="#da4b30"/><path d="M5 57q6-3 12 0t12 0 12 0 12 0 8-1" stroke="#fff3c4" stroke-width="2" fill="none"/>
  </svg>`;
}
const keycap=k=>'<kbd>'+k+'</kbd>';
function btn(action,content,cls='',desc=''){
  return `<button type="button" data-act="${action}" class="${cls}"${desc?' aria-label="'+desc+'" title="'+desc+'"':''}>${content}</button>`;
}
const shortcut=(a,n,k,d,cls='')=>btn(a,icon(n,24)+(k?keycap(k):''),'round '+cls,d);
const filters=[['原色','Natural'],['蜜桃','Honey'],['海盐','Salt'],['银盐','Silver']];
const times=[[6.23,'sunup','晨光','Dawn'],[11.3,'sun','晴昼','Daylight'],[17.82,'sundown','金色黄昏','Golden hour'],[21.12,'moon','星夜','Starlight']];
function say(s,msg,ms=2400){
  s.toast=msg;s.toastTime=performance.now()+ms;
}
function skyIcon(s){return afterDark(s)?'moon':evening(s)?'sundown':s.hour<8?'sunup':'sun'}
function missionCard(s){
  const l=active(s),full=collected(s)===7;
  const goal=full?(allSent(s)?tr('继续收集特别构图','Find the special frames'):tr('在红邮筒寄出明信片','Post the cards at a red box')):locale(l.goal);
  const label=full?tr('云鲸来信','Whalepost'):locale(l.title);
  return btn('letter',`<span class="stamp">${seal()}</span><span class="assignment"><span class="eyebrow">${tr('旅行来信','LETTERS')} · ${num(collected(s))} / 07</span><strong>${label}</strong><span>${goal}</span></span>`,'assignmentCard',tr('查看旅行来信 J','View letters · J'));
}
function showHeldKeys(s){
  const bar=$('directionKeys');
  if(!bar)return;
  bar.hidden=!s.keys;
  for(const el of bar.children)el.classList.toggle('pressed',!!s.keys?.includes(el.textContent));
}
function daylightHud(s){
  return `<div class="cornerLeft">${missionCard(s)}</div>
    <div class="north">${btn('map','<canvas id="mini" width="346" height="346"></canvas><b>N</b>'+keycap('M'),'mini',tr('旅行地图 M','Map · M'))}
    ${btn('time','<span id="clock"></span>','clockBtn',tr('等候光线 T','Wait for light · T'))}</div>
    <div class="topButtons">${shortcut('mute',s.muted?'mute':'sound','',tr('声音 N','Sound · N'),'light')}${shortcut('pause','menu','',tr('旅途指南 Esc','Field guide · Esc'),'light')}</div>
    <div id="where"><div id="directionKeys" hidden aria-hidden="true">${['W','A','S','D'].map(keycap).join('')}</div><span>${icon('tag',15)} ${tr('云 海 群 岛','C L O U D S E A')} <i></i> <span id="count"></span></span><strong id="place"></strong></div>
    <div class="belt">
      ${shortcut('album','album','B',tr('相册 B','Album · B'))}
      ${s.p.air?shortcut('rise','sunup','␣',tr('按住上升 · 松开下降','Hold to climb · Release to descend'),'lift'):
        shortcut('glide','flight','␣',tr('起飞 · 按住空格上升','Glide · Hold Space to climb'))}
      ${shortcut('camera','camera','C',tr('举起相机 C','Raise camera · C'),'shutter')}
    </div>
    <div class="walkFocus" id="nearby"></div><div id="beacon" hidden></div>
    <div id="walkTips"></div><div id="stick"><i></i></div>
    <div id="touchRun">${shortcut('run','right','',tr('加速','Sprint'),s.running?'on':'')}</div>`;
}
function finderHud(s){
  return `<div class="finder"><i></i><i></i><i></i><i></i></div><div class="cross"></div><div class="guides ${s.grid?'':'off'}"></div><div id="subject" hidden></div>
    <div class="lensHead">${btn('back',icon('back')+tr('收起相机','Back'),'darkPill')}<span id="optics"></span></div>
    <div class="camGoal"><b id="shootGoal">${locale((detour(s)||active(s)).goal)}</b><span id="frameHint"></span></div>
    <div class="tools">
    ${shortcut('find','target','R',tr('对准委托 · 列车任务可等车','Find subject · Wait for train'))}
    ${shortcut('fox','paw','F',tr('呼唤小柚','Call Pip'))}
    ${shortcut('selfie','portrait','V',tr('自拍','Portrait'),s.selfie?'on':'')}
    ${shortcut('hold',s.hold?'play':'pause','P',tr('定格时间','Freeze time'),s.hold?'on':'')}
    ${shortcut('time',skyIcon(s),'T',tr('切换时间','Wait for light'))}</div>
    <div class="zoomBar">${btn('plus',icon('plus'),'zoomBtn',tr('放大','Zoom in'))}<div><i id="zoomLine"></i></div>${btn('minus',icon('minus'),'zoomBtn',tr('缩小','Zoom out'))}<span id="lensText"></span></div>
    <div class="camBase">${btn('filter',icon('film',19)+'<span id="film">'+locale(filters[s.filter])+'</span>'+keycap('Q'),'darkPill')}
    <div class="captureZone">${btn('shutter','<i></i>','release',tr('按下快门 空格','Shutter · Space'))}
    <small>${tr('空格 · 快门','SPACE · SHUTTER')}</small></div><span class="camHint">${tr('拖动取景 · 滚轮变焦','Drag to aim · Scroll to zoom')}</span></div>`;
}
function refreshHud(s){
  document.documentElement.lang=chinese?'zh-CN':'en';
  document.body.dataset.mode=s.mode;
  $('hud').hidden=s.clean||!['camera','play'].includes(s.mode);
  if(s.mode==='play'){
    const stick=$('stick');
    $('hud').innerHTML=daylightHud(s);
    if(stick)$('stick').replaceWith(stick);
    s.hudFlight=s.p.air;showHeldKeys(s);
  }
  if(s.mode==='camera')$('hud').innerHTML=finderHud(s);
  s.nearKey=null;s.meterTime=-1;s.hintKey=null;
}
function updateHud(s,cam,draw,now){
  const out=$('toast');
  if(out.textContent!==s.toast)out.textContent=s.toast;
  out.hidden=now>s.toastTime||s.clean;
  if(s.clean||$('hud').hidden)return;
  if(s.mode==='camera'){
    if(now-s.meterTime<(draw.software?450:108)&&s.meterTime>0)return;
    s.meterTime=now;
    const a=assess(s,draw.meter()),focusBox=$('subject'),v=a.main;
    const side=detour(s),ok=side?a.ids.includes(side.id):a.matched.includes(active(s).id);
    $('shootGoal').textContent=locale((side||active(s)).goal);
    $('optics').textContent=round(28*s.zoom)+' mm   /   '+clockFace(s.hour)+'   /   '+num(s.photos.length+1);
    $('frameHint').textContent=(ok?'✓  ':'')+a.advice;
    $('frameHint').classList.toggle('ready',ok);
    $('lensText').textContent=s.zoom.toFixed(1)+'×';
    $('zoomLine').style.bottom=(s.zoom-.71)/5.29*100+'%';
    focusBox.hidden=!v;
    if(v){
      const q=(k)=>round(k*1000)/10+'%';
      const h=clamp(v.h+.057,.102,.61),w=clamp(v.w+.038,.056,.46);
      Object.assign(focusBox.style,{left:q(clamp(v.x,w/2+.03,.97-w/2)),top:q(clamp(v.y,h/2+.068,.85-h/2)),width:q(w),height:q(h)});
      focusBox.classList.toggle('highTag',v.y+h/2>.72);
      focusBox.classList.toggle('locked',ok);
      focusBox.innerHTML='<span>'+locale(subjects[v.key])+'</span>';
    }
    return;
  }
  if(s.mode!=='play')return;
  if(s.hudFlight!==s.p.air)refreshHud(s);
  const currentPlace=s.p.whale?tr('云鲸夜航','Whale flight'):placeName(s.place);
  if($('place').textContent!==currentPlace)$('place').textContent=currentPlace;
  const seen=num(s.visits.length)+' / 10';
  if($('count').textContent!==seen)$('count').textContent=seen;
  const clock=$('clock'),label=clockFace(s.hour);
  if(clock.textContent!==label)clock.innerHTML=icon(skyIcon(s),16)+label;
  const current=interaction(s);
  if(s.nearKey!==current?.label){
    s.nearKey=current?.label;
    $('nearby').innerHTML=current?btn('interact',keycap('E')+current.label,'action'):'';
  }
  const hint=current?'':s.p.air?'air':s.path.length?'walk':s.started?'': ('ontouchstart' in window?'touch':'first');
  if(hint!==s.hintKey){
    s.hintKey=hint;
    $('walkTips').innerHTML=hint==='first'?'<span>'+keycap('W')+tr('前进','Walk')+' · '+keycap('A / D')+tr('按住转弯','Hold to turn')+' · '+keycap('C')+tr('拍照','Camera')+'</span>':
      hint==='touch'?'<span>'+tr('左侧摇杆移动 · 滑动环视','Move with the stick · Swipe to look')+'</span>':
      hint==='air'?btn('glide','<strong id="altitude"></strong><span class="airText"></span>'+icon('down',16),'darkPill flightReadout',tr('切换快速下降 E','Toggle fast descent · E')):
      hint==='walk'?btn('stop',icon('pause',15)+tr('停止跟随路线','Stop walking'),'darkPill'):'';
  }
  if(s.p.air){
    const p=s.p,shallow=p.overWater&&p.clearance<1.15;
    const altitude=round(p.clearance)+' m '+(p.vy>.2?'↑':p.vy<-.18?'↓':'·');
    if($('altitude').textContent!==altitude)$('altitude').textContent=altitude;
    document.querySelector('.lift')?.classList.toggle('rising',p.climbing);
    const airText=shallow?tr('贴水滑行 · 往岸边降落','Fly to shore to land'):
      p.drop?tr('快速下降 · 再点取消','Descending · Tap to cancel'):
      'ontouchstart' in window?tr('按住右侧上升键','Hold the climb button'):
      tr('空格升降 · A / D 转弯 · 松手前滑','Space lifts · A / D turn · Release to glide');
    const el=document.querySelector('.airText');if(el.textContent!==airText)el.textContent=airText;
  }
  const goal=destination(s,s.world),d=xz(s.p.pos,goal),beacon=$('beacon');
  beacon.hidden=d<4.1||!s.started||allSent(s)&&!s.custom;
  if(!beacon.hidden){
    const v=cam.project(add(goal,[0,2.81,0]));
    const x=v.depth>0?clamp(v.x,.08,.914):dot(sub(goal,cam.eye),cam.r)<0?.085:.91;
    beacon.style.left=x*100+'%';beacon.style.top=(v.depth>0?clamp(v.y,.23,.635):.48)*100+'%';
    if(beacon.dataset.range!==String(round(d))){beacon.dataset.range=round(d);beacon.innerHTML=icon('tag',18)+round(d)+' m'}
  }
  if(!s.miniAt||now>s.miniAt+88||s.staged){paintMini(s);s.miniAt=now}
}
