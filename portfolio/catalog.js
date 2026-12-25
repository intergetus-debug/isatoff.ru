(()=>{'use strict';const rows=JSON.parse(document.querySelector('#data').textContent),qs=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],nodes=all('.work'),groups=all('.group'),card=qs('#card'),img=qs('#ci'),gallery=qs('.picture'),query=qs('#q'),school=qs('#school');let active=null,linger=0,suppressFocus=false,fixed=false;
function stop(){clearTimeout(linger)}function close(restore=false){stop();const old=active;active=null;fixed=false;card.hidden=true;if(old){old.setAttribute('aria-expanded','false');if(restore){suppressFocus=true;old.focus({preventScroll:true});suppressFocus=false}}}
function position(){if(!active||card.hidden||innerWidth<=720)return;const r=active.getBoundingClientRect(),c=card.getBoundingClientRect(),gap=7,pad=12;let x=r.right+gap;if(x+c.width>innerWidth-pad)x=r.left-c.width-gap;let y=r.top-3;if(x<pad){x=Math.max(pad,Math.min(innerWidth-c.width-pad,r.left));y=r.bottom+gap;if(y+c.height>innerHeight-pad)y=r.top-c.height-gap}
 card.style.left=Math.max(pad,Math.min(x,innerWidth-c.width-pad))+'px';card.style.top=Math.max(pad,Math.min(y,innerHeight-c.height-pad))+'px'}
function show(el,lock=false){stop();if(el!==active){if(active)active.setAttribute('aria-expanded','false');active=el;fixed=false;const d=rows[Number(el.dataset.i)];el.setAttribute('aria-expanded','true');qs('#cg').textContent=d.group+(d.code?' / '+d.code:'');qs('#ct').textContent=d.title;qs('#cb').textContent=d.brief||'';qs('#cb').hidden=!d.brief;const vars=d.variants||[];qs('#variants').hidden=false;qs('#vl').textContent=vars.length?(d.variantType||'Варианты в базе'):'Вариант уточняется по заданию';qs('#vv').textContent=vars.join(' · ');qs('#vv').hidden=!vars.length;gallery.hidden=!d.media;if(d.media){img.alt=d.kind+': '+d.title;img.src=d.media;qs('#ck').textContent=d.kind}else{img.removeAttribute('src');img.alt=''}card.hidden=false}if(lock)fixed=true;position()}
function maybeClose(){stop();if(!fixed)linger=setTimeout(()=>{if(!card.matches(':hover')&&!card.contains(document.activeElement))close()},190)}
nodes.forEach(el=>{el.addEventListener('pointerenter',e=>{if((e.pointerType==='mouse'||e.pointerType==='pen')&&innerWidth>720&&!fixed)show(el)});el.addEventListener('pointerleave',maybeClose);el.addEventListener('focus',()=>{if(!suppressFocus&&el.matches(':focus-visible'))show(el)});el.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();if(active===el&&fixed){close();return}show(el,true);if(e.detail===0)qs('.buy').focus({preventScroll:true})})});
card.addEventListener('pointerenter',stop);card.addEventListener('pointerleave',maybeClose);card.addEventListener('focusin',stop);card.addEventListener('focusout',e=>{if(!card.contains(e.relatedTarget)&&e.relatedTarget!==active)close()});qs('.x').addEventListener('click',()=>close(true));document.addEventListener('pointerdown',e=>{if(!card.contains(e.target)&&!e.target.closest('.work'))close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();close(true)}});
window.addEventListener('resize',position,{passive:true});window.addEventListener('scroll',()=>{if(active&&innerWidth>720){if(!fixed)close();else position()}},{passive:true});img.addEventListener('load',position);img.addEventListener('error',()=>{gallery.hidden=true;position()});
const clean=v=>v.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^а-яa-z0-9]+/g,' ').trim(),keys=rows.map(d=>clean([d.group,d.title,d.code||'',d.brief||'',...(d.variants||[])].join(' ')));function filter(){close();const words=clean(query.value).split(' ').filter(Boolean),s=school.value;let n=0;
groups.forEach(g=>{let local=0;g.querySelectorAll('.work').forEach(el=>{const v=(!s||s===el.dataset.school)&&words.every(w=>keys[Number(el.dataset.i)].includes(w));el.hidden=!v;if(v)local++});g.hidden=!local;n+=local;g.querySelector('h2 small').textContent=local});qs('#empty').hidden=!!n;qs('#total').textContent=n+' '+(n%10===1&&n%100!==11?'работа':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'работы':'работ');scheduleClouds()}
query.addEventListener('input',filter);school.addEventListener('change',filter);qs('#reset').addEventListener('click',()=>{query.value='';school.value='';filter();query.focus()});qs('.tools').hidden=false;
const clouds=all('.cloud');let layoutTick=0;
function plan(items,W,gap,split){const total=items.reduce((s,d)=>s+d.w+gap,0);if(items.length<5)return null;
const minRows=Math.max(split?4:3,Math.floor(total/(W*.76)));
for(let n=minRows;n<=Math.min(items.length,45);n++){const lines=[],bins=[];
 for(let i=0;i<n;i++){const t=i/(n-1);let ratio=i===0?.58:i===1?.83:t<.42?.96:t<.74?1:.96-(t-.74)*.68;
 let widths=[Math.floor(W*ratio)];
 if(split&&n>=5&&W>=305&&i===0)widths=W<650?[Math.floor(W*.34),Math.floor(W*.39)]:[Math.floor(W*.24),Math.floor(W*.31)];
 if(split&&n>=7&&W>=650&&i===1)widths=[Math.floor(W*.38),Math.floor(W*.40)];
 const line={bins:[],double:widths.length===2};for(const cap of widths){const bin={cap,used:0,els:[]};bins.push(bin);line.bins.push(bin)}lines.push(line)}
 let fail=false;for(const it of [...items].sort((a,b)=>b.w-a.w||a.i-b.i)){let best=null,score=Infinity;for(const bin of bins){const newW=bin.used+(bin.els.length?gap:0)+it.w;if(newW>bin.cap+0.2)continue;
 const f=newW/bin.cap; if(f<score){score=f;best=bin}}
 if(!best){fail=true;break}best.used+=(best.els.length?gap:0)+it.w;best.els.push(it)}
 if(!fail){const valid=lines.every(l=>l.bins.every(b=>b.els.length));if(valid)return lines}
}
return null}
function repack(){close();for(const cloud of clouds){
 if(cloud.closest('.group').hidden)continue;const links=[...cloud.querySelectorAll('.work')];const visible=links.filter(el=>!el.hidden);
 cloud.classList.remove('packed');cloud.classList.add('measuring');cloud.replaceChildren(...links);
 const W=Math.floor(cloud.clientWidth)-4;if(W<=0){cloud.classList.remove('measuring');continue}
 const gap=Math.ceil(parseFloat(getComputedStyle(cloud).columnGap)||8),items=visible.map((el,i)=>({el,i,w:Math.min(W,Math.ceil(el.getBoundingClientRect().width))}));
 const lines=plan(items,W,gap,true)||plan(items,W,gap,false);cloud.classList.remove('measuring');
 if(!lines)continue;cloud.classList.add('packed');const f=document.createDocumentFragment();
 for(const line of lines){const row=document.createElement('div');row.className='cloudline'+(line.double?' double':'');
 for(const bin of line.bins){const lobe=document.createElement('div');lobe.className='cloudlobe';bin.els.sort((a,b)=>a.i-b.i).forEach(it=>lobe.append(it.el));row.append(lobe)}
 f.append(row)}
 links.filter(el=>el.hidden).forEach(el=>f.append(el));cloud.replaceChildren(f);
 }}
function scheduleClouds(){cancelAnimationFrame(layoutTick);layoutTick=requestAnimationFrame(repack)}
if(document.fonts?.ready)document.fonts.ready.then(scheduleClouds);else scheduleClouds();
let oldWidth=innerWidth;window.addEventListener('resize',()=>{if(innerWidth!==oldWidth){oldWidth=innerWidth;scheduleClouds()}},{passive:true});


})();
