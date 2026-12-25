// Seven unanswered letters. The photograph is also the reply.
const params=new URLSearchParams(location.search);
let chinese=params.has('lang')?params.get('lang')==='zh':navigator.language.toLowerCase().startsWith('zh');
const tr=(zh,en)=>chinese?zh:en,locale=pair=>pair[chinese?0:1];
const placeName=i=>i===10?tr('云鲸背上','Whale deck'):places[i][chinese?3:4];
const num=n=>String(n).padStart(2,'0');
function clockFace(h){const m=floor(wrap(h,24)*60);return num(floor(m/60))+':'+num(m%60)}
const afterDark=s=>s.hour>=19.25||s.hour<5.45;
const evening=s=>s.hour>=16.6&&s.hour<19.25;
const subjects=[null,['云鲸','Post whale'],['风信磨坊','Windmill'],['杏桃钟楼','Clock tower'],['环湖列车','Lake express'],
  ['热气球','Balloon'],['绯灯神社','Lantern gate'],['天文台','Observatory'],['流光瀑布','Waterfall'],['小柚','Pip'],
  ['幼鲸','Whale calf'],['邮筒','Postbox'],['旅行者','Traveler'],['青色气球','Teal balloon'],['星斑鹿','Star deer'],['白鹤','Crane'],
  ['红水塔','Water tower'],['橘子摊','Citrus cart'],['白帆','Sailboat']];
