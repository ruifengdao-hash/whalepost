// A printed relief survey. The island, bathymetry, track and walking routes
// are sampled from play, with icons drawn at their actual world coordinates.
const chartSize=1152, toMap=x=>(x+EDGE)*4;
function trace(c,path){
  c.beginPath();path.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](toMap(x),toMap(z)));
}
function disk(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function poly(c,col,...coords){
  c.beginPath();for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);c.closePath();c.fillStyle=col;c.fill();
}
function mapIcon(c,x,y,k){
  c.save();c.translate(x,y);c.lineCap='round';c.lineJoin='round';
  const oxide='#d85835',white='#ffefa9',ink='#254c54',ochre='#d08b45';
  function line(a,b,d,e,w,color){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
  function cabin(x,y,r){
    poly(c,white,x-r,y,x-r,y-r,x,y-1.7*r,x+r,y-r,x+r,y);
    poly(c,oxide,x-r*1.24,y-r*.81,x,y-r*2.14,x+r*1.27,y-r*.81);
    line(x,y-.21*r,x,y-.66*r,r*.41,ink);
  }
  if(k===0){
    for(let j=0;j<7;j++){let x=j*8-24,y=sin(j)*10-16;line(x,1,x,y,3,'#498467');disk(c,x,y,6,j%2?'#fff2c4':'#ee8392');disk(c,x,y,2,ochre)}
  }else if(k===1){
    poly(c,'#ffeed7',-13,2,-8,-26,8,-26,13,2);
    poly(c,oxide,-12,-25,0,-41,12,-25);
    for(let j=0;j<4;j++){
      c.save();c.translate(0,-24);c.rotate(j*PI/2+.59);line(0,0,0,-26,3,ink);line(3,-10,3,-24,6,'#fffce5');c.restore();
    }
    disk(c,0,-24,3,ochre);
  }else if(k===2){
    cabin(-16,-6,12);cabin(15,-2,14);line(0,0,0,-33,15,'#fff6cb');poly(c,oxide,-11,-32,0,-56,11,-32);disk(c,0,-23,7,ink);disk(c,0,-23,4,'#ffedc7');
  }else if(k===3){
    poly(c,'#607e7d',-34,1,-17,-33,12,-43,35,1);
    for(let j=0;j<3;j++)line(-8+j*10,-28,-14+j*12,1,9,j%2?'#68d6d3':'#e4f2d6');
  }else if(k===4){
    poly(c,'#607e91',-37,6,-6,-53,33,6);poly(c,'#fffcec',-22,-20,-6,-53,11,-26,0,-30,-5,-18,-9,-28);
    disk(c,0,-12,16,ink);line(-14,-3,14,-3,12,white);line(2,-21,18,-32,8,ochre);disk(c,18,-32,5,ink);
  }else if(k===5){
    for(const j of [-1,1])line(j*16,0,j*15,-34,7,oxide);
    line(-22,-25,22,-25,5,oxide);line(-27,-36,27,-36,7,ink);line(-31,-40,-24,-36,5,ink);line(31,-40,24,-36,5,ink);
    disk(c,0,-29,6,ochre);
  }else if(k===6){
    poly(c,oxide,-19,-29,19,-29,5,-8,-5,-8);disk(c,0,-31,19,oxide);
    c.fillStyle=white;c.beginPath();c.ellipse(0,-31,7,19,0,0,TAU);c.fill();line(0,-4,0,0,9,ink);
  }else if(k===7){
    for(const i of [-1,1]){
      line(10*i,-21,13*i,0,5,ink);line(10*i,-20,-11*i,0,2,ink);
    }
    line(-16,-19,16,-19,6,ink);line(0,-32,0,-27,24,oxide);
    poly(c,'#176068',-21,-39,0,-54,21,-39);disk(c,0,-31,4,white);
  }else if(k===8){
    line(-4,-29,-4,-2,7,ink);line(-4,-8,12,-24,4,ink);
    for(const [u,v] of [[-14,-23],[9,-26],[-3,-36]])disk(c,u,v,15,'#26725d');
    for(const [u,v] of [[-14,-36],[11,-20],[-3,-30],[-18,-18],[8,-41]])disk(c,u,v,5,'#ffa42f');
  }else{
    line(0,-53,0,-12,3,ink);
    poly(c,'#fffbe3',-3,-48,-4,-15,-27,-15);poly(c,'#ffbf4e',4,-39,20,-15,4,-15);
    poly(c,oxide,-31,-11,31,-11,19,1,-19,1);line(-31,3,33,3,4,'#4ba4a0');
  }
  c.restore();
}
function makeChart(w){
  const art=paper(chartSize,chartSize),c=art.getContext('2d'),im=c.createImageData(chartSize,chartSize);
  const rng=stream(9495);
  for(let j=0,k=0;j<chartSize;j++)for(let i=0;i<chartSize;i++,k+=4){
    const x=i*.25-EDGE,z=j*.25-EDGE,h=w.ground(x,z),n=noise(x*.161,z*.161),r=(rng()-.5)*11;
    let color,shadow=0;
    if(h<0){
      color=blend('67c4bf','327e91',-h*.167+.24*(n-.5));
      if(h>-.49)color=rgb('f1f0cd');
      else if(abs(h+2.4)<.095)shadow=22;
    }else{
      color=blend('f7dca1','c0d477',smooth(.48,2.3,h));
      color=blend(color,'4c986c',smooth(2,11.3,h+6*(n-.52)));
      color=blend(color,'c3b98e',smooth(12,20,h));color=blend(color,'fff9df',smooth(18,25,h));
      shadow=clamp((w.ground(x+.4,z+.47)-w.ground(x-.43,z-.4))*47,-49,42);
      if(h%2.47<.119)shadow-=15;
    }
    for(let ch=0;ch<3;ch++)im.data[k+ch]=color[ch]*255+shadow+r;im.data[k+3]=255;
  }
  c.putImageData(im,0,0);
  c.lineCap='round';c.lineJoin='round';
  for(let i=0;i<3400;i++){
    const x=rng()*284-142,z=rng()*280-140,h=w.ground(x,z),a=toMap(x),b=toMap(z),r=rng()*6+3;
    if(h<-.6){
      c.fillStyle='#c2f2e959';c.fillRect(a,b,r*1.7,1.6);continue;
    }
    if(h<2.12||w.road(x,z)<2.6||trackDistance(x,z)<2||rng()>.74*noise(x*.061,z*.069))continue;
    const t=x>32&&z<7;
    disk(c,a+3,b,r*.69,'#285b4f40');
    poly(c,t?'#b67650':'#2d7961',a-r,b,a,b-2.18*r,a+r,b);
    poly(c,t?'#ffc17c':'#579c5a',a-r,b,a,b-2.18*r,a,b-r*.1);
  }
  for(const t of w.trails){
    trace(c,t);c.lineWidth=10;c.strokeStyle='#A9754e80';c.stroke();c.lineWidth=6;c.strokeStyle='#fff0b3';c.stroke();
  }
  trace(c,Array.from({length:257},(_,j)=>{const [x,,z]=rail(TAU*j/256);return [x,z]}));
  c.lineWidth=6;c.strokeStyle='#765d49';c.stroke();c.lineWidth=3;c.strokeStyle='#fff9d7';c.setLineDash([6,9]);c.stroke();c.setLineDash([]);
  for(let i=0;i<places.length;i++){
    const a=places[i];c.save();c.shadowColor='#062f4173';c.shadowBlur=2.8;c.shadowOffsetY=3;
    mapIcon(c,toMap(a[1]),toMap(a[2]),i);c.restore();
  }
  for(const [x,z] of postboxes){disk(c,toMap(x),toMap(z),7,'#fff2cc');disk(c,toMap(x),toMap(z),4.4,'#da4d36')}
  return art;
}
function marker(c,p,a,r){
  c.save();c.translate(toMap(p[0]),toMap(p[2]));c.rotate(a);
  c.shadowColor='#263c45b6';c.shadowBlur=6;c.shadowOffsetY=3;
  poly(c,'#fffef1',0,-r*1.26,r*.86,r,0,r*.58,-r*.86,r);
  c.shadowBlur=0;c.shadowOffsetY=0;
  poly(c,'#db4831',0,-r*.938,r*.58,r*.645,0,r*.338,-r*.58,r*.645);c.restore();
}
function mapRoute(c,p,path,wide){
  if(!path.length)return;
  trace(c,[p,...path].map(q=>[q[0],q[2]]));c.lineJoin='round';c.lineCap='round';
  c.lineWidth=wide?15:10;c.strokeStyle='#fff5d6';c.stroke();
  c.lineWidth=wide?8:6;c.strokeStyle='#d6472d';c.setLineDash([11,14]);c.stroke();c.setLineDash([]);
}
function mapTrain(c,s,r){
  const pos=trainPose(s.train).pos;
  disk(c,toMap(pos[0]),toMap(pos[2]),r,'#ffedbe');
  disk(c,toMap(pos[0]),toMap(pos[2]),.73*r,'#214754');
}
function paintMini(s){
  const mini=$('mini');if(!mini)return;
  const c=mini.getContext('2d'),p=s.p.pos,r=173;
  c.fillStyle='#59abae';c.fillRect(0,0,r*2,r*2);
  c.save();c.translate(r-toMap(p[0]),r-toMap(p[2]));c.drawImage(s.chart,0,0);
  mapRoute(c,p,s.path,false);mapTrain(c,s,10.4);
  const b=destination(s,s.world),d=xz(b,p);
  if(d>3&&(!allSent(s)||s.custom)){
    const loc=vMix(p,b,min(1,36/d));disk(c,toMap(loc[0]),toMap(loc[2]),14,'#8c4a29');disk(c,toMap(loc[0]),toMap(loc[2]),10,'#ffe881');
  }
  marker(c,p,s.yaw,21);c.restore();
}
function paintAtlas(s){
  const sheet=$('chart'),c=sheet.getContext('2d'),w=s.world;
  c.drawImage(s.chart,0,0);
  let dest=s.mapPin||destination(s,w);
  const origin=s.p.air||s.p.riding||s.p.whale?safeLanding(s):s.p.pos;
  s.previewPath=route(w,origin,dest);s.chartOrigin=origin;
  c.save();c.translate(toMap(-6),toMap(3));c.fillStyle='#cbf1dc';
  c.textAlign='center';c.font=chinese?'bold 23px SimSun':'italic bold 22px Georgia';
  c.fillText(tr('云 镜 湖','Mirror Lake'),0,19);
  for(const k of [-1,1]){
    c.beginPath();c.moveTo(k*12,-8);c.quadraticCurveTo(k*2,-18,0,-7);
    c.strokeStyle='#fffbd6';c.lineWidth=3;c.stroke();
  }
  c.restore();
  mapRoute(c,origin,s.previewPath,true);s.mapLabels=[];
  const obstacles=[s.p.pos,dest,trainPose(s.train).pos].map(v=>[toMap(v[0]),toMap(v[2])]);
  for(let i=0;i<places.length;i++){
    const p=places[i],x=toMap(p[1]),base=toMap(p[2]);
    const name=placeName(i);c.font=chinese?'bold 26px Microsoft YaHei':'bold 24px Georgia';
    const width=c.measureText(name).width+26;
    const y=[32,-82,66,-126].map(d=>base+d).find(h=>!obstacles.some(([u,v])=>abs(u-x)<width/2+20&&abs(v-h)<38)
      &&!s.mapLabels.some(a=>abs(a.x-x)<(a.width+width)/2+5&&abs(a.y-h)<40))??base+32;
    s.mapLabels.push({x,y,width,i});
    c.beginPath();c.roundRect(x-width/2,y-19,width,38,12);
    const selected=i===(s.mapPlace??(s.mapPin?-1:active(s).place));
    c.fillStyle=selected?'#b94329':s.visits.includes(i)?'#123f4df6':'#fff4dcf6';c.fill();c.textAlign='center';
    if(selected){c.lineWidth=3;c.strokeStyle='#fff3c6';c.stroke()}
    c.fillStyle=s.visits.includes(i)||selected?'#fff4dc':'#1b4952';c.fillText(name,x,y+8);
  }
  mapTrain(c,s,15);marker(c,s.p.pos,s.yaw,23);
  const x=toMap(dest[0]),y=toMap(dest[2]);
  if(xz(dest,s.p.pos)>3){disk(c,x,y,18,'#fff8df');disk(c,x,y,11,'#d74c33');disk(c,x,y,5,'#ffea98')}
  c.save();c.translate(80,83);
  disk(c,0,0,38,'#164458aa');disk(c,0,0,35,'#ffefd788');
  for(let i=0;i<4;i++){poly(c,i?'#245460':'#ce482f',0,-46,9,0,-9,0);c.rotate(PI*.5)}
  disk(c,0,0,6,'#fff6de');c.fillStyle='#fff9dc';c.font='bold 23px Georgia';c.fillText('N',0,-49);c.restore();
}
