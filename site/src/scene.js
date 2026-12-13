// ===== certified-expert data, flat dot map and hero globe (three.js) =====
{
const A=window.__a11y,$=A.$,esc=A.esc;
const LAND='{{LAND}}',STEP=2.2;
// IAAP Certified Professional Directory, CPWA filter, counted 2026-12-12: [country, holders, lat, lon]
const CPWA=[['United States',367,39,-98],['India',79,22,79],['Canada',60,52,-100],['United Kingdom',59,53.5,-1.8],['Sweden',25,62,15.5],['Germany',25,51,10],['Finland',24,63,26],['Spain',15,40,-3.7],['Argentina',9,-34,-64],['Netherlands',8,52.2,5.3],['Ireland',8,53.3,-8],['Australia',7,-25,134],['Norway',6,61,9],['Belgium',5,50.6,4.5],['Israel',4,31.4,35],['Switzerland',4,46.8,8.2],['Denmark',4,56,9.5],['Czech Republic',4,49.8,15.5],['Serbia',3,44,21],['Sri Lanka',3,7.8,80.7],['Hungary',3,47.2,19.5],['Ukraine',3,49,32],['Italy',2,42.8,12.5],['Slovenia',2,46.1,14.8],['Austria',2,47.5,14.5],['Bulgaria',2,42.7,25.5],['Costa Rica',1,9.9,-84],['Peru',1,-9,-75],['France',1,46.5,2.5],['Luxembourg',1,49.8,6.1],['Greece',1,39,22],['Portugal',1,39.5,-8],['Poland',1,52,19.5],['Estonia',1,58.6,25],['New Zealand',1,-41,174],['Japan',1,36,138],['Russian Federation',1,56,40]];
const NOCOUNTRY=17,total=CPWA.reduce((s,c)=>s+c[1],0)+NOCOUNTRY;
document.querySelectorAll('[data-cpwa]').forEach(e=>e.textContent=total);document.querySelectorAll('[data-cpwac]').forEach(e=>e.textContent=CPWA.length);
const cl=$('#clist');
cl.innerHTML=CPWA.map((c,i)=>`<li><button type="button" aria-pressed="false" data-i="${i}"><span>${esc(c[0])}</span><b>${c[1]}</b></button></li>`).join('')+`<li class="nc"><span>Country not listed</span><b>${NOCOUNTRY}</b></li>`;
const box=$('#mapbox'),cv=$('#map'),tip=$('#maptip'),note=$('#mapnote'),xh=$('#xh'),xv=$('#xv');
const ll=c=>`${Math.abs(c[2]).toFixed(1)}°${c[2]>=0?'N':'S'} ${Math.abs(c[3]).toFixed(1)}°${c[3]>=0?'E':'W'}`;
let sel=-1,hover=-1,draw=()=>{},region='world',zoomTo=()=>{},centerOn=()=>{};
// Regions: Europe holds 20 of the 37 countries in a small area, so the map zooms to a region and the list follows.
const REG={world:'World',am:'Americas',eu:'Europe',as:'Asia and Pacific'},regOf=c=>c[3]<-30?'am':(c[2]>34&&c[3]<45?'eu':'as');
const inReg=(i,r=region)=>r==='world'||regOf(CPWA[i])===r;
function setRegion(r,keepSel){region=r;$('#regions').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.r===r)));
  let n=0,p=0;cl.querySelectorAll('li').forEach(li=>{const b=li.querySelector('button[data-i]');const ok=b?inReg(+b.dataset.i):r==='world';li.hidden=!ok;if(b&&ok){n++;p+=CPWA[+b.dataset.i][1]}});
  $('#clist-r').textContent=r==='world'?'':` · ${REG[r]}: ${n} countries, ${p} CPWA`;
  if(!keepSel&&sel>=0&&!inReg(sel))choose(sel);
  note.textContent=sel>=0?note.textContent:(r==='world'?'Choose a region, then a country':`${REG[r]} · ${n} countries · tap a dot`);
  zoomTo(r);draw();}
