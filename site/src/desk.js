// ===== Scan: online from the website (up to 10 pages), or every page in the Incluo desktop app =====
// Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
{
const A=window.__a11y,$=A.$,store=A.store;
const rc=window.incluo||null; // set only inside the Incluo desktop app, by its preload script
// The online scanner (apps/scan-worker): Chromium on Cloudflare runs the same crawl as the app and streams one JSON line per page.
const SCAN_API=document.documentElement.dataset.scanApi||'https://scan.incluo.org/scan',WEB_MAX=10;
const web=rc?null:(()=>{let ctl=null;const logs=[];const w={cached:false,
  check:async()=>({chromium:true}),onLog:f=>logs.push(f),setBadge(){},notify(){},
  cancel(){ctl?.abort()},
  async scan({url,max,fresh}){
    ctl=new AbortController();w.cached=false;let res;
    // text/plain keeps this a simple request, with no CORS preflight.
    try{res=await fetch(SCAN_API,{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({url,max,fresh:!!fresh}),signal:ctl.signal})}
    catch(e){if(ctl.signal.aborted)return{pages:[]};throw new Error('The online scanner could not be reached. Check your connection, or scan with the desktop app or the incluo command.')}
    const rd=res.body.getReader(),dec=new TextDecoder();let buf='',out=null,err=null;
    const line=t=>{if(!t.trim())return;let m;try{m=JSON.parse(t)}catch{return}
      if(m.log)for(const f of logs)f(m.log);if(m.error)err=m.error;if(m.quota)showLeft(m.quota);if(m.result){out=m.result;w.cached=!!m.cached}};
    try{for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});const parts=buf.split('\n');buf=parts.pop();parts.forEach(line)}line(buf)}
    catch(e){if(!ctl.signal.aborted)throw new Error('The connection to the online scanner was lost. Try again.')}
    if(err)throw new Error(err);
    return out||{pages:[]};
  }};return w})();
const eng=rc||web;
// Scans left today, next to Start scan. Asked once when the page opens, then updated by each scan.
let left=null;
function showLeft(q){if(!q||!Number.isFinite(q.left))return;left=q;$('#scansleft').textContent=`${q.left} of ${q.limit} online scans left today. `}
if(web)fetch(SCAN_API.replace(/\/scan$/,'/quota')).then(r=>r.ok?r.json():null).then(showLeft).catch(()=>{});
const fire=d=>document.dispatchEvent(new CustomEvent('a11y:scan',{detail:d}));
const rstat=$('#runstat'),say=t=>{rstat.textContent=t};
const logEl=$('#runlog'),log=t=>{logEl.textContent+=t.endsWith('\n')?t:t+'\n';if(logEl.textContent.length>60000)logEl.textContent=logEl.textContent.slice(-40000);logEl.scrollTop=logEl.scrollHeight};
let busy=false,stopped=false;
$('#url').value=store.get('url','');$('#maxp').value=store.get('maxp',200);
function target(){const raw=$('#url').value.trim();if(!raw)return null;let u;try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{return null}return /^https?:$/.test(u.protocol)&&(u.hostname.includes('.')||u.hostname==='localhost')&&!u.username&&!u.password?u:null}
const maxPages=()=>Math.max(1,Math.min(rc?1000:WEB_MAX,parseInt($('#maxp').value,10)||200));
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
  showCommand();
  desktopScan(u,m);
});
// The command for developers, kept in step with the address box.
function showCommand(){const u=target(),m=Math.max(1,Math.min(1000,parseInt($('#maxp').value,10)||200));$('#runbrowser').hidden=!u;if(!u)return;
  $('#cmdrun').firstElementChild.textContent=command(u,m===WEB_MAX?200:m);const a=$('#siteopen');a.href=u.href;a.textContent='open '+u.host}
