// Three GPU passes: shadow map, half-size mirror, full-resolution scene.
// On a software renderer avoid submitting invisible triangles. Group the
// static landscape into small squares once, then cull whole groups using
// conservative camera-space bounds. No vertices are regenerated per turn.
function mapTiles(batch,layer){
  const cells=new Map(),a=batch.vertices,ix=batch.indices,span=layer==='meadow'?6:12;
  for(let i=0;i<batch.length;i+=3){
    const p=ix[i]*12,q=ix[i+1]*12,r=ix[i+2]*12;
    const x=floor((a[p]+a[q]+a[r])/(3*span)),z=floor((a[p+2]+a[q+2]+a[r+2])/(3*span));
    let detail=0;
    if(layer==='meadow')detail=a[p+11]===GRASS?2:floor(ix[i]/4)%3===0?0:1;
    if(layer==='town'){
      let size=0;
      for(let k=0;k<3;k++)size=max(size,abs(a[p+k]-a[q+k]),abs(a[p+k]-a[r+k]),abs(a[q+k]-a[r+k]));
      detail=size<.27?2:size<.68?1:0;
    }
    const id=(z+32)*256+(x+32)*4+detail;
    let cell=cells.get(id);
    if(!cell){
      const far=layer==='meadow'?[39,9,5][detail]:[Infinity,57,24][detail];
      cell={x:(x+.5)*span,z:(z+.5)*span,lo:Infinity,hi:-Infinity,far,indices:[]};
      cells.set(id,cell);
    }
    cell.lo=min(cell.lo,a[p+1],a[q+1],a[r+1]);
    cell.hi=max(cell.hi,a[p+1],a[q+1],a[r+1]);
    cell.indices.push(ix[i],ix[i+1],ix[i+2]);
  }
  const extra=[];
  let offset=0;
  const tiles=[...cells.values()].map(({x,z,lo,hi,far,indices})=>{
    const tile={center:[x,(lo+hi)*.5,z],radius:hypot(span*.71,(hi-lo)*.5)+(layer==='town'?8:1.2),
      start:offset,length:indices.length,far};
    ix.set(indices,offset);offset+=indices.length;
    if(layer==='land'){
      // The four outer edges retain every sample. Near and distant tiles
      // can meet on any side without gaps as the camera crosses a slope.
      tile.coarse=batch.length+extra.length;
      for(let i=-6;i<6;i+=4)for(let j=-6;j<6;j+=4){
        const corner=idAt(x+i,z+j),center=corner+2+GRID*2;
        let at=corner;
        for(const [dir,edge] of [[GRID,i===-6],[1,j===2],[-GRID,i===2],[-1,j===-6]]){
          const step=edge?1:4;
          for(let m=0;m<4;m+=step){extra.push(center,at,at+step*dir);at+=step*dir}
        }
      }
      tile.reduced=batch.length+extra.length-tile.coarse;
    }
    return tile;
  });
  if(extra.length){
    batch.indices=new Uint32Array(batch.length+extra.length);
    batch.indices.set(ix.subarray(0,batch.length));batch.indices.set(extra,batch.length);
  }
  return tiles;
}
function makeRenderer(canvas,gl,w,art,software=false){
  const {ARRAY_BUFFER:A,ELEMENT_ARRAY_BUFFER:I,FLOAT:F,TEXTURE_2D:T,FRAMEBUFFER:FB}=gl;
  const key=unit([-.72,1,.42]),lightX=unit(cross(Y,key)),lightY=cross(key,lightX);
  const shader=(type,source)=>{
    const obj=gl.createShader(type);
    gl.shaderSource(obj,source);gl.compileShader(obj);
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj));
    return obj;
  };
  function program(vs,fs){
    const p=gl.createProgram();
    gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const a=gl.getActiveUniform(p,i),l=gl.getUniformLocation(p,a.name);
      const f=a.type===gl.FLOAT_VEC3?'uniform3fv':a.type===gl.FLOAT_VEC2?'uniform2fv':a.type===F?'uniform1f':'uniform1i';
      u[a.name]=v=>gl[f](l,v);
    }
    return values=>{gl.useProgram(p);for(const k in values)u[k]?.(values[k])};
  }
  const base='#version 300 es\n'+atmosphere+common;
  const sky=program(skyVS,skyFS),solid=program(base+worldVS,base+worldFS);
  const preview=software?program(base+worldVS,base+previewFS):null;
  const shade=program(base+'\n#define SHADE\n'+worldVS,base+shadeFS);
  const identify=program(base+worldVS,base+focusFS);
  const bind=(unit,tex)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(T,tex)};
  function texture(slot,linear=true,repeat=false){
    const tex=gl.createTexture();bind(slot,tex);
    gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST);
    gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);
    gl.texParameteri(T,gl.TEXTURE_WRAP_S,repeat?gl.MIRRORED_REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(T,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return tex;
  }
  art.forEach((img,i)=>{
    texture(i,true,i===0);
    gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(T);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  });
  const relief=Uint8Array.from(w.heights,v=>clamp(round((v+8)*255/48),0,255));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);texture(3);
  gl.texImage2D(T,0,gl.R8,GRID,GRID,0,gl.RED,gl.UNSIGNED_BYTE,relief);
  const shadowBuffer=gl.createFramebuffer(),shadowTexture=texture(4);
  gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.bindFramebuffer(FB,shadowBuffer);
  gl.framebufferTexture2D(FB,gl.DEPTH_ATTACHMENT,T,shadowTexture,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  const mirrorBuffer=gl.createFramebuffer(),mirrorTexture=texture(5),depth=gl.createRenderbuffer();
  gl.bindFramebuffer(FB,mirrorBuffer);gl.framebufferTexture2D(FB,gl.COLOR_ATTACHMENT0,T,mirrorTexture,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.framebufferRenderbuffer(FB,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  const check=()=>{if(gl.checkFramebufferStatus(FB)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete framebuffer')};
  // A low-resolution ID pass measures what the lens actually saw. Opaque
  // scenery, foliage cutouts and the character all use normal depth testing.
  const sensor=gl.createFramebuffer(),labels=texture(6,false),zTest=gl.createRenderbuffer();
  const fw=288,fh=162,pixels=new Uint8Array(fw*fh*4);
  gl.bindFramebuffer(FB,sensor);gl.texImage2D(T,0,gl.RGBA,fw,fh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.framebufferTexture2D(FB,gl.COLOR_ATTACHMENT0,T,labels,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,zTest);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,fw,fh);
  gl.framebufferRenderbuffer(FB,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,zTest);check();
  let W=0,H=0,mw=0,mh=0,shadowSize=0,quality=0,frame=0,prevMirror=null;
  function resize(q){
    const dpr=min(devicePixelRatio||1,q===2?1.6:q===1?1.15:1);
    const factor=min(dpr,(q===2?2400:q===1?1680:software?704:1060)/innerWidth,(q===2?1440:q===1?1000:software?432:700)/innerHeight);
    const width=max(2,round(innerWidth*factor)),height=max(2,round(innerHeight*factor));
    if(width===W&&height===H&&q===quality)return;
    W=canvas.width=width;H=canvas.height=height;quality=q;prevMirror=null;
    shadowSize=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),[1536,3072,4096][q]);
    gl.bindFramebuffer(FB,shadowBuffer);bind(4,shadowTexture);
    gl.texImage2D(T,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);check();
    gl.bindFramebuffer(FB,mirrorBuffer);bind(5,mirrorTexture);
    mw=round(W*(q?.5:.3));mh=round(H*(q?.5:.3));
    gl.texImage2D(T,0,gl.RGBA,mw,mh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,mw,mh);check();
    gl.bindFramebuffer(FB,null);
  }
  function upload(initial,layer){
    const tiles=software&&layer?mapTiles(initial,layer):null;
    const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(A,vbo);gl.bindBuffer(I,ibo);
    for(let j=0;j<4;j++){gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,F,false,48,j*12)}
    let count=0;
    const draw=cam=>{
      if(!count)return;
      gl.bindVertexArray(vao);
      if(!cam||!tiles){gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);return}
      const sy=cam.t,sx=sy*cam.aspect,mx=hypot(1,sx),my=hypot(1,sy);
      let first=0,n=0;
      const flush=()=>{if(n)gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,first*4);n=0};
      for(const tile of tiles){
        const v=sub(tile.center,cam.eye),z=dot(v,cam.f),r=tile.radius;
        if(z< -r||dot(v,v)>(tile.far+r)**2||abs(dot(v,cam.r))>z*sx+r*mx||abs(dot(v,cam.u))>z*sy+r*my)continue;
        const distant=tile.coarse&&dot(v,v)>31*31;
        const start=distant?tile.coarse:tile.start;
        if(first+n!==start){flush();first=start}
        n+=distant?tile.reduced:tile.length;
      }
      flush();
    };
    draw.update=b=>{
      gl.bindVertexArray(vao);gl.bindBuffer(A,vbo);gl.bindBuffer(I,ibo);
      count=b.length;
      if(!count)return;
      const hint=initial?gl.STATIC_DRAW:gl.STREAM_DRAW;
      gl.bufferData(A,b.vertices,hint,0,b.count*12);gl.bufferData(I,b.indices,hint,0,layer==='land'&&tiles?b.indices.length:b.length);
    };
    if(initial)draw.update(initial);
    gl.bindVertexArray(null);
    return draw;
  }
  const props=new Batch(180000),leaves=new Batch(16000),garden=new Batch(80000);
  buildHamlets(w,props);plantIsland(w,props,leaves,garden);
  const land=upload(terrainBatch(w),'land'),buildings=upload(props,'town'),trees=upload(leaves),meadow=upload(garden,'meadow');
  const lake=new Batch(6);lake.quad([-840,0,840],[840,0,840],[840,0,-840],[-840,0,-840],'ffffff',LAKE);
  const water=upload(lake),movement=upload(),person=upload(),particles=upload();
  const actors=new Batch(44000),hero=new Batch(12000),sparks=new Batch(4096);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  let lastAnimation=-1,lastView,includePlayer;
  function meter(){
    gl.bindFramebuffer(FB,sensor);gl.viewport(0,0,fw,fh);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);identify(lastView);
    land();buildings();movement();trees();if(includePlayer)person();water();meadow();
    gl.readPixels(0,0,fw,fh,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.bindFramebuffer(FB,null);gl.viewport(0,0,W,H);gl.bindVertexArray(null);
    const hits=new Map();
    for(let i=0;i<fw*fh;i++){
      const key=pixels[i*4];
      if(!key)continue;
      const x=i%fw,y=fh-1-floor(i/fw);
      let v=hits.get(key);
      if(!v){v={key,count:0,l:x,r:x,t:y,b:y};hits.set(key,v)}
      v.count++;v.l=min(x,v.l);v.r=max(x,v.r);v.t=min(y,v.t);v.b=max(y,v.b);
    }
    for(const v of hits.values()){
      v.x=(v.r+v.l+1)/2/fw;v.y=(v.t+v.b+1)/2/fh;
      v.w=(v.r-v.l+1)/fw;v.h=(v.b-v.t+1)/fh;v.area=v.count/(fw*fh);
      v.edge=v.l<2||v.r>=fw-2||v.t<2||v.b>=fh-2;
    }
    return hits;
  }
  function paint(s,cam,exposure=false){
    const fast=software&&s.started&&!s.staged&&!exposure;
    resize(fast?0:s.quality);
    const t=s.time;
    if(lastAnimation!==t||s.dirty||s.selfie&&s.mode==='camera'){
      actors.clear();hero.clear();sparks.clear();
      animateIsland(w,s,actors,sparks);drawTraveler(w,s,hero,sparks);
      movement.update(actors);person.update(hero);particles.update(sparks);
      lastAnimation=t;s.dirty=false;
    }
    const h=wrap(s.hour,24);
    const night=smooth(18.5,20.05,h)+1-smooth(4.4,6.1,h);
    const sundown=max(smooth(15.7,18.05,h),1-smooth(6.25,8.55,h));
    const sun=forward(h>12?-.58:1.06,.126+.64*clamp(1-abs(h-12)/6));
    const vars={time:t,phase:h,night,sundown,sun,celebrate:s.finale?1:0,
      lensScale:[cam.t*cam.aspect,cam.t],keyLight:key,lightX,lightY,shadowSize,skyArt:0,trees:1,flowers:2,
      relief:3,shadowMap:4,mirrorMap:5,film:s.mode==='camera'?s.filter:0,foot:s.p.pos,
      paws:s.fox&&!s.p.air&&!s.p.riding?s.fox.pos:[0,-100,0]};
    const visible=s.mode!=='camera'||s.selfie;
    const view=c=>({eye:c.eye,camX:c.r,camY:c.u,camZ:c.f});
    lastView={...vars,...view(cam)};includePlayer=visible;
    if(!fast&&(!prevMirror||exposure||quality===2||frame%(quality?2:5)===0)){
      gl.bindFramebuffer(FB,shadowBuffer);
      gl.viewport(0,0,shadowSize,shadowSize);gl.clear(gl.DEPTH_BUFFER_BIT);
      shade({...vars,...view(cam)});
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);
      land();buildings();trees();movement();if(visible)person();
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    function pass(c,mirror){
      const viewport=mirror?[mw,mh]:[W,H];
      gl.bindFramebuffer(FB,mirror?mirrorBuffer:null);bind(5,mirror?null:mirrorTexture);
      gl.viewport(0,0,...viewport);gl.clear(gl.DEPTH_BUFFER_BIT);
      const uniforms={...vars,...view(c),viewport,reflecting:+mirror,clearance:c.clearance||0};
      function background(){
        sky(uniforms);gl.bindVertexArray(null);
        gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
      }
      if(!fast)background();
      (fast?preview:solid)(uniforms);
      const region=fast?c:null;
      land(region);buildings(region);movement();trees();
      if(visible)person();
      if(!mirror){
        water();meadow(region);
        if(fast){background();preview(uniforms)}
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
        gl.depthMask(false);particles();gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    if(fast)prevMirror=cam;
    else if(!prevMirror||quality===2||frame%(quality?2:4)===0||xz(prevMirror.eye,cam.eye)>.15||abs(prevMirror.yaw-cam.yaw)+abs(prevMirror.pitch-cam.pitch)>.003||cam.fov!==prevMirror.fov||s.mode==='camera'){
      pass(lens([cam.eye[0],-cam.eye[1],cam.eye[2]],cam.yaw,-cam.pitch,cam.fov,cam.aspect),true);
      prevMirror=cam;
    }
    pass(cam,false);gl.bindVertexArray(null);frame++;
  }
  return {paint,meter,software};
}
async function loadIslandArt(){
  const textures=[peaksArt,treesArt,flowersArt];
  return Promise.all(textures.map(src=>{const img=new Image();img.src=src;return img.decode().then(()=>img)}));
}