$('#regions').addEventListener('click',e=>{const b=e.target.closest('button[data-r]');if(b)setRegion(b.dataset.r)});
function choose(i){
  sel=sel===i?-1:i;if(sel>=0)centerOn(sel);
  cl.querySelectorAll('button[data-i]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===sel)));
  const xl=$('#xlink'),q=sel<0?'CPWA':'CPWA '+CPWA[sel][0];xl.href='https://www.linkedin.com/search/results/people/?keywords='+encodeURIComponent(q);xl.textContent=sel<0?'Find CPWAs on LinkedIn':`Find CPWAs in ${CPWA[sel][0]} on LinkedIn`;
  note.textContent=sel<0?(region==='world'?'Choose a region, then a country':`${REG[region]} · tap a dot`):`${CPWA[sel][0]} · ${CPWA[sel][1]} CPWA · ${ll(CPWA[sel])}`;
  const ms=$('#mapsel');ms.hidden=sel<0;if(sel>=0){$('#ms-name').textContent=CPWA[sel][0];$('#ms-count').textContent=`${CPWA[sel][1]} CPWA listed`;$('#ms-link').href='https://www.linkedin.com/search/results/people/?keywords='+encodeURIComponent('CPWA '+CPWA[sel][0]);$('#ms-link').textContent=`Find CPWAs in ${CPWA[sel][0]} on LinkedIn`}
  draw();
}
cl.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b)choose(+b.dataset.i)});
$('#ms-clear').addEventListener('click',()=>{if(sel>=0)choose(sel);$('#mapexp').focus()});
// Expand: the map moves into a full-screen dialog (focus stays inside, Escape closes) and back again.
{const dlg=$('#mapdlg'),wrap=$('#mapwrap'),home=wrap.parentNode,next=wrap.nextSibling,exp=$('#mapexp'),hint=$('#maphint');
 const port=matchMedia('(orientation: portrait) and (max-width:700px)'),showHint=()=>{hint.hidden=!(dlg.open&&port.matches)};port.addEventListener('change',showHint);
 const rg=$('#regions'),rbar=$('#regbar'),tools=wrap.querySelector('.maptools');
 exp.addEventListener('click',()=>{tools.prepend(rg);$('#mapslot').appendChild(wrap);exp.hidden=true;dlg.showModal();showHint();$('#mapclose').focus()});
 $('#mapclose').addEventListener('click',()=>dlg.close());
 dlg.addEventListener('close',()=>{home.insertBefore(wrap,next);rbar.appendChild(rg);exp.hidden=false;hint.hidden=true;exp.focus()});}

