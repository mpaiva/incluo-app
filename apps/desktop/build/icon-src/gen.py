# Draws the Incluo app icon: the top-right quarter of the planet, scanned over Europe by two satellites.
# Land dots and city dots come from the website's own globe data, so the icon matches the hero globe.
# Usage: python3 gen.py  (writes master.svg, mid.svg and small.svg next to this file), then node build.mjs
import math, re, sys, json, os
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'../../../../site/src/')
LAND=open(SRC+'land.txt').read().strip(); STEP=2.2
land=[(78-int(LAND[i+2:i+4],36)*STEP, -180+int(LAND[i:i+2],36)*STEP) for i in range(0,len(LAND),4)]
sc=open(SRC+'scene.js').read()
hubs=[(n,int(c),float(a),float(o)) for n,c,a,o in re.findall(r"\['([^']+)',(\d+),(-?[\d.]+),(-?[\d.]+)\]",sc)]
def unit(lat,lon):
    la,lo=math.radians(lat),math.radians(lon); return (math.cos(la)*math.sin(lo), math.sin(la), math.cos(la)*math.cos(lo))
def rot(v,lat0,lon0,roll):
    x,y,z=v; a=math.radians(-lon0)
    x,z = x*math.cos(a)+z*math.sin(a), -x*math.sin(a)+z*math.cos(a)
    b=math.radians(lat0)
    y,z = y*math.cos(b)-z*math.sin(b), y*math.sin(b)+z*math.cos(b)
    r=math.radians(roll); x,y = x*math.cos(r)-y*math.sin(r), x*math.sin(r)+y*math.cos(r)
    return (x,y,z)
def norm(v): l=math.sqrt(sum(c*c for c in v)); return tuple(c/l for c in v)
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b): return sum(x*y for x,y in zip(a,b))