const letters=[
  {id:1,place:0,x:0,z:62,from:['露米','Lumi'],title:['会飞的邮局','The flying post'],
   goal:['拍下背着邮局的云鲸','Photograph the post whale'],bonus:['让幼鲸也入镜','Include a whale calf'],
   ask:['我还没见过天上的邮差。听说它一转身，星星就全撒出来了。','Is it true our letters travel by whale? I heard it spills stars whenever it turns.'],
   reply:['原来信走得慢，是因为它还要等小鲸呀。','So that’s why mail takes so long. She waits for the little ones.'],
   hint:['花坡上抬头看。按 R 可以把镜头转向云鲸。','Look up from the meadow. R turns the lens toward the whale.']},
  {id:2,place:1,x:8,z:52,from:['麦子','Barley'],title:['风里的耳朵','Ears in the wind'],
   goal:['让小柚和风车同框','Frame Pip and the windmill'],bonus:['赶上落日的金光','Shoot at golden hour'],
   ask:['面粉袋上又多了两只爪印。替我拍下风车和那位小客人吧。','Two paw prints on the flour sack again. Can you catch my visitor by the mill?'],
   reply:['它竖着耳朵的时候，连风车都像是在听。给它留了一块面包。','When those ears perk up, even the mill seems to listen. I saved Pip a bun.'],
   hint:['在坡下用广角，按 F 呼唤小柚。让风车和小柚一起入镜。','Use a wide lens below the mill. Call Pip with F and keep both in frame.']},
  {id:3,place:2,x:-46,z:36,from:['阿杏','Anzu'],title:['镇上的慢钟','A little late'],
   goal:['拍一张港口钟楼的近照','Get close to the clock tower'],bonus:['把红邮筒也拍进去','Include a postbox'],
   ask:['小时候我总趁钟响跑去买杏子。想再看一眼钟面。','I used to race the bells for the first apricots at market. Show me the old clock.'],
   reply:['还是慢五分钟。那时候，爷爷特地给我留了五分钟。','Still five minutes slow. Grandpa set it that way so I’d never be late.'],
   hint:['从村口岔路往北看，靠近一些，或滚轮变焦。','Look north from the fork in the village. Step closer or zoom in.']},
  {id:4,place:3,x:-49,z:-27,from:['阿渡','Kai'],title:['下一班春天','Next stop, spring'],
   goal:['拍下过桥或进站的火车','Catch the red train up close'],bonus:['火车与瀑布同框','Frame the falls, too'],
   ask:['我曾在环湖线上剪了三十年的票。它还穿着那身红衣裳吗？','I punched tickets for thirty years on the lake line. Does she still wear red?'],
   reply:['隔着照片也能听见那声汽笛。下一班，我来当乘客。','I can almost hear the whistle. Next time I’ll be a passenger.'],
   hint:['在推荐机位按 R 等车，按 P 定格。也可以到车站附近取景。','At the overlook, R waits for the train. Freeze time with P, or visit a station.']},
  {id:5,place:6,x:-76,z:-12,from:['棉棉','Alba'],title:['把天空装满','A pocket of sky'],
   goal:['靠近并拍下热气球','Photograph a balloon up close'],bonus:['同时拍到青色和暖色气球','Include teal and warm balloons'],
   ask:['我把旧裙子缝进了气球。帮我看看，风把花纹吹到哪儿了？','I stitched my old dress into a balloon. I wonder where the wind took it.'],
   reply:['看见了！就在那里，和我第一次出门旅行时一样鲜亮。','There it is! As bright as the day I first set off on my own.'],
   hint:['往西北的晴空气球港走。从开阔地向上取景。','Head northwest to Skysail Field. Aim up from a clearing.']},
  {id:6,place:5,x:62,z:-23,from:['绯音','Emi'],title:['等灯亮起','A light left on'],
   goal:['入夜后拍下绯灯神社','Photograph the gate at night'],bonus:['灯会里拍到白鹤','Include a passing crane'],
   ask:['妈妈总在门口留盏灯。她搬去海的另一边后，换我为她点灯。','Mum always left a lamp on. Now she lives across the sea, so it’s my turn.'],
   reply:['她说看到了。整整一条街，都亮得像回家的路。','She says she can see it. The whole street looks like the way home.'],
   hint:['沿东边灯笼小径上山。按 T 选择星夜，再拍红色的大门。','Take the eastern lantern walk. Use T for starlight and frame the red gate.']},
  {id:7,place:4,x:-6,z:-73,from:['未来的我','My future self'],title:['寄往明天','To tomorrow'],
   goal:['在星空下拍摄天文台','Shoot the observatory at night'],bonus:['用自拍模式留下自己','Take a self-portrait there'],
   ask:['如果有一天忘了为什么出发，就寄一张雪山上的星空给我吧。','If I forget what made me set off, send me the sky from the snowy peak.'],
   reply:['谢谢你走了这么远。那些为风景停下来的时刻，后来都成了家。','Thank you for coming so far. All those places we stopped to look became home.'],
   hint:['登上北峰，按 T 选星夜。拍天文台，或按 V 与它合影。','Climb the northern peak. Choose starlight with T. Try V for a portrait.']}
];
const townsfolk=[
  [4.9,57.4,-1.67,2,0],[16.8,45.8,-2.69,3,1],[-43.4,37.8,-2.83,1,2],
  [-49.2,-24.43,.415,1,3],[-78.5,-15.54,-2.47,4,4],[57.3,-24.6,-2.9,2,5]
];
const aims=[null,null,[20,16.36,42],[-43,12.25,26],null,null,[62,17.27,-35],[-4,35.32,-87]];
function targetOf(s,id){
  if(id===1)return whalePath(s.time).pos;
  if(id===4)return add(trainPose(s.train-4.63).pos,[0,1.47,0]);
  if(id===5)return balloonPose(s.time,0);
  return aims[id];
}
const active=s=>letters[s.pin];
const allSent=s=>s.sent.length===letters.length;
const isFiled=(s,id)=>s.filed[id]!==undefined;
const inBag=s=>letters.filter(l=>isFiled(s,l.id)&&!s.sent.includes(l.id));
const collected=s=>letters.filter(l=>isFiled(s,l.id)).length;
function nearestPlace(p){
  const spot=letters.find(l=>hypot(p[0]-l.x,p[2]-l.z)<3);
  if(spot)return spot.place;
  let d=Infinity,id=0;places.forEach((a,i)=>{const k=hypot(p[0]-a[1],p[2]-a[2]);if(k<d){id=i;d=k}});
  return id;
}
function nearBox(w,p){
  let d=Infinity,b;for(const [x,z] of postboxes){const l=hypot(p[0]-x,p[2]-z);if(l<d){d=l;b=w.on(x,z)}}
  return b;
}
function destination(s,w){
  if(s.custom)return s.custom;
  if(collected(s)===7&&!allSent(s))return nearBox(w,s.p.pos);
  const l=active(s);return w.on(l.x,l.z);
}
function assess(s,meter){
  // Coverage is measured in visible, depth-tested pixels, not proximity.
  const minArea=[0,.009,.016,.013,.013,.012,.015,.018,.004,.0015,.001,.00065,.016,.009,.0012,.00016,.009,.007,.003];
  const seen=[...meter.values()].filter(v=>v.area>=minArea[v.key]&&v.x>.052&&v.x<.948&&v.y>.062&&v.y<.938);
  const has=k=>seen.some(v=>v.key===k);
  const ids=seen.sort((a,b)=>b.area-a.area).map(v=>v.key);
  const badges=[false,has(10),evening(s),has(11),has(8),has(13)&&has(5),has(15),has(12)];
  const l=active(s);
  function check(id){
    if(id===5&&!has(5)&&!has(13)||id!==5&&!has(id))return false;
    if(id===2&&!has(9))return false;
    if(id>=6&&!afterDark(s))return false;
    return true;
  }
  const matched=letters.filter(a=>check(a.id)).map(a=>a.id);
  const selected=matched.includes(l.id)?l.id:matched.find(id=>!isFiled(s,id))||matched[0];
  const side=detour(s);
  const main=seen.find(v=>v.key===(side?.id||selected||l.id))||seen[0];
  const medal=main?1+Number(!main.edge&&main.area>.008)+Number(!!badges[selected]||
    !main.edge&&[1/3,.5,2/3].some(x=>abs(x-main.x)<.063)&&abs(.5-main.y)<.181):0;
  let advice=tr('自由创作','Free composition');
  if(side)advice=has(side.id)?tr('纪念邮票入镜','Souvenir in frame'):tr('按 R 寻找景物','R · Find subject');
  else if(check(l.id))advice=tr('画面就绪','In frame');
  else if(l.id===2&&has(2))advice=tr('按 F 呼唤小柚','F · Call Pip');
  else if(l.id>=6&&has(l.id))advice=tr('按 T 等到星夜','T · Wait for night');
  else if(meter.has(l.id))advice=tr('靠近或放大主体','Get closer or zoom in');
  else advice=tr('按 R 寻找目标','R · Find subject');
  return {ids,matched,selected,main,medal,advice,bonus:matched.filter(id=>badges[id])};
}
function nextLetter(s){
  for(let i=1;i<=7;i++){
    const k=(s.pin+i)%7;
    if(!isFiled(s,k+1)){s.pin=k;break}
  }
  s.custom=null;
}
