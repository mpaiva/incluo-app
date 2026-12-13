// ===== Scan: one command in a browser, one button in the Incluo desktop app =====
// Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
{
const A=window.__a11y,$=A.$,store=A.store;
const rc=window.incluo||null; // set only inside the Incluo desktop app, by its preload script
const fire=d=>document.dispatchEvent(new CustomEvent('a11y:scan',{detail:d}));
const rstat=$('#runstat'),say=t=>{rstat.textContent=t};
const logEl=$('#runlog'),log=t=>{logEl.textContent+=t.endsWith('\n')?t:t+'\n';if(logEl.textContent.length>60000)logEl.textContent=logEl.textContent.slice(-40000);logEl.scrollTop=logEl.scrollHeight};
let busy=false,stopped=false;
$('#url').value=store.get('url','');$('#maxp').value=store.get('maxp',200);
function target(){const raw=$('#url').value.trim();if(!raw)return null;let u;try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{return null}return /^https?:$/.test(u.protocol)&&(u.hostname.includes('.')||u.hostname==='localhost')&&!u.username&&!u.password?u:null}
const maxPages=()=>Math.max(1,Math.min(1000,parseInt($('#maxp').value,10)||200));
const setProg=f=>{f=Math.max(0,Math.min(1,f));$('#progbar').style.width=Math.round(f*100)+'%';$('#progwrap').setAttribute('aria-valuenow',f.toFixed(2))};
// ---------- progress for long scans: pages, time, an estimate of what is left, issues so far ----------
const pad2=n=>String(n).padStart(2,'0'),hms=s=>[s/3600|0,(s/60|0)%60,s%60|0].map(pad2).join(':');
let prog=null,clock=0;
function progStart(m){prog={t0:Date.now(),n:0,max:m,est:m,issues:0,said:0,saidAt:Date.now()};$('#ps-pages').textContent='00';$('#ps-left').textContent='Estimating';$('#ps-issues').textContent='00';$('#ps-time').textContent='00:00:00';$('#progwrap').setAttribute('aria-valuetext','Starting');
  document.body.classList.add('scanning');clearInterval(clock);clock=setInterval(()=>{if(prog)$('#ps-time').textContent=hms((Date.now()-prog.t0)/1000)},1000);flyClear()}
function progStop(){clearInterval(clock);prog=null;document.body.classList.remove('scanning')}
function progPage(n,max,url,issues,more){
  if(!prog)return;const p=prog;p.n=n;p.issues=issues??p.issues;p.est=more==null?max:Math.min(max,n+more);
  const el=(Date.now()-p.t0)/1000,left=n>=3&&p.est>n?el/n*(p.est-n):null;
  setProg(n/p.est);
  $('#ps-pages').innerHTML=`${pad2(n)}<small>of ${p.est}${p.est<max?'':' max'}</small>`;
  $('#ps-issues').textContent=pad2(p.issues);
  $('#ps-left').setAttribute('aria-label',left==null?'':left<60?'Under a minute':`About ${Math.round(left/60)} minutes`);if(!$('#ps-left').getAttribute('aria-label'))$('#ps-left').removeAttribute('aria-label');$('#ps-left').textContent=left==null?(p.est<=n?'Finishing':'Estimating'):left<60?'< 1 min':`~${Math.round(left/60)} min`;
  $('#progtext').textContent=url;
  const text=`${n} of ${p.est<max?'about '+p.est:'up to '+max} pages scanned, ${p.issues} issue${p.issues===1?'':'s'} so far`;
  $('#progwrap').setAttribute('aria-valuetext',text);
  // Screen readers hear progress at most every 30 seconds, not on every page.
  if(Date.now()-p.saidAt>=30000){p.saidAt=Date.now();say(text+'.')}
  if(planet)$('#gpprog').textContent=`${n} of ${p.est<max?p.est:'up to '+max} pages · ${p.issues} issue${p.issues===1?'':'s'}`;
  fly(url);fire({state:'page',n,total:p.est});
}
// A tiny terminal over the planet logs each page as it is scanned. Decoration only: the progress panel is what assistive technology reads.
const flyEl=$('#urlfly'),flyLog=flyEl.querySelector('.tlog');let flyIssues=0;
function flyLine(text,cls,note){const l=document.createElement('span');l.className=cls||'';const t=document.createElement('b');t.textContent=text;l.append(t);if(note){const n=document.createElement('em');n.textContent=note;l.append(n)}flyLog.append(l);while(flyLog.children.length>24)flyLog.firstElementChild.remove()}
function flyClear(){flyLog.textContent='';flyIssues=0;flyEl.querySelector('.thost').textContent=$('#url').value.replace(/^https?:\/\/|\/$/g,'');flyLine('$ incluo scan','tc')}
function fly(url){
  let path;try{const u=new URL(url);path=(u.pathname+u.search)||'/'}catch{path=url}
  const add=prog?prog.issues-flyIssues:0;if(prog)flyIssues=prog.issues;
  flyLine(`✓ ${path}`,add>0?'tw':'',add>0?`+${add} issue${add===1?'':'s'}`:'');
}
const shq=s=>/^[\w.:\/?=&%~+-]+$/.test(s)?s:'"'+s.replace(/["\\$`]/g,'\\$&')+'"';
const command=(u,m)=>`npx incluo ${shq(u.href)}${m!==200?' --max '+m:''}`;

$('#runform').addEventListener('submit',e=>{
  e.preventDefault();
  const u=target(),inp=$('#url');
  if(!u){say('Enter a full web address, like https://www.example.com.');inp.setAttribute('aria-invalid','true');inp.setAttribute('aria-describedby','runstat');inp.focus();return}
  inp.removeAttribute('aria-invalid');inp.removeAttribute('aria-describedby');
  const m=maxPages();
  inp.value=u.href;$('#maxp').value=m;store.set('url',u.href);store.set('maxp',m);
  $('#cmdrun').firstElementChild.textContent=command(u,m);
  const a=$('#siteopen');a.href=u.href;a.textContent='open '+u.host;
  if(rc)desktopScan(u,m);
  else{$('#runbrowser').hidden=false;say(`Command ready for ${u.host}. Run it, then load the results.`)}
});

// ---------- desktop app ----------
const PF={access:$('#pf-access'),node:$('#pf-node'),engine:$('#pf-engine')};
const setPf=(k,s,t)=>{PF[k].dataset.s=s;PF[k].textContent=t};
async function preflight(){
  setPf('access','go','Ready');setPf('node','go','Ready');setPf('engine','run','Checking');
  let ok=false;try{ok=(await rc.check()).chromium}catch{}
  setPf('engine',ok?'go':'no',ok?'Ready':'Not downloaded yet');$('#pfinstall').hidden=ok;
  return ok;
}
async function installBrowser(){
  $('#pfinstall').disabled=true;setPf('engine','run','Downloading');say('Downloading Chromium for scanning. This happens once and takes a few minutes.');
  $('#rundesk').hidden=false;
  try{await rc.installBrowser();setPf('engine','go','Ready');$('#pfinstall').hidden=true;say('Chromium is ready. You can start a scan.');return true}
  catch(e){setPf('engine','no','Failed');say('Chromium could not be downloaded: '+(e.message||e)+'. Check your connection and try again.');return false}
  finally{$('#pfinstall').disabled=false}
}
async function desktopScan(u,m){
  if(busy)return;busy=true;stopped=false;const inPlace=!!planet; // Scan again from the report: stay where the person is
  const btn=$('#runbtn');btn.textContent='Scanning';$('#rundesk').hidden=false;logEl.textContent='';$('#progtext').textContent='';setProg(0);$('#cancelscan').hidden=false;progStart(m);
  let started=false;
  try{
    if(!(await preflight())&&!(await installBrowser()))return;
    say(`Scanning ${u.host}, up to ${m} pages.`);started=true;fire({state:'start',host:u.host,total:m,t0:Date.now()});
    const json=await rc.scan({url:u.href,max:m});
    if(inPlace&&stopped){say(`Scan stopped. The previous report for ${u.host} is still shown.`);setTimeout(()=>$('#find').focus({preventScroll:true}));return} // a stopped rescan keeps the full report it was replacing
    if(!json.pages.length)throw new Error('No pages could be scanned. Check the address and that the site is reachable.');
    setProg(1);fire({state:'done',host:u.host,n:json.pages.length,total:m});started=false;
    A.load(json,`Scanned ${json.pages.length} pages of ${u.host}.`,true);
    say(`Scan finished: ${json.pages.length} pages of ${u.host}. The report is below.`);
    const d=A.last;if(d){rc.setBadge(d.issues?String(d.issues):'');if(!document.hasFocus())rc.notify(`Scan finished for ${u.host}: ${d.issues} issues on ${d.pages} pages.`)}
    if(!inPlace)$('#summary').scrollIntoView();$('#find').focus({preventScroll:true});
  }catch(e){say(String(e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,''));}
  finally{progStop();busy=false;btn.textContent='Start scan';$('#cancelscan').hidden=true;if(started)fire({state:'fail'});hidePlanet();paintRescan()}
}

// ---------- scan again (desktop app): same site, same page limit, from the status bar or the report ----------
const again=()=>{const d=A.last;if(!rc||!d||d.sample)return null;try{const u=new URL(d.start);return /^https?:$/.test(u.protocol)?u:null}catch{return null}};
function paintRescan(){
  const u=again();$('#rescanbox').hidden=$('#rescanrow').hidden=!u;if(!u)return;
  for(const b of [$('#rescanhud'),$('#rescanrep'),$('#newscan')])b.setAttribute('aria-disabled',String(busy));
  $('#rescanhost').textContent=' '+u.host;
  $('#rescanrep').textContent=busy?`Scanning ${u.host}`:`Scan ${u.host} again`;
}
// While it scans, the planet moves from the top of the page into the grade box, so the report stays where it is.
const globe=$('#globe'),home=globe.parentElement,gbox=$('#grade');let planet=null;
function showPlanet(u){
  if(planet)return;planet={hidden:gbox.hidden};
  $('#gphost').textContent=u.host;$('#gpprog').textContent='Getting ready';
  gbox.hidden=false;gbox.classList.add('scanning');gbox.setAttribute('aria-labelledby','gphost');$('#gplanet').hidden=false;
  $('#gpcanvas').append(globe,flyEl);
  const r=gbox.getBoundingClientRect();if(r.bottom<80||r.top>innerHeight-140)gbox.scrollIntoView({block:'center'}); // move only if the box is out of sight
}
function hidePlanet(){
  if(!planet)return;home.prepend(globe);globe.after(flyEl);
  gbox.classList.remove('scanning');gbox.setAttribute('aria-labelledby','gname');$('#gplanet').hidden=true;
  if(!A.last?.grade)gbox.hidden=planet.hidden;planet=null;
}
document.addEventListener('a11y:scan',e=>{const d=e.detail;
  if(!planet)return;
  if(d.state==='start')$('#gpprog').textContent=`Up to ${d.total} pages`;
  else if(d.state==='done'||d.state==='fail')hidePlanet();
});
$('#gpstop').addEventListener('click',()=>{stopped=true;rc.cancel();$('#gpprog').textContent='Stopping after the current page'});
function rescan(){
  const u=again();if(!u||busy)return;
  showPlanet(u);
  $('#url').value=u.href;$('#runform').requestSubmit();
  if(!busy)hidePlanet(); // the form refused to start
  paintRescan();
}
for(const id of ['#rescanhud','#rescanrep'])$(id).addEventListener('click',rescan);
// New scan: back to an empty address box, ready to type another site.
$('#newscan').addEventListener('click',()=>{if(busy)return;const inp=$('#url');inp.value='';inp.scrollIntoView({block:'center'});inp.focus({preventScroll:true})});
document.addEventListener('a11y:render',paintRescan);
document.addEventListener('a11y:scan',paintRescan);
if(rc){
  document.body.classList.add('app');
  rc.onLog(t=>{log(t);const m=/^(\d+)\/(\d+) (\S+)(?: · (\d+) issues? · (\d+) more found)?$/.exec(t.trim());if(m)progPage(+m[1],+m[2],m[3],m[4]==null?null:+m[4],m[5]==null?null:+m[5])});
  $('#getapp').hidden=true;$('#cmdpath').hidden=false;$('#preflight').hidden=false;$('#deskbtn').hidden=true;$('#deskbtn2').hidden=true;
  $('#runbtn').textContent='Start scan';
  $('#runmode').textContent='Start scan crawls the site on this computer with the built-in scanner, then loads the report here.';
  $('#pfbtn').addEventListener('click',preflight);$('#pfinstall').addEventListener('click',installBrowser);
  $('#cancelscan').addEventListener('click',()=>{stopped=true;rc.cancel();say('Stopping after the current page.')});
  preflight().then(ok=>say(ok?'Everything is ready. Type an address and press Start scan.':'One more step: download Chromium for scanning, then start a scan.'));
}

// ---------- download dialog (browser only) ----------
const dlg=$('#dock');let opener=null;
const os=(()=>{const p=(navigator.userAgentData?.platform||navigator.platform||navigator.userAgent).toLowerCase();return /mac|iphone|ipad/.test(p)?'mac':/win/.test(p)?'win':/linux|x11/.test(p)?'linux':''})();
function openDock(e){
  opener=e?.currentTarget||null;
  // Put the download for this computer first and make it the main button.
  const list=dlg.querySelector('.dl'),mine=os&&list.querySelector(`[data-os="${os}"]`);
  if(mine){list.prepend(mine);list.querySelectorAll('a.btn').forEach(a=>{a.classList.toggle('solid',a.closest('li')===mine);a.classList.toggle('ghost',a.closest('li')!==mine)})}
  $('#dockstat').textContent=/android|iphone|ipad/i.test(navigator.userAgent)?'The app runs on Mac, Windows and Linux computers, not on phones. Open this page on a computer to download it.':'';
  dlg.classList.remove('lift');dlg.showModal();setTimeout(()=>dlg.classList.add('lift'),A.motion()?120:0);
}
for(const id of ['#deskbtn','#deskbtn2','#deskbtn3'])$(id).addEventListener('click',openDock);
const ct=$('#cmdtoggle');ct.addEventListener('click',()=>{const open=ct.getAttribute('aria-expanded')!=='true';ct.setAttribute('aria-expanded',String(open));$('#cmdpath').hidden=!open});
$('#herosample').addEventListener('click',()=>{$('#samplebtn').click();$('#summary').scrollIntoView();$('#find').focus({preventScroll:true})});
for(const id of ['#dockx','#dockclose'])$(id).addEventListener('click',()=>dlg.close());
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',()=>{opener?.focus?.()});
}
