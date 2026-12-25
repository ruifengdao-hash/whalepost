const primary=(a,label,n='right')=>btn(a,label+icon(n,18),'primary');
const second=(a,label,n)=>btn(a,(n?icon(n,17):'')+label,'secondary');
const closeBtn=()=>btn('back',icon('close',20),'x',tr('返回 Esc','Back · Esc'));
function heading(s,activeTab){
  return `<header><div class="brand">${seal()}<span>${tr('云鲸来信','Whalepost')}</span></div><nav>
  ${[['map','map','地图','Map'],['letter','letter','来信','Letters'],['album','album','相册','Album']].map(([a,n,z,e])=>btn(a,icon(n,19)+tr(z,e),activeTab===a?'chosen':'')).join('')}</nav>${closeBtn()}</header>`;
}
const note=(text,n='compass')=>'<div class="note">'+icon(n,18)+'<span>'+text+'</span></div>';
const stampText=t=>'<span class="postmark">'+t+'</span>';
const progress=s=>tr('来信','Letters')+' '+collected(s)+'/7　'+tr('已寄出','Posted')+' '+s.sent.length+'/7';
function photoTitle(p){return p.selected?locale(letters[p.selected-1].title):placeName(p.place)}
function polaroid(s,id){
  const p=s.photos[id];
  return btn('view-'+id,`<img src="${p.src}" alt=""><b>${photoTitle(p)}</b><small>${p.time} · ${p.mm} mm${p.bonus.includes(p.selected)?'　✦':''}</small>`,'polaroid');
}
function chartPage(s){
  const pin=s.mapPin,loc=s.mapPlace??(pin?nearestPlace(pin):active(s).place);
  const send=!pin&&collected(s)===7&&!allSent(s),l=letters.find(a=>a.place===loc);
  const dest=pin||destination(s,s.world),file=s.filed[l?.id]??(s.photos.length?s.photos.length-1:undefined);
  const loose=pin&&s.mapPlace==null;
  const name=send?tr('最近的邮筒','Nearest postbox'):loose?tr('自选落脚点','Your waypoint'):placeName(loc);
  const info=send?tr('七张照片都已备好。把它们投入红色邮筒。','All seven prints are ready. Drop them at a red postbox.'):
    loose?tr('点击地图上的另一处，可以改走别的路线。','Pick another point on the chart to change the route.'):
    l?locale(l.goal):tr('车站纪念邮票 · ','Rail souvenir · ')+locale(sideTrips[loc-7].goal);
  const distance=round(xz(s.p.pos,dest));
  return `<section class="paper book atlas">${heading(s,'map')}<div class="atlasBody">
   <div class="mapBorder"><canvas id="chart" width="1152" height="1152" aria-label="${tr('点击地图选择目的地','Choose a waypoint on the map')}"></canvas></div>
   <aside><div class="eyebrow">${icon('compass',17)} ${tr('云海群岛','CLOUDSEA ISLES')} · ${s.visits.length} / 10</div>
   <h2>${name}</h2>
   <p>${info}</p>
   ${file!==undefined?polaroid(s,file):'<div class="ticket">'+seal()+'<span><small>'+tr('全岛通票','ISLAND PASS')+'</small><b>'+tr('云海环线','Cloudsea Line')+'</b><small>✦  WHALEPOST  ✦</small></span>'+icon('train',26)+'</div>'}
   <div class="legend"><span><i></i>${tr('山路','Path')}</span><span><i></i>${tr('铁路','Rail')}</span><span><i></i>${tr('邮筒','Post')}</span></div>
   <div class="routeInfo">${icon('route',18)} <span id="range">${distance} m</span></div>
   ${primary('go',distance<2&&!loose&&!send?tr('举起相机','Raise camera'):tr('沿路线出发','Walk this route'),'route')}
   ${pin?second('resetPin',tr('回到推荐路线','Show current letter'),'letter'):note(tr('点击地图选点。移动键可随时停止自动行走。','Click a point to plan a walk. Move manually to stop.'),'tag')}
   </aside></div></section>`;
}
function mailPage(s){
  const selected=s.pageLetter??s.pin,l=letters[selected],sent=s.sent.includes(l.id),id=s.filed[l.id],waiting=inBag(s);
  return `<section class="paper book mail">${heading(s,'letter')}<div class="mailBody">
   <div class="list"><div class="eyebrow">${progress(s)}</div>
   ${letters.map((v,i)=>btn('select-'+i,'<span>'+num(i+1)+'</span><b>'+locale(v.title)+'</b>'+
     (s.best.includes(v.id)?icon('star',16):'')+icon(s.sent.includes(v.id)?'check':isFiled(s,v.id)?'picture':'letter',17),selected===i?'selected':'')).join('')}
   ${waiting.length?primary('postRoute',tr('去寄信','Find postbox')+' · '+waiting.length,'letter'):allSent(s)?primary('ending',tr('重温旅程','Our journey'),'star'):''}</div>
   <article class="letterPage"><div class="eyebrow">${tr('来自','FROM')} ${locale(l.from)}　/　${placeName(l.place)}</div>
    <h2>${locale(l.title)}</h2><p>${locale(sent?l.reply:l.ask)}</p>
    ${sent?stampText(tr('已寄达','POSTED')):''}
    ${id!==undefined?polaroid(s,id):'<div class="request">'+icon('camera',23)+'<b>'+locale(l.goal)+'</b></div>'}
    <div class="special">${s.best.includes(l.id)?stampPicture(l.id):''}${note(locale(l.bonus)+(s.best.includes(l.id)?' ✓':''),'star')}</div>
    ${id===undefined?note(locale(l.hint)):''}
    <div class="row">${primary('track-'+selected,id===undefined?tr('前往推荐机位','Walk to photo spot'):tr('再次取景','Visit again'),'route')}
     ${second('pin-'+selected,tr('查看路线','See route'),'map')}</div>
   </article></div></section>`;
}
function albumPage(s){
  const ids=new Set(s.photos.flatMap(p=>p.ids));
  return `<section class="paper book album">${heading(s,'album')}
    <div class="albumHead"><h2>${tr('沿途拾光','Travel prints')}<em>${num(s.photos.length)}</em></h2>
    <span>${tr('发现','Seen')} ${ids.size}/${subjects.length-1}　✦ ${tr('特别构图','Special frames')} ${s.best.length}/7　${tr('邮票','Stamps')} ${stampsHeld(s).size}/12</span></div>
    <div class="albumGrid">${s.photos.length?s.photos.map((_,j)=>polaroid(s,s.photos.length-1-j)).join(''):
      '<div class="empty">'+seal()+'<h3>'+tr('你的第一张照片会是什么？','What will you see first?')+'</h3>'+primary('camera',tr('出发拍照','Take a photo'),'camera')+'</div>'}</div>
    <div class="fieldnotes">${subjects.slice(1).map((a,i)=>'<span class="'+(ids.has(i+1)?'found':'')+'">'+(ids.has(i+1)?'✓ ':'· ')+locale(a)+'</span>').join('')}</div>
    <small class="localNote">${s.temporary?tr('仅本次游玩可见，请下载照片留存。','Session only. Download your prints to keep them.'):tr('本机相册保存压缩副本 · 点击照片查看或下载','Compact copies on this device · Open a print to download')}</small>
    </section>`;
}
function printView(s,review){
  const idx=review?-1:s.viewing,p=review?s.print:s.photos[idx],l=letters[p.selected-1];
  const sent=s.sent.includes(p.selected),special=p.bonus.includes(p.selected);
  return `<section class="paper printView">${closeBtn()}
  <figure><img src="${p.src}" alt="${photoTitle(p)}"><figcaption><b>${placeName(p.place)}</b><span>${p.time} · ${p.mm} mm</span>${stampText(tr('云海邮政','AIR MAIL'))}</figcaption></figure>
  <aside><div class="eyebrow">${review?tr('快门记录','NEW EXPOSURE'):tr('相册','PRINT')}　${num(review?s.photos.length+1:idx+1)}</div>
    <h2>${photoTitle(p)}</h2>
    <div class="score">${[0,1,2].map(i=>'<span class="'+(i<p.medal?'bright':'')+'">✦</span>').join('')} <small>${locale(filters[p.film])}</small></div>
    <p>${l?locale(sent?l.reply:l.ask):tr('没有委托的风景，也值得留住。','Some places are worth remembering just for yourself.')}</p>
    ${l?note(sent?tr('已寄达','Delivered'):isFiled(s,l.id)?tr('已收录这封来信','Letter already filled'):tr('符合委托 · ','Request met · ')+locale(l.from),'letter'):''}
    ${special?note(tr('特别构图 · ','Special frame · ')+locale(l.bonus),'star'):''}
    ${p.ids.filter(k=>k>=16).map(k=>note(tr('纪念邮票 · ','Souvenir stamp · ')+locale(subjects[k]),'star')).join('')}
    <div class="tags">${p.ids.slice(0,6).map(k=>'<span>'+locale(subjects[k])+'</span>').join('')}</div>
    <div class="downloadRow">${btn('write',icon('letter',16)+tr('制作明信片','Make a postcard'))}${btn('raw',icon('down',16)+tr('下载照片','Save photo'))}</div>
    <div class="row">${review?primary('keep',tr('收进相册','Keep print'),'check')+second('retake',tr('重拍','Retake'),'refresh'):
     second('prev',tr('上一张','Previous'),'back')+second('next',tr('下一张','Next'),'right')}</div>
    </aside></section>`;
}
function timePage(s){
  return `<section class="paper dialog sundial">${closeBtn()}<div class="eyebrow">${placeName(s.place)}　·　${clockFace(s.hour)}</div>
    <h2>${tr('等一束光','Wait for the light')}</h2>
    <div class="times">${times.map(([h,n,z,e],i)=>btn('hour-'+i,icon(n,37)+'<b>'+tr(z,e)+'</b><span>'+clockFace(h)+'</span>')).join('')}</div>
    ${note(tr('等待只改变天色，不改变位置或相册。','Keep your position and prints while the light changes.'),'clock')}
    </section>`;
}
function personPage(s){
  const l=letters[s.friend],done=isFiled(s,l.id);
  return `<section class="paper dialog">${closeBtn()}<div class="eyebrow">${placeName(l.place)}　/　${locale(l.title)}</div>
   <h2>${locale(l.from)}</h2><p>${locale(done?l.reply:l.ask)}</p>${note(locale(l.hint))}
   <div class="row">${primary('pin-'+s.friend,tr('在地图上看看','See it on the map'),'map')}${second('back',tr('再见','See you'))}</div></section>`;
}
function postPage(s){
  const bag=inBag(s);
  return `<section class="paper dialog">${closeBtn()}<div class="eyebrow">WHALEPOST　 /　 ${placeName(s.place)}</div>
   <h2>${tr('云鲸邮筒','Sky mail')}</h2>
   <p>${bag.length?tr('小柚在等你封好这些回信。','Pip is ready to send these replies.'):allSent(s)?tr('所有回信都到了。邮筒里还留着给你的最后一封。','All your cards arrived. There is one last letter for you.'):tr('收好照片再来吧。你可以一次寄出多张明信片。','Save a photograph first. You can post several replies together.')}</p>
   <div class="deck">${bag.map(l=>polaroid(s,s.filed[l.id])).join('')}</div>
   <div class="row">${bag.length?primary('send',tr('盖章寄出','Stamp & post')+' · '+bag.length,'letter'):
    allSent(s)?primary('ending',tr('打开回信','Read the reply'),'letter'):primary('letter',tr('查看来信','Open letters'),'letter')}
   ${second('back',tr('离开','Back'))}</div></section>`;
}
function endingPage(s){
  return `<section class="paper ending">${closeBtn()}<div class="eyebrow">W H A L E P O S T　 ✦　 07 / 07</div>
   <h1>${tr('亲爱的旅行者，展信好','Dear traveler,')}</h1>
   <p>${tr('我收到了七张明信片。你说自己没拍到风，可每张照片里，都有风经过的样子。','Seven postcards made it here. You wrote that you couldn’t photograph the wind. I can see it in every one.')}</p>
   <div class="deck">${letters.map(l=>polaroid(s,s.filed[l.id])).join('')}</div>
   <p class="signoff">${tr('下次，换我来给你拍照。　—— 未来的你','Next time, let me take your picture.　— Your future self')}</p>
   <div class="row">${primary('whale',tr('登上云鲸，去看灯会','Ride the post whale'),'moon')}${second('album',tr('翻看相册','See prints'),'album')}${second('back',tr('继续旅行','Keep exploring'))}</div></section>`;
}
function pausePage(s){
  const rows=[
    ['W / S',tr('前进 / 掉头 · Shift 加速','Forward / U-turn · Shift to sprint')],['A / D',tr('按住持续转弯，可同时前进','Hold to turn while moving')],
    ['C',tr('举起或收起相机','Raise or lower camera')],['E',tr('交谈 · 寄信 · 乘车','Talk · Post · Ride')],
    ['Space',tr('按住爬升，松开向前滑降','Hold to climb, release to glide')],['T',tr('等候光线','Wait for light')],
    ['↔',tr('拖动环视 · 点地面行走','Drag to look · Click to walk')],['E',tr('滑翔中快速下降','Fast descent in flight')],
    ['M / J / B',tr('地图 · 来信 · 相册','Map · Letters · Album')],['H',tr('隐藏或恢复界面','Hide or show controls')],
    ['R / F',tr('寻找目标 · 呼唤小柚','Find subject · Call Pip')],['Q / V',tr('切换滤镜 · 自拍','Filter · Self-portrait')],
    ['P / G',tr('定格时间 · 九宫格','Freeze time · Grid')],['Space',tr('快门 · 滚轮变焦','Shutter · Wheel to zoom')]
  ];
  return `<section class="paper dialog guide">${closeBtn()}<div class="eyebrow">W H A L E P O S T　/　${progress(s)}</div>
   <h2>${tr('旅行手册','Field guide')}</h2><p>${tr('和小柚一起拍下七封来信里的风景。把照片收进相册，在任意红邮筒寄出回信。','Photograph the seven requests with Pip. Keep your prints and post them at any red box.')}</p>
   <div class="helpKeys">${rows.map(([k,t],i)=>(i===10?'<div class="eyebrow">'+tr('取景时','VIEWFINDER')+'</div>':'')+'<div>'+keycap(k)+t+'</div>').join('')}</div>
   <div class="settings">${second('lang',chinese?'English':'简体中文')}${second('mute',s.muted?tr('已静音','Muted'):tr('声音开','Sound on'),s.muted?'mute':'sound')}
   ${second('quality',tr('画质 · ','Quality · ')+locale([['流畅','Lite'],['均衡','Balanced'],['精细','High']][s.quality]))}
   ${second('follow',s.autoFollow?tr('视角 · 自动跟随','Camera · Follow'):tr('视角 · 自由','Camera · Free'))}
   ${second('home',tr('回到花坡','Return to meadow'),'tag')}</div>
   <div class="row">${primary('back',tr('继续旅行','Continue'),'play')}</div>
   <small class="localNote">${s.temporary?tr('仅本次旅程有效，记得下载照片。','Session only. Download your prints.'):tr('进度和相册自动保存在本机浏览器。','The journal is saved in this browser.')}</small></section>`;
}
function layout(s){
  const host=$('overlay');
  const pages={map:chartPage,letter:mailPage,album:albumPage,time:timePage,post:postPage,npc:personPage,
    review:a=>printView(a,true),view:a=>printView(a,false),write:writePage,ending:endingPage,pause:pausePage};
  refreshHud(s);
  host.hidden=!pages[s.mode];
  host.innerHTML=pages[s.mode]?.(s)||'';
  if(s.mode==='write')prepareCard(s);
  if(s.mode==='map'){
    paintAtlas(s);
    const n=s.previewPath.length;
    if(n)$('range').textContent=round(s.previewPath.reduce((sum,p,i)=>sum+xz(p,i?s.previewPath[i-1]:s.chartOrigin),0))+' m · '+tr('步行','on foot');
    else if(xz(s.p.pos,s.mapPin||destination(s,s.world))>4)$('range').textContent=tr('无陆路 · 可改用滑翔翼','No trail · Use a glider');
    $('chart').addEventListener('click',e=>{
      const r=e.target.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*EDGE*2,z=((e.clientY-r.top)/r.height-.5)*EDGE*2;
      const label=s.mapLabels.find(a=>abs(toMap(x)-a.x)<a.width/2&&abs(toMap(z)-a.y)<22);
      const i=label?.i??nearestPlace([x,0,z]),p=places[i],request=letters.find(l=>l.place===i);
      s.mapPlace=label||hypot(p[1]-x,p[2]-z)<11?i:null;
      s.mapPin=s.mapPlace==null?s.world.on(x,z):s.world.on(request?.x??p[1],request?.z??p[2]);
      layout(s);
    });
  }
}
