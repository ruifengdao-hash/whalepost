// Whalepost | The map, physics and camera use metres. +Y is up, -Z is north.
'use strict';
const PI=Math.PI, TAU=2*PI, {sin,cos,abs,hypot,atan2,sqrt,min,max,pow,exp,floor,round}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,f)=>a+(b-a)*f;
const wrap=(a,b=TAU)=>(a%b+b)%b, delta=(a,b)=>wrap(b-a+PI)-PI;
function smooth(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function stream(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
function hash(x,z){
  let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0;
  h=Math.imul(h^h>>>13,1274126177);
  return ((h^h>>>16)>>>0)/4294967296;
}
function noise(x,z){
  const a=floor(x), b=floor(z), u=smooth(0,1,x-a),v=smooth(0,1,z-b);
  return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);
}
const V0=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const along=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>scale(a,1/(sqrt(dot(a,a))||1));
const xz=(a,b)=>hypot(a[0]-b[0],a[2]-b[2]);
const vMix=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const rgbCache=new Map();
function rgb(c){
  if(typeof c!=='string')return c;
  if(!rgbCache.has(c)){const n=parseInt(c,16);rgbCache.set(c,[(n>>>16)/255,((n>>8)&255)/255,(n&255)/255])}
  return rgbCache.get(c);
}
const tint=(c,k)=>scale(rgb(c),k);
const blend=(c,d,k)=>vMix(rgb(c),rgb(d),clamp(k));
const forward=(yaw,pitch=0)=>[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)];
const right=yaw=>[cos(yaw),0,sin(yaw)];
function axes(yaw,pitch,roll){
  const r=right(yaw),f=forward(yaw,pitch),u=cross(r,f);
  return [along(scale(r,cos(roll)),u,sin(roll)),along(scale(u,cos(roll)),r,-sin(roll)),scale(f,-1)];
}
function lens(eye,yaw,pitch,fov,aspect){
  const f=forward(yaw,pitch),r=right(yaw),u=cross(r,f),t=Math.tan(fov/2);
  function project(p){
    const a=sub(p,eye),depth=dot(f,a);
    return {x:.5+dot(a,r)/(2*depth*t*aspect),y:.5-dot(a,u)/(2*depth*t),depth};
  }
  const ray=(x,y)=>unit(along(along(f,r,(x*2-1)*t*aspect),u,(1-y*2)*t));
  return {eye,yaw,pitch,fov,aspect,f,r,u,t,project,ray};
}

