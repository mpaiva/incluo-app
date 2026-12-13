# Dock-style version of the icon: the same scene (top-right quarter of the planet, two scan passes over Europe)
# drawn with bold shapes and smooth gradients, in the manner of current macOS app icons.
import math, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen import land, hubs, unit, rot, norm, cross, dot, HERE

def icon(p):
    S=1024; T0,TS,RAD=100,824,185
    cx,cy,R=p['cx'],p['cy'],p['R']; lat0,lon0,roll=p['view']
    P=lambda v:(cx+R*v[0], cy-R*v[1])
    o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">','<defs>',
    f'<clipPath id="tile"><rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" rx="{RAD}"/></clipPath>',
    f'<clipPath id="disc"><circle cx="{cx}" cy="{cy}" r="{R}"/></clipPath>',
    f'<linearGradient id="bg" x1="0" y1="{T0}" x2="0" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="{p.get("bg0","#1b2650")}"/><stop offset="1" stop-color="{p.get("bg1","#060914")}"/></linearGradient>',
    f'<radialGradient id="sph" cx="{cx+R*.55}" cy="{cy-R*.62}" r="{R*1.25}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#21459a"/><stop offset=".45" stop-color="#0c2160"/><stop offset="1" stop-color="#030820"/></radialGradient>',
    f'<radialGradient id="atm" cx="{cx}" cy="{cy}" r="{R*1.12}" gradientUnits="userSpaceOnUse"><stop offset="{1/1.12-.01:.4f}" stop-color="#8fb8ff" stop-opacity=".0"/><stop offset="{1/1.12:.4f}" stop-color="#8fb8ff" stop-opacity=".38"/><stop offset="1" stop-color="#8fb8ff" stop-opacity="0"/></radialGradient>',
    f'<radialGradient id="rimlight" cx="{cx}" cy="{cy}" r="{R}" gradientUnits="userSpaceOnUse"><stop offset=".82" stop-color="#bcd5ff" stop-opacity="0"/><stop offset="1" stop-color="#bcd5ff" stop-opacity=".38"/></radialGradient>',
    f'<radialGradient id="spec" cx="{cx+R*.42}" cy="{cy-R*.72}" r="{R*.42}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>',
    '<linearGradient id="tube" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8dff7a"/><stop offset="1" stop-color="#1fbf3a"/></linearGradient>',
    '<radialGradient id="ball" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#e8eefc"/><stop offset="1" stop-color="#9fb0d4"/></radialGradient>',
    '<radialGradient id="gball" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#d4ffcc"/><stop offset=".5" stop-color="#4fe85f"/><stop offset="1" stop-color="#138f2a"/></radialGradient>',
    '<filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>',
    '<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>',
    f'<linearGradient id="gsheen" x1="0" y1="{T0}" x2="0" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>',
    f'<linearGradient id="grim" x1="{T0}" y1="{T0}" x2="{T0+TS}" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".75" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".65"/></linearGradient>',
    '</defs>','<g clip-path="url(#tile)">',
    f'<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#bg)"/>',
    f'<circle cx="{cx}" cy="{cy}" r="{R*1.12}" fill="url(#atm)"/>',
    f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="url(#sph)"/>']
    # land: coarse dot grid, every other row and column, big round dots
    step=p.get('every',2); dr=p.get('dot',9)
    o.append('<g clip-path="url(#disc)">')
    lit=[]
    arcs=[]
    for sc in p['scans']:
        A,f=math.radians(sc['midv'][0]),sc['midv'][1]; M=(f*math.cos(A),f*math.sin(A),math.sqrt(1-f*f)); t0=(-math.sin(A),math.cos(A),0)
        ang=math.radians(sc['heading']); b0=cross(M,t0); D=norm(tuple(math.cos(ang)*t0[i]+math.sin(ang)*b0[i] for i in range(3)))
        arcs.append((M,D,sc))
    if not p.get('noland'):
        for lat,lon in land:
            ilat=round((78-lat)/2.2); ilon=round((lon+180)/2.2)
            if ilat%step or ilon%step: continue
            v=rot(unit(lat,lon),lat0,lon0,roll)
            if v[2]<=p.get('zmin',.25): continue
            x,y=P(v)
            r=dr*(.35+.65*v[2]**.5)
            near=max(max(0,1-abs(dot(v,norm(cross(M,D))))/p.get('scanw',.07)) for M,D,_ in arcs)
            col='#b9ffb0' if near>0.2 else '#a9c6ff'
            o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{col}" opacity="{(.55+.45*near) if near>0.2 else .62*min(1,v[2]/.4):.2f}"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="url(#rimlight)"/>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="url(#spec)"/>')
    o.append('</g>')
    # scan arcs as glossy tubes from limb to limb; a satellite either sits on its line or out in the sky with its beam
    tw=p.get('tube',30)
    o.append('<g clip-path="url(#disc)">')
    balls=[]; fans=[]; fan_at=len(o)-1
    for M,D,sc in arcs:
        phi=math.atan2(D[2],M[2])
        xy=[P(tuple(math.cos(t)*M[k]+math.sin(t)*D[k] for k in range(3))) for t in [phi-math.pi/2+math.pi*i/400 for i in range(401)]]
        d='M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in xy)
        o.append(f'<path d="{d}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="{tw*1.1}" filter="url(#shadow)" transform="translate(0,{tw*.35})"/>')
        o.append(f'<path d="{d}" fill="none" stroke="#39ff5a" stroke-opacity=".5" stroke-width="{tw*2.4}" filter="url(#soft)"/>')
        o.append(f'<path d="{d}" fill="none" stroke="#11902a" stroke-width="{tw}"/>')
        o.append(f'<path d="{d}" fill="none" stroke="#45e357" stroke-width="{tw*.76}"/>')
        o.append(f'<path d="{d}" fill="none" stroke="#dcffd8" stroke-width="{tw*.24}" transform="translate({-tw*.12},{-tw*.16})"/>')
        # the satellite sits on the scan line, a little in from where the line meets the planet's edge
        top=0 if (xy[0][1]-xy[0][0])<(xy[-1][1]-xy[-1][0]) else len(xy)-1
        k=int(len(xy)*sc.get('pos',.12)); end=xy[k] if top==0 else xy[-1-k]
        if 'beam' in sc:
            # this line is the one a satellite out in the sky is scanning: a green triangle from the satellite to a stretch of it
            bm=sc['beam']; x0,x1=bm['x']; sx,sy=bm['sat']
            seg=sorted([q for q in xy if x0<=q[0]<=x1 and T0<=q[1]<=T0+TS and math.hypot(q[0]-cx,q[1]-cy)<=R],key=lambda q:q[0])
            poly=' '.join(f'{x:.1f},{y:.1f}' for x,y in [(sx,sy)]+seg)
            fans.append(f'<polygon points="{poly}" fill="#4dff5e" opacity="{bm.get("op",.22)}"/>')
            for ex,ey in (seg[0],seg[-1]):
                if bm.get('edge',5): fans.append(f'<line x1="{sx}" y1="{sy}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="#8dff8a" stroke-width="{bm.get("edge",5)}" stroke-linecap="round" opacity=".8"/>')
            balls.append(((sx,sy),bm.get('satr',96),'green'))
        if sc.get('ball',True): balls.append((end,sc.get('satr',36),sc.get('ballcol','white')))
    o.append('</g>')
    o[fan_at:fan_at]=fans
    for (x,y),sr,col in balls:
        o.append(f'<circle cx="{x:.1f}" cy="{y+sr*.35:.1f}" r="{sr*1.05}" fill="#000" opacity=".45" filter="url(#shadow)"/>')
        o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{sr}" fill="url(#{"ball" if col=="white" else "gball"})"/>')
    if p.get('glass',1):
        o.append(f'<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#gsheen)"/>')
    o.append('</g>')
    if p.get('glass',1):
        w=p.get('rimw',9)
        o.append(f'<rect x="{T0+w/2}" y="{T0+w/2}" width="{TS-w}" height="{TS-w}" rx="{RAD-w/2}" fill="none" stroke="url(#grim)" stroke-width="{w}"/>')
    o.append('</svg>')
    return '\n'.join(o)

if __name__=='__main__':
    cfg=json.load(open(os.path.join(HERE,'tahoe.json')))
    out=sys.argv[1] if len(sys.argv)>1 else HERE
    for name,p in cfg.items(): open(os.path.join(out,f'{name}.svg'),'w').write(icon(p))
