// ===== History: every finished scan of a site, kept on this computer, to show progress as barriers get fixed =====
// Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
// The record format is defined in packages/scan/history.mjs (summarize, addEntry, diffEntries), shared with the command line and the rankings.
{
const A=window.__a11y,$=A.$,esc=A.esc;
const KEY=s=>'a11yp.hist.'+s;
const box=$('#hist');
let file=null,cur=-1;

function readHist(site){try{const h=JSON.parse(localStorage.getItem(KEY(site)));return h&&h.format===HISTORY_FORMAT&&Array.isArray(h.history)?h:null}catch{return null}}
// Save, and when the browser's storage is full, drop the oldest scans after the first one until it fits.
function writeHist(h){
  for(let keep=h.history.length;;keep=Math.max(2,Math.ceil(keep/2))){
    const t=keep<h.history.length?{...h,history:[h.history[0],...h.history.slice(-(keep-1))]}:h;
    try{localStorage.setItem(KEY(h.site),JSON.stringify(t));return t}catch{}
    if(keep<=2)return null;
  }
}

const day=s=>new Date(s).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const when=s=>new Date(s).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
const nIssues=e=>Object.keys(e.rules).length;
const pl=(k,w)=>`${k} ${w}${k===1?'':'s'}`;
const pad=n=>String(n).padStart(2,'0');
// Two scans on the same day are told apart by their time.
const label=(e,i,h)=>h.some((o,j)=>j!==i&&day(o.scannedAt)===day(e.scannedAt))?when(e.scannedAt):day(e.scannedAt);

document.addEventListener('a11y:load',()=>{
  const d=A.data(),site=d&&!d.sample?siteKey(d.start):null;
  box.hidden=true;file=null;cur=-1;
  if(!site||!/^https?:/i.test(d.start))return; // the sample, this page's own scan and pasted HTML have no site to follow
  const entry=summarize(d);if(!entry)return;
  let h=readHist(site),note='';
  if(d.scannedAt&&!isNaN(Date.parse(d.scannedAt))){
    const saved=writeHist(addEntry(h||emptyHistory(site),entry));
    if(saved)h=saved;else note=' This scan could not be saved: the storage for this page is full.';
  }else note=' These results carry no scan date, so they were not added.';
  if(!h||!h.history.length){if(note){box.hidden=false;paintEmpty(site,note)}return}
  file=h;cur=h.history.findIndex(e=>e.scannedAt===entry.scannedAt);
  if(cur<0){h={...h,history:[...h.history,entry].sort((a,b)=>Date.parse(a.scannedAt)-Date.parse(b.scannedAt))};file=h;cur=h.history.indexOf(entry)} // shown, not saved
  box.hidden=false;paint(note);
});

function paintEmpty(site,note){
  $('#histlead').textContent=`No saved scans of ${site}.`+note;
  $('#histpick').hidden=true;$('#histgrid').hidden=true;$('#histbody').innerHTML='';
}

function paint(note=''){
  const h=file.history,e=h[cur],first=h[0];
  $('#histgrid').hidden=false;
  if(h.length===1)$('#histlead').textContent=`This is the first saved scan of ${file.site}. Scan again after fixing some barriers to see what changed.`+note;
  else{
    const last=h.at(-1);
    $('#histlead').textContent=`${pl(h.length,'scan')} of ${file.site} saved on this computer, from ${day(first.scannedAt)} to ${day(last.scannedAt)}. Grade ${first.grade.letter} to ${last.grade.letter}, issues ${nIssues(first)} to ${nIssues(last)}.`+note;
  }
  // compare with any earlier scan; the one just before is the default
  const sel=$('#histcmp'),before=h.slice(0,cur);
  $('#histpick').hidden=!before.length;
  sel.innerHTML=before.map((o,i)=>`<option value="${i}">${esc(label(o,i,h))} · grade ${o.grade.letter} · ${pl(nIssues(o),'issue')}</option>`).reverse().join('');
  if(before.length)sel.value=String(cur-1);
  paintChart();paintDiff();paintTable();
  $('#histclear').textContent="Forget this site's history";$('#histclear').dataset.arm='';$('#histstat').textContent='';
}

// ---------- chart: issues per scan, one line, the grade letter under each scan ----------
const H=232,L=40,R=20,T=24,B=64,MAXP=24;let W=640;
function paintChart(){
  W=Math.round(Math.max(300,Math.min(720,$('#histplot').clientWidth||640))); // drawn at its real width, so the labels keep their size on a phone
  const h=file.history,off=Math.max(0,h.length-MAXP),show=h.slice(off),n=show.length,cmp=+$('#histcmp').value;
  const max=Math.max(4,...show.map(nIssues)),step=Math.ceil(max/4),top=step*4;
  const x=i=>n===1?(L+W-R)/2:L+i*(W-L-R)/(n-1),y=v=>T+(H-T-B)*(1-v/top);
  let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="histcap histdesc"><desc id="histdesc">${esc(show.map((e,i)=>`${label(e,i+off,h)}: ${pl(nIssues(e),'issue')}, grade ${e.grade.letter}`).join('. '))}.</desc>`;
  for(let k=0;k<=4;k++){const v=k*step,yy=y(v).toFixed(1);s+=`<line class="hg${k?'':' base'}" x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}"/><text class="ht" x="${L-8}" y="${(+yy+4).toFixed(1)}" text-anchor="end">${v}</text>`}
  if(n>1)s+=`<polyline class="hl" points="${show.map((e,i)=>x(i).toFixed(1)+','+y(nIssues(e)).toFixed(1)).join(' ')}"/>`;
  show.forEach((e,i)=>{
    const j=i+off,cx=x(i).toFixed(1),cy=y(nIssues(e)).toFixed(1),isCur=j===cur,isCmp=j===cmp&&!isNaN(cmp);
    s+=`<circle class="hp${isCur?' cur':''}${isCmp?' cmp':''}" cx="${cx}" cy="${cy}" r="${isCur?6:4.5}"/>`;
    if(isCur||isCmp||i===0||i===n-1)s+=`<text class="hv" x="${cx}" y="${(cy-12).toFixed(1)}" text-anchor="middle">${nIssues(e)}</text>`;
    s+=`<text class="hgl g${e.grade.letter}${isCur?' cur':''}" x="${cx}" y="${H-B+26}" text-anchor="middle">${e.grade.letter}</text>`;
    if(n<=Math.floor(W/80)||i===0||i===n-1||isCur)s+=`<text class="ht" x="${cx}" y="${H-B+48}" text-anchor="${n>1&&i===0?'start':n>1&&i===n-1?'end':'middle'}">${esc(day(e.scannedAt).replace(/,? \d{4}$/,''))}</text>`;
    const w=n===1?W-L-R:(W-L-R)/(n-1);
    s+=`<rect class="hit" data-i="${j}" x="${(x(i)-w/2).toFixed(1)}" y="${T-16}" width="${w.toFixed(1)}" height="${H-T-B+48}"/>`;
  });
  $('#histplot').innerHTML=s+'</svg>';
}
// hover: the scan under the pointer, in words
{const plot=$('#histplot'),tip=$('#histtip');
plot.addEventListener('pointermove',ev=>{
  const r=ev.target.closest?.('rect.hit');if(!r||!file){tip.hidden=true;return}
  const i=+r.dataset.i,e=file.history[i];
  tip.innerHTML=`<b>${esc(when(e.scannedAt))}</b><span>Grade ${e.grade.letter} · ${pl(nIssues(e),'issue')}</span><span>${e.instances} instances on ${pl(e.pages,'page')}</span>${i===cur?'<span>Shown in this report</span>':''}`;
  const pr=plot.getBoundingClientRect(),rr=r.getBoundingClientRect();
  tip.hidden=false;tip.style.left=Math.min(pr.width-tip.offsetWidth,Math.max(0,rr.left-pr.left+rr.width/2-tip.offsetWidth/2))+'px';
});
plot.addEventListener('pointerleave',()=>{tip.hidden=true});}

