"""Turn the saved OpenStreetMap extract into assets/geo.json and assets/ground.png.

usage: python geo.py osm.json <site root>      (needs Pillow and numpy)
Units are metres. Origin is the middle of the house, +x east, +z south.
"""
import json, math, sys
from PIL import Image, ImageDraw, ImageFilter
OSM, ROOT = sys.argv[1], sys.argv[2]
LA, LO = 55.76013, 37.60375
KX, KY = 111320*math.cos(math.radians(LA)), 110950
d = json.load(open(OSM))
P = lambda p: ((p['lon']-LO)*KX, -(p['lat']-LA)*KY)
HOUSE = 32903286
CSS = {'wheat':'#e6d3ae','burlywood':'#d8bb8d','pink;white':'#e2b6ab','pink':'#e2b6ab','beige':'#e4dcc4','gold':'#d9b45a','khaki':'#d8cb94','powderblue':'#b5cdd2','silver':'#bfc2c4','tan':'#cbb08a','palegreen':'#b8cfae','lemonchiffon':'#ece2b6','coral':'#d08a68','papayawhip':'#ecdcc0','navajowhite':'#e8cfa4','linen':'#e9e0d3','gainsboro':'#d3d4d4','peachpuff':'#e8c6a6','darkturquoise':'#6fb0b4','chocolate':'#b0714a','white':'#e6e4de','yellow':'#e0c66a','grey':'#b0aea8','gray':'#b0aea8','red':'#a85a48','orange':'#c98a55','lightyellow':'#ebe5c2','moccasin':'#e6d0a4','peru':'#b98a5e','lightgrey':'#cfcfcc','lightgray':'#cfcfcc'}
PAL = ['#e0cda6','#d9c7a8','#cfc4b0','#dcc49a','#c9b79c','#d6b9a0','#cbc9c0']
YEAR = {'Тверской бульвар 22':1973, 'Большая Никитская улица 1':1977}
def rings(e):
    if 'geometry' in e: return [e['geometry']]
    # join outer members into closed rings
    parts=[[ (p['lat'],p['lon']) for p in m['geometry']] for m in e.get('members',[]) if m.get('role')=='outer' and 'geometry' in m]
    out=[]
    while parts:
        r=parts.pop(0)
        while r[0]!=r[-1]:
            for i,q in enumerate(parts):
                if q[0]==r[-1]: r+=q[1:]; parts.pop(i); break
                if q[-1]==r[-1]: r+=q[::-1][1:]; parts.pop(i); break
            else: break
        out.append([{'lat':a,'lon':b} for a,b in r])
    return out
def area(q): return sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1] for i in range(len(q)))/2
def simp(q,eps=.25):
    ch=True
    while ch and len(q)>4:
        ch=False
        for i in range(len(q)):
            a,b,c=q[i-1],q[i],q[(i+1)%len(q)]; L=math.hypot(c[0]-a[0],c[1]-a[1])
            if L<1e-6 or abs((c[0]-a[0])*(a[1]-b[1])-(a[0]-b[0])*(c[1]-a[1]))/L<eps: q=q[:i]+q[i+1:]; ch=True; break
    return q
B=[]; house=None
for e in d['elements']:
    t=e.get('tags',{})
    if 'building' not in t: continue
    for g in rings(e):
        q=[P(p) for p in g]
        if len(q)>1 and q[0]==q[-1]: q=q[:-1]
        if len(q)<3: continue
        if e['id']==HOUSE: house=q; continue
        cx=sum(a for a,_ in q)/len(q); cz=sum(b for _,b in q)/len(q); r=math.hypot(cx,cz)
        if r>265: continue
        q=simp(q)
        if area(q)<0: q=q[::-1]
        A=abs(area(q))
        if A<8: continue
        try: lv=float(t.get('building:levels','0').split(';')[0])
        except ValueError: lv=0
        lv=lv or (1 if A<60 else 2)
        col=CSS.get(t.get('building:colour',''), PAL[e['id']%len(PAL)]); 
        if t.get('building:colour','').startswith('#'): col=t['building:colour']
        hn=t.get('addr:housenumber',''); st=t.get('addr:street','')
        o={'p':[[round(a,1),round(b,1)] for a,b in q],'l':lv,'c':col}
        if t.get('roof:shape') in('hipped','gabled','half-hipped','mansard') : o['r']=1
        if (st.startswith('Леонтьев') and hn.startswith('15')) or (not st and A<70 and r<90): o['y']=1
        if f'{st} {hn}' in YEAR: o['y']=1
        if e['id'] in (32903285,52132580): o['f']=1   # Nos. 14 and 12, across the lane
        B.append(o)
json.dump({'house':[[round(a,2),round(b,2)] for a,b in house],'b':B,
  'src':'© OpenStreetMap contributors, ODbL 1.0'}, open(ROOT+'/assets/geo.json','w'), separators=(',',':'))
print(len(B),'buildings')
# ground map: R roadway, G planting, B ambient occlusion
RAD=200; W=2048; s=W/(2*RAD); T=lambda p:((p[0]+RAD)*s,(p[1]+RAD)*s)
road=Image.new('L',(W,W),0); dr=ImageDraw.Draw(road)
WID={'primary':16,'secondary':13,'tertiary':10,'residential':8.6,'unclassified':8.6,'pedestrian':7,'service':4.2}
for e in d['elements']:
    h=e.get('tags',{}).get('highway')
    if h in WID and 'geometry' in e:
        q=[T(P(p)) for p in e['geometry']]; w=int(WID[h]*s); dr.line(q,fill=255 if h!='service' else 150,width=w,joint='curve')
        for x,y in q: dr.ellipse([x-w/2,y-w/2,x+w/2,y+w/2],fill=255 if h!='service' else 150)
grass=Image.new('L',(W,W),0); dg=ImageDraw.Draw(grass)
for e in d['elements']:
    t=e.get('tags',{})
    if (t.get('landuse') in('grass','flowerbed') or t.get('leisure') in('park','garden','playground') or t.get('natural')=='wood') and 'geometry' in e and len(e['geometry'])>2:
        dg.polygon([T(P(p)) for p in e['geometry']],fill=255)
# the front garden of No. 15, between the lane and the house
dg.polygon([T(p) for p in [(4.8,30.5),(33.5,-1.5),(31,-5),(21,-4),(19,1),(10,3.5),(3,5),(1,13),(-1,24),(1,31)]],fill=235)
occ=Image.new('L',(W,W),0); do=ImageDraw.Draw(occ)
for b in B: do.polygon([T(p) for p in b['p']],fill=255)
do.polygon([T(p) for p in house],fill=0)
ao=occ.filter(ImageFilter.GaussianBlur(2.6*s))
Image.merge('RGB',(road.filter(ImageFilter.GaussianBlur(.8)),grass.filter(ImageFilter.GaussianBlur(1.6)),ao)).save(ROOT+'/assets/ground.png',optimize=True)
