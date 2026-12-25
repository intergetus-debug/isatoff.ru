/* Hand-pixelled miniature rendered on a 240 × 152 grid. Pure black beyond the fire. */
(()=>{
'use strict';
const c=document.getElementById('hearth'),g=c.getContext('2d',{alpha:false});
if(!g)return;
const W=c.width,H=c.height,round=Math.round,floor=Math.floor,sin=Math.sin,cos=Math.cos,TAU=Math.PI*2;
let seed=0x5ca7;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// Every edge lands on the pixel grid, including sloping chair legs, smoke and skewers.
const dot=(x,y,color,a=1,b=1)=>{g.fillStyle=color;g.fillRect(round(x),round(y),a,b)};
function line(x1,y1,x2,y2,col,thick=1){
 x1=round(x1);y1=round(y1);x2=round(x2);y2=round(y2);
 let dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1,err=dx+dy;
 for(;;){dot(x1,y1,col,thick,thick);if(x1===x2&&y1===y2)break;const e2=err*2;if(e2>=dy){err+=dy;x1+=sx;}if(e2<=dx){err+=dx;y1+=sy;}}
}
function shape(points,col){
 const ys=points.map(p=>p[1]),bot=Math.ceil(Math.max(...ys));
 g.fillStyle=col;
 for(let y=floor(Math.min(...ys));y<bot;y++){
  let xs=[];for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j],p=y+.5;if((a[1]<=p&&b[1]>p)||(b[1]<=p&&a[1]>p))xs.push(a[0]+(p-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  xs.sort((a,b)=>a-b);for(let i=0;i<xs.length;i+=2){const u=Math.ceil(xs[i]-.5),v=Math.ceil(xs[i+1]-.5);if(v>u)g.fillRect(u,y,v-u,1);}
 }
}
const stone=Array.from({length:145},()=>({x:48+rand()*152,y:98+rand()*25,n:rand()}));
const coal=Array.from({length:86},()=>({u:.03+rand()*.93,v:.03+rand()*.93,n:rand(),phase:rand()*TAU}));
const motes=Array.from({length:10},()=>({a:rand()*TAU,b:rand()*TAU,s:.11+rand()*.12,r:34+rand()*50,ry:8+rand()*24}));
const P=(u,v)=>[113+41*u+24*v,86-14*u+9*v];
const facePalette={'1':'#171822','2':'#342733','3':'#53403e','4':'#775045','5':'#985d47','6':'#b77b54','7':'#dfa56a','8':'#f0bc7f','9':'#392f34','a':'#aa744f','b':'#dfb787'};
const head=[
'    222222     ','  2223333322   ',' 223333433322  ',' 2333443433322 ',' 223333334444  ',' 222335677777  ',' 122335676677  ',' 122555677957  ',' 1225666776777 ','  224565677788 ','  22555567777  ','   2445566557  ','    44556667   ','    4456667    ','    44555      '
];
function sprite(x,y,map,pal){map.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(pal[s[i]])dot(x+i,y+j,pal[s[i]]);});}
function person(t,raise,swat){
 // Folding oak chair with canvas sling, rear leg passing behind the seated figure.
 line(55,84,66,113,'#503c36',2);line(54,85,66,111,'#9b7955');line(77,88,56,113,'#6d5143',2);line(53,67,61,91,'#795d49',2);
 shape([[51,66],[55,65],[64,84],[77,85],[75,90],[58,90]],'#2b3235');line(52,68,58,87,'#475555',2);line(59,89,76,88,'#9c7e59');
 // Far trouser leg and shoe; foreground thigh breaks the silhouette of the chair.
 shape([[65,83],[76,82],[84,89],[85,102],[93,105],[92,110],[80,108],[75,96],[63,93]],'#222c35');
 line(80,94,83,104,'#40505a',2);shape([[84,103],[90,103],[94,106],[97,106],[97,108],[82,108]],'#664d42');line(84,108,97,108,'#967858');
 shape([[63,79],[75,80],[87,84],[92,89],[90,102],[89,111],[83,111],[82,104],[83,93],[74,94],[64,91],[61,86]],'#374550');
 shape([[68,86],[78,87],[87,87],[87,90],[83,93],[74,92],[65,89]],'#556168');line(88,91,85,105,'#6c7776');line(83,106,88,108,'#737c76');
 shape([[82,108],[88,108],[90,111],[96,112],[98,114],[97,116],[80,116],[79,114]],'#483c3b');line(81,115,97,115,'#a79175');line(87,110,91,112,'#c2a581');
 // Dark spruce work shirt. Face and shoulder pick up the amber light from the grill.
 const breath=sin(t*.72)>.66?-1:0;
 shape([[65,51+breath],[73,50+breath],[78,55],[79,67],[82,79],[78,85],[66,86],[58,83],[58,75],[60,59]],'#283b3c');
 shape([[65,53+breath],[71,51+breath],[76,54],[77,59],[72,66],[72,75],[77,81],[74,84],[61,83],[62,69]],'#3c5050');
 shape([[69,53+breath],[73,52+breath],[77,56],[77,61],[74,62],[71,57]],'#626c60');line(64,77,69,79,'#697065');line(62,81,69,82,'#293b40');
 shape([[68,48+breath],[74,47+breath],[75,53+breath],[72,56+breath],[67,54+breath]],'#a76c4c');sprite(63,37+breath,head,facePalette);
 // Working forearm: wrist rolls and raises the closest skewer. Far hand rests on knee.
 shape([[70,59],[73,62],[72,69],[70,72],[80,81],[78,84],[66,76],[65,71]],'#354649');line(73,76,78,80,'#8e735a');dot(79,80,'#c38b63',4,3);
 if(swat>=0){
  // The hand sweeps a zigzag arc, shooing the glow bugs; the other hand stays on the knee.
  const a=-1.05+1.4*Math.cos(swat*Math.PI*4),el=[80+5*cos(a),64+5*sin(a)],end=[el[0]+15*cos(a-.4),el[1]+15*sin(a-.4)];
  line(75,58,el[0],el[1],'#50605a',5);line(el[0],el[1],end[0],end[1],'#b77e58',3);dot(end[0],end[1],'#e7bd87',4,3);
  if(swat<.84){let d=1+swat*7;line(end[0]+d,end[1]-3,end[0]+d+3,end[1]-6,'#a49d69');line(end[0]+d+1,end[1]+3,end[0]+d+4,end[1]+4,'#6e7353');}
  return;
 }
 shape([[75,56+breath],[79,57],[81,62],[82,66],[88,69],[86,74],[79,72],[73,66]],'#50605a');line(79,60,80,65,'#8b8871');line(81,67,86,69,'#b3a482');line(81,71,86,73,'#9b8b72');
 shape([[86,69],[89,70],[91,74+raise],[100,77+raise],[102,76+raise],[105,77+raise],[106,80+raise],[102,81+raise],[99,79+raise],[88,77+raise],[84,73]],'#b77e58');
 line(87,70,91,74+raise,'#deb183');line(91,74+raise,101,77+raise,'#d59d70');dot(102,77+raise,'#e7bd87',3,2);
}
function grill(t,raise,roll,held=true){
 line(118,91,117,112,'#333136',2);line(119,95,118,110,'#514741');line(174,89,175,104,'#4c4542',2);
 line(139,103,139,120,'#514441',2);line(140,106,140,118,'#896849');
 line(152,86,151,102,'#353837',2);line(119,106,138,112,'#3f3938');line(140,113,174,101,'#393735');
 shape([[112,85],[154,71],[181,80],[138,97]],'#9a7a5e');
 shape([[114,86],[154,73],[177,81],[138,95]],'#542c25');
 coal.forEach(o=>{const [x,y]=P(o.u,o.v),heat=sin(t*1.9+o.phase)+.25*sin(t*4.4+o.phase*2);
  dot(x,y,heat>1?'#e59244':heat>.1?'#b15232':'#743b2d',2+floor(o.n*3),2);
  dot(x,y,heat>.9?'#ffd185':o.n>.64?'#706358':'#3b3333',2,1);});
 // Dark iron walls contrast with ember highlights. U-channel clips along the near rim.
 shape([[112,86],[138,95],[138,105],[114,97]],'#413831');
 shape([[138,95],[181,80],[179,91],[138,106]],'#343333');
 line(112,86,138,95,'#b6946c');line(138,95,181,80,'#c08254');line(139,104,178,91,'#56463d');
 for(let i=0;i<7;i++){let x=143+i*5,y=95-i*1.72;dot(x,y,'#201e20',2,2);dot(x,y+1,sin(t*2+i)>.1?'#a25236':'#6e3c30');}
 // Four pieces of steel lie across the coals; the nearest one is turned in the hand.
 for(let i=3;i>=0;i--){
  const v=.12+i*.22,[x,y]=P(.02,v),[x2,y2]=P(1,v);const lift=i===0?raise:0;
  let sx=x-8,sy=y+1+lift,ex=x2+3,ey=y2-1;
  if(i===0&&held){sx=104;sy=78+lift;}
  line(sx,sy,ex,ey,'#a4a094');line(ex,ey,ex+2,ey-1,'#e6d3ac');
  if(i>0){line(sx-3,sy+1,sx,sy-1,'#8b8278');dot(sx-3,sy,'#b8a78c');}
  const angle=i===0?roll:.45*sin(i*1.7);
  for(let j=0;j<3;j++){const k=.48+j*.17,xx=round(sx+(ex-sx)*k),yy=round(sy+(ey-sy)*k),d=angle>.37?1:0;
   shape([[xx-3,yy-2+d],[xx-1,yy-4+d],[xx+2,yy-3],[xx+4,yy-1],[xx+3,yy+2],[xx,yy+3-d],[xx-3,yy+1]],'#793c30');
   shape([[xx-2,yy-2+d],[xx,yy-3+d],[xx+2,yy-2],[xx+2,yy],[xx,yy+1],[xx-2,yy]],angle<-.18?'#a75937':'#b36a41');dot(xx,yy-2+d,'#d69357',2,1);dot(xx+1,yy+1,'#482b28');if(j===1)dot(xx-1,yy,'#642f28');
  }
 }
}
// The next pose is a deliberately exaggerated original cartoon, not a depiction of how a real weapon operates.
const front=[
'   22222222   ',' 223333333322 ','22333444333322','23333444433322','23335566665532',' 236777777633 ',' 246997997643 ',' 256777777653 ',' 256778877653 ',' 255667766553 ','  4569997654  ','   45666654   ','    455554    '
];
function chair(){line(55,84,66,113,'#503c36',2);line(54,85,66,111,'#9b7955');line(77,88,56,113,'#6d5143',2);line(53,67,61,91,'#795d49',2);shape([[51,66],[55,65],[64,84],[77,85],[75,90],[58,90]],'#2b3235');line(52,68,58,87,'#475555',2);line(59,89,76,88,'#9c7e59');}
function standing(age){
 chair();
 const rise=Math.min(1,age/.32);g.save();g.translate(round(7+7*rise),round(21*(1-rise)));g.scale(1,Math.min(1,.78+.22*rise));
 shape([[62,68],[80,68],[83,90],[79,111],[72,111],[73,89],[69,82],[66,108],[59,109],[58,92]],'#374550');line(62,88,61,106,'#667575',2);line(78,91,77,108,'#64726d',2);
 shape([[59,108],[65,108],[68,114],[67,116],[55,116],[55,114]],'#55443e');line(55,115,67,115,'#a98a6e');shape([[73,110],[80,110],[87,114],[87,116],[71,116],[71,114]],'#55443e');line(72,115,87,115,'#a98a6e');
 shape([[61,43],[77,42],[84,50],[81,72],[60,72],[56,50]],'#283b3c');shape([[63,45],[74,44],[77,52],[76,68],[64,69]],'#4c5c58');line(63,68,75,68,'#706c59');
 sprite(63,28,front,facePalette);dot(67,41,'#be8b59',5,4);
 // The far arm hangs loosely. A compact, chunky comic prop rotates toward the fourth wall.
 line(58,50,53,68,'#50605a',5);line(53,68,55,74,'#b77e58',3);
 const aim=Math.max(0,Math.min(1,(age-.38)/.36)),ax=round(84+(70-84)*aim),ay=round(69+(53-69)*aim);
 line(80,51,82,59,'#5e6f67',5);line(82,59,ax,ay,'#b77e58',5);dot(ax-2,ay-1,'#e1ae79',5,5);
 if(age>.38){
  // Soft, boxy pixel silhouette, camera-facing disc; no functional internals.
  const gx=ax-3,gy=ay-5;dot(gx,gy+4,'#49362e',5,7);dot(gx-1,gy,'#5d6167',11,6);dot(gx,gy,'#899092',10,2);dot(gx+8,gy+1,'#2d3237',4,5);
  if(aim>.7){dot(gx,gy-1,'#a4a4a0',9,9);dot(gx+1,gy,'#565e62',7,7);dot(gx+2,gy+1,'#202428',5,5);dot(gx+3,gy+2,'#090a0d',3,3);}
 }
 // Comic look of irritation: two brow pixels and a tiny mouth.
 if(age>.28){dot(66,33,'#43302e',2,1);dot(71,33,'#43302e',2,1);dot(68,39,'#75483b',3,1);}
 g.restore();
}
function draw(t){
 g.fillStyle='#000';g.fillRect(0,0,W,H);
 // A sparse ellipse of pebbles implies ground without a rectangular illustration border.
 stone.forEach(v=>{const dx=(v.x-123)/74,dy=(v.y-111)/12,d=dx*dx+dy*dy;if(d>=1)return;const light=(1-d)*v.n;dot(v.x,v.y,light>.64?'#483b2d':light>.28?'#2a2823':'#151a18',v.n>.86?3:1,1);});
 // Small green-brown grass blades, visible only where embers meet the ground.
 for(const [x,y] of [[56,103],[100,114],[164,114],[184,104],[146,121],[68,118]]){line(x,y,x-2,y-2,'#303428');dot(x+1,y-2,'#494738');}
 const roll=sin(t*1.58)*.84,raise=round(-Math.max(0,roll)*3);
 const now=performance.now(),swat=swatAt?Math.min(1,(now-swatAt)/600):1,active=angerAt>0,age=active?(now-angerAt)/1000:0;
 if(active)standing(age);else person(t,raise,swat<1?swat:-1);
 grill(t,active||swat<1?0:raise,roll,!active&&swat===1);
 // Pinprick sparks and a few thin, broken curls of smoke.
 for(let j=0;j<3;j++){for(let i=0;i<14;i++){const f=((t*.17+i/14+j*.31)%1),x=144+j*4+sin(f*6.2+t*.46+j)*f*9,y=79-f*29;if(i%5!==0)dot(x,y,f<.2?'#48403b':f<.53?'#302e2e':f<.76?'#202325':'#111517',2,1);}}
 for(let i=0;i<4;i++){const q=(t*(.22+i*.021)+i*.283)%1;if(q<.76)dot(140+i*4+sin(t*.91+i)*q*8,83-q*23,q<.27?'#efa958':q<.54?'#af693b':'#643f2c');}
 motes.forEach((m,i)=>{const a=t*m.s+m.a,scatter=swat<1?Math.sin(swat*Math.PI)*18:0,x=120+(m.r+scatter)*cos(a)+6*sin(2.3*a+m.b),y=55+(m.ry+scatter)*sin(a*1.46+m.b)+4*cos(a*3.1),f=.5+.5*sin(t*(1.25+i*.06)+m.b);
  if(f<.12)return;if(f>.47){dot(x-2,y-2,'#26291b',5,5);dot(x-3,y-1,'#343820',7,3);dot(x-1,y-3,'#343820',3,7);dot(x-1,y-1,'#676337',3,3);}dot(x,y,f>.47?'#fff1a4':'#aca464');if(f>.62){dot(x-1,y,'#aaa752');dot(x+1,y,'#dcd376');dot(x,y-1,'#d7c75d');dot(x,y+1,'#b9b562');dot(x,y,'#fffbc9');}});
}
let frame=0,last=-1,seconds=0,stamp=0,swatAt=0,angerAt=0,clicks=0,lastClick=0,flight=0,fx=null;
const still=matchMedia('(prefers-reduced-motion: reduce)'),hit=document.getElementById('swat');
function goHome(){
 // Preserve history when this was reached from the actual home screen; direct route also works.
 let home=new URL('../',location.href);let ref;try{ref=new URL(document.referrer);}catch{}
 if(ref&&ref.origin===home.origin&&ref.pathname===home.pathname&&history.length>1)history.back();else location.replace(home.href);
}
function shot(){
 if(fx)return;
 hit.hidden=true;
 if(still.matches){g.fillStyle='#000';g.fillRect(0,0,W,H);goHome();return;}
 const box=c.getBoundingClientRect(),bw=innerWidth,bh=innerHeight,overlay=document.createElement('canvas'),s=overlay.getContext('2d',{alpha:true});
 if(!s){goHome();return;}
 fx=overlay;Object.assign(overlay.style,{position:'fixed',inset:'0',width:'100vw',height:'100dvh',zIndex:'9999',pointerEvents:'auto',animation:'none',imageRendering:'pixelated'});overlay.width=Math.ceil(bw/2);overlay.height=Math.ceil(bh/2);overlay.setAttribute('aria-hidden','true');document.body.append(overlay);
 const X=overlay.width,Y=overlay.height,x0=(box.left+82/240*box.width)/2,y0=(box.top+48/152*box.height)/2,rad=Math.hypot(X,Y),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),beg=performance.now();
 const stars=Array.from({length:95},()=>[rand()*TAU,.04+rand()*.96,rand()>.42?'#cfdecb':'#ac864f']);
 function pixelDisk(x,y,r,col){
  s.fillStyle=col;
  for(let dy=-Math.ceil(r);dy<=r;dy+=1){const dx=Math.floor(Math.sqrt(Math.max(0,r*r-dy*dy)));s.fillRect(Math.round(x)-dx,Math.round(y+dy),2*dx+1,1);}
 }
 function f(now){
  const t=clamp((now-beg)/1020);
  s.clearRect(0,0,X,Y);
  if(t<.48){
   // A single tiny golden spark hurtles toward the lens and grows into a cartoon disk.
   const q=clamp(t/.46),u=smooth(q),x=x0+(X*.5-x0)*u,y=y0+(Y*.5-y0)*u,r=2+rad*Math.pow(q,3.8)*.68;
   s.fillStyle='rgba(0,0,0,'+(.78*smooth(q))+')';s.fillRect(0,0,X,Y);
   if(q<.18){s.globalAlpha=1-q/.18;for(let i=0;i<8;i++){const a=i*TAU/8;s.strokeStyle='#e49d48';s.lineWidth=1;s.beginPath();s.moveTo(x0+cos(a)*2,y0+sin(a)*2);s.lineTo(x0+cos(a)*(8+q*65),y0+sin(a)*(8+q*65));s.stroke();}s.globalAlpha=1;}
   pixelDisk(x,y,r,'#744726');pixelDisk(x,y,r*.84,'#bd843b');pixelDisk(x,y,r*.66,'#e5ad55');pixelDisk(x-r*.16,y-r*.16,r*.42,'#edc473');pixelDisk(x-r*.23,y-r*.23,r*.13,'#fff0ab');
  } else {
   s.fillStyle='#000';s.fillRect(0,0,X,Y);
   const p=(t-.48)/.52,brightness=smooth(p/.18)*(1-smooth((p-.64)/.36));
   for(const [a,z,col] of stars){const f=((z-p*p*1.6)%1+1)%1+.07,d=Math.min(X,Y)*.19/f,q=d*(1+.28+p*.63);s.globalAlpha=brightness;s.strokeStyle=col;s.lineWidth=Math.min(2,.45/f);s.beginPath();s.moveTo(X/2+cos(a)*d,Y/2+sin(a)*d);s.lineTo(X/2+cos(a)*q,Y/2+sin(a)*q);s.stroke();}
   s.globalAlpha=1;
  }
  if(t<1)flight=requestAnimationFrame(f);else{s.fillStyle='#000';s.fillRect(0,0,X,Y);goHome();}
 }
 flight=requestAnimationFrame(f);
}
function react(){
 if(angerAt||fx)return;
 const now=performance.now();clicks=now-lastClick>5000?1:clicks+1;lastClick=now;swatAt=now;hit.dataset.reactions=clicks;
 if(clicks>=5){angerAt=now;hit.disabled=true;hit.dataset.state='angry';}else hit.dataset.state='swatting';
 sync();
}
function update(ts){
 frame=0;if(document.hidden)return;
 if(!stamp)stamp=ts;seconds+=Math.min(.1,(ts-stamp)/1000);stamp=ts;
 const now=performance.now(),moving=swatAt&&now-swatAt<600||angerAt;
 if(angerAt&&now-angerAt>(still.matches?400:1180)){shot();return;}
 const n=floor(seconds*(moving?30:14));if(n!==last||moving){last=n;draw(still.matches?2.3:n/(moving?30:14));}
 if(!angerAt&&swatAt&&now-swatAt>=600){swatAt=0;hit.dataset.state='idle';draw(still.matches?2.3:seconds);}
 if(!still.matches||moving)frame=requestAnimationFrame(update);
}
function sync(){if(frame)cancelAnimationFrame(frame);frame=0;stamp=0;draw(still.matches?2.3:seconds);if(!document.hidden&&(!still.matches||swatAt||angerAt))frame=requestAnimationFrame(update);}
function reset(){
 if(frame)cancelAnimationFrame(frame);if(flight)cancelAnimationFrame(flight);frame=flight=0;fx?.remove();fx=null;clicks=lastClick=swatAt=angerAt=0;last=-1;hit.hidden=false;hit.disabled=false;hit.dataset.state='idle';hit.dataset.reactions='0';
}
hit.addEventListener('click',react);still.addEventListener?.('change',sync);document.addEventListener('visibilitychange',sync);addEventListener('pagehide',reset);addEventListener('pageshow',()=>{reset();sync();});sync();
})();
