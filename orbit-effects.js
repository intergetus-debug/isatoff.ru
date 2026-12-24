import * as THREE from 'three';
const rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
const palette=['#fff2c8','#f3d9a3','#e5c091','#ffe2a2','#f9f6e1','#d8cbb1'];
const partCache=new WeakMap();

// GLBs are optimized by material, not by component. Recover connected surface islands
// by welding coincident vertices, retaining all original triangles and normals.
function partsFor(geometry){
  if(partCache.has(geometry))return partCache.get(geometry);
  const position=geometry.attributes.position,index=geometry.index;
  const n=position.count, parent=new Int32Array(n), first=new Map(), tol=1e-5;
  for(let i=0;i<n;i++)parent[i]=i;
  function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  function join(a,b){a=root(a);b=root(b);if(a!==b)parent[b]=a}
  for(let i=0;i<n;i++){const key=[position.getX(i),position.getY(i),position.getZ(i)].map(v=>Math.round(v/tol)).join(',');
    if(first.has(key))join(first.get(key),i);else first.set(key,i)}
  const count=index?index.count:n, vertex=i=>index?index.getX(i):i;
  for(let i=0;i<count;i+=3){join(vertex(i),vertex(i+1));join(vertex(i),vertex(i+2))}
  const lumps=new Map();
  for(let i=0;i<count;i+=3){const a=vertex(i),r=root(a);if(!lumps.has(r))lumps.set(r,[]);lumps.get(r).push(a,vertex(i+1),vertex(i+2))}
  const pieces=[];
  for(const indices of lumps.values()){
    const center=new THREE.Vector3(),box=new THREE.Box3();
    for(const i of indices)box.expandByPoint(new THREE.Vector3().fromBufferAttribute(position,i));
    box.getCenter(center);
    const g=new THREE.BufferGeometry();for(const [name,attr] of Object.entries(geometry.attributes))g.setAttribute(name,attr);
    g.setIndex(indices);g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());pieces.push({g,center});
  }
  partCache.set(geometry,pieces);return pieces;
}
export function createEffects(fx,getScene){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), c=document.createElement('canvas');
  c.className='orbit-particle-canvas';fx.append(c);const ctx=c.getContext('2d');
  const particles=[],debris=[];let width=0,height=0,ratio=1;
  function resize(){width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio||1,1.5);c.width=Math.round(width*ratio);c.height=Math.round(height*ratio);if(ctx)ctx.setTransform(ratio,0,0,ratio,0,0)}
  resize();window.addEventListener('resize',resize);
  function add(p){if(particles.length<1500)particles.push({...p,age:0})}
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
  function scatterModel(b){
    const scene=getScene();if(!scene)return 0;
    b.holder.updateMatrixWorld(true);const materials=new Map(),pieces=[];
    b.holder.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.geometry||Array.isArray(mesh.material))return;
      let mat=materials.get(mesh.material);if(!mat){mat=mesh.material.clone();mat.transparent=true;materials.set(mesh.material,mat)}
      for(const {g,center} of partsFor(mesh.geometry)){
        const pos=center.clone().applyMatrix4(mesh.matrixWorld),node=new THREE.Group(),part=new THREE.Mesh(g,mat);
        node.position.copy(pos);part.matrix.copy(mesh.matrixWorld);part.matrix.setPosition(new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld).sub(pos));part.matrixAutoUpdate=false;
        node.add(part);scene.add(node);
        const radial=pos.clone().sub(b.holder.position);if(radial.length()<5)radial.set(rand(-1,1),rand(-1,1),rand(-.5,.5));radial.normalize();
        const velocity=radial.multiplyScalar(rand(150,460)).add(new THREE.Vector3(b.vx*.12,-b.vy*.12,rand(-95,95)));
        pieces.push({node,velocity,axis:new THREE.Vector3(rand(-1,1),rand(-1,1),rand(-1,1)).normalize(),spin:rand(-10,10)});
      }
    });
    const life=reduced.matches?.45:1.55;debris.push({pieces,materials:[...materials.values()],age:0,life});return pieces.length;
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
    const scene=getScene();for(let i=debris.length-1;i>=0;i--){const d=debris[i];d.age+=dt;const t=d.age/d.life;if(t>=1){for(const p of d.pieces)scene.remove(p.node);for(const mat of d.materials)mat.dispose();debris.splice(i,1);continue}
      for(const mat of d.materials)mat.opacity=Math.min(1,(1-t)*3.25);
      for(const p of d.pieces){p.node.position.addScaledVector(p.velocity,dt);p.node.rotateOnWorldAxis(p.axis,p.spin*dt);p.velocity.multiplyScalar(Math.exp(-dt*.7));p.velocity.y-=dt*45}
    }
    c.style.visibility=particles.length?'visible':'hidden';
    fx.dataset.particles=String(particles.length);fx.dataset.debris=String(debris.reduce((n,d)=>n+d.pieces.length,0));
  }
  return {textDust,modelBurst,step,get hasDebris(){return debris.length>0},get busy(){return !!(particles.length||debris.length)}};
}
