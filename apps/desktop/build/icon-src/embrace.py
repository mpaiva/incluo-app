# Draws the Incluo app icon, "Embrace": a glossy green ring that almost closes around a white ball,
# the way Incluo brings everyone inside. Navy tile with a glass sheen and rim, in the style of current macOS icons.
# Writes master.svg (128 px and up), mid.svg (48 to 64 px) and small.svg (16 to 32 px: thicker ring, less glow).
# Run: python3 embrace.py && node build.mjs
import math, os
HERE=os.path.dirname(os.path.abspath(__file__))
T0,TS,RAD=100,824,185   # macOS icon grid on a 1024 canvas

SIZES={
    'master':{'ring':74,'r':250,'ball':108,'glow':.45,'gap':[70,380]},
    'mid':   {'ring':92,'r':248,'ball':122,'glow':.35,'gap':[70,380]},
    'small': {'ring':118,'r':240,'ball':136,'glow':.2,'gap':[75,375],'rim':0},
}

def arc(cx,cy,r,a0,a1):
    p=lambda a:(cx+r*math.cos(math.radians(a)), cy-r*math.sin(math.radians(a)))
    (x0,y0),(x1,y1)=p(a0),p(a1)
    return f'M{x0:.1f},{y0:.1f} A{r},{r} 0 {1 if (a1-a0)%360>180 else 0} 0 {x1:.1f},{y1:.1f}'

def icon(s):
    cx,cy=512,530; w=s['ring']; d=arc(cx,cy,s['r'],*s['gap']); b=s['ball']; rim=s.get('rim',9)
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>
<clipPath id="tile"><rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" rx="{RAD}"/></clipPath>
<linearGradient id="bg" x1="0" y1="{T0}" x2="0" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1b2650"/><stop offset="1" stop-color="#060914"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="{T0}" x2="0" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="rim" x1="{T0}" y1="{T0}" x2="{T0+TS}" y2="{T0+TS}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset=".75" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".65"/></linearGradient>
<radialGradient id="ball" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#e8eefc"/><stop offset="1" stop-color="#9fb0d4"/></radialGradient>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="24"/></filter>
</defs>
<g clip-path="url(#tile)">
<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#bg)"/>
<path d="{d}" fill="none" stroke="#39ff5a" stroke-opacity="{s['glow']}" stroke-width="{w*2.2}" stroke-linecap="round" filter="url(#glow)"/>
<path d="{d}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="{w}" stroke-linecap="round" filter="url(#shadow)" transform="translate(0,{w*.3:.1f})"/>
<path d="{d}" fill="none" stroke="#11902a" stroke-width="{w}" stroke-linecap="round"/>
<path d="{d}" fill="none" stroke="#45e357" stroke-width="{w*.78:.1f}" stroke-linecap="round"/>
<path d="{d}" fill="none" stroke="#dcffd8" stroke-width="{w*.24:.1f}" stroke-linecap="round" transform="translate({-w*.1:.1f},{-w*.14:.1f})"/>
<circle cx="{cx}" cy="{cy+b*.35:.1f}" r="{b*1.05:.1f}" fill="#000" opacity=".45" filter="url(#shadow)"/>
<circle cx="{cx}" cy="{cy}" r="{b}" fill="url(#ball)"/>
<rect x="{T0}" y="{T0}" width="{TS}" height="{TS}" fill="url(#sheen)"/>
</g>
{f'<rect x="{T0+rim/2}" y="{T0+rim/2}" width="{TS-rim}" height="{TS-rim}" rx="{RAD-rim/2}" fill="none" stroke="url(#rim)" stroke-width="{rim}"/>' if rim else ''}
</svg>'''

if __name__=='__main__':
    for name,s in SIZES.items(): open(os.path.join(HERE,f'{name}.svg'),'w').write(icon(s))