// ---------- what changed between the chosen earlier scan and this one ----------
function paintDiff(){
  const h=file.history,e=h[cur],ci=+$('#histcmp').value,p=h[ci];
  if(!p||isNaN(ci)){$('#histdiff').innerHTML=`<p class="small">${cur>0?'':'Nothing to compare yet. '}Each scan of this site you finish or load from here on is added, and this panel shows the issues fixed, the new ones, and the ones still open.</p>`;return}
  const d=diffEntries(p,e),dI=e.instances-p.instances;
  const chg=(a,b)=>a===b?`${b}, no change`:`${a} to ${b}`;
  const item=(r,extra)=>`<li><span class="tag hx-${r.impact}">${r.impact}</span> <span>${esc(r.help)} <code class="small">${esc(r.id)}</code>${extra?` <span class="small">${extra}</span>`:''}</span></li>`;
  const list=(title,cls,rows,fmt,empty)=>`<details class="hd ${cls}"${rows.length&&rows.length<=6?' open':''}><summary>${title} <b>${pad(rows.length)}</b></summary>${rows.length?`<ul>${rows.map(r=>item(r,fmt(r))).join('')}</ul>`:`<p class="small">${empty}</p>`}</details>`;
  const fewer=d.open.filter(r=>r.change<0).length,more=d.open.filter(r=>r.change>0).length;
  $('#histdiff').innerHTML=
    `<p class="hdsub">Since ${esc(label(p,ci,h))}</p>`+
    `<ul class="hfig"><li><b>${p.grade.letter}<i aria-hidden="true">→</i>${e.grade.letter}</b><span>Grade<span class="sr">: ${p.grade.letter} then ${e.grade.letter}</span></span></li><li><b>${d.fixed.length}</b><span>Fixed</span></li><li><b>${d.added.length}</b><span>New</span></li><li><b>${dI>0?'+':dI<0?'−':''}${Math.abs(dI)}</b><span>Instances<span class="sr">, ${chg(p.instances,e.instances)}</span></span></li></ul>`+
    (p.pages!==e.pages?`<p class="small">This scan covered ${pl(e.pages,'page')} and the earlier one ${pl(p.pages,'page')}, so counts may not compare one to one.</p>`:'')+
    list('Fixed','fixed',d.fixed,r=>`was on ${pl(r.pages,'page')}`,'No issue from that scan is gone yet.')+
    list('New','added',d.added,r=>`${pl(r.count,'instance')} on ${pl(r.pages,'page')}`,'No new issues.')+
    list(`Still open${fewer||more?` (${fewer} smaller, ${more} larger)`:''}`,'open',d.open,r=>r.change?`${r.change<0?'−':'+'}${Math.abs(r.change)} instances, now ${r.count}`:`${pl(r.count,'instance')}, no change`,'Nothing carried over.');
}

