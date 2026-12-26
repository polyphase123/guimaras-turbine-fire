// The land around Turbine No. 5: real elevation, satellite colour, trees, houses and the other 26 turbines.
// World axes: rotor faces +z. HEAD is the assumed rotor heading in degrees east of north.
import * as T from 'three';
import S from './site.json';

const HEAD=12*Math.PI/180,cA=Math.cos(HEAD),sA=Math.sin(HEAD);
export const toWorld=(E,N)=>[-E*cA+N*sA,E*sA+N*cA];
const bytes=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const H=bytes(S.h,Uint16Array),{M,R}=S,hAt=(i,j)=>H[j*M+i]/10-2-S.g;
export function ground(E,N){
 const x=Math.min(M-1.001,Math.max(0,(E+R)/(2*R)*(M-1))),y=Math.min(M-1.001,Math.max(0,(R-N)/(2*R)*(M-1)));
 const i=x|0,j=y|0,a=x-i,b=y-j;
 return (hAt(i,j)*(1-a)+hAt(i+1,j)*a)*(1-b)+(hAt(i,j+1)*(1-a)+hAt(i+1,j+1)*a)*b;
}
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;

export function merge(parts){ // [geometry, colour] -> one geometry with vertex colours
 const p=[],n=[],c=[];
 for(const [g0,col] of parts){const g=g0.index?g0.toNonIndexed():g0;g.computeVertexNormals();
  const k=new T.Color(col),a=g.attributes;for(let i=0;i<a.position.count;i++){p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));c.push(k.r,k.g,k.b)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;
}

function palm(){
 const parts=[[new T.CylinderGeometry(.013,.024,.8,5,1,true).translate(0,.4,0),'#8d7b60']];
 for(let k=0;k<9;k++){const a=k/9*6.283+(k%2)*.2,u=k%3?.0:.09,v=[];
  const P=(r,y,w)=>[Math.cos(a)*r-Math.sin(a)*w,y,Math.sin(a)*r+Math.cos(a)*w];
  const A=P(0,.8,0),B1=P(.17,.86+u,.045),B2=P(.17,.86+u,-.045),C1=P(.33,.73+u,.045),C2=P(.33,.73+u,-.045),D=P(.42,.55+u,0);
  v.push(...A,...B1,...B2,...B1,...C1,...B2,...B2,...C1,...C2,...C1,...D,...C2);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));parts.push([g,k%2?'#5c7a35':'#6f8c3f']);}
 return merge(parts);
}
function broad(detail){
 const g=new T.IcosahedronGeometry(.5,detail),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=1+.2*Math.sin(x*17+y*9+z*12)+.1*Math.sin(z*31+y*19);p.setXYZ(i,x*d,y*d*.8+.56,z*d)}
 return merge([[new T.CylinderGeometry(.035,.05,.4,5,1,true).translate(0,.2,0),'#6b5a45'],[g,'#ffffff']]);
}
function place(mesh,i,E,N,s,ry,col,dy=0){
 const [x,z]=toWorld(E,N),m=new T.Matrix4(),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry);
 m.compose(new T.Vector3(x,ground(E,N)+dy,z),q,new T.Vector3(...s));mesh.setMatrixAt(i,m);if(col)mesh.setColorAt(i,new T.Color(col));
}

