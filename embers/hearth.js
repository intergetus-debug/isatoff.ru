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
function person(t,raise){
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
 shape([[75,56+breath],[79,57],[81,62],[82,66],[88,69],[86,74],[79,72],[73,66]],'#50605a');line(79,60,80,65,'#8b8871');line(81,67,86,69,'#b3a482');line(81,71,86,73,'#9b8b72');
 shape([[86,69],[89,70],[91,74+raise],[100,77+raise],[102,76+raise],[105,77+raise],[106,80+raise],[102,81+raise],[99,79+raise],[88,77+raise],[84,73]],'#b77e58');
 line(87,70,91,74+raise,'#deb183');line(91,74+raise,101,77+raise,'#d59d70');dot(102,77+raise,'#e7bd87',3,2);
}
function grill(t,raise,roll){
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
  if(i===0){sx=104;sy=78+lift;}
  line(sx,sy,ex,ey,'#a4a094');line(ex,ey,ex+2,ey-1,'#e6d3ac');
  if(i>0){line(sx-3,sy+1,sx,sy-1,'#8b8278');dot(sx-3,sy,'#b8a78c');}
  const angle=i===0?roll:.45*sin(i*1.7);
  for(let j=0;j<3;j++){const k=.48+j*.17,xx=round(sx+(ex-sx)*k),yy=round(sy+(ey-sy)*k),d=angle>.37?1:0;
   shape([[xx-3,yy-2+d],[xx-1,yy-4+d],[xx+2,yy-3],[xx+4,yy-1],[xx+3,yy+2],[xx,yy+3-d],[xx-3,yy+1]],'#793c30');
   shape([[xx-2,yy-2+d],[xx,yy-3+d],[xx+2,yy-2],[xx+2,yy],[xx,yy+1],[xx-2,yy]],angle<-.18?'#a75937':'#b36a41');dot(xx,yy-2+d,'#d69357',2,1);dot(xx+1,yy+1,'#482b28');if(j===1)dot(xx-1,yy,'#642f28');
  }
 }
}
function draw(t){
 g.fillStyle='#000';g.fillRect(0,0,W,H);
 // A sparse ellipse of pebbles implies ground without a rectangular illustration border.
 stone.forEach(v=>{const dx=(v.x-123)/74,dy=(v.y-111)/12,d=dx*dx+dy*dy;if(d>=1)return;const light=(1-d)*v.n;dot(v.x,v.y,light>.64?'#483b2d':light>.28?'#2a2823':'#151a18',v.n>.86?3:1,1);});
 // Small green-brown grass blades, visible only where embers meet the ground.
 for(const [x,y] of [[56,103],[100,114],[164,114],[184,104],[146,121],[68,118]]){line(x,y,x-2,y-2,'#303428');dot(x+1,y-2,'#494738');}
 const roll=sin(t*1.58)*.84,raise=round(-Math.max(0,roll)*3);
 person(t,raise);grill(t,raise,roll);
 // Pinprick sparks and a few thin, broken curls of smoke.
 for(let j=0;j<3;j++){for(let i=0;i<14;i++){const f=((t*.17+i/14+j*.31)%1),x=144+j*4+sin(f*6.2+t*.46+j)*f*9,y=79-f*29;if(i%5!==0)dot(x,y,f<.2?'#48403b':f<.53?'#302e2e':f<.76?'#202325':'#111517',2,1);}}
 for(let i=0;i<4;i++){const q=(t*(.22+i*.021)+i*.283)%1;if(q<.76)dot(140+i*4+sin(t*.91+i)*q*8,83-q*23,q<.27?'#efa958':q<.54?'#af693b':'#643f2c');}
 motes.forEach((m,i)=>{const a=t*m.s+m.a,x=120+m.r*cos(a)+6*sin(2.3*a+m.b),y=55+m.ry*sin(a*1.46+m.b)+4*cos(a*3.1),f=.5+.5*sin(t*(1.25+i*.06)+m.b);
  if(f<.12)return;if(f>.47){dot(x-2,y-2,'#26291b',5,5);dot(x-3,y-1,'#343820',7,3);dot(x-1,y-3,'#343820',3,7);dot(x-1,y-1,'#676337',3,3);}dot(x,y,f>.47?'#fff1a4':'#aca464');if(f>.62){dot(x-1,y,'#aaa752');dot(x+1,y,'#dcd376');dot(x,y-1,'#d7c75d');dot(x,y+1,'#b9b562');dot(x,y,'#fffbc9');}});
}
let frame=0,last=-1,seconds=0,stamp=0;const still=matchMedia('(prefers-reduced-motion: reduce)');
function update(ts){frame=0;if(still.matches||document.hidden)return;if(!stamp)stamp=ts;seconds+=Math.min(.1,(ts-stamp)/1000);stamp=ts;
 const n=floor(seconds*14);if(n!==last){last=n;draw(n/14);}frame=requestAnimationFrame(update);}
function sync(){if(frame)cancelAnimationFrame(frame);frame=0;stamp=0;draw(still.matches?2.3:seconds);if(!still.matches&&!document.hidden)frame=requestAnimationFrame(update);}
still.addEventListener?.('change',sync);document.addEventListener('visibilitychange',sync);addEventListener('pageshow',sync);sync();
})();
