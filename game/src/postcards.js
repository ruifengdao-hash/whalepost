// The same little prints appear in the stamp book and on exported postcards.
const stamps=[];
function postage(id){
  if(stamps[id])return stamps[id];
  const art=paper(244,276),c=art.getContext('2d'),sea='#20515d',paperWhite='#fff5d9';
  c.scale(2,2);c.fillStyle=paperWhite;c.fillRect(0,0,122,138);
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<14;i++)for(const x of [0,122])disk(c,x,4+10*i,2.84,sea);
  for(let i=0;i<12;i++)for(const y of [0,138])disk(c,6+10*i,y,2.84,sea);
  c.globalCompositeOperation='source-over';
  const [sky,hill,pine]=[
    ['#7db8b6','#438689',sea],['#50acae','#268198','#194563'],['#f7a766','#ce7249','#547654'],
    ['#ffc486','#dd8868','#417c75'],['#9aced3','#669e78',sea],['#8ac5da','#a5af75','#458b76'],
    ['#634f91','#3d4472','#162f50'],['#418699','#9ac8ca','#26597b'],['#f0a168','#ce654e','#5b5052'],
    ['#92bd8f','#588b72','#285d58'],['#dea4a1','#d37c66','#2d6976'],['#283468','#314e87','#2c465f']
  ][id];
  c.fillStyle=sky;c.fillRect(9,9,104,120);
  disk(c,36,37,21,id===6||id===7?'#fff4ce':'#ffd27f');
  poly(c,hill,9,86,9,78,31,52,42,61,72,34,94,57,101,51,113,69,113,99,9,99);
  poly(c,pine,9,70,39,85,66,72,85,78,113,67,113,123,9,123);
  if(id===1||id===11){
    if(id===11)for(const [x,y] of [[18,57],[62,31],[73,54],[22,82],[93,78],[68,86]])disk(c,x,y,2,'#ffd67b');
    c.save();c.translate(56,67);c.rotate(.16);
    c.beginPath();c.moveTo(-41,-1);c.bezierCurveTo(-31,-34,10,-12,24,-7);c.quadraticCurveTo(40,-1,37,-25);
    c.lineTo(30,-33);c.lineTo(40,-29);c.lineTo(50,-38);c.bezierCurveTo(53,-21,30,15,-7,15);
    c.quadraticCurveTo(-38,15,-41,-1);c.fillStyle='#143653';c.fill();
    c.beginPath();c.moveTo(-39,0);c.quadraticCurveTo(-21,7,22,3);c.quadraticCurveTo(-21,29,-39,0);c.fillStyle=paperWhite;c.fill();
    disk(c,-28,-4,2,'#fbe3ab');poly(c,'#21788c',-16,-2,-7,-1,11,17,-4,14);
    c.fillStyle=paperWhite;c.fillRect(-17,-24,13,9);poly(c,'#d64429',-20,-24,-10,-33,0,-24);
    c.restore();
  }else if(id===4){
    c.fillStyle='#b14129';c.fillRect(24,58,52,23);c.fillRect(66,47,23,34);
    c.fillStyle='#254651';c.fillRect(33,41,9,19);c.fillRect(30,40,15,5);c.fillRect(63,44,30,5);
    c.fillStyle='#ffdb82';c.fillRect(24,66,65,6);c.fillRect(72,52,12,9);
    for(const x of [36,54,78]){disk(c,x,81,9,sea);disk(c,x,81,5,paperWhite)}
    for(let j=0;j<5;j++)disk(c,39+j*9,33-j*3,j+3,paperWhite);
  }else{
    c.save();c.translate(61,88);c.scale(1.28,1.28);
    mapIcon(c,0,0,[0,0,1,2,0,6,5,4,7,8,9][id]);c.restore();
  }
  c.fillStyle=pine;c.fillRect(9,98,104,31);
  c.strokeStyle=paperWhite;c.lineWidth=.81;c.strokeRect(12.5,12.5,97,113);
  c.fillStyle=paperWhite;c.textAlign='center';c.font='bold 12px Georgia';c.fillText('WHALEPOST',61,116);
  c.fillStyle=sea;c.fillRect(84,15,25,18);c.fillStyle=paperWhite;c.font='bold 13px Georgia';c.fillText(num(id),96,29);
  stamps[id]={art,url:art.toDataURL()};return stamps[id];
}
function stampPicture(id){return '<img alt="" class="postage" src="'+postage(id).url+'">'}
function stampsHeld(s,print){
  const ids=new Set(s.photos.flatMap(p=>p.ids));
  if(print)for(const id of print.ids)ids.add(id);
  const collection=new Set([0,...s.best]);
  if(print&&print.bonus.includes(print.selected))collection.add(print.selected);
  for(const a of sideTrips)if(ids.has(a.id))collection.add(a.id-8);
  if(allSent(s))collection.add(11);
  return collection;
}
function stampName(i){
  return i===0?tr('云铃花坡','Wildflowers'):i===11?tr('云鲸夜航','Moonlit whale'):i<8?locale(letters[i-1].title):locale(subjects[i+8]);
}
function stampHint(i){
  return i===11?tr('寄出七封回信','Post all seven replies'):i<8?locale(letters[i-1].bonus):locale(sideTrips[i-8].goal);
}
function photoSource(s,p,index){return index===s.fullIndex&&s.full?s.full:p.src}
function savePicture(s,index,data,suffix){
  const a=document.createElement('a');a.href=data;
  a.download='Whalepost-'+num(index<0?s.photos.length+1:index+1)+'-'+suffix+'.jpg';a.click();
}
function writePage(s){
  const {p}=s.card,collection=stampsHeld(s,p);
  return `<section class="paper printView compose">${closeBtn()}
  <canvas id="cardCanvas" aria-label="${tr('明信片预览','Postcard preview')}"></canvas>
  <aside><div class="eyebrow">W H A L E P O S T　 /　${p.time}</div>
    <h2>${tr('寄一张风景','Make a postcard')}</h2>
    <label for="message">${tr('写给想念的人','A line for someone you miss')}</label>
    <input id="message" type="text" maxlength="38" autocomplete="off" spellcheck="false">
    <div class="eyebrow">${tr('选择邮票','Choose a stamp')}　${collection.size}/12</div>
    <div class="stampDrawer">${Array.from({length:12},(_,i)=>{
      const owned=collection.has(i);
      const desc=owned?stampName(i):tr('解锁条件 · ','Unlock · ')+stampHint(i);
      return '<button type="button" aria-label="'+desc+'" title="'+desc+'" data-stamp="'+i+'"'+(owned?'':' disabled')+'>'+stampPicture(i)+'</button>';
    }).join('')}</div>
    ${note(tr('试试特别构图，在沿线车站寻找隐藏邮票。','Try special frames and collect souvenirs at the three rail stops.'),'star')}
    <div class="row">${primary('download',tr('下载明信片','Save postcard'),'down')}${second('back',tr('返回','Back'))}</div>
    <small class="localNote">${tr('留言只印在这次下载的图片上。','Your message is only printed on this download.')}</small>
  </aside></section>`;
}
function prepareCard(s){
  const {p,index}=s.card,img=new Image(),c=$('cardCanvas'),ctx=c.getContext('2d');
  const input=$('message'),save=document.querySelector('.compose [data-act="download"]');
  input.placeholder=photoTitle(p);input.value=s.card.line;save.disabled=true;
  function paintCard(){
    if(!img.naturalWidth||s.mode!=='write'||c!==$('cardCanvas'))return;
    const w=min(2400,max(1200,img.naturalWidth)),h=round(w*img.naturalHeight/img.naturalWidth),pad=round(w*.03);
    c.width=w+pad*2;c.height=round(h+pad*6.87);
    ctx.fillStyle='#fff7e7';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,pad,pad,w,h);
    ctx.fillStyle='#1a424b';ctx.textBaseline='alphabetic';
    const title=input.value.trim()||photoTitle(p);
    let size=round(w*.037);
    do{ctx.font='bold '+size+'px Georgia, KaiTi, SimSun, serif';size--}
    while(ctx.measureText(title).width>w*.72&&size>w*.018);
    ctx.fillText(title,pad,h+pad*3.51,w*.72);
    ctx.font='600 '+round(w*.0165)+'px Segoe UI, Microsoft YaHei, sans-serif';ctx.fillStyle='#486563';
    ctx.fillText([placeName(p.place),p.time,p.mm+' mm',tr('云鲸来信','Whalepost')].join('    ·    '),pad,h+pad*5.16,w*.72);
    ctx.save();ctx.translate(w*.963,h+pad*3.92);ctx.rotate(.083);
    ctx.shadowColor='#795c3940';ctx.shadowBlur=pad*.086;ctx.shadowOffsetY=pad*.066;
    ctx.drawImage(postage(s.card.stamp).art,-pad*1.87,-pad*2.11,pad*3.74,pad*4.22);ctx.restore();
    stampInk(ctx,w*.828,h+pad*3.93,pad*1.623);
    save.disabled=false;
  }
  function updateStamp(){
    document.querySelectorAll('[data-stamp]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stamp===s.card.stamp)));
    paintCard();
  }
  document.querySelectorAll('[data-stamp]').forEach(b=>b.addEventListener('click',()=>{
    s.card.stamp=+b.dataset.stamp;updateStamp();soundFX('paper');
  }));
  input.addEventListener('input',()=>{s.card.line=input.value;paintCard()});
  updateStamp();img.onload=paintCard;img.src=photoSource(s,p,index);
}
