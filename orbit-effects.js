import * as THREE from 'three';
const rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
const palette=['#fff2c8','#f3d9a3','#e5c091','#ffe2a2','#f9f6e1','#d8cbb1'];
// Each original connected island has a baked vertex ID. One GPU draw per material,
// not per fragment; no topology search, buffer allocation or shader compile at impact.
const materials=new WeakMap();
function fragmentMaterial(mesh){
  const g=mesh.geometry;let cache=materials.get(g);if(cache)return cache;
  let {orbitCenters:centers,orbitRuns:runs}=g.userData;
  // A stale export without baked IDs still breaks into its material meshes.
  if(!centers?.length||!runs?.length){
    const c=g.boundingBox?.getCenter(new THREE.Vector3())||new THREE.Vector3();
    centers=[c.toArray()];runs=[0,g.attributes.position.count];
  }
  if(!g.hasAttribute('_fragment')){
    const ids=new (centers.length<256?Uint8Array:Uint16Array)(g.attributes.position.count);
    let offset=0;for(let i=0;i<runs.length;i+=2){ids.fill(runs[i],offset,offset+runs[i+1]);offset+=runs[i+1]}
    if(offset!==ids.length)return null;
    g.setAttribute('_fragment',new THREE.BufferAttribute(ids,1));
  }
  const t=new Float32Array(centers.length*4);
  centers.forEach((v,i)=>{t.set(v,i*4);t[i*4+3]=i+.137*v[0]+.511*v[1]+.759*v[2]+.35});
  const tex=new THREE.DataTexture(t,centers.length,1,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
  const mat=mesh.material.clone(),age={value:0};mat.transparent=true;mat.depthWrite=false;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.orbitAge=age;shader.uniforms.orbitCenters={value:tex};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
attribute float _fragment;
uniform float orbitAge;
uniform highp sampler2D orbitCenters;
float orbitHash(float v){return fract(sin(v*13.14159+17.73)*1743.38);}
vec3 spinAround(vec3 v,vec3 axis,float sn,float cs){return v*cs+cross(axis,v)*sn+axis*dot(axis,v)*(1.-cs);}`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vec4 island=texelFetch(orbitCenters,ivec2(int(_fragment+0.5),0),0);
float seed=island.w;
vec3 axis=normalize(vec3(orbitHash(seed+2.),orbitHash(seed+5.),orbitHash(seed+7.))*2.-1.+vec3(.001,.002,.003));
float ang=orbitAge*(orbitHash(seed+1.)*18.-9.),sn=sin(ang),cs=cos(ang);
objectNormal=spinAround(objectNormal,axis,sn,cs);`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
float dist=(1.-exp(-.7*orbitAge))/.7*mix(150.,460.,orbitHash(seed+3.));
vec3 ray=normalize(island.xyz+axis*.19+vec3(.001,.002,.003));
transformed=island.xyz+spinAround(transformed-island.xyz,axis,sn,cs)+ray*(dist/max(.001,length(modelMatrix[0].xyz)));`);
  };
  mat.customProgramCacheKey=()=>'orbit-islands-v3';
  cache={mat,age,count:centers.length};materials.set(g,cache);return cache;
}
export function createEffects(fx,getScene){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), c=document.createElement('canvas');
  c.className='orbit-particle-canvas';fx.append(c);const ctx=c.getContext('2d');
  const particles=[],debris=[];let width=0,height=0,ratio=1;
  function resize(){width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio||1,1.5);c.width=Math.round(width*ratio);c.height=Math.round(height*ratio);if(ctx)ctx.setTransform(ratio,0,0,ratio,0,0)}
  resize();window.addEventListener('resize',resize);
  function add(p){if(particles.length<1500){p.age=0;particles.push(p)}}
  function sparks(x,y,n,baseX=0,baseY=0){
    for(let i=0;i<n;i++){const a=rand(0,TAU),v=rand(140,650);add({type:'spark',x,y,vx:Math.cos(a)*v+baseX,vy:Math.sin(a)*v+baseY,life:rand(.16,.54),size:rand(1,2.4),color:i%3===0?'#fff5cd':'#ffc065'})}
  }
  function textDust(b){
    // Sample the actual letter silhouettes so the entire word breaks apart, not just its center.
    const font=getComputedStyle(b.el), mask=document.createElement('canvas'),m=mask.getContext('2d');
    if(!m){sparks(b.cx,b.cy,24);return}
    const size=parseFloat(font.fontSize)||16, spec=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;
    m.font=spec;const tw=Math.ceil(m.measureText(b.text).width);mask.width=Math.max(2,tw+8);mask.height=Math.ceil(size*2+8);
    m.font=spec;m.textBaseline='middle';m.fillStyle='#fff';m.fillText(b.text,4,mask.height/2);
    const data=m.getImageData(0,0,mask.width,mask.height).data,points=[];
    for(let yy=0;yy<mask.height;yy++)for(let xx=0;xx<mask.width;xx++)if(data[(yy*mask.width+xx)*4+3]>100)points.push([xx-mask.width/2,yy-mask.height/2]);
    const co=Math.cos(b.angle),si=Math.sin(b.angle),margin=Math.min(width*.35,mask.width/2+12),cx=Math.max(margin,Math.min(width-margin,b.cx)),cy=Math.max(22,Math.min(height-22,b.cy)),inwardX=cx-margin<8?100:width-margin-cx<8?-100:0,inwardY=cy<30?75:cy>height-30?-75:0,count=reduced.matches?105:Math.min(380,Math.max(180,points.length*.55));
    for(let i=0;i<count;i++){const [dx,dy]=points[Math.floor(Math.random()*points.length)]||[0,0],x=cx+dx*co-dy*si,y=cy+dx*si+dy*co,a=rand(0,TAU),v=rand(32,190);
      add({type:'dust',x,y,vx:Math.cos(a)*v+dx*1.6+b.vx*.045+inwardX,vy:Math.sin(a)*v+dy*2+b.vy*.045+inwardY,life:rand(.5,1.15),size:rand(.8,2.8),color:palette[i%palette.length]});
      if(i%12===0)add({type:'haze',x,y,vx:Math.cos(a)*v*.42,vy:Math.sin(a)*v*.42,life:rand(.6,1.2),size:rand(7,15),color:'#e4caa2'});
    }
    sparks(cx,cy,reduced.matches?9:35,b.vx*.03+inwardX,b.vy*.03+inwardY);
  }
  function prepare(mesh){return fragmentMaterial(mesh)?.mat}
  function scatterModel(b){
    const uniforms=[];let count=0;
    b.holder.traverse(mesh=>{
      if(!mesh.isMesh||Array.isArray(mesh.material))return;
      const c=fragmentMaterial(mesh);if(!c)return;
      c.age.value=0;c.mat.opacity=1;mesh.material=c.mat;mesh.frustumCulled=false;
      uniforms.push(c);count+=c.count;
    });
    if(!count)return 0;
    b.retained=true;debris.push({holder:b.holder,origin:b.holder.position.clone(),vx:b.vx*.12,vy:-b.vy*.12,uniforms,count,age:0,life:reduced.matches?.45:1.55});
    return count;
  }
  function modelBurst(b,x,y){
    const count=scatterModel(b);
    add({type:'ring',x,y,vx:0,vy:0,life:.36,size:Math.max(24,b.radius),color:'#ffd88a'});
    sparks(x,y,reduced.matches?20:70,b.vx*.05,b.vy*.05);
    for(let i=0;i<(reduced.matches?24:100);i++){const a=rand(0,TAU),v=rand(50,280);add({type:'dust',x:x+rand(-14,14),y:y+rand(-14,14),vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.4,1),size:rand(1.2,3.8),color:palette[i%palette.length]})}
    return count;
  }
  function step(dt){
    if(ctx)ctx.clearRect(0,0,width,height);
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.age+=dt;if(p.age>=p.life){particles.splice(i,1);continue}
      const t=p.age/p.life,alpha=Math.pow(1-t,p.type==='haze'?2:1.3);
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*2);p.vy*=Math.exp(-dt*2);if(p.type!=='ring')p.vy+=dt*45;
      if(!ctx)continue;ctx.globalAlpha=alpha;ctx.fillStyle=p.color;ctx.strokeStyle=p.color;
      if(p.type==='spark'){ctx.lineWidth=p.size;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.036,p.y-p.vy*.036);ctx.stroke()}
      else if(p.type==='ring'){ctx.lineWidth=3*(1-t)+.4;ctx.beginPath();ctx.arc(p.x,p.y,p.size+140*t,0,TAU);ctx.stroke()}
      else if(p.type==='haze'){ctx.globalAlpha=alpha*.065;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1+t),0,TAU);ctx.fill()}
      else{ctx.beginPath();ctx.arc(p.x,p.y,p.size*(1-.5*t),0,TAU);ctx.fill()}
    }
    if(ctx)ctx.globalAlpha=1;
    const scene=getScene();for(let i=debris.length-1;i>=0;i--){
      const d=debris[i];d.age+=dt;const t=d.age/d.life;
      if(t>=1){scene.remove(d.holder);debris.splice(i,1);continue}
      const drift=(1-Math.exp(-.7*d.age))/.7;
      d.holder.position.set(d.origin.x+drift*d.vx,d.origin.y+drift*d.vy-20*d.age*d.age,d.origin.z);
      for(const u of d.uniforms){u.age.value=d.age;u.mat.opacity=Math.min(1,(1-t)*3.25)}
    }
    c.style.visibility=particles.length?'visible':'hidden';
    fx.dataset.particles=String(particles.length);fx.dataset.debris=String(debris.reduce((n,d)=>n+d.count,0));
  }
  return {prepare,textDust,modelBurst,step,get hasDebris(){return debris.length>0},get busy(){return !!(particles.length||debris.length)}};
}