$('#url').addEventListener('input',showCommand);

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
  const fresh=inPlace||u.href===A.last?.start; // online: a scan of the site on screen skips the 6-hour cache
  const btn=$('#runbtn');btn.textContent='Scanning';$('#rundesk').hidden=false;logEl.textContent='';$('#progtext').textContent='';setProg(0);$('#cancelscan').hidden=false;progStart(m);
  let started=false;
  try{
    if(rc&&!(await preflight())&&!(await installBrowser()))return;
    say(`Scanning ${u.host}, up to ${m} pages.`);started=true;fire({state:'start',host:u.host,total:m,t0:Date.now()});
    const json=await eng.scan({url:u.href,max:m,fresh});
    if(inPlace&&stopped){say(`Scan stopped. The previous report for ${u.host} is still shown.`);setTimeout(()=>$('#find').focus({preventScroll:true}));return} // a stopped rescan keeps the full report it was replacing
    if(!rc&&stopped){say('Scan stopped.');return}
    if(!json.pages.length)throw new Error('No pages could be scanned. Check the address and that the site is reachable.');
    setProg(1);fire({state:'done',host:u.host,n:json.pages.length,total:m});started=false;
    A.load(json,`Scanned ${json.pages.length} pages of ${u.host}.`,true);
    const mins=Math.round((Date.now()-Date.parse(json.scannedAt))/60000),ago=mins<1?'less than a minute ago':mins<90?`${mins} minute${mins===1?'':'s'} ago`:`${Math.round(mins/60)} hours ago`;
    const rest=web&&left?` ${left.left} online scan${left.left===1?'':'s'} left today.`:'';
    say((web?.cached?`Showing the scan of ${u.host} from ${ago}: ${json.pages.length} pages. Press Scan again for a new one.`:`Scan finished: ${json.pages.length} pages of ${u.host}. The report is below.`)+rest);
    const d=A.last;if(d&&rc){rc.setBadge(d.issues?String(d.issues):'');if(!document.hasFocus())rc.notify(`Scan finished for ${u.host}: ${d.issues} issues on ${d.pages} pages.`)}
    if(!inPlace)$('#summary').scrollIntoView();$('#find').focus({preventScroll:true});
  }catch(e){say(String(e.message||e).replace(/^Error invoking remote method '[^']+': (Error: )?/,''));}
  finally{progStop();busy=false;btn.textContent='Start scan';$('#cancelscan').hidden=true;if(started)fire({state:'fail'});hidePlanet();paintRescan()}
}

// ---------- scan again (desktop app): same site, same page limit, from the status bar or the report ----------
const again=()=>{const d=A.last;if(!d||d.sample||!(rc||d.online))return null;try{const u=new URL(d.start);return /^https?:$/.test(u.protocol)?u:null}catch{return null}};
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
$('#gpstop').addEventListener('click',()=>{stopped=true;eng.cancel();$('#gpprog').textContent='Stopping after the current page'});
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
// After an online scan: how much of the site it covered, and where to scan the rest.
function paintOnline(){
  const d=A.last,box=$('#onlinenote');box.hidden=!(d&&d.online);if(box.hidden)return;
  const n=d.pages,s=n===1?'':'s';
  $('#onlinetext').textContent=d.more>0
    ?`Online scan: ${n} page${s} checked. Incluo found at least ${d.more} more page${d.more===1?'':'s'} on ${d.host} that this scan did not reach. The free desktop app scans up to 1,000 pages, on your own computer.`
    :`Online scan: ${n} page${s} checked, every page this scan could find on ${d.host}. For a deeper crawl of up to 1,000 pages, use the free desktop app.`;
}
document.addEventListener('a11y:render',paintOnline);
document.addEventListener('a11y:scan',paintRescan);
eng.onLog(t=>{log(t);const m=/^(\d+)\/(\d+) (\S+)(?: · (\d+) issues? · (\d+) more found)?$/.exec(t.trim());if(m)progPage(+m[1],+m[2],m[3],m[4]==null?null:+m[4],m[5]==null?null:+m[5])});
$('#cancelscan').addEventListener('click',()=>{stopped=true;eng.cancel();say(rc?'Stopping after the current page.':'Scan stopped.')});
if(web){const mp=$('#maxp');mp.max=WEB_MAX;if(+mp.value>WEB_MAX||!mp.value)mp.value=WEB_MAX}
if(rc){
  document.body.classList.add('app');
  const mp=$('#maxp');mp.max=1000;if(!mp.value||+mp.value===WEB_MAX&&!store.get('maxp',0))mp.value=200;
  $('#getapp').hidden=true;$('#preflight').hidden=false;$('#deskbtn5').hidden=true;$('#deskbtn4').hidden=true;$('#deskbtn').hidden=true;$('#deskbtn2').hidden=true;
  $('#runbtn').textContent='Start scan';
  $('#runmode').textContent='Start scan crawls the site on this computer with the built-in scanner, then loads the report here.';
  $('#pfbtn').addEventListener('click',preflight);$('#pfinstall').addEventListener('click',installBrowser);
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
for(const id of ['#deskbtn','#deskbtn2','#deskbtn3','#deskbtn4','#deskbtn5'])$(id).addEventListener('click',openDock);
const ct=$('#cmdtoggle');ct.addEventListener('click',()=>{const open=ct.getAttribute('aria-expanded')!=='true';ct.setAttribute('aria-expanded',String(open));$('#cmdpath').hidden=!open;if(open){showCommand();if($('#runbrowser').hidden){say('Type a website address first. The command for it appears below.');$('#url').focus()}}});
$('#herosample').addEventListener('click',()=>{$('#samplebtn').click();$('#summary').scrollIntoView();$('#find').focus({preventScroll:true})});
for(const id of ['#dockx','#dockclose'])$(id).addEventListener('click',()=>dlg.close());
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',()=>{opener?.focus?.()});
}
