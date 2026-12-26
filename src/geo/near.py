import numpy as np,json,math,pickle
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,map_coordinates,zoom
from scipy.spatial import cKDTree
R=3000;Q=360;S=1536
g=np.asarray(Image.open('ground.png')).astype(np.float32)/255
u=(np.arange(S)+.5)/S*2*Q-Q;E,N=np.meshgrid(u,-u)
px=(E+R)/(2*R)*1536-.5;py=(R-N)/(2*R)*1536-.5
base=np.stack([map_coordinates(g[...,k],[py,px],order=1,mode='nearest') for k in range(3)],-1)
rng=np.random.default_rng(3)
# paddies: cells stretched along local rows, warped
ang=math.radians(18);wx=gaussian_filter(rng.standard_normal((S,S)),40);wx*=14/wx.std();wy=gaussian_filter(rng.standard_normal((S,S)),40);wy*=14/wy.std()
a=(E+wx)*math.cos(ang)+(N+wy)*math.sin(ang);b=-(E+wx)*math.sin(ang)+(N+wy)*math.cos(ang)
rw=17.;b2=b+gaussian_filter(rng.standard_normal((S,S)),90)*0
j=np.floor(b2/rw).astype(int);fj=b2-j*rw;J=j-j.min()
off=rng.uniform(0,80,J.max()+1);Ls=rng.uniform(34,75,J.max()+1)
aa=a+off[J]+2.5*np.sin(b2*.3+J);i=np.floor(aa/Ls[J]).astype(int);fi=aa-i*Ls[J]
edge=np.minimum(np.minimum(fj,rw-fj),np.minimum(fi,Ls[J]-fi))*1.6
id0=J*64+(i-i.min());pts=np.zeros(id0.max()+1)
# flatten colour in cells
cnt=np.bincount(id0.ravel(),minlength=len(pts))+1e-6
cell=np.stack([np.bincount(id0.ravel(),base[...,k].ravel(),len(pts))/cnt for k in range(3)],-1)
cell*=1+rng.uniform(-.07,.09,(len(pts),1));flat=cell[id0]
dark=1-np.clip((base.mean(-1)-.17)/.09,0,1) # tree cover
f=(1-dark)[...,None]*.6
im=base*(1-f)+flat*f
rows=np.sin(b*2*math.pi/1.6+wx*.4)*.02
n1=gaussian_filter(rng.standard_normal((S,S)),.8);n1/=n1.std();n2=gaussian_filter(rng.standard_normal((S,S)),6);n2/=n2.std()
im*= (1+n1*.05+n2*.05+rows*(1-dark))[...,None]
bund=np.clip(1-edge/2.6,0,1)*(1-dark)
im=im*(1-bund[...,None]*.6)+np.array([.20,.30,.11])*bund[...,None]*.6
# roads
K=2;m=Image.new('L',(S,S),0);dr=ImageDraw.Draw(m);sc=S/(2*Q)
for c,p in json.load(open('roads.json'))['roads']:
  if c in('footway','path'):continue
  w={'unclassified':5.5,'service':4.5}.get(c,4)
  dr.line([((x+Q)*sc,(Q-y)*sc) for x,y in p],fill=255,width=round(w*sc),joint='curve')
dr.polygon([((x+Q)*sc,(Q-y)*sc) for x,y in [(-11,-16),(14,-16),(17,6),(8,13),(-9,10)]],fill=255)
r=np.asarray(m.filter(ImageFilter.GaussianBlur(1.3)))/255.*(1+n2*.1).clip(.6,1.2)
r=r.clip(0,1)[...,None]
gravel=np.array([.80,.76,.67])*(1+n1*.06)[...,None]
# suppress blurry satellite road glow
br=np.clip((base.mean(-1)-.56)/.15,0,1)[...,None]*(1-r)
fieldc=np.array([.50,.42,.24]);im=im*(1-br*.8)+fieldc*(1+n1*.05)[...,None]*br*.8
im=im*(1-r)+gravel*r
ed=np.clip((Q-np.maximum(abs(E),abs(N)))/60,0,1)[...,None]
im=im*ed+base*(1-ed)
Image.fromarray((im.clip(0,1)*255).astype('uint8')).save('near.jpg',quality=80)
# far map: warm slightly, bluer sea
sea=np.zeros((1536,1536),bool)
c=np.load('S2C_51PVM_20261219_0_c.npz');w=np.asarray(Image.fromarray(((c['n']<1500)*255).astype('uint8')).resize((1536,1536),Image.BILINEAR))/255.
w=gaussian_filter(w,1)[...,None]
L=g.mean(-1,keepdims=True);blue=np.array([.13,.30,.42])*(.55+1.4*L)+g*.3
o=g*(1-w*.75)+blue*w*.75
Image.fromarray((o.clip(0,1)*255).astype('uint8')).save('ground.jpg',quality=74)
import os;print(os.path.getsize('near.jpg'),os.path.getsize('ground.jpg'))