def icon(p):
    S=1024; T0,TS,RAD=100,824,185   # macOS grid
    cx,cy,R=p['cx'],p['cy'],p['R']; lat0,lon0,roll=p['view']
    P=lambda v:(cx+R*v[0], cy-R*v[1])
    o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">',
    '<defs>',
    f'<clipPath id="tile"><rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" rx="{RAD}"/></clipPath>',
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1220"/><stop offset="1" stop-color="#030409"/></linearGradient>',
    f'<radialGradient id="atm" cx="{cx}" cy="{cy}" r="{R*1.16}" gradientUnits="userSpaceOnUse"><stop offset="{1/1.16-0.02:.4f}" stop-color="#6ea3ff" stop-opacity="0"/><stop offset="{1/1.16:.4f}" stop-color="#6ea3ff" stop-opacity=".55"/><stop offset="{(1/1.16+1)/2-0.03:.4f}" stop-color="#6ea3ff" stop-opacity=".10"/><stop offset="1" stop-color="#6ea3ff" stop-opacity="0"/></radialGradient>',
    f'<radialGradient id="sea" cx="{cx}" cy="{cy}" r="{R}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#05070f"/><stop offset=".85" stop-color="#070b16"/><stop offset="1" stop-color="#0f1a33"/></radialGradient>',
    '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="'+str(p.get('glowblur',14))+'"/></filter>',
    '<filter id="sglow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="10"/></filter>',
    f'<linearGradient id="gsheen" x1="0" y1="{T0}" x2="0" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".45" stop-color="#fff" stop-opacity=".03"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>',
    f'<linearGradient id="grefl" x1="{T0}" y1="{T0}" x2="{T0+TS*.5}" y2="{T0+TS*.45}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></linearGradient>',
    f'<linearGradient id="gbase" x1="0" y1="{T0+TS*.7}" x2="0" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>',
    f'<linearGradient id="grim" x1="{T0}" y1="{T0}" x2="{T0+TS}" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".22" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset=".78" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient>',
    '</defs>',
    '<g clip-path="url(#tile)">',
    f'<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#bg)"/>']
    # stars
    import random; rnd=random.Random(7)
    for i in range(p.get('stars',26)):
        x,y=T0+rnd.random()*TS,T0+rnd.random()*TS
        if math.hypot(x-cx,y-cy)<R*1.08: continue
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1+rnd.random()*1.6:.1f}" fill="#fff" opacity="{.25+rnd.random()*.45:.2f}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R*1.16}" fill="url(#atm)"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="url(#sea)"/>')
    if p.get('rim'): o.append(f'<circle cx="{cx}" cy="{cy}" r="{R-p["rim"]/2}" fill="none" stroke="#6ea3ff" stroke-width="{p["rim"]}" opacity="{p.get("rimop",.9)}"/>')
    # scan great circle through midpoint M (view coords), heading dir
    arcs=[]
    for sc_ in p['scans']:
        if 'midv' in sc_:
            A,f=math.radians(sc_['midv'][0]),sc_['midv'][1]; M=(f*math.cos(A),f*math.sin(A),math.sqrt(1-f*f)); t0=(-math.sin(A),math.cos(A),0)
        else:
            M=norm(rot(unit(*sc_['mid']),lat0,lon0,roll))
            up=(0,0,1) if abs(M[2])<.9 else (0,1,0)
            t0=norm(cross(M,up))
        ang=math.radians(sc_['heading'])
        b0=cross(M,t0); D=norm(tuple(math.cos(ang)*t0[i]+math.sin(ang)*b0[i] for i in range(3)))
        arcs.append((M,D,sc_))
    def nearscan(v):
        best=0
        for M,D,s in arcs:
            n=cross(M,D); d=abs(dot(v,n))
            # within swath extent
            if dot(v,M)<math.cos(math.acos(1/s.get('alt',1.5)))*0.98 and s.get('sat',True): continue
            best=max(best, max(0,1-d/p.get('scanw',.05)))
        return best
    lit=[]
    dr=p.get('dot',5.2)
    for lat,lon in (land if not p.get('noland') else []):
        v=rot(unit(lat,lon),lat0,lon0,roll)
        if v[2]<=p.get('zmin',0.08): continue
        x,y=P(v)
        if x<T0-20 or y>T0+TS+20 or x>T0+TS+20 or y<T0-20: continue
        f=min(1,v[2]/.35); s=nearscan(v)
        r=dr*(.45+.55*math.sqrt(v[2]))
        if s>0: lit.append((x,y,r,s))
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.2f}" fill="#c9ced8" opacity="{.55*f:.2f}"/>')
    for x,y,r,s in lit:
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r*1.15:.2f}" fill="#8cff8c" opacity="{.9*s:.2f}"/>')
    # hubs
    for n,c,lat,lon in (hubs if not p.get('nohubs') else []):
        v=rot(unit(lat,lon),lat0,lon0,roll)
        if v[2]<=.05: continue
        x,y=P(v); r=(p.get('hub',7)+math.sqrt(c)*p.get('hubk',1.1))*(.5+.5*v[2])
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r*2.2:.1f}" fill="#6ea3ff" opacity=".22"/>')
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#6ea3ff" opacity=".96"/>')
    # orbits (brand Two Orbits)
    for orb in p.get('orbits',[]):
        n=norm(rot(unit(*orb['pole']),lat0,lon0,roll)); a=norm(cross(n,(0,0,1)) if abs(n[2])<.99 else (1,0,0)); b=cross(n,a)
        front=[];back=[]
        pts=[]
        for i in range(361):
            t=math.radians(i); v=tuple(orb['r']*(math.cos(t)*a[k]+math.sin(t)*b[k]) for k in range(3)); pts.append(v)
        seg=[];segs=[]
        for v in pts:
            hidden = v[2]<0 and math.hypot(v[0],v[1])<1
            if hidden:
                if seg: segs.append(seg); seg=[]
            else: seg.append(P(v))
        if seg: segs.append(seg)
        for sg in segs:
            if len(sg)<2: continue
            d='M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in sg)
            o.append(f'<path d="{d}" fill="none" stroke="{orb.get("color","#9aa3b5")}" stroke-width="{orb.get("w",6)}" stroke-linecap="round" opacity="{orb.get("op",.7)}"/>')
    # scans
    for M,D,s in arcs:
        if s.get('orbit'):
            alt=s.get('alt',1.5); b=math.radians(s.get('ob',0)); nn=cross(M,D); n=norm(tuple(math.cos(b)*D[k]+math.sin(b)*nn[k] for k in range(3))); segs=[];seg=[]
            for i in range(721):
                t=math.radians(i/2); v=tuple(alt*(math.cos(t)*M[k]+math.sin(t)*n[k]) for k in range(3))
                if v[2]<0 and math.hypot(v[0],v[1])<1.0:
                    if seg: segs.append(seg); seg=[]
                else: seg.append(P(v))
            if seg: segs.append(seg)
            for sg in segs:
                if len(sg)<2: continue
                d='M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in sg)
                o.append(f'<path d="{d}" fill="none" stroke="#aab2c4" stroke-width="{s.get("ow",5)}" stroke-linecap="round" opacity="{s.get("oop",.55)}"/>')
    for M,D,s in arcs:
        alt=s.get('alt',1.5); PH=math.acos(1/alt)-.008
        ext=PH if s.get('sat',True) else math.pi
        pts=[]
        for i in range(401):
            t=-ext+2*ext*i/400; v=tuple(1.004*(math.cos(t)*M[k]+math.sin(t)*D[k]) for k in range(3))
            pts.append(v)
        vis=[P(v) for v in pts if v[2]>-0.0]
        if s.get('sat',True):
            Sv=tuple(alt*c for c in M); sx,sy=P(Sv)
            e0,e1=P(pts[0]),P(pts[-1])
            poly=' '.join(f'{x:.1f},{y:.1f}' for x,y in [(sx,sy)]+vis)
            o.append(f'<polygon points="{poly}" fill="#32cd32" opacity="{s.get("fan",.16)}"/>')
            for e in (e0,e1,P(M)):
                o.append(f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{e[0]:.1f}" y2="{e[1]:.1f}" stroke="#7dff7d" stroke-width="{s.get('ew',2.5)}" opacity=".55"/>')
        d='M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in vis)
        w=s.get('w',10)
        o.append(f'<path d="{d}" fill="none" stroke="#32cd32" stroke-width="{w*3.2}" stroke-linecap="round" opacity=".45" filter="url(#glow)"/>')
        o.append(f'<path d="{d}" fill="none" stroke="#3ddc3d" stroke-width="{w}" stroke-linecap="round"/>')
        o.append(f'<path d="{d}" fill="none" stroke="#d8ffd8" stroke-width="{w*.38}" stroke-linecap="round"/>')
        if s.get('sat',True):
            o.append(f'<circle cx="{sx:.1f}" cy="{sy:.1f}" r="{s.get("satr",20)*1.8}" fill="#fff" opacity=".5" filter="url(#sglow)"/>')
            o.append(f'<circle cx="{sx:.1f}" cy="{sy:.1f}" r="{s.get("satr",20)}" fill="#fff"/>')
    g=p.get('glass',1)
    if g:
        # Glass: a light sheen across the top, a curved reflection, a darker base, and a rim that catches light top-left and bottom-right.
        o.append(f'<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#gsheen)"/>')
        o.append(f'<path d="M{T0},{T0+TS*.40} C{T0+TS*.30},{T0+TS*.30} {T0+TS*.62},{T0+TS*.20} {T0+TS},{T0+TS*.06} L{T0+TS},{T0} L{T0},{T0} Z" fill="url(#grefl)"/>')
        o.append(f'<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#gbase)"/>')
    o.append('</g>')
    if g:
        w=p.get('rimw',7)
        o.append(f'<rect x="{T0+w/2}" y="{T0+w/2}" width="{TS-w}" height="{TS-w}" rx="{RAD-w/2}" fill="none" stroke="url(#grim)" stroke-width="{w}"/>')
        o.append(f'<rect x="{T0+w+1}" y="{T0+w+1}" width="{TS-2*w-2}" height="{TS-2*w-2}" rx="{RAD-w-1}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>')
    else:
        o.append(f'<rect x="{T0+1}" y="{T0+1}" width="{TS-2}" height="{TS-2}" rx="{RAD}" fill="none" stroke="#ffffff" stroke-opacity=".10" stroke-width="2"/>')
    o.append('</svg>')
    return '\n'.join(o)
if __name__=='__main__':
    cfg=json.load(open(os.path.join(HERE,'icon.json')))
    for name,p in cfg.items(): open(os.path.join(HERE,f'{name}.svg'),'w').write(icon(p))