function paintTable(){
  const h=file.history;
  $('#histsum').textContent=`Every scan of this site (${h.length})`;
  $('#histbody').innerHTML=h.map((e,i)=>`<tr${i===cur?' class="cur"':''}><td>${esc(when(e.scannedAt))}${i===cur?' <span class="small">(this report)</span>':''}</td><td><span class="gl g${e.grade.letter}">${e.grade.letter}</span></td><td class="n">${e.pages}</td><td class="n">${nIssues(e)}</td><td class="n">${e.instances}</td><td class="n">${e.impact.critical}</td></tr>`).reverse().join('');
}

$('#histcmp').addEventListener('change',()=>{paintChart();paintDiff()});
new ResizeObserver(()=>{if(file&&!box.hidden&&Math.abs($('#histplot').clientWidth-W)>40)paintChart()}).observe($('#histplot'));
$('#histclear').addEventListener('click',ev=>{
  const b=ev.currentTarget;if(!file)return;
  if(!b.dataset.arm){b.dataset.arm='1';b.textContent=`Press again to forget ${pl(file.history.length,'scan')}`;$('#histstat').textContent='';return}
  try{localStorage.removeItem(KEY(file.site))}catch{}
  const site=file.site;box.hidden=false;file=null;paintEmpty(site,'');b.dataset.arm='';b.textContent="Forget this site's history";
  $('#histstat').textContent=`Forgot the saved scans of ${site}. The report above is unchanged.`;
});
$('#histclear').addEventListener('blur',ev=>{const b=ev.currentTarget;if(b.dataset.arm&&file){b.dataset.arm='';b.textContent="Forget this site's history"}});
}
