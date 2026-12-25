// The music file is original. The Web Audio layer supplies quiet local
// foley: surf, wind, water spray, shutter, feet, whistle and the post bell.
let sound;
function listen(s){
  if(!window.AudioContext||s.muted)return;
  if(!sound){
    const ac=new AudioContext(),master=ac.createGain(),noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate);
    const data=noise.getChannelData(0),rng=stream(9786);
    for(let i=0;i<data.length;i++)data[i]=rng()*2-1;
    master.gain.value=.38;master.connect(ac.destination);
    function breeze(hz,q){
      const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
      src.buffer=noise;src.loop=true;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
      src.connect(filter).connect(gain).connect(master);gain.gain.value=.0001;src.start();return gain.gain;
    }
    const music=new Audio('audio/updraft.mp3');music.loop=true;music.volume=.37;
    sound={ac,master,noise,music,air:breeze(473,.84),water:breeze(1370,.64),next:2,track:0};
  }
  if(sound.ac.state==='suspended')sound.ac.resume().catch(()=>{});
  if(sound.music.paused)sound.music.play().catch(()=>{});
}
function soundFX(kind){
  if(!sound)return;
  const {ac,master,noise}=sound,t=ac.currentTime;
  function effect(freq,end,len,volume,offset=0,rough=false){
    const src=rough?ac.createBufferSource():ac.createOscillator(),filter=rough?ac.createBiquadFilter():src;
    const a=ac.createGain(),when=t+offset;
    if(rough){src.buffer=noise;filter.type='lowpass';src.connect(filter)}
    filter.frequency.setValueAtTime(freq,when);filter.frequency.exponentialRampToValueAtTime(end,when+len*.73);
    a.gain.setValueAtTime(.00001,when);a.gain.exponentialRampToValueAtTime(volume,when+.008);
    a.gain.exponentialRampToValueAtTime(.00001,when+len);
    filter.connect(a).connect(master);src.start(when);src.stop(when+len+.007);
  }
  if(kind==='shutter'){
    effect(3500,840,.106,.86,0,true);effect(940,340,.071,.24,.024);effect(2400,590,.118,.695,.118,true);
  }else if(kind==='step')effect(315,86,.146,.35,0,true);
  else if(kind==='wind')effect(1680,178,1.14,.37,0,true);
  else if(kind==='whale'){effect(111,163,2.8,.153);effect(224,323,2.51,.047,.16);effect(294,65,3.69,.211,.12,true)}
  else if(kind==='paper')effect(3400,624,.24,.155,0,true);
  else if(kind==='bird'){effect(1822,3048,.25,.035);effect(2891,2204,.16,.036,.18)}
  else if(kind==='call'){effect(965,1618,.375,.115);effect(1625,1183,.218,.09,.279)}
  else if(kind==='bell'){effect(1276,1263,1.04,.109);effect(2680,2650,.701,.046)}
  else if(kind==='track')effect(465,179,.275,.281,0,true);
  else effect(714,535,.079,.069);
}
function soundscape(s){
  if(!sound)return;
  const {ac,music,master}=sound,t=ac.currentTime,p=s.p;
  const silent=s.muted||document.hidden,quiet=!['play','camera'].includes(s.mode);
  if(music.muted!==silent)music.muted=silent;
  const level=quiet?.19:.37;
  if(abs(music.volume-level)>.005)music.volume=mix(music.volume,level,.087);
  master.gain.setTargetAtTime(silent?0:quiet?.29:.47,t,.04);
  sound.air.setTargetAtTime(p.air?.119:p.whale?.083:.027+.007*sin(t),t,.2);
  sound.water.setTargetAtTime(.147*smooth(47,5,xz(p.pos,falls))+.03*smooth(5,0,p.pos[1]),t,.28);
  if(!silent&&!quiet&&t>sound.next){
    if(!afterDark(s))soundFX('bird');
    sound.next=t+5+Math.random()*9;
  }
  if(!silent&&!quiet&&!s.trainPause&&xz(p.pos,trainPose(s.train-8).pos)<15&&t>sound.track){
    soundFX('track');sound.track=t+.414;
  }
}