export function buildSite(scene,nearUrl,farUrl){
 const loader=new T.TextureLoader(),tex=u=>{const t=loader.load(u);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
 // terrain
 const pos=[],uv=[],idx=[];
 for(let j=0;j<M;j++)for(let i=0;i<M;i++){const E=i/(M-1)*2*R-R,N=R-j/(M-1)*2*R,[x,z]=toWorld(E,N);pos.push(x,hAt(i,j),z);uv.push(i/(M-1),1-j/(M-1))}
 for(let j=0;j<M-1;j++)for(let i=0;i<M-1;i++){const a=j*M+i;idx.push(a,a+M,a+1,a+1,a+M,a+M+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const near={value:tex(nearUrl)},mat=new T.MeshLambertMaterial({map:tex(farUrl),color:'#fff6e6'});
 mat.onBeforeCompile=s=>{s.uniforms.near=near;s.fragmentShader='uniform sampler2D near;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  vec4 tc=texture2D(map,vMapUv);vec2 nu=(vMapUv-.5)*${(R/360).toFixed(5)}+.5;
  vec4 nc=texture2D(near,clamp(nu,0.,1.));float f=step(abs(nu.x-.5),.499)*step(abs(nu.y-.5),.499);
  diffuseColor*=mix(tc,nc,f);`)};
 const land=new T.Mesh(g,mat);scene.add(land);
 // beyond the mapped square: open sea to the east, plain land to the west
 const far=new T.Mesh(new T.CircleGeometry(14000,40),new T.ShaderMaterial({fog:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),
  vertexShader:`varying vec2 en;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);en=vec2(-w.x*${cA.toFixed(5)}+w.z*${sA.toFixed(5)},w.x*${sA.toFixed(5)}+w.z*${cA.toFixed(5)});vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  fragmentShader:`varying vec2 en;\n#include <common>\n#include <fog_pars_fragment>\nvoid main(){float c=en.x-(en.y>0.?700.+en.y*.05:700.+en.y*.55);vec3 k=mix(vec3(.10,.17,.07),vec3(.045,.115,.165),smoothstep(-60.,60.,c));gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`}));
 far.rotation.x=-Math.PI/2;far.position.y=-S.g-3;scene.add(far);
 // trees
 const tr=bytes(S.trees,Int16Array),near1=[],far1=[],palms=[];
 for(let i=0;i<tr.length;i+=2){const E=tr[i],N=tr[i+1],d=Math.hypot(E,N),coast=ground(E,N)<-S.g+4.5;
  if(rnd()<(coast?.6:.27))palms.push([E,N]);else (d<420?near1:far1).push([E,N]);
  if(d<420)for(let k=0;k<2;k++){const e=E+rnd()*13-6.5,n=N+rnd()*13-6.5;if(Math.hypot(e,n)>19)(rnd()<.2?palms:near1).push([e,n])}}
 const tm=()=>new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 const add=(geo,L,f)=>{const m=new T.InstancedMesh(geo,tm(),L.length);L.forEach(([E,N],i)=>f(m,i,E,N));scene.add(m);return m};
 const greens=['#5f7d3a','#6d8b41','#56733a','#7f9a4b','#4d6a34'];
 const tree=(m,i,E,N)=>{const h=6+rnd()*6.5,w=h*(.75+rnd()*.5);place(m,i,E,N,[w,h,w],rnd()*6.28,greens[rnd()*5|0],-.3)};
 add(broad(1),near1,tree);add(broad(0),far1,tree);
 add(palm(),palms,(m,i,E,N)=>{const h=10+rnd()*7;place(m,i,E,N,[h*.95,h,h*.95],rnd()*6.28,null,-.2)});
 // houses from mapped building footprints (heights and roof colours are generic)
 const box=new T.BoxGeometry(1,1,1).translate(0,.5,0),roof=new T.BufferGeometry();
 {const a=.56,v=[[-a,0,-a],[a,0,-a],[a,0,a],[-a,0,a],[-a,1,0],[a,1,0]],f=[0,4,1,1,4,5,2,5,3,3,5,4,0,3,4,1,5,2];roof.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(k=>v[k]),3));roof.computeVertexNormals()}
 const hs=S.houses.filter(h=>Math.hypot(h[0],h[1])>22),wm=new T.InstancedMesh(box,new T.MeshLambertMaterial(),hs.length),rm=new T.InstancedMesh(roof,new T.MeshLambertMaterial({side:T.DoubleSide}),hs.length);
 const walls=['#d9d2c2','#c8c3b4','#bfae92','#cfd6d2'],roofs=['#a9b0b2','#8f9799','#9c4b3a','#b8bcbc','#5d7f93','#7a5a48','#6f8f6a'];
 hs.forEach(([E,N,w,l],i)=>{w=Math.max(5,w*.85);l=Math.max(5,l*.85);const h=2.6+rnd();place(wm,i,E,N,[w,h,l],-HEAD,walls[rnd()*4|0]);place(rm,i,E,N,[w,1.3+Math.min(w,l)*.14,l],-HEAD,roofs[rnd()*7|0],h)});
 scene.add(wm,rm);
 // the other 26 turbines, at their mapped positions, all parked (which ones were running is not reported)
 const blade=()=>{const st=[[.9,.9,.9],[3,1.1,1.0],[9,3.4,.6],[20,2.3,.4],[33,1.4,.22],[44.6,.35,.08]],v=[],f=[];
  st.forEach(([r,c,t])=>{const o=r>5?c*.28:0;v.push([-c/2+o,r,0],[o,r,t/2],[c/2+o,r,0],[o,r,-t/2])});
  for(let k=0;k<st.length-1;k++)for(let q=0;q<4;q++){const a=k*4+q,b=k*4+(q+1)%4;f.push(a,a+4,b,b,a+4,b+4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(k=>v[k]),3));return g};
 const white='#eef0ee',parts=[[new T.CylinderGeometry(1.2,2,76.5,20,1,true).translate(0,38.2,0),white],[new T.BoxGeometry(3.3,3.4,9.6).translate(0,78.3,-1.2),white],[new T.SphereGeometry(1.7,12,8).scale(1,1,1.2).translate(0,78,4.6),white]];
 const others=S.wt.slice(1),body=new T.InstancedMesh(merge(parts),new T.MeshLambertMaterial({vertexColors:true}),others.length);
 const rot=new T.InstancedMesh(merge([0,1,2].map(k=>[blade().rotateZ(k*2.0944),white])),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),others.length);
 others.forEach(([E,N],i)=>{const [x,z]=toWorld(E,N),y=ground(E,N),m=new T.Matrix4().makeTranslation(x,y,z);body.setMatrixAt(i,m);
  rot.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+78,z+5).multiply(new T.Matrix4().makeRotationZ(rnd()*2.09)))});
 scene.add(body,rot);
 for(const o of scene.children)if(o.isInstancedMesh)o.computeBoundingSphere();
 return {others,ground,toWorld};
}
