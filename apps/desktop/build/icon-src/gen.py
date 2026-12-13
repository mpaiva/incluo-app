# Shared data and math for the icon drawing (tahoe.py): land dots and CPWA city dots from the website's globe,
# and an orthographic projection of the planet.
import math, re, os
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

