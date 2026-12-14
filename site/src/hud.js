// ===== status footer: gauges, arc timeline, target readout, motion control, reveals =====
{
const A=window.__a11y,$=A.$,root=document.documentElement;
const IC={pause:'<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 1h3.5v12H2zM8.5 1H12v12H8.5z"/></svg>',play:'<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 1 13 7 2.5 13z"/></svg>',down:'<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 4l6 7 6-7z"/></svg>',up:'<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 10l6-7 6 7z"/></svg>'};

// motion: one switch for every animation on the page
const mbtn=$('#motionbtn');
const paintMotion=()=>{const on=A.motion();mbtn.innerHTML=(on?IC.pause:IC.play)+`<span>${on?'Stop':'Play'} motion</span>`};
// The system's reduced-motion setting decides the start state. Pressing Play while it is on is remembered as the visitor's own choice ('force').
const rmq=matchMedia('(prefers-reduced-motion: reduce)'),setMotion=on=>{root.dataset.motion=on?'on':'off';paintMotion();document.dispatchEvent(new Event('a11y:motion'))};
mbtn.addEventListener('click',()=>{const on=!A.motion();A.store.set('motion',on?(rmq.matches?'force':'on'):'off');setMotion(on)});
// If the setting changes while the page is open, follow it straight away.
rmq.addEventListener('change',()=>{const want=!rmq.matches&&A.store.get('motion','on')!=='off';if(want!==A.motion())setMotion(want)});
paintMotion();

// gauges
const S=212.06,C=282.74,SC={critical:'#ff6a5c',serious:'#ffb224',moderate:'#45cfe8',minor:'#aea8ff'};
const seg=(from,len,color,w=5)=>len>0?`<circle cx="50" cy="50" r="45" stroke="${color}" stroke-width="${w}" stroke-dasharray="${(len*S).toFixed(2)} ${C}" stroke-dashoffset="${(-from*S).toFixed(2)}"/>`:'';
// Each gauge is a link to the part of the report it counts; its name keeps the visible number and label first.
const GO={'#g-pages':'the report','#g-issues':'the issues','#g-inst':'the issues','#g-std':'the laws and standards'};
function gauge(id,text,segs){const g=$(id);g.querySelector('b').textContent=text;g.querySelector('.gv').innerHTML=segs;g.setAttribute('aria-label',`${text} ${g.querySelector('span').textContent}, go to ${GO[id]}`)}
const pad=n=>String(n).padStart(2,'0');
function setPages(n,of){gauge('#g-pages',pad(n),seg(0,of?Math.min(1,n/of):1,'#fff'));$('#ro-l b').textContent=pad(n)}
function gauges(d){
  if(!d)return;
  if(!(scan&&scan.state==='run'))setPages(d.pages,0);
  gauge('#g-issues',pad(d.issues),seg(0,d.allRules?d.issues/d.allRules:0,'#fff'));$('#ro-r b').textContent=pad(d.issues);
  let at=0,segs='';const tot=Math.max(1,d.inst);
  for(const [s,n] of d.bySev){segs+=seg(at,n/tot,SC[s]);at+=n/tot}
  gauge('#g-inst',d.inst>999?(d.inst/1000).toFixed(1)+'k':pad(d.inst),segs);
  gauge('#g-std',`${d.failing}/${d.regs}`,seg(0,d.regs?d.failing/d.regs:0,d.failing?'#ff6a5c':'#52d985'));
}

// centre readout: the site in view, or the elapsed time while a scan runs
let scan=null;
const fmt=s=>[s/3600|0,(s/60|0)%60,s%60].map(pad).join(':');
function tick(){
  let t,st;const d=A.last;
  if(scan&&scan.state==='run'){t=fmt(Math.floor((Date.now()-scan.t0)/1000));st='Scanning '+scan.host}
  else if(scan&&scan.state==='done'){t=scan.host;st='Scan finished in '+fmt(scan.el)}
  else if(d){t=d.host;st=d.sample?'Sample data':'Results loaded'}
  else{t='Ready';st=''}
  if(st&&d&&d.grade&&!(scan&&scan.state==='run'))st+=' · Grade '+d.grade.letter;
  if($('#tclock').textContent!==t){$('#tclock').textContent=t;$('#mclock').textContent=t}
  if($('#tstat').textContent!==st)$('#tstat').textContent=st;
}
setInterval(tick,1000);
document.addEventListener('a11y:render',e=>{gauges(e.detail);tick()});
document.addEventListener('a11y:load',e=>{if(!e.detail.fromScan&&scan&&scan.state!=='run'){scan=null;gauges(A.last);tick()}});
document.addEventListener('a11y:scan',e=>{const d=e.detail;
  if(d.state==='start'){scan={state:'run',t0:d.t0,host:d.host};setPages(0,d.total)}
  else if((d.state==='progress'||d.state==='page')&&scan)setPages(d.n,d.total);
  else if(d.state==='done'&&scan){scan.state='done';scan.el=Math.floor((Date.now()-scan.t0)/1000)}
  else if(d.state==='fail'){scan=null;gauges(A.last)}
  const run=!!(scan&&scan.state==='run');$('.clock').classList.toggle('run',run);$('#cmd').classList.toggle('scanning',run);tick()});

// arc timeline
const links=[...document.querySelectorAll('#tl a')],secs=links.map(a=>document.getElementById(a.dataset.s)),N=links.length,names=links.map(a=>a.textContent.trim());
const arcw=$('.arcw'),svg=$('#arcsvg'),base=$('#arc-base'),prog=$('#arc-prog'),head=$('#arc-head'),halo=$('#arc-halo');
const yT=40,yE=62,tOf=i=>.06+i*.88/(N-1),yOf=t=>yT+(yE-yT)*(2*t-1)**2;
let W=0,cur=-1,P=tOf(0),raf=0;
function paint(){if(!W)return;const c=2*yT-yE,x=P*W,y=yOf(P);prog.setAttribute('d',`M0 ${yE} Q${(P*W/2).toFixed(1)} ${(yE+(c-yE)*P).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`);for(const m of [head,halo]){m.setAttribute('cx',x.toFixed(1));m.setAttribute('cy',y.toFixed(1))}}
function layout(){W=arcw.clientWidth;if(!W)return;svg.setAttribute('viewBox',`0 0 ${W} 112`);base.setAttribute('d',`M0 ${yE} Q${W/2} ${2*yT-yE} ${W} ${yE}`);links.forEach((a,i)=>{const t=tOf(i);a.style.left=(t*100).toFixed(2)+'%';a.style.top=(yOf(t)-38).toFixed(1)+'px';a.style.letterSpacing=W<640?'.04em':''});paint()}
// Section menu on the small bar: a list of links that opens upward. Escape or a second press closes it and focus returns to the button.
const msb=$('#msbtn'),menu=$('#secmenu');
const DESC=['Check your website for barriers','Load a scan, or try the sample','The results at a glance','Every problem, with examples','Which laws and standards apply','Is it easy to understand and use?','Checks only a person can do','What a conformance report is','Find a certified professional','Hand the fixes to Claude'];
$('#secol').innerHTML=links.map((a,k)=>`<li><a href="#${a.dataset.s}"><span class="n">${String(k+1).padStart(2,'0')}</span><span class="t"><b>${A.esc(names[k])}</b><small>${A.esc(DESC[k]||'')}</small></span></a></li>`).join('');
const mlinks=[...menu.querySelectorAll('a')];
// Opens with a short slide and fade; closes the same way, then hides. With motion off it opens and closes at once.
let shut=0;
const openMenu=on=>{clearTimeout(shut);msb.setAttribute('aria-expanded',String(on));
  if(on){menu.hidden=false;menu.classList.remove('open');void menu.offsetHeight;menu.classList.add('open');(mlinks[cur]||mlinks[0]).focus({preventScroll:true});(mlinks[cur]||mlinks[0]).scrollIntoView({block:'nearest'})}
  else if(!menu.hidden){menu.classList.remove('open');shut=setTimeout(()=>{if(msb.getAttribute('aria-expanded')==='false')menu.hidden=true},A.motion()?300:0)}};
msb.addEventListener('click',()=>openMenu(msb.getAttribute('aria-expanded')!=='true'));
menu.addEventListener('click',e=>{if(e.target.closest('a'))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&msb.getAttribute('aria-expanded')==='true'){openMenu(false);msb.focus()}});
document.addEventListener('pointerdown',e=>{if(msb.getAttribute('aria-expanded')==='true'&&!menu.contains(e.target)&&!msb.contains(e.target))openMenu(false)});
document.addEventListener('focusin',e=>{if(msb.getAttribute('aria-expanded')==='true'&&!menu.contains(e.target)&&e.target!==msb)openMenu(false)});
function mini(){
  $('#mstage').textContent=`${cur+1}/${N} · ${names[cur]}`;
  mlinks.forEach((a,k)=>k===cur?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  const set=(el,k,word)=>{if(k<0||k>=N){el.removeAttribute('href');el.setAttribute('role','link');el.setAttribute('aria-disabled','true');el.setAttribute('aria-label',word+' section')}else{el.setAttribute('href','#'+links[k].dataset.s);el.removeAttribute('role');el.removeAttribute('aria-disabled');el.setAttribute('aria-label',`${word} section: ${names[k]}`)}};
  set($('#mprev'),cur-1,'Previous');set($('#mnext'),cur+1,'Next');
}
function upd(){raf=0;const ref=scrollY+innerHeight*.35,tops=secs.map(s=>s.getBoundingClientRect().top+scrollY);let i=0;for(let k=0;k<N;k++)if(tops[k]<=ref)i=k;
  const end=i<N-1?tops[i+1]:root.scrollHeight,f=Math.max(0,Math.min(1,(ref-tops[i])/Math.max(1,end-tops[i]))),t0=tOf(i),t1=i<N-1?tOf(i+1):1;P=t0+f*(t1-t0);
  if(i!==cur){cur=i;links.forEach((a,k)=>{k===i?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current');a.classList.toggle('done',k<i)});mini()}
  paint()}
const ask=()=>{if(!raf)raf=requestAnimationFrame(upd)};
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
new ResizeObserver(()=>{layout();ask()}).observe(arcw);

// hide or show the gauges and arc
const hbtn=$('#hudtoggle');
const paintHud=()=>{const min=root.classList.contains('hud-min');hbtn.innerHTML=(min?IC.up:IC.down)+`<span>${min?'Show':'Hide'}<span class="sr"> status panel</span></span>`};
hbtn.addEventListener('click',()=>{const min=root.classList.toggle('hud-min');A.store.set('hud',min?'min':'full');paintHud();layout();ask()});
paintHud();

// reveal sections as they enter, only while motion is on
const items=[...document.querySelectorAll('.band>.wrap>*,.end>.wrap>*')];
items.forEach(el=>el.classList.add('rvl'));root.classList.add('rv');
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -5% 0px'});
items.forEach(el=>io.observe(el));

gauges(A.last);tick();layout();upd();
}

// Jumps to a section glide with the same curve as the section menu (--glide: ease in and out, cubic-bezier(.65,0,.35,1)).
// The browser's own smooth scroll uses a curve the page can't set, so in-page links scroll here instead. With motion off they jump at once.
{const root=document.documentElement,A=window.__a11y,P=[.65,0,.35,1],bez=x=>{let lo=0,hi=1,t=x;for(let k=0;k<20;k++){t=(lo+hi)/2;const bx=3*(1-t)*(1-t)*t*P[0]+3*(1-t)*t*t*P[2]+t*t*t;if(bx<x)lo=t;else hi=t}return 3*(1-t)*(1-t)*t*P[1]+3*(1-t)*t*t*P[3]+t*t*t};
 let anim=0;const stop=()=>{cancelAnimationFrame(anim);anim=0};
 for(const ev of ['wheel','touchstart','keydown'])addEventListener(ev,stop,{passive:true});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;
  const id=decodeURIComponent(a.getAttribute('href').slice(1)),el=id&&document.getElementById(id);if(!el||el.closest('dialog'))return;
  e.preventDefault();const pad=parseFloat(getComputedStyle(root).scrollPaddingTop)||0,to=Math.max(0,Math.min(el.getBoundingClientRect().top+scrollY-pad,root.scrollHeight-innerHeight)),from=scrollY;
  const done=()=>{history.pushState(null,'','#'+id);if(!el.hasAttribute('tabindex')&&!el.matches('a,button,input,select,textarea'))el.setAttribute('tabindex','-1');el.focus({preventScroll:true})};
  stop();if(!A.motion()||Math.abs(to-from)<2){root.style.scrollBehavior='auto';scrollTo(0,to);root.style.scrollBehavior='';done();return}
  const dur=Math.min(900,Math.max(450,Math.abs(to-from)*.35)),t0=performance.now();root.style.scrollBehavior='auto';
  const step=t=>{const k=Math.min(1,(t-t0)/dur);scrollTo(0,from+(to-from)*bez(k));if(k<1)anim=requestAnimationFrame(step);else{anim=0;root.style.scrollBehavior='';done()}};anim=requestAnimationFrame(step)});}
