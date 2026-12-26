import numpy as np,pickle,math,json
from PIL import Image,ImageDraw
from shapely import wkb
h=np.load('h.npy');z=2**14*256
X=lambda lo:(lo+180)/360*z-13775*256
Y=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*z-7705*256
W,E_,S_,N_=122.6845,122.7335,10.5615,10.6315
x0,x1,y0,y1=X(W),X(E_),Y(N_),Y(S_);print(x0,x1,y0,y1,h.shape)
K=4;w,hh=round((x1-x0)*K),round((y1-y0)*K)
from scipy.ndimage import map_coordinates,gaussian_filter
yy,xx=np.mgrid[0:hh,0:w]
H=map_coordinates(gaussian_filter(h,1),[y0+yy/K,x0+xx/K],order=1,mode='nearest')
gy,gx=np.gradient(H);sh=np.clip(1+(gx+gy)*.35,.75,1.18)
sea=H<=0.6
t=np.clip(H/70,0,1)[...,None]
land=np.array([231,234,212])*(1-t)+np.array([190,203,160])*t
im=np.where(sea[...,None],np.array([176,208,222]),land*sh[...,None]).clip(0,255).astype('uint8')
im=Image.fromarray(im);d=ImageDraw.Draw(im)
P=lambda lo,la:((X(lo)-x0)*K,(Y(la)-y0)*K)
for q in pickle.load(open('bld.pkl','rb')):
  b=q['bbox'];x,y=P(b['xmin'],b['ymax']);X2,Y2=P(b['xmax'],b['ymin'])
  if 0<x<w and 0<y<hh:d.rectangle([x,y,max(x+1,X2),max(y+1,Y2)],fill=(172,160,140))
rs=[q for q in pickle.load(open('road.pkl','rb')) if q['subtype']=='road']
big=('primary','secondary','tertiary')
for ps in(0,1):
  for q in rs:
    c=q['class'];g=wkb.loads(q['geometry']);p=[P(*a[:2]) for a in g.coords]
    if ps==0:d.line(p,fill=(150,140,120),width=8 if c in big else 4,joint='curve')
    else:d.line(p,fill=(255,250,236),width=5 if c in big else 2,joint='curve')
im=im.resize((w//2*1,hh//2*1),Image.LANCZOS);im.save('map.jpg',quality=82);print(im.size)
wt=json.load(open('site.json'))['wt']
json.dump([[round((X(a[3])-x0)/(x1-x0)*100,2),round((Y(a[2])-y0)/(y1-y0)*100,2)] for a in wt],open('mapwt.json','w'))
m=math.cos(math.radians(10.6))*40075016/z;print('km width',(x1-x0)*m/1000)
for f in('place.pkl','div.pkl'):
  for q in pickle.load(open(f,'rb'))[:400]:
    s=json.dumps(q,default=str)
    if any(k in s for k in('Suclaran','San Lorenzo','Bangkiling')):print(f,s[:260]);break
