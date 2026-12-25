import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createEffects } from './orbit-effects.js';

// Decorative screen-space physics. No physical weapon effects, audio, or external services.
const tmp = new THREE.Vector3();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function lineHitsRect(x1,y1,x2,y2,r,pad){
  // Swept point vs expanded rectangle (slab intersection), robust for fast throws.
  const left=r.left-pad,right=r.right+pad,top=r.top-pad,bottom=r.bottom+pad,dx=x2-x1,dy=y2-y1;
  let t0=0,t1=1;for(const [p,d,min,max] of [[x1,dx,left,right],[y1,dy,top,bottom]]){if(Math.abs(d)<1e-8){if(p<min||p>max)return false;continue}let a=(min-p)/d,b=(max-p)/d;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return false}return true;
}
export function createOrbitInteraction({stage,canvas,getCamera,getObjects,isReady,onChange}){
  const hits=document.createElement('div');hits.className='model-hit-layer';hits.setAttribute('aria-hidden','true');stage.append(hits);
  const fx=document.createElement('div');fx.className='orbit-fx';fx.setAttribute('aria-hidden','true');document.body.append(fx);
  const bodies=new Set(),active=new Map();let frame=0,last=0,renderer=null,scene=null,camera=null,environment=null,w=innerWidth,h=innerHeight;
  const destroyed=new Set(),effects=createEffects(fx,()=>scene);let orbitVisible=false;
  const raycaster=new THREE.Raycaster(),ndc=new THREE.Vector2();let hitNodes=[];
  function getWorldScreen(v,cam,r){let p=v.clone().project(cam);return {x:r.left+(p.x+1)*r.width*.5,y:r.top+(1-p.y)*r.height*.5}}
  function initOverlay(){if(renderer)return true;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.domElement.className='orbit-drag-canvas';fx.prepend(renderer.domElement);scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,6000);camera.position.z=2000;camera.lookAt(0,0,0);const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(room,.05,.1,100,{size:32});scene.environment=environment.texture;scene.environmentIntensity=.6;room.dispose();pmrem.dispose();scene.add(new THREE.HemisphereLight(0xfff0cf,0x26372c,1.25));for(const [color,intensity,x,y,z] of [[0xffe1ac,1.45,-4,7,6],[0xc5ead5,.85,3,-1,2.8],[0xe4c6a1,1.3,2,2,-5]]){const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l)}resizeOverlay();return true}catch(e){console.warn('Drag renderer unavailable',e.message);renderer=null;return false}}
  async function warm(models){
    if(!initOverlay())return;
    // Compile both the intact and fragmented versions and upload each model's
    // vertex/index buffers to the drag context *before* enabling grip targets.
    // Tiny scissor bounds the warm-up fill cost; visible passes never wait on it.
    const group=new THREE.Group();scene.add(group);
    try{for(const o of models)o.pivot.traverse(m=>{
      if(!m.isMesh)return;
      for(const material of [m.material,effects.prepare(m)].filter(Boolean)){
        const proxy=new THREE.Mesh(m.geometry,material);proxy.frustumCulled=false;group.add(proxy)
      }
    });
    await renderer.compileAsync(scene,camera);
    renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);renderer.render(scene,camera);
    }finally{renderer.setScissorTest(false);scene.remove(group);renderer.clear()}
  }
  function resizeOverlay(){w=innerWidth;h=innerHeight;if(!renderer)return;renderer.setSize(w,h,false);camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();}
  window.addEventListener('resize',()=>{resizeOverlay();if(bodies.size||effects.busy)request()});
  function request(){if(!frame)frame=requestAnimationFrame(tick)}
  function notePointer(b,e){const now=performance.now(),dt=clamp((now-b.inputTime)/1000,.008,.15),x=e.clientX,y=e.clientY;const rawX=(x-b.px)/dt,rawY=(y-b.py)/dt;
    const pxv=clamp(rawX,-3200,3200),pyv=clamp(rawY,-3200,3200);const ax=clamp((pxv-b.inputVX)/dt,-12000,12000),ay=clamp((pyv-b.inputVY)/dt,-12000,12000);b.inputVX=b.inputVX*.32+pxv*.68;b.inputVY=b.inputVY*.32+pyv*.68;b.px=x;b.py=y;b.inputTime=now;
    if(b.type==='model'){const lever=b.anchor.clone().multiplyScalar(b.scale).applyQuaternion(b.q);const accel=new THREE.Vector3(ax,-ay,0);const torque=lever.cross(accel).multiplyScalar(.58/Math.max(900,b.inertia*b.inertia));b.omega.addScaledVector(torque,dt);b.omega.x+=clamp(-pyv/9000,-.17,.17);b.omega.y+=clamp(-pxv/9000,-.17,.17);const n=b.omega.length();if(n>8)b.omega.multiplyScalar(8/n)}
    else{const a=b.angle,c=Math.cos(a),s=Math.sin(a),lx=b.ax*c-b.ay*s,ly=b.ax*s+b.ay*c;const torque=(lx*ay-ly*ax)/Math.max(450,b.inertia*b.inertia);b.spin=clamp(b.spin+torque*dt*.54,-9,9)}
  }
  function baseBody(e,type,origin,radius){const now=performance.now();return {type,origin,pointer:e.pointerId,held:true,px:e.clientX,py:e.clientY,inputVX:0,inputVY:0,inputTime:now,cx:e.clientX,cy:e.clientY,prevX:e.clientX,prevY:e.clientY,vx:0,vy:0,radius,launch:0,age:0,dead:false}}
  function capture(e,b){e.preventDefault();e.stopPropagation();active.set(e.pointerId,b);bodies.add(b);b.capture=e.currentTarget;try{stage.setPointerCapture(e.pointerId);b.capture=stage}catch(_){try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}}document.body.classList.add('orbit-grabbing');fx.dataset.active=String(bodies.size);last=0;request()}
  function setGripTarget(b,enabled){
    const el=b.type==='model'?b.hit:b.el;if(!el)return;
    el.style.pointerEvents=enabled?'auto':'none';el.style.cursor=enabled?'grab':'grabbing';
    el.dataset.free=enabled?'true':'false';
  }
  function createFreeModelHit(b,index){
    const el=document.createElement('div');el.className='orbit-free-hit';el.dataset.modelIndex=String(index);
    Object.assign(el.style,{position:'absolute',left:'0',top:'0',touchAction:'none',userSelect:'none',WebkitUserSelect:'none',clipPath:'circle(50%)',pointerEvents:'none'});
    const r=Math.max(14,b.scale*1.05);el.style.width=el.style.height=r*2+'px';b.hit=el;b.hitRadius=r;
    el.addEventListener('pointerdown',e=>regrab(e,b));fx.append(el);
  }
  function regrab(e,b){
    if(e.button!==0||b.dead||b.held||active.has(e.pointerId)||!bodies.has(b))return;
    if(b.type==='model'){
      ndc.set(e.clientX/w*2-1,-e.clientY/h*2+1);
      camera.updateMatrixWorld(true);b.holder.updateMatrixWorld(true);raycaster.setFromCamera(ndc,camera);
      const intersects=raycaster.intersectObject(b.holder,true);
      let hit=intersects[0]?.point?.clone();
      if(!hit){
        if(Math.hypot(e.clientX-b.cx,e.clientY-b.cy)>b.hitRadius*.75)return;
        hit=new THREE.Vector3(e.clientX-w/2,h/2-e.clientY,b.holder.position.z);
      }
      b.anchor=b.holder.worldToLocal(hit.clone());b.planeZ=hit.z;
    }else{
      const dx=e.clientX-b.cx,dy=e.clientY-b.cy,c=Math.cos(b.angle),si=Math.sin(b.angle);
      b.ax=dx*c+dy*si;b.ay=-dx*si+dy*c;
    }
    // Catch the live instance without changing its orientation, size, rotation,
    // or its release depth. The incoming pointer takes over linear movement.
    b.pointer=e.pointerId;b.px=e.clientX;b.py=e.clientY;b.inputTime=performance.now();
    b.inputVX=b.inputVY=b.vx=b.vy=0;b.prevX=b.cx;b.prevY=b.cy;b.held=true;b.launch=0;
    setGripTarget(b,false);position(b,true);capture(e,b);
    fx.dataset.regrabs=String(+(fx.dataset.regrabs||0)+1);
  }
  function modelPick(e,index){if(e.button!==0||!isReady()||active.has(e.pointerId))return;const os=getObjects(),o=os[index];if(!o||o.grabbed||!o.holder.visible)return;const rect=canvas.getBoundingClientRect(),cam=getCamera();if(!rect.width||!rect.height)return;ndc.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(ndc,cam);const intersects=raycaster.intersectObject(o.holder,true);const center=o.holder.getWorldPosition(new THREE.Vector3());let hit=intersects[0]?.point?.clone();if(!hit){ // tiny tolerance near the visible object; anchor to its view plane.
      const p=getWorldScreen(center,cam,rect),radius=o.holder.scale.x*rect.height/4.24*1.15;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>radius*.75)return;hit=new THREE.Vector3(ndc.x,ndc.y,0).unproject(cam);hit.z=center.z;
    }
    if(!initOverlay())return;const pxScale=rect.height/4.24,scale=o.holder.scale.x*pxScale,anchor=o.holder.worldToLocal(hit.clone()),holding=new THREE.Group(),pivot=o.pivot.clone(true);holding.add(pivot);holding.scale.setScalar(scale);scene.add(holding);const centerPx=getWorldScreen(center,cam,rect),b=baseBody(e,'model',o,Math.max(13,scale*.46));b.holder=holding;b.scale=scale;b.anchor=anchor;b.inertia=scale*1.25;b.q=new THREE.Quaternion();b.omega=new THREE.Vector3(.08,.11,.08);b.cx=centerPx.x;b.cy=centerPx.y;b.prevX=b.cx;b.prevY=b.cy;o.grabbed=true;o.holder.visible=false;createFreeModelHit(b,index);position(b,true);capture(e,b);onChange();}
  function labelPick(e,slot){if(e.button!==0||active.has(e.pointerId)||slot.grabbed)return;const el=slot.el,r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,style=getComputedStyle(el),clone=document.createElement('span');clone.className='orbit-held-label';clone.textContent=el.textContent;clone.style.fontSize=style.fontSize;clone.style.fontWeight=style.fontWeight;clone.style.letterSpacing=style.letterSpacing;clone.style.color=style.color;fx.append(clone);const b=baseBody(e,'label',slot,Math.max(8,Math.min(30,r.height*.55)));b.el=clone;b.text=el.textContent;b.color=style.color;b.cx=cx;b.cy=cy;b.prevX=cx;b.prevY=cy;b.angle=slot.angle||0;b.spin=0;b.inertia=Math.max(24,r.width*.35);const dx=e.clientX-cx,dy=e.clientY-cy,c=Math.cos(b.angle),s=Math.sin(b.angle);b.ax=dx*c+dy*s;b.ay=-dx*s+dy*c;slot.grabbed=true;slot.el.classList.add('is-grabbed');clone.style.touchAction='none';clone.style.userSelect='none';clone.style.WebkitUserSelect='none';clone.addEventListener('pointerdown',e=>regrab(e,b));setGripTarget(b,false);position(b,true);capture(e,b)}
  function position(b,held){if(b.type==='model'){b.holder.quaternion.copy(b.q);const off=b.anchor.clone().multiplyScalar(b.scale).applyQuaternion(b.q);if(held){b.cx=b.px-off.x;b.cy=b.py+off.y;b.depth=(b.planeZ||0)-off.z}else b.depth??=0;b.holder.position.set(b.cx-w/2,h/2-b.cy,b.depth||0);if(b.hit)b.hit.style.transform=`translate3d(${b.cx-b.hitRadius}px,${b.cy-b.hitRadius}px,0)`;if(held){b.holder.updateMatrixWorld(true);const real=b.holder.localToWorld(b.anchor.clone());fx.dataset.anchorError=String(Math.hypot(real.x+w/2-b.px,h/2-real.y-b.py));fx.dataset.grabQuaternion=b.q.toArray().map(x=>x.toFixed(5)).join(',')}}else{if(held){let c=Math.cos(b.angle),s=Math.sin(b.angle);b.cx=b.px-(b.ax*c-b.ay*s);b.cy=b.py-(b.ax*s+b.ay*c)}b.el.style.transform=`translate3d(${b.cx}px,${b.cy}px,0) translate(-50%,-50%) rotate(${b.angle}rad)`}}
  function viewTargets(){const els=document.querySelectorAll('h1,.hero-info .lead,.brand,.menu-toggle,.contact,.polaroid');return [...els].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height&&r.right>0&&r.left<w&&r.bottom>0&&r.top<h)}
  function collides(b,oldX,oldY,targets){const p=b.radius;if(b.cx<p||b.cx>w-p||b.cy<p||b.cy>h-p)return true;return targets.some(r=>lineHitsRect(oldX,oldY,b.cx,b.cy,r,p))}
  function burst(b){const x=clamp(b.cx,14,w-14),y=clamp(b.cy,14,h-14);
    if(b.type==='model'){
      document.body.dataset.modelImpacts=String(+(document.body.dataset.modelImpacts||0)+1);
      const mark=performance.now(),n=effects.modelBurst(b,x,y);fx.dataset.burstCpu=(performance.now()-mark).toFixed(2);fx.dataset.lastFragments=String(n);
      const el=document.createElement('div');el.className='orbit-burst';el.style.left=x+'px';el.style.top=y+'px';
      el.innerHTML='<svg viewBox="0 0 160 160" aria-hidden="true"><path fill="#ed6f29" stroke="#ffcf42" stroke-width="3" stroke-linejoin="round" d="M75 5 91 43 126 17 117 54 155 67 124 86 150 120 104 111 91 155 71 117 31 143 43 103 4 88 38 68 13 32 57 45Z"/><path fill="#fff292" stroke="#ffad2e" stroke-width="3" stroke-linejoin="round" d="m77 21 9 39 34-17-12 30 33 9-36 13 10 32-30-20-15 33-9-33-34 12 23-26-30-18 37-6-14-27 28 17Z"/><path fill="#fffdf2" d="m77 45 9 27 26 5-23 13 9 25-23-18-22 15 7-25-22-12 28-4Z"/><path stroke="#ffdf79" stroke-width="4" stroke-linecap="round" d="M15 16 4 5M139 12 153 2M147 146 159 158M13 144 3 154"/></svg>';
      fx.append(el);el.addEventListener('animationend',()=>el.remove(),{once:true});setTimeout(()=>el.remove(),800);
    }else{
      document.body.dataset.labelImpacts=String(+(document.body.dataset.labelImpacts||0)+1);
      effects.textDust(b);
    }
  }
  function restore(origin){origin.grabbed=false;origin.destroyed=false;if(origin.holder)origin.holder.visible=true;else origin.el.classList.remove('is-grabbed');}
  function setOrbitVisible(v){if(v&&!orbitVisible&&destroyed.size){for(const origin of destroyed)restore(origin);destroyed.clear();fx.dataset.destroyed='0';onChange()}orbitVisible=v;}
  function finish(b,impact){if(b.dead)return;b.dead=true;if(active.get(b.pointer)===b)active.delete(b.pointer);bodies.delete(b);if(impact)burst(b);
    if(b.type==='model'){b.hit?.remove();if(!b.retained)scene.remove(b.holder)}else b.el.remove();
    if(impact){b.origin.destroyed=true;destroyed.add(b.origin)}else{restore(b.origin);onChange()}
    fx.dataset.active=String(bodies.size);fx.dataset.destroyed=String(destroyed.size);if(!active.size)document.body.classList.remove('orbit-grabbing');
  }
  function release(e,cancel=false){const b=active.get(e.pointerId);if(!b)return;active.delete(e.pointerId);if(cancel){finish(b,false);return}const age=performance.now()-b.inputTime,decay=Math.exp(-Math.max(0,age-70)/135);// A fast drag can deliver pointerup before another animation frame. Use the actual release point.
    b.px=e.clientX;b.py=e.clientY;position(b,true);b.held=false;setGripTarget(b,true);b.launch=performance.now();b.vx=clamp((b.vx*.45+b.inputVX*.65)*decay,-3200,3200);b.vy=clamp((b.vy*.45+b.inputVY*.65)*decay,-3200,3200);if(!active.size)document.body.classList.remove('orbit-grabbing');try{b.capture.releasePointerCapture(e.pointerId)}catch(_){}request()}
  window.addEventListener('pointermove',e=>{const b=active.get(e.pointerId);if(b){e.preventDefault();notePointer(b,e)}},{passive:false});window.addEventListener('pointerup',e=>release(e));window.addEventListener('pointercancel',e=>release(e,true));window.addEventListener('blur',()=>{for(const b of [...active.values()])finish(b,false)});
  function tick(now){frame=0;if(!bodies.size&&!effects.busy){if(renderer){renderer.clear();renderer.domElement.style.visibility='hidden'}last=0;return}const dt=last?clamp((now-last)/1000,.001,.04):.016;last=now;let hasModel=false;const targets=viewTargets();for(const b of [...bodies]){if(b.dead)continue;b.prevX=b.cx;b.prevY=b.cy;if(b.type==='model'){const speed=b.omega.length();if(speed>.001){tmp.copy(b.omega).normalize();b.q.premultiply(new THREE.Quaternion().setFromAxisAngle(tmp,speed*dt)).normalize()}b.omega.multiplyScalar(Math.exp(-dt*(b.held?.38:.23)));hasModel=true}else{b.angle+=b.spin*dt;b.spin*=Math.exp(-dt*.5)}if(b.held){position(b,true);b.vx=b.vx*.48+(b.cx-b.prevX)/dt*.52;b.vy=b.vy*.48+(b.cy-b.prevY)/dt*.52}else{b.cx+=b.vx*dt;b.cy+=b.vy*dt;b.vx*=Math.exp(-dt*.20);b.vy*=Math.exp(-dt*.20);position(b,false);if(collides(b,b.prevX,b.prevY,targets)){finish(b,true);continue}if(now-b.launch>6500){finish(b,false);continue}}}effects.step(dt);hasModel=hasModel||effects.hasDebris;if(renderer){renderer.domElement.style.visibility=hasModel?'visible':'hidden';if(hasModel)renderer.render(scene,camera)}if(bodies.size||effects.busy)request();else{if(renderer){renderer.clear();renderer.domElement.style.visibility='hidden'}last=0}}
  function updateHits(){if(!isReady())return;const os=getObjects(),r=canvas.getBoundingClientRect(),cam=getCamera();while(hitNodes.length<os.length){const i=hitNodes.length,el=document.createElement('div');el.className='model-hit';el.dataset.modelIndex=i;el.addEventListener('pointerdown',e=>modelPick(e,i));hits.append(el);hitNodes.push(el)}os.forEach((o,i)=>{const el=hitNodes[i],p=getWorldScreen(o.holder.getWorldPosition(new THREE.Vector3()),cam,r),radius=Math.max(13,o.holder.scale.x*r.height/4.24*1.05);el.style.width=el.style.height=radius*2+'px';el.style.transform=`translate3d(${p.x-r.left-radius}px,${p.y-r.top-radius}px,0)`;el.style.pointerEvents=o.grabbed||!o.holder.visible?'none':'auto';el.dataset.grabbed=o.grabbed?'true':'false'})}
  return {updateHits,labelPick,setOrbitVisible,warm};
}
