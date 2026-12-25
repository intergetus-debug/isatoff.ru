/* Original, silent 2D passage. No renderer or GL context required. */
(()=>{
'use strict';
const link=document.querySelector('[data-portal]');
if(!link)return;
let fx=null,flight=0;
function reset(){
 if(flight)cancelAnimationFrame(flight);
 flight=0;fx?.remove();fx=null;link.style.removeProperty('visibility');
}
addEventListener('pageshow',reset);addEventListener('pagehide',reset);
link.addEventListener('click',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0||fx)return;
 e.preventDefault();
 const dest=link.href, box=link.getBoundingClientRect(), style=getComputedStyle(link), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const board=document.createElement('canvas'),g=board.getContext('2d',{alpha:true});if(!g){location.assign(dest);return;}
 const w=innerWidth,h=innerHeight,px=Math.min(devicePixelRatio||1,1.5),x0=box.x+box.width*.5,y0=box.y+box.height*.50;
 board.className='portal-flight';board.setAttribute('aria-hidden','true');board.width=Math.round(w*px);board.height=Math.round(h*px);
 document.body.append(board);fx=board;g.scale(px,px);
 // Warm only the same-origin destination after positive activation.
 const pf=document.createElement('link');pf.rel='prefetch';pf.href=dest;document.head.append(pf);
 let seed=127892;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const stars=Array.from({length:w<640?110:170},()=>({a:rand()*Math.PI*2,z:.05+rand()*.95,c:Math.floor(rand()*3),size:.28+rand()*.9}));
 const colors=['#d9dfc2','#839eae','#e1b581'],clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>(v=clamp(v),v*v*(3-2*v));
 const fontSize=parseFloat(style.fontSize),rad=Math.hypot(w,h),t0=performance.now(),duration=reduce?160:1230;
 const font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily,base=style.color;
 g.font=font;const metrics=g.measureText('О');const glyphH=metrics.actualBoundingBoxAscent||fontSize*.7;
 link.style.visibility='hidden';
 function frame(now){
  const t=clamp((now-t0)/duration);
  g.clearRect(0,0,w,h);
  if(reduce){g.fillStyle='rgba(0,0,0,'+smooth(t)+')';g.fillRect(0,0,w,h);}
  else {
   const travel=smooth((t-.05)/.55),cx=x0+(w*.5-x0)*travel,cy=y0+(h*.5-y0)*travel;
   const enter=clamp(t/.64),r=box.width*.31+rad*Math.pow(enter,2.50);
   g.fillStyle='rgba(0,0,0,'+(smooth((t-.08)/.53)*.94)+')';g.fillRect(0,0,w,h);
   g.save();g.translate(cx,cy);
   // The actual glyph briefly swells around a dark pupil, then yields to its accretion rim.
   if(t<.25){const scale=1+6*Math.pow(t/.25,2);g.save();g.scale(scale,scale);g.font=font;g.textAlign='center';g.fillStyle=base;g.globalAlpha=1-smooth((t-.075)/.18);g.fillText('О',0,glyphH*.5);g.restore();}
   const open=smooth(t/.25);
   g.globalAlpha=open;g.fillStyle='#010203';g.beginPath();g.ellipse(0,0,r,r*.94,0,0,Math.PI*2);g.fill();
   // Offset ellipses glow warm on the receding edge, green along the lower edge.
   if(t<.58){for(let j=0;j<4;j++){g.strokeStyle=['#382318','#895c39','#ce9f64','#b9bca1'][j];g.lineWidth=Math.max(.6,(4-j)*r*.014);g.beginPath();g.ellipse(0,0,r*(1+.012*j),r*(.94+.012*j),-.17,3.10+j*.12,5.97+j*.09);g.stroke();}g.strokeStyle='#46564b';g.lineWidth=Math.max(1,r*.014);g.beginPath();g.ellipse(0,0,r*1.04,r*.98,-.17,.29,2.8);g.stroke();}
   g.save();g.beginPath();g.ellipse(0,0,r*.985,r*.924,0,0,Math.PI*2);g.clip();
   const phase=clamp((t-.14)/.77),bright=smooth((t-.15)/.33)*(1-smooth((t-.73)/.21)),pull=phase*phase*2.35;
   for(const s of stars){
    const zz=((s.z-pull)%1+1)%1+.085,d=.22*Math.min(w,h)/zz,edge=1-smooth((zz-.82)/.27);
    const far=d*(1+.01+phase*phase*.85)/1.35,near=d/1.35,co=Math.cos(s.a),si=Math.sin(s.a);
    g.strokeStyle=colors[s.c];g.globalAlpha=bright*edge*.92;g.lineWidth=s.size*(.4+1/zz*.27);g.beginPath();g.moveTo(co*near,si*near);g.lineTo(co*far,si*far);g.stroke();
   }g.restore();g.restore();
   if(t>.80){g.fillStyle='rgba(0,0,0,'+smooth((t-.80)/.18)+')';g.fillRect(0,0,w,h);}
  }
  if(t<1){flight=requestAnimationFrame(frame);}else{g.fillStyle='#000';g.fillRect(0,0,w,h);location.assign(dest);}
 }
 flight=requestAnimationFrame(frame);
});
})();
