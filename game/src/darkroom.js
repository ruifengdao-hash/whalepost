// Storage belongs exclusively to this game. No request leaves the device.
// A full-resolution exposure remains available until the next shot. The
// contact sheet uses compressed copies so the journal can reopen offline.
const POST_KEY='whalepost.island.1';
function restoreTrip(s){
  if(s.staged)return;
  try{
    const data=JSON.parse(localStorage.getItem(POST_KEY)||'null');
    if(!data)return;
    if(data.version!==1||!Array.isArray(data.frames)||!Array.isArray(data.sent))throw Error('Unrecognized journal');
    const frames=data.frames.map((photo,i)=>{
      const src=localStorage.getItem(POST_KEY+'.print.'+i);
      if(!src||!src.startsWith('data:image/jpeg;base64,'))throw Error('Missing print');
      return {...photo,src};
    });
    Object.assign(s,{photos:frames,visits:data.visits,pin:data.pin,sent:data.sent,filed:data.filed,
      talked:data.talked,best:data.best,finale:data.sent.length===7,muted:data.muted,quality:data.quality,grid:data.grid});
    s.stored=frames.length;
    if(!params.has('lang'))chinese=data.chinese;
    if(data.landing&&s.world.walkable(data.landing[0],data.landing[2])){
      s.p.pos=footAt(s.world,data.landing[0],data.landing[2]);
      s.place=nearestPlace(s.p.pos);replaceFox(s);s.yaw=data.yaw;s.hour=data.hour;
    }
  }catch{s.temporary=true}
}
function saveTrip(s){
  if(s.staged||s.preview||s.temporary)return;
  try{
    for(let i=s.stored||0;i<s.photos.length;i++){
      localStorage.setItem(POST_KEY+'.print.'+i,s.photos[i].src);
      s.stored=i+1;
    }
    const frames=s.photos.map(({src,...info})=>info);
    const landing=s.p.air||s.p.riding||s.p.whale?safeLanding(s):s.p.pos;
    const {visits,pin,sent,filed,talked,best,muted,quality,yaw,hour,grid}=s;
    localStorage.setItem(POST_KEY,JSON.stringify({version:1,frames,landing,chinese,grid,
      visits,pin,sent,filed,talked,best,muted,quality,yaw,hour}));
  }catch{
    s.temporary=true;
    say(s,tr('本地空间不足，请下载想保留的照片','Local storage unavailable. Download prints to keep them.'));
  }
}
function paper(w,h){
  const c=document.createElement('canvas');c.width=round(w);c.height=round(h);return c;
}
function expose(s,draw,scene){
  // Repaint synchronously so a movement or zoom immediately before a click
  // is included in both the ID buffer and the print. No HUD is on this canvas.
  draw.paint(s,camera(s),true);
  const result=assess(s,draw.meter()),width=min(800,scene.width,round(760*scene.width/scene.height));
  const thumb=paper(width,width*scene.height/scene.width),ctx=thumb.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(scene,0,0,width,thumb.height);
  s.full=scene.toDataURL('image/jpeg',.956);s.fullIndex=-1;
  const {ids,matched,selected,medal,bonus}=result;
  s.print={ids,matched,selected,medal,bonus,place:s.p.whale?10:s.place,time:clockFace(s.hour),
    src:thumb.toDataURL('image/jpeg',.764),film:s.filter,mm:round(s.zoom*28)};
  soundFX('shutter');
}
function filePrint(s){
  const p=s.print,index=s.photos.length;
  s.photos.push(p);s.fullIndex=index;
  if(p.selected){
    const id=p.selected;
    if(p.bonus.includes(id)&&!s.best.includes(id))s.best.push(id);
    if(!isFiled(s,id)||(!s.sent.includes(id)&&
      (p.bonus.includes(id)||!s.photos[s.filed[id]].bonus.includes(id))))s.filed[id]=index;
    if(isFiled(s,active(s).id))nextLetter(s);
  }
  s.print=null;saveTrip(s);soundFX('paper');
}
function stampInk(c,x,y,r,angle=-.21){
  c.save();c.translate(x,y);c.rotate(angle);c.strokeStyle='#c85338';c.fillStyle='#c85338';c.lineWidth=r*.051;
  for(const k of [1,.84]){c.beginPath();c.arc(0,0,k*r,0,TAU);c.stroke()}
  c.font='bold '+round(r*.243)+'px Georgia,serif';c.textAlign='center';
  c.fillText('WHALEPOST',0,-r*.132);c.fillText('✦   AIR   ✦',0,r*.295);
  for(let i=-1;i<=1;i++){
    c.beginPath();
    for(let j=0;j<40;j++)c.lineTo(r*(.9+j/24),r*(i*.181+.109*sin(j*.225)));
    c.stroke();
  }
  c.restore();
}