if(!window.THREE)note.textContent='The 3D map did not load. The list has the same data.';
else{
  const T=THREE,on=()=>A.motion(),DPR=Math.min(2,devicePixelRatio||1);
  const land=[];for(let i=0;i<LAND.length;i+=4)land.push([78-parseInt(LAND.slice(i+2,i+4),36)*STEP,-180+parseInt(LAND.slice(i,i+2),36)*STEP]);
  const VS=`attribute float size;attribute float pulse;uniform float px;uniform float t;varying float vF;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vF=normalize((modelViewMatrix*vec4(position,0.0)).xyz).z;gl_Position=projectionMatrix*mv;gl_PointSize=size*px*(1.0+pulse*0.2*sin(t*2.1+position.x*4.0+position.y*6.0));}`;
  const FS_DOT=`uniform vec3 color;uniform float alpha;varying float vF;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;gl_FragColor=vec4(color,alpha*smoothstep(0.5,0.4,d));}`;
  // globe points also react to the two scanners: scanN is the direction a satellite travels in (the normal of its scan plane), scanS points at the satellite, scanC is the planet centre (all in view space).
  // Dots light up on the scan line and fade out behind it.
  const VS_GLOBE=`attribute float size;attribute float pulse;uniform float px;uniform float t;uniform vec3 scanN;uniform vec3 scanS;uniform vec3 scanN2;uniform vec3 scanS2;uniform vec3 scanC;uniform float scanOn;uniform float scanW;uniform float scanGrow;uniform float scanTail;varying float vF;varying float vS;float sw(vec3 d,vec3 n,vec3 s){float a=dot(d,n);return max(smoothstep(scanW,0.0,abs(a)),a<0.0?scanTail*exp(a*6.5):0.0)*smoothstep(0.655,0.70,dot(d,s));}void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vF=normalize((modelViewMatrix*vec4(position,0.0)).xyz).z;vec3 dir=normalize(mv.xyz-scanC);vS=scanOn*max(sw(dir,scanN,scanS),sw(dir,scanN2,scanS2));gl_Position=projectionMatrix*mv;gl_PointSize=size*px*(1.0+pulse*0.2*sin(t*2.1+position.x*4.0+position.y*6.0))*(1.0+scanGrow*vS);}`;
  const FS_GLOBE=`uniform vec3 color;uniform float alpha;varying float vF;varying float vS;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;gl_FragColor=vec4(mix(color,vec3(0.55,1.0,0.55),vS),(alpha+vS*0.5)*smoothstep(0.5,0.38,d)*smoothstep(-0.05,0.35,vF));}`;
  const FS_RING=`uniform vec3 color;uniform float alpha;varying float vF;void main(){float d=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.46,d)*smoothstep(0.36,0.42,d);if(a<0.01)discard;gl_FragColor=vec4(color,alpha*a);}`;
  const mat=(fs,c,a,vs=VS,extra={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,uniforms:{color:{value:new T.Color(c)},alpha:{value:a},px:{value:DPR},t:{value:0},...extra}});
  const points=(parent,arr,size,pulse,m)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr.flat(),3));geo.setAttribute('size',new T.Float32BufferAttribute(size,1));geo.setAttribute('pulse',new T.Float32BufferAttribute(pulse,1));const o=new T.Points(geo,m);o.frustumCulled=false;parent.add(o);return o};
  const renderer=cvs=>{try{const r=new T.WebGLRenderer({canvas:cvs,antialias:true,alpha:true});r.setPixelRatio(DPR);return r}catch{return null}};

  // ---------- flat dot map in the Experts section ----------
  const r=renderer(cv);
  if(!r)note.textContent='3D is not available in this browser. The list has the same data.';
  else{
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,2,.1,50),g=new T.Group();g.rotation.x=-.38;scene.add(g);
    const xy=(lat,lon)=>[lon/180*2,lat/180*2-.12,0];
    const hubs=CPWA.map(c=>xy(c[2],c[3])),hs=CPWA.map(c=>6+Math.sqrt(c[1])*1.45);
    const mLand=mat(FS_DOT,'#8f95a0',.6),mHub=mat(FS_DOT,'#6ea3ff',.96),mHalo=mat(FS_DOT,'#6ea3ff',.2),mRing=mat(FS_RING,'#ffffff',1);
    points(g,land.map(p=>xy(p[0],p[1])),land.map(()=>2.6),land.map(()=>0),mLand);
    points(g,hubs,hs.map(s=>s*2.2),hs.map(()=>1),mHalo);points(g,hubs,hs,hs.map(()=>0),mHub);
    const ring=points(g,[[0,0,0]],[30],[0],mRing);ring.visible=false;
    let W=1,H=1;const view={x:0,y:.05,d:5},goal={x:0,y:.05,d:5},TILT=new T.Matrix4().makeRotationX(-.38);
    let wD=5;const target=(rr=region)=>{const hf=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect),vf=cam.fov*Math.PI/180;
      if(rr==='world')return {x:0,y:.05,d:Math.max(2.2/Math.tan(hf/2),.82/Math.tan(vf/2))};
      let x0=9,x1=-9,y0=9,y1=-9;const p=new T.Vector3();CPWA.forEach((c,i)=>{if(!inReg(i,rr))return;p.set(...hubs[i]).applyMatrix4(TILT);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)});
      const hw=Math.max(.16,(x1-x0)/2)*1.3+.06,hh=Math.max(.12,(y1-y0)/2)*1.35+.06;return {x:(x0+x1)/2,y:(y0+y1)/2,d:Math.max(hw/Math.tan(hf/2),hh/Math.tan(vf/2))}};
    // Dots shrink a little as you zoom in, so close neighbours separate.
    const place=()=>{cam.position.set(view.x,view.y-.15*view.d/5,view.d);cam.lookAt(view.x,view.y,0);cam.updateMatrixWorld();
      const z=Math.min(1,Math.max(.5,Math.pow(view.d/wD,.4)));mHub.uniforms.px.value=mRing.uniforms.px.value=DPR*Math.max(.75,z);mHalo.uniforms.px.value=DPR*z*z};
    const clamp=()=>{goal.d=Math.min(wD*1.05,Math.max(wD*.06,goal.d));goal.x=Math.min(2.1,Math.max(-2.1,goal.x));goal.y=Math.min(1,Math.max(-.9,goal.y))};
    const unit=()=>2*view.d*Math.tan(cam.fov*Math.PI/360)/H;
    // Zoom by factor f, keeping the point under (px,py) in place.
    const zoomAt=(f,px,py,now)=>{const u0=unit(),wx=view.x+(px-W/2)*u0,wy=view.y-(py-H/2)*u0;goal.d=view.d*f;clamp();const u1=2*goal.d*Math.tan(cam.fov*Math.PI/360)/H;goal.x=wx-(px-W/2)*u1;goal.y=wy+(py-H/2)*u1;clamp();if(now||!on()){Object.assign(view,goal);place()}if(sel>=0||hover>=0)draw();kick();draw()};
    const panBy=(dx,dy)=>{const u=unit();goal.x=view.x-dx*u;goal.y=view.y+dy*u;clamp();Object.assign(view,goal);place();draw()};
    centerOn=i=>{if(goal.d>wD*.9)return;const p=new T.Vector3(...hubs[i]).applyMatrix4(TILT);goal.x=p.x;goal.y=p.y;clamp();if(!on()){Object.assign(view,goal);place()}kick()};
    const fit=()=>{W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();wD=target('world').d;Object.assign(goal,target());if(!on())Object.assign(view,goal);place()};
    zoomTo=()=>{Object.assign(goal,target());if(region!=='world')g.rotation.set(-.38,0,0);if(!on()){Object.assign(view,goal);place()}kick()};
    const v=new T.Vector3(),screen=i=>{v.set(hubs[i][0],hubs[i][1],0).applyMatrix4(g.matrixWorld).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H]};
    draw=(t=0)=>{
      if(on()){let m=0;for(const k of ['x','y','d']){view[k]+=(goal[k]-view[k])*.14;m=Math.max(m,Math.abs(goal[k]-view[k]))}place()}
      // hover only moves the highlight ring; the label and crosshair belong to the chosen country, so nothing appears on hover alone
      const f=hover>=0?hover:sel;ring.visible=f>=0;
      if(f>=0){const p=ring.geometry.attributes.position,s=ring.geometry.attributes.size;p.setXYZ(0,hubs[f][0],hubs[f][1],0);p.needsUpdate=true;s.setX(0,hs[f]+16);s.needsUpdate=true}
      if(sel>=0){g.updateMatrixWorld();const [x,y]=screen(sel);tip.hidden=xh.hidden=xv.hidden=false;tip.style.left=xv.style.left=x+'px';tip.style.top=xh.style.top=y+'px';tip.textContent=`${CPWA[sel][0]} · ${CPWA[sel][1]} CPWA`}
      else tip.hidden=xh.hidden=xv.hidden=true;
      for(const m of [mHalo,mHub,mLand,mRing])m.uniforms.t.value=on()?t/1000:0;
      r.render(scene,cam);
    };
    let raf=0,vis=false;
    var kick;const loop=t=>{draw(t);raf=vis&&on()?requestAnimationFrame(loop):0};kick=()=>{if(!raf&&vis&&on())raf=requestAnimationFrame(loop);else if(!on())draw()};
    new ResizeObserver(()=>{fit();draw()}).observe(box);
    new IntersectionObserver(es=>{vis=es[0].isIntersecting;kick()}).observe(box);
    document.addEventListener('a11y:motion',()=>{if(!on()){g.rotation.set(-.38,0,0)}kick()});
    box.addEventListener('pointermove',e=>{
      const b=box.getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top;
      if(drag(e))return;
      if(on()&&region==='world'&&goal.d>wD*.95&&e.pointerType==='mouse'&&!ptr.size){g.rotation.x=-.38+(py/H-.5)*.08;g.rotation.y=(px/W-.5)*.12}
      const best=near(px,py)[0];
      hover=best;box.style.cursor=best>=0?'pointer':'grab';if(!on())draw();
    });
    box.addEventListener('pointerleave',()=>{hover=-1;if(!on())draw()});
    // Taps get a bigger target than a mouse. Tapping where several countries overlap zooms into that region instead of guessing.
    function near(px,py,rad){g.updateMatrixWorld();rad=rad||(matchMedia('(pointer:coarse)').matches?30:22);const out=[];hubs.forEach((_,i)=>{if(!inReg(i))return;const [x,y]=screen(i),d=Math.hypot(x-px,y-py);if(d<rad)out.push([d,i])});out.sort((a,b)=>a[0]-b[0]);return out.length?out.map(o=>o[1]):[-1]}
    // Drag to move, pinch or Ctrl and scroll to zoom. Inline on a touch screen one finger still scrolls the page,
    // so the map moves with two fingers there; in the full-screen view one finger moves it. The + and - buttons do the same without dragging.
    const ptr=new Map();let moved=0,pinch=0,last=null;
    const full=()=>!!box.closest('dialog[open]');
    box.addEventListener('pointerdown',e=>{if(e.button>0)return;ptr.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pinch=0;last=null;if(e.pointerType==='mouse'||full()||ptr.size>1)box.setPointerCapture(e.pointerId);if(ptr.size===1&&e.pointerType==='mouse')box.style.cursor='grabbing'});
    const end=e=>{ptr.delete(e.pointerId);pinch=0;last=null;if(!ptr.size)box.style.cursor=''};
    box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
    function drag(e){if(!ptr.has(e.pointerId))return false;const prev=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);const b=box.getBoundingClientRect();
      if(ptr.size>=2){const [a,c]=[...ptr.values()],dist=Math.hypot(a[0]-c[0],a[1]-c[1]),mx=(a[0]+c[0])/2-b.left,my=(a[1]+c[1])/2-b.top;
        if(last){panBy(mx-last[0],my-last[1]);if(pinch)zoomAt(pinch/dist,mx,my,true)}pinch=dist;last=[mx,my];moved=99;return true}
      if(e.pointerType!=='mouse'&&!full())return false;
      const dx=e.clientX-prev[0],dy=e.clientY-prev[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved>4){hover=-1;panBy(dx,dy);return true}return false}
    box.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey||full()))return;e.preventDefault();const b=box.getBoundingClientRect();zoomAt(Math.exp(Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?33:1)))*.0022),e.clientX-b.left,e.clientY-b.top,true)},{passive:false});
    $('#zin').addEventListener('click',()=>zoomAt(.6,W/2,H/2));$('#zout').addEventListener('click',()=>zoomAt(1/.6,W/2,H/2));
    $('#zreset').addEventListener('click',()=>zoomTo(region));
    box.addEventListener('click',e=>{if(moved>4){moved=0;return}const b=box.getBoundingClientRect(),hits=near(e.clientX-b.left,e.clientY-b.top);if(hits[0]<0)return;
      if(region==='world'&&hits.length>1){setRegion(regOf(CPWA[hits[0]]));return}
      const i=hits[0];if(sel!==i)choose(i);cl.querySelector(`[data-i="${i}"]`)?.scrollIntoView({block:'nearest'})});
    fit();draw();
  }

  // ---------- hero globe ----------
  const gc=$('#globe'),gr=renderer(gc);
  if(gr){
    const gs=new T.Scene(),gcam=new T.PerspectiveCamera(30,1,.1,120);gcam.position.set(0,0,4.6);
    const rig=new T.Group();gs.add(rig);
    const tilt=new T.Group();tilt.rotation.set(.2,0,.41);rig.add(tilt);
    const earth=new T.Group();earth.rotation.y=-1.25;tilt.add(earth);
    const sph=(lat,lon,R)=>{const p=(90-lat)*Math.PI/180,t=(lon+180)*Math.PI/180;return [-R*Math.sin(p)*Math.cos(t),R*Math.cos(p),R*Math.sin(p)*Math.sin(t)]};
    const SU={scanN:{value:new T.Vector3(0,1,0)},scanS:{value:new T.Vector3(1,0,0)},scanN2:{value:new T.Vector3(0,1,0)},scanS2:{value:new T.Vector3(1,0,0)},scanC:{value:new T.Vector3()},scanOn:{value:1},scanW:{value:.075},scanGrow:{value:1.3},scanTail:{value:.4}};
    const gL=mat(FS_GLOBE,'#c9ced8',.6,VS_GLOBE,SU),gH=mat(FS_GLOBE,'#6ea3ff',1,VS_GLOBE,SU),gHalo=mat(FS_GLOBE,'#6ea3ff',.24,VS_GLOBE,SU),gS=mat(FS_DOT,'#ffffff',.75);
    points(earth,land.map(p=>sph(p[0],p[1],1)),land.map(()=>2.5),land.map(()=>0),gL);
    const H3=CPWA.map(c=>sph(c[2],c[3],1.012)),hz=CPWA.map(c=>4+Math.sqrt(c[1])*1.15);
    // Smaller, dimmer blue dots on a coarse grid over every continent: decoration, so the bright points above still mean "a country with certified experts".
    const gD=mat(FS_GLOBE,'#6ea3ff',.9,VS_GLOBE,SU),dots=[];for(let i=0;i<LAND.length;i+=4){const x=parseInt(LAND.slice(i,i+2),36),y=parseInt(LAND.slice(i+2,i+4),36),lat=78-y*STEP;if(x%4===0&&y%4===2&&lat>-58)dots.push(sph(lat,-180+x*STEP,1.008))}
    points(earth,dots,dots.map(()=>4.4),dots.map(()=>0),gD);
    // The three largest cities of each country, as plain blue dots (no halo, unlike the expert countries): from Natural Earth's populated places (public domain), cities of 50,000 people or more.
    const gC=mat(FS_GLOBE,'#6ea3ff',1,VS_GLOBE,SU),cities='{{CITIES}}'.split(';').map(c=>{const [la,lo]=c.split(',');return sph(+la,+lo,1.01)});
    points(earth,cities,cities.map(()=>6.5),cities.map(()=>0),gC);
    points(earth,H3,hz.map(s=>s*2.4),hz.map(()=>1),gHalo);points(earth,H3,hz,hz.map(()=>0),gH);
    earth.add(new T.Mesh(new T.SphereGeometry(.99,64,48),new T.MeshBasicMaterial({color:0x020309})));
    const ac=document.createElement('canvas');ac.width=ac.height=256;const ax=ac.getContext('2d'),grd=ax.createRadialGradient(128,128,96,128,128,128);
    grd.addColorStop(0,'rgba(110,163,255,0)');grd.addColorStop(.08,'rgba(110,163,255,.36)');grd.addColorStop(.36,'rgba(110,163,255,.08)');grd.addColorStop(1,'rgba(110,163,255,0)');ax.fillStyle=grd;ax.fillRect(0,0,256,256);
    const atm=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(ac),transparent:true,depthWrite:false}));atm.scale.set(2.66,2.66,1);rig.add(atm);
    // Two satellites on crossing orbits, at right angles to each other. Each one carries a scanner that reaches from horizon to horizon,
    // so between the two passes every part of the planet is scanned. In a scan group the satellite sits on +X and the fan of light lies in the XZ plane, across its path.
    const op=[];for(let i=0;i<=160;i++){const a=i/160*Math.PI*2;op.push(Math.cos(a)*1.5,Math.sin(a)*1.5,0)}
    const og=new T.BufferGeometry();og.setAttribute('position',new T.Float32BufferAttribute(op,3));
    const mRing=new T.LineBasicMaterial({color:0x6b707a,transparent:true,opacity:.7});
    const PH=Math.acos(1/1.5)-.008,swath=n=>{const a=[];for(let i=0;i<=n;i++){const p=-PH+2*PH*i/n;a.push([1.004*Math.cos(p),0,1.004*Math.sin(p)])}return a};
    const arcPts=swath(64),fanPos=[];for(let i=0;i<64;i++)fanPos.push(1.5,0,0,...arcPts[i],...arcPts[i+1]);
    const fanGeo=new T.BufferGeometry();fanGeo.setAttribute('position',new T.Float32BufferAttribute(fanPos,3));
    const mFan=new T.MeshBasicMaterial({color:0x32cd32,transparent:true,opacity:.14,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false});
    const edgeGeo=new T.BufferGeometry();edgeGeo.setAttribute('position',new T.Float32BufferAttribute([1.5,0,0,...arcPts[0],1.5,0,0,...arcPts[64],1.5,0,0,1.004,0,0],3));
    const mEdge=new T.LineBasicMaterial({color:0x7dff7d,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false});
    const mLine=mat(FS_DOT,'#c8ffc8',.95),mGlow=mat(FS_DOT,'#32cd32',.28);mLine.blending=mGlow.blending=T.AdditiveBlending;
    const linePts=swath(240),satGeo=new T.SphereGeometry(.014,12,12),satMat=new T.MeshBasicMaterial({color:0xffffff}),ZV=new T.Vector3(0,0,1);
    const scanner=(nx,ny,nz)=>{const o=new T.Group();o.quaternion.setFromUnitVectors(ZV,new T.Vector3(nx,ny,nz).normalize());rig.add(o);o.add(new T.Line(og,mRing));
      const g=new T.Group();o.add(g);const sat=new T.Mesh(satGeo,satMat);sat.position.set(1.5,0,0);g.add(sat);g.add(new T.Mesh(fanGeo,mFan));g.add(new T.LineSegments(edgeGeo,mEdge));
      points(g,linePts,linePts.map(()=>9),linePts.map(()=>0),mGlow);points(g,linePts,linePts.map(()=>2.6),linePts.map(()=>0),mLine);return g};
    const OT=.44,q=Math.SQRT1_2,scanA=scanner(q,q*Math.cos(OT),q*Math.sin(OT)),scanB=scanner(-q,q*Math.cos(OT),q*Math.sin(OT));
    // stars, from a fixed seed so the sky is the same on every load
    let seed=20261212;const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
    const st=[],ss=[];for(let i=0;i<900;i++){st.push([(rnd()*2-1)*46,(rnd()*2-1)*24,-30-rnd()*30]);ss.push(1+rnd()*1.7)}
    points(gs,st,ss,ss.map(()=>0),gS);
    let GW=1,GH=1,speed=1,tx=0,ty=0;const topEl=document.querySelector('.top'),txtEl=document.querySelector('.herotxt');
    const gfit=()=>{GW=gc.clientWidth;GH=gc.clientHeight;if(!GW||!GH)return;gr.setSize(GW,GH,false);gcam.aspect=GW/GH;gcam.updateProjectionMatrix();
      const h=Math.tan(15*Math.PI/180)*gcam.position.z,w=h*gcam.aspect;
      const boxed=gc.parentElement.id==='gpcanvas',narrow=!boxed&&matchMedia('(max-width:980px)').matches;
      // On narrow screens the planet is small, so the scan line is drawn thinner to keep it in proportion.
      // Narrow: a hairline. Scanned dots light up without growing, no fading trail, no wide glow.
      mLine.uniforms.px.value=DPR*(narrow?.42:1);mLine.uniforms.color.value.set(narrow?'#7dff7d':'#c8ffc8');mGlow.uniforms.alpha.value=narrow?0:.28;SU.scanW.value=narrow?.016:.075;SU.scanGrow.value=narrow?0:1.3;SU.scanTail.value=narrow?0:.4;mFan.opacity=narrow?.06:.14;
      if(boxed){const s=h*1.08;rig.position.set(w-s*.5,-h*.12,0);rig.scale.setScalar(s)} // Scan again: a close-up planet like the hero's, bleeding off the right of the report's grade box
      else if(!narrow){rig.position.set(Math.max(.4,w-.98),.06,0);rig.scale.setScalar(1)}
      else{ // narrow: a whole small planet, centred in the band of sky between the header and the headline
        const cr=gc.getBoundingClientRect(),top=topEl.offsetParent?topEl.getBoundingClientRect().bottom-cr.top:16,bot=txtEl.getBoundingClientRect().top-cr.top-8,u=2*h/GH,R=Math.max(32,((bot-top)/2-6)/1.16);
        rig.scale.setScalar(R*u);rig.position.set((GW*.62-GW/2)*u,(GH/2-(top+bot)/2)*u,0)}
      gcam.updateMatrixWorld();gcam.matrixWorldInverse.copy(gcam.matrixWorld).invert()};
    let graf=0,gvis=true,last=0,angA=on()?3.2:3.5,angB=on()?.6:-1.1;
    const gdraw=t=>{const dt=last?Math.min(50,t-last):16;last=t;
      if(on()){earth.rotation.y+=dt*.00006*speed;angA+=dt/3000*speed;angB-=dt/3900*speed;rig.rotation.y+=(tx-rig.rotation.y)*.04;rig.rotation.x+=(ty-rig.rotation.x)*.04}
      scanA.rotation.z=angA;scanB.rotation.z=angB;gs.updateMatrixWorld();
      SU.scanN.value.set(0,1,0).transformDirection(scanA.matrixWorld).transformDirection(gcam.matrixWorldInverse);
      SU.scanS.value.set(1,0,0).transformDirection(scanA.matrixWorld).transformDirection(gcam.matrixWorldInverse);
      SU.scanN2.value.set(0,-1,0).transformDirection(scanB.matrixWorld).transformDirection(gcam.matrixWorldInverse);
      SU.scanS2.value.set(1,0,0).transformDirection(scanB.matrixWorld).transformDirection(gcam.matrixWorldInverse);
      SU.scanC.value.copy(rig.position).applyMatrix4(gcam.matrixWorldInverse);
      for(const m of [gL,gH,gHalo])m.uniforms.t.value=on()?t/1000:0;gr.render(gs,gcam)};
    const gloop=t=>{gdraw(t);graf=gvis&&on()?requestAnimationFrame(gloop):0},gkick=()=>{last=0;if(!graf&&gvis&&on())graf=requestAnimationFrame(gloop);else if(!on())gdraw(0)};
    new ResizeObserver(()=>{gfit();gdraw(performance.now())}).observe(gc);
    new IntersectionObserver(es=>{gvis=es[0].isIntersecting;gkick()}).observe(gc);
    document.addEventListener('a11y:motion',gkick);
    document.addEventListener('a11y:pose',e=>{angA=e.detail[0];angB=e.detail[1];gdraw(0)});
    document.addEventListener('a11y:scan',e=>{speed=/^(start|progress|page)$/.test(e.detail.state)?5:1});
    $('#run').addEventListener('pointermove',e=>{tx=(e.clientX/innerWidth-.5)*.1;ty=(e.clientY/innerHeight-.5)*.06});
    gfit();gdraw(0);gkick();
  }
}
}