// Each batch interleaves position, normal, pigment, and material (uv, kind).
// Rigid parts are composed in local space. Dynamic batches reuse typed buffers.
const SOLID=0,PAINT=1,GRASS=2,EARTH=3,TREE=4,FLOWER=5,LAMP=6,LAKE=7,FALL=8,HALO=9,CLOTH=10,INK=11;
// Animated meshes reuse the unit surface, UVs and connectivity. Only the
// local transform, material and size of each part change between frames.
const sphereMeshes=new Map(),rings=new Map();
function ring(n){
  if(!rings.has(n))rings.set(n,Array.from({length:n},(_,i)=>[cos(TAU*i/n),sin(TAU*i/n)]));
  return rings.get(n);
}
function sphere(n,m){
  const key=n*256+m;
  if(sphereMeshes.has(key))return sphereMeshes.get(key);
  const data=new Float64Array((m+1)*n*6),triangles=new Uint16Array(m*n*6),circle=ring(n);
  let q=0,f=0;
  for(let j=0;j<=m;j++){
    const v=PI*(j/m-.5),y=sin(v),s=cos(v);
    for(let i=0;i<n;i++){
      data[q++]=s*circle[i][1];data[q++]=y;data[q++]=s*circle[i][0];
      data[q++]=(hash(i,j)-.5)*s;data[q++]=i/n;data[q++]=j/m;
      if(!j)continue;
      const a=j*n+i,b=j*n+(i+1)%n;
      triangles[f++]=a-n;triangles[f++]=b-n;triangles[f++]=b;
      triangles[f++]=a-n;triangles[f++]=b;triangles[f++]=a;
    }
  }
  const mesh={data,triangles};sphereMeshes.set(key,mesh);return mesh;
}
class Batch {
  constructor(n=4096){
    this.vertices=new Float32Array(n*12);this.indices=new Uint32Array(n*3);
    this.clear();
  }
  clear(){this.count=0;this.length=0;this.label=0;this.pose=[V0,X,Y,Z];this.stack=[];return this}
  dir(a){
    const i=this.pose[1],j=this.pose[2],k=this.pose[3],x=a[0],y=a[1],z=a[2];
    return [i[0]*x+j[0]*y+k[0]*z,i[1]*x+j[1]*y+k[1]*z,i[2]*x+j[2]*y+k[2]*z];
  }
  point(a){return add(this.pose[0],this.dir(a))}
  // Positive yaw turns a character facing north towards east.
  push(p=V0,yaw=0,pitch=0,roll=0,s=1){
    const [a,b,back]=axes(yaw,pitch,roll);
    this.stack.push(this.pose);
    this.pose=[this.point(p),this.dir(scale(a,s)),this.dir(scale(b,s)),this.dir(scale(back,s))];
    return this;
  }
  pop(){this.pose=this.stack.pop();return this}
  vertex(p,n,c,mat=SOLID,u=0,v=0){
    let a=this.vertices, i=this.count*12;
    if(i>=a.length){this.vertices=new Float32Array(i*2);this.vertices.set(a);a=this.vertices}
    c=rgb(c);
    a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];a[i+3]=n[0];a[i+4]=n[1];a[i+5]=n[2];
    a[i+6]=c[0];a[i+7]=c[1];a[i+8]=c[2];a[i+9]=u;a[i+10]=v;a[i+11]=mat+this.label*16;
    return this.count++;
  }
  tri(a,b,c){
    const i=this.length;
    if(i+2>=this.indices.length){const v=new Uint32Array(this.indices.length*2);v.set(this.indices);this.indices=v}
    this.indices[i]=a;this.indices[i+1]=b;this.indices[i+2]=c;this.length+=3;
  }
  face(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
  quad(a,b,c,d,col,mat=SOLID,normal){
    const n=this.dir(normal||unit(cross(sub(b,a),sub(c,a)))),k=this.count;
    this.vertex(this.point(a),n,col,mat,0,0);this.vertex(this.point(b),n,col,mat,1,0);
    this.vertex(this.point(c),n,col,mat,1,1);
    if(d){this.vertex(this.point(d),n,col,mat,0,1);this.face(k,k+1,k+2,k+3)}
    else this.tri(k,k+1,k+2);
  }
  box(p,size,col,mat=SOLID){
    const [x,y,z]=p,[a,b,c]=scale(size,.5);
    const A=x-a,B=x+a,C=y-b,D=y+b,E=z-c,F=z+c;
    const v=[[A,C,E],[B,C,E],[B,D,E],[A,D,E],[A,C,F],[B,C,F],[B,D,F],[A,D,F]];
    for(const [i,j,k,l] of boxFaces)this.quad(v[i],v[j],v[k],v[l],col,mat);
  }
  // Round or tapered segment, specified by its two end points and radii.
  rod(a,b,ra,rb,col,n=8,mat=SOLID,caps=true){
    const axis=unit(sub(b,a)),i=unit(cross(axis,abs(axis[1])>.9?Z:Y)),j=cross(axis,i);
    const base=this.count,slope=(ra-rb)/(hypot(...sub(b,a))||1),circle=ring(n);
    const start=this.point(a),end=this.point(b),normal=this.dir(axis),u=this.dir(i),v=this.dir(j);
    col=rgb(col);
    for(let s=0;s<n;s++){
      const r=along(scale(u,circle[s][0]),v,circle[s][1]),h=along(r,normal,slope);
      this.vertex(along(start,r,ra),h,col,mat);
      this.vertex(along(end,r,rb),h,col,mat);
      const q=base+s*2,w=base+(s+1)%n*2;
      this.face(q,w,w+1,q+1);
    }
    if(caps)for(let m=0;m<2;m++){
      if(!(m?rb:ra))continue;
      const faceNormal=m?normal:scale(normal,-1),k=this.count;
      for(let l=0;l<n;l++){
        const ix=(base+l*2+m)*12;
        this.vertex([this.vertices[ix],this.vertices[ix+1],this.vertices[ix+2]],faceNormal,col,mat);
        if(l>1)this.tri(k,k+l-1,k+l);
      }
    }
  }
  line(a,b,w,c,n=6,mat=SOLID){this.rod(a,b,w,w,c,n,mat)}
  ball(p,r,col,n=10,m=7,mat=SOLID,rough=0){
    const [a,b,c]=typeof r==='number'?[r,r,r]:r;
    const {data,triangles}=sphere(n,m),base=this.count,offset=this.length;
    this.count+=n*(m+1);this.length+=triangles.length;
    if(this.count*12>this.vertices.length){
      const next=new Float32Array(max(this.count*12,this.vertices.length*2));next.set(this.vertices);this.vertices=next;
    }
    if(this.length>this.indices.length){
      const next=new Uint32Array(max(this.length,this.indices.length*2));next.set(this.indices);this.indices=next;
    }
    const vertices=this.vertices,indices=this.indices,center=this.point(p),color=rgb(col);
    const i=this.pose[1],j=this.pose[2],k=this.pose[3],kind=mat+this.label*16;
    for(let l=0,q=base*12;l<data.length;l+=6){
      const x=data[l],y=data[l+1],z=data[l+2],f=1+rough*data[l+3];
      const u=a*x*f,v=b*y*f,w=c*z*f,nx=x/a,ny=y/b,nz=z/c;
      vertices[q++]=center[0]+u*i[0]+v*j[0]+w*k[0];
      vertices[q++]=center[1]+u*i[1]+v*j[1]+w*k[1];
      vertices[q++]=center[2]+u*i[2]+v*j[2]+w*k[2];
      vertices[q++]=nx*i[0]+ny*j[0]+nz*k[0];
      vertices[q++]=nx*i[1]+ny*j[1]+nz*k[1];
      vertices[q++]=nx*i[2]+ny*j[2]+nz*k[2];
      vertices[q++]=color[0];vertices[q++]=color[1];vertices[q++]=color[2];
      vertices[q++]=data[l+4];vertices[q++]=data[l+5];vertices[q++]=kind;
    }
    for(let l=0;l<triangles.length;l++)indices[offset+l]=base+triangles[l];
  }
  // Billboards keep their true contact point, 3D depth and shadow.
  sprite(p,w,h,col,mat,uv=[0,0,1,1],offset=0,sway=0){
    const k=this.count,[a,b,c,d]=uv,o=this.point(p);
    this.vertex(o,[-w/2,offset,0],col,mat,a,d);
    this.vertex(o,[ w/2,offset,0],col,mat,c,d);
    this.vertex(o,[ w/2,h+offset,sway],col,mat,c,b);
    this.vertex(o,[-w/2,h+offset,sway],col,mat,a,b);
    this.face(k,k+1,k+2,k+3);
  }
  halo(p,r,col){this.sprite(p,r*2,r*2,col,HALO,[0,0,1,1],-r)}
}
const boxFaces=[[0,3,2,1],[4,5,6,7],[1,2,6,5],[0,4,7,3],[3,7,6,2],[0,1,5,4]];
