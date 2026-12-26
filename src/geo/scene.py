# builds site assets: heightfield, ground texture, trees, houses, turbines, roads (metres E,N from WTG)
import numpy as np,math,pickle,json,base64
from PIL import Image,ImageFilter
from pyproj import Transformer
from shapely import wkb
from scipy.ndimage import gaussian_filter,map_coordinates
T=Transformer.from_crs(4326,32651,always_xy=True);TI=Transformer.from_crs(32651,4326,always_xy=True)
E0,N0=T.transform(122.719406,10.619754);R=3000
def en(la,lo):
  e,n=T.transform(lo,la);return e-E0,n-N0
h=np.load('h.npy')
M=97
xs=np.linspace(-R,R,M);ys=np.linspace(R,-R,M)
X,Y=np.meshgrid(xs,ys);lo,la=TI.transform(X+E0,Y+N0)
z=2**14;px=(lo+180)/360*z*256-13775*256;py=(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*z*256-7705*256
H=map_coordinates(gaussian_filter(h,2),[py,px],order=1,mode='nearest')
c=np.load('S2C_51PVM_20261219_0_c.npz');a=c['a'].astype(float);nir=c['n'].astype(float)
print('nir',np.percentile(nir,[2,10,25,50,75,95]))
water=nir<1500 if np.median(nir)>1500 else nir<np.percentile(nir,30)
wm=map_coordinates(water.astype(float),[(R-Y)/10-.5,(X+R)/10-.5],order=1,mode='nearest')
g0=float(map_coordinates(H,[[(R-0)/(2*R)*(M-1)],[(0+R)/(2*R)*(M-1)]],order=1)[0]);print('ground at wtg',g0)
H=np.where((wm>.5)&(H<6),-1.2,np.maximum(H,.6))
json.dump({'ground':g0},open('g.json','w'))
# texture
rgb=np.clip((a/255)**.92*1.22,0,1)
im=Image.fromarray((rgb.transpose(1,2,0)*255).astype('uint8')).resize((1536,1536),Image.LANCZOS)
im.save('/tmp/geo/ground.png')
# trees
lum=a.mean(0);veg=(nir>2000)&(lum<np.percentile(lum[~water],38))&(a[1]>a[0]*1.02)&~water
print('veg share land',veg.sum()/(~water).sum())
rng=np.random.default_rng(5);iy,ix=np.nonzero(veg)
e=(ix+.5)*10-R;n=R-(iy+.5)*10;d=np.hypot(e,n)
w=1/(1+(d/500)**2);k=rng.choice(len(e),4200,replace=False,p=w/w.sum())
tr=np.c_[e[k]+rng.uniform(-5,5,4200),n[k]+rng.uniform(-5,5,4200)]
near=np.hypot(tr[:,0],tr[:,1])>18;tr=tr[near]
# houses
hs=[]
for q in pickle.load(open('bld.pkl','rb')):
  b=q['bbox'];x,y=en((b['ymin']+b['ymax'])/2,(b['xmin']+b['xmax'])/2)
  if math.hypot(x,y)<1500:
    w_=(b['xmax']-b['xmin'])*109400;l_=(b['ymax']-b['ymin'])*110600
    hs.append([round(x),round(y),round(min(w_,30)),round(min(l_,30))])
print('houses',len(hs))
wt=[]
for q in pickle.load(open('infra.pkl','rb')):
  if q['class']=='generator':
    la_,lo_=q['bbox']['ymin'],q['bbox']['xmin'];x,y=en(la_,lo_);wt.append([round(x),round(y),round(la_,5),round(lo_,5)])
wt.sort(key=lambda t:math.hypot(t[0],t[1]));print(wt[:8])
rd=[]
for q in pickle.load(open('road.pkl','rb')):
  if q['subtype']!='road':continue
  g=wkb.loads(q['geometry']);c_=[en(p[1],p[0]) for p in g.coords]
  if min(math.hypot(*p) for p in c_)<2600:rd.append([q['class'],[[round(p[0]),round(p[1])] for p in c_]])
print('roads',len(rd))
import collections;print(collections.Counter(r[0] for r in rd))
hq=np.clip(np.round((H+2)*10),0,65535).astype('<u2')
json.dump({'R':R,'M':M,'g':round(g0,1),'h':base64.b64encode(hq.tobytes()).decode(),'trees':base64.b64encode(np.round(tr).astype('<i2').tobytes()).decode(),'houses':hs,'wt':wt},open('site.json','w'))
json.dump({'roads':rd},open('roads.json','w'))
import os;print(os.path.getsize('site.json'),os.path.getsize('ground.jpg'))
