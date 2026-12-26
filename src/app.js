import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import MODEL from './turbine-model.json';
import {buildSite} from './site.js';
const nearUrl='near.jpg',farUrl='ground.jpg'; // in the site root

const $=s=>document.querySelector(s),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ss=(a,b,x)=>(x=clamp((x-a)/(b-a)),x*x*(3-2*x));
// [position in the sequence, title, kind, clock, text]
const STAGES=[
 [0,'Before the fire','Scenario','Thursday 24 Dec, before 12:25 PM','The covers on this side are taken off so you can see inside. Reports don’t say whether No. 5 was running or under maintenance.'],
 [.06,'Black smoke from the tail','Reported','About 12:25 PM (police)','Thick smoke was first seen at the rear of the nacelle. This model starts it at the transformer, which is an assumption.'],
 [.2,'Flames break out','Reported','Exact time not reported','Flames followed the smoke. The spot shown here, above the transformer, is assumed.'],
 [.36,'The fire moves forward','Scenario','Exact time not reported','The fire runs along the fiberglass roof, over the generator and gearbox. This path is assumed.'],
 [.54,'Flames beside the hub','Photo','Exact time not reported','A press photo shows flames at the front of the roof, with thick smoke trailing back over the tail.'],
 [.72,'The fire burns down','Reported','Sources differ: 1 or 2 hours','Bombo Radyo says it burned for about two hours. The person who filmed it told ABS-CBN about one hour. 59 people from 13 houses were moved away.'],
 [.84,'The cover is gone','Photo','Drone photos posted 3:31 PM','Aerial photos show the fiberglass cover burned away, a bare blackened frame, light smoke, and soot on the hub, blade roots and tower top.'],
 [.94,'Declared out','Reported','About 5 hours after it began','No one was hurt and no house was damaged. The cause is still undetermined.']];
const KIND={Reported:'Reported',Photo:'Seen in photos',Scenario:'Possible scenario'};

const box=$('#view'),cv=$('#c');let R;
try{R=new T.WebGLRenderer({canvas:cv,antialias:true})}catch(e){$('#fail').style.display='grid';throw e}
const phone=matchMedia('(pointer:coarse)').matches;
R.setPixelRatio(Math.min(devicePixelRatio,phone?1.6:1.75));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.8,14000);
scene.fog=new T.Fog('#c6dbe8',900,8200);
const skyU={uTime:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(12000,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform float uTime;
 float h(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}
 float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 q){return n(q)*.5+n(q*2.1+3.)*.26+n(q*4.3+7.)*.15+n(q*8.7+1.)*.09;}
 void main(){vec3 d=normalize(p);float y=d.y;vec3 c=mix(vec3(.776,.859,.91),vec3(.16,.42,.76),pow(clamp(y*1.7,0.,1.),.75));
 if(y>0.){vec2 q=d.xz/(y+.13)*1.5+uTime*.002;float k=fb(q);float a=smoothstep(.50,.68,k)*smoothstep(.0,.07,y);float sh=smoothstep(.5,.85,fb(q+vec2(.09,.05)));c=mix(c,mix(vec3(1.),vec3(.76,.81,.86),sh),a*.92);}
 gl_FragColor=vec4(c,1.);}`}));
scene.add(sky,new T.HemisphereLight('#dcecf8','#8a7d55',1.7));
const sun=new T.DirectionalLight('#fff1d8',3);sun.position.set(70,150,50);sun.target.position.set(0,72,0);sun.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);
Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:10,far:260});sun.shadow.bias=-6e-4;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
const site=buildSite(scene,nearUrl,farUrl);

// ---------- Turbine No. 5 ----------
const G=new T.Group();G.rotation.x=-Math.PI/2;scene.add(G);
const U={uT:{value:0},uTime:{value:0}};
const NOISE=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.3)*.3+n3(p*5.1)*.15;}`;
// char: how black it gets; eat: how fast the fiberglass burns away; root: soot only near the hub
function burn(color,o){
 const m=new T.MeshStandardMaterial({color,roughness:o.rough??.55,metalness:o.metal??0,side:o.eat?T.DoubleSide:T.FrontSide});
 if(o.char===undefined)return m;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='uniform float uT,uTime;varying vec3 vP;\n'+NOISE+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 q=vec3(vP.x,-vP.z,vP.y-78.);float nz=fb(q*1.7);
  float arr=mix(.19,.56,clamp((5.6-q.y)/8.6,0.,1.));
  float up=smoothstep(-.9,.9,q.z),tail=smoothstep(-2.,5.5,q.y);
  float k=smoothstep(-.02,.15,uT-arr+(nz-.5)*.16)*float(${o.char.toFixed(2)});
  ${o.cover?'float early=clamp(up*(.35+.75*tail)+smoothstep(5.2,5.9,q.y)*.9+(nz-.5)*.5,0.,1.);k*=mix(early,1.,smoothstep(.55,.8,uT));':''}
  ${o.root?'float rr=length(q.xz);k*=1.-smoothstep(1.2,mix(4.5,9.5,smoothstep(0.,2.,q.z)),rr+(nz-.5)*4.);':''}
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.30,.22,.15),vec3(.018,.016,.015),smoothstep(.25,.8,k)),clamp(k*1.25,0.,1.));
  float hot=0.;${o.eat?`float e=(uT-arr-.03)*${o.eat.toFixed(2)}-(1.-nz)*1.05+.25${o.cover==='side'?'-(1.-up)*.45*(1.-smoothstep(.72,.86,uT))':''}${o.cover==='x'?'-.5*(1.-smoothstep(.6,.86,uT))-(1.-up)*.16':''};if(e>0.)discard;hot=smoothstep(-.09,-.01,e)*step(uT,.86);`:''}`)
  .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=vec3(1.,.28,.04)*hot*2.2;${o.coil?'float g=smoothstep(.03,.1,uT)*(1.-smoothstep(.6,.8,uT));totalEmissiveRadiance+=vec3(1.,.16,.02)*g*(.55+.25*sin(uTime*7.+vP.y*3.));':''}`)};
 m.customProgramCacheKey=()=>JSON.stringify(o);return m;
}
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const geo={};for(const k in MODEL.shapes){const [p,n,i]=MODEL.shapes[k],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(dec(p,Float32Array),3));g.setAttribute('normal',new T.BufferAttribute(dec(n,Float32Array),3));g.setIndex(new T.BufferAttribute(dec(i,Uint32Array),1));geo[k]=g}
const rowMajor=w=>Math.abs(w[12])+Math.abs(w[13])+Math.abs(w[14])>0||Math.abs(w[3])+Math.abs(w[7])+Math.abs(w[11])===0?[w[0],w[4],w[8],w[12],w[1],w[5],w[9],w[13],w[2],w[6],w[10],w[14],w[3],w[7],w[11],w[15]]:w;
const lid=[];
for(const [name,shape,mat,color] of MODEL.bodies){const n=name.split('#').pop();let o={char:1,rough:.6,metal:.25};
 if(/^(tower|plinth)/.test(n))o={rough:.6};else if(/^blades/.test(n))o={char:1,root:1,rough:.45};else if(n==='hub')o={char:.85,rough:.45};
 else if(/^roof/.test(n))o={char:1,eat:7,cover:'roof'};else if(/^(side|far)/.test(n))o={char:1,eat:3.6,cover:'side'};
 else if(/^(cover|mast)/.test(n))o={char:1,eat:3.4,cover:'x'};else if(/^coil/.test(n))o={char:.9,coil:1,rough:.5};else if(/^hoop/.test(n))o={char:.8,metal:.5};
 const m=new T.Mesh(geo[shape],burn(color,o));m.matrixAutoUpdate=false;m.matrix.set(...rowMajor(mat));m.matrix.premultiply(new T.Matrix4().makeScale(.001,.001,.001));
 m.castShadow=m.receiveShadow=!/^(blades|plinth)/.test(n);G.add(m);if(/^(side|roof)_/.test(n))lid.push(m)}
// soot streaks at the top of the tower
const soot=new T.Mesh(new T.CylinderGeometry(1.175,1.36,16,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,vertexShader:'varying vec2 u;varying vec3 n;void main(){u=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float uT;varying vec2 u;varying vec3 n;'+NOISE+'void main(){float s=fb(vec3(u.x*46.,u.y*1.6,2.));float len=smoothstep(.42,.86,uT);float a=smoothstep(1.-len*(.6+s*.85),1.02,u.y)*smoothstep(.2,.55,s+u.y*.35)*len;gl_FragColor=vec4(mix(vec3(.30,.17,.09),vec3(.07,.05,.04),u.y)*(.7+.5*max(n.y*.5+n.z*.6,0.)),a*.92);}'}));
soot.rotation.x=Math.PI/2;soot.position.set(0,0,68);G.add(soot);

// ---------- Smoke and flames (illustrated, not calculated) ----------
let sd=99;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
const puff=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(let i=0;i<46;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*32,s=12+rnd()*20,X=64+Math.cos(a)*r,Y=64+Math.sin(a)*r,g=x.createRadialGradient(X,Y,0,X,Y,s);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}return new T.CanvasTexture(c)})();
const drive=[];
function quads(verts,n,seed){const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex([0,1,2,0,2,3]);const s=new Float32Array(n*4);for(let i=0;i<n;i++)seed(s,i);g.setAttribute('seed',new T.InstancedBufferAttribute(s,4));g.instanceCount=n;return g}
function smoke(n,at,sp,P,on,pale=0){
 n=Math.round(n*(phone?.7:1));
 const g=quads([-1,-1,0,1,-1,0,1,1,0,-1,1,0],n,(s,i)=>{s[i*4]=1-i/n;s[i*4+1]=rnd();s[i*4+2]=rnd();s[i*4+3]=rnd()});
 const u={uTime:U.uTime,I:{value:0},at:{value:new T.Vector3(...at)},sp:{value:new T.Vector3(...sp)},P:{value:new T.Vector4(...P)},map:{value:puff},pale:{value:pale},dim:{value:1}};
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec4 seed;uniform float uTime,I;uniform vec3 at,sp;uniform vec4 P;varying vec2 u;varying float a,hx;
 void main(){a=fract(seed.x+uTime*P.x);hx=seed.w;vec3 p=at+sp*(seed.yzw-.5);float w=seed.y*6.28;
 float t=uTime*.35;p+=vec3((seed.y-.5)*9.*a+sin(t+w)*1.4*a,P.y*a*(.85+.3*seed.z),P.z*pow(a,.62)+(seed.w-.5)*5.*a+cos(t*1.3+w)*.9*a);float s=mix(.55,P.w,pow(a,.7))*(.7+.6*seed.z);
 s*=step(fract(seed.y*7.13+seed.z*3.7),I);float r=w+uTime*.12*(seed.z-.5)*2.;vec2 c=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy;vec4 v=modelViewMatrix*vec4(p,1.);v.xy+=c*s;u=position.xy*.5+.5;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform sampler2D map;uniform float pale,dim;varying vec2 u;varying float a,hx;void main(){float k=texture2D(map,u).a;
 vec3 c=mix(vec3(.035,.033,.032),vec3(.36,.36,.36),smoothstep(0.,.95,a)*.9);c=mix(c,vec3(.62),pale);c*=.8+.45*u.y*hx+.15;gl_FragColor=vec4(c,dim*k*mix(.95,.22,pow(a,.6))*(1.-smoothstep(.62,1.,a))*smoothstep(0.,.03,a)*mix(1.,.5,pale));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));m.frustumCulled=false;m.renderOrder=2;G.add(m);drive.push([u.I,on]);dims.push(u.dim)}
const dims=[];
function flames(n,at,sp,P,on){
 const g=quads([-1,0,0,1,0,0,1,1,0,-1,1,0],n,(s,i)=>{for(let k=0;k<4;k++)s[i*4+k]=rnd()});
 const u={uTime:U.uTime,I:{value:0},at:{value:new T.Vector3(...at)},sp:{value:new T.Vector3(...sp)},P:{value:new T.Vector3(...P)}};
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:u,
 vertexShader:'attribute vec4 seed;uniform float uTime,I;uniform vec3 at,sp,P;varying vec2 u;varying float r;void main(){u=vec2(position.x,position.y);r=seed.w*40.;vec3 b=at+sp*(seed.xyz-.5);float h=P.y*(.55+.75*seed.w)*I*(.85+.15*sin(uTime*(3.+seed.x*3.)+r));vec4 v=modelViewMatrix*vec4(b+vec3(0.,P.z*pow(position.y,1.3)*h/P.y,h*position.y),1.);v.x+=position.x*P.x*(.7+.6*seed.y)*sqrt(I);gl_Position=projectionMatrix*v;}',
 fragmentShader:`uniform float uTime,I;varying vec2 u;varying float r;${NOISE}
 void main(){float n=fb(vec3(u.x*1.5+r,u.y*2.6-uTime*2.1,uTime*.55+r));float x=abs(u.x+(n-.5)*.5*u.y);float w=mix(.8,.16,pow(u.y,.8));float f=(1.-x/w)*.62+(n-.5)*1.5+.2-u.y*.42;f*=smoothstep(0.,.1,u.y+.04);f*=smoothstep(1.,.86,abs(u.x))*smoothstep(1.,.8,u.y);float a=smoothstep(.05,.38,f);if(a<.01)discard;
 vec3 c=mix(vec3(.75,.10,.01),vec3(1.,.34,.03),smoothstep(.08,.4,f));c=mix(c,vec3(1.,.74,.22),smoothstep(.36,.85,f));gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 a*=min(1.,I*3.);gl_FragColor=vec4(gl_FragColor.rgb*a,a*.72);}`}));m.frustumCulled=false;m.renderOrder=3;G.add(m);drive.push([u.I,on])}
const env=(a,b,c,d,k=1)=>t=>ss(a,b,t)*(1-ss(c,d,t))*k,Z=78;
smoke(150,[0,6.1,Z+.1],[1.6,.2,.7],[.12,30,4,2.6],env(.05,.12,.3,.42));
smoke(260,[0,4.3,Z+1.3],[1.9,1.6,.4],[.1,48,8,4.6],env(.18,.3,.74,.85));
smoke(220,[0,1.5,Z+1.7],[1.9,2,.4],[.1,48,7.5,4.4],env(.38,.48,.76,.86));
smoke(200,[0,-1.7,Z+2],[1.7,1.4,.4],[.1,46,7,4],env(.54,.62,.78,.87));
smoke(130,[0,4,Z+.6],[1.6,3,.4],[.09,26,6,2.4],env(.78,.86,.95,1,.55),.6);
flames(12,[0,5.2,Z-.7],[1.6,.3,.3],[.6,1.5,1.1],env(.14,.22,.64,.76));
flames(26,[0,4.2,Z+.45],[2.1,1.9,.5],[.85,3,2.6],env(.21,.3,.64,.77));
flames(28,[0,1.5,Z+.75],[2.1,2.4,.5],[.85,2.8,2.3],env(.38,.47,.68,.8));
flames(26,[0,-1.7,Z+1.1],[2,1.8,.5],[.85,3,2.5],env(.53,.61,.74,.84));
const glow=new T.PointLight('#ff6a1c',0,14,1.6);glow.position.set(.4,3.8,Z+.6);G.add(glow);

// ---------- Labels, camera and controls ----------
const label=(t,p,v)=>{const e=document.createElement('div');e.className='lab';e.textContent=t;box.append(e);return [e,new T.Vector3(...p),v]};
const labs=[['Transformer',[0,4.96,1.25]],['Generator',[.1,3.1,1]],['Gearbox',[.3,.7,.35]],['Hydraulic unit',[1.25,-1.5,-.35]]].map(([t,p])=>label(t,[p[0],p[2]+78,-p[1]],'inside'));
labs.push(label('No. 5',[0,128,0],'farm'));
const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.minDistance=9;ctl.maxDistance=2600;ctl.maxPolarAngle=Math.PI*.93;ctl.enablePan=false;
const VIEWS={inside:{p:[21,85.5,-8.5],t:[0,78.4,-1.2],w:12.6,h:7.4},nacelle:{p:[31,72,-9],t:[0,79.5,-3.5],w:17,h:11},whole:{p:[205,38,-85],t:[0,62,-10],w:76,h:128},farm:{p:[620,330,560],t:[0,20,-260],w:640,h:400}};
let view='',fly=null;
function aim(k){const v=VIEWS[k],t=new T.Vector3(...v.t),d=new T.Vector3(...v.p).sub(t).normalize(),f=Math.tan(cam.fov*Math.PI/360),r=Math.max(v.h/(2*f),v.w/(2*f*cam.aspect));const p=t.clone().addScaledVector(d,r);p.y=Math.max(p.y,3);return{p,t}}
function go(k,sec=1.6){view=k;const a=aim(k);if(sec)fly={a:cam.position.clone(),b:ctl.target.clone(),...a,s:performance.now(),d:sec*1e3};else{cam.position.copy(a.p);ctl.target.copy(a.t);fly=null}
 lid.forEach(m=>m.visible=k!=='inside');dims.forEach(d=>d.value=k==='inside'?.8:1);document.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===k))}
ctl.addEventListener('start',()=>{fly=null;$('#hint')?.remove()});
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>go(b.dataset.v));
let tl=0,play=false,cur=-1;const LEN=48,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function stage(){let i=0;STAGES.forEach((s,k)=>{if(tl>=s[0]-1e-6)i=k});if(i===cur)return;cur=i;const s=STAGES[i];$('#ttl').textContent=s[1];$('#tag').textContent=KIND[s[2]];$('#tag').className='tag '+s[2];$('#clock').textContent=s[3];$('#desc').textContent=s[4]}
function setPlay(p){play=p;$('#play').textContent=p?'Pause':tl>=1?'Replay':'Play'}
$('#play').onclick=()=>{if(!play&&tl>=1)tl=0;setPlay(!play)};
$('#time').oninput=e=>{tl=e.target.value/1e3;setPlay(false)};
const bigBtn=$('#big');bigBtn.onclick=()=>{const on=document.body.classList.toggle('full');bigBtn.textContent=on?'Close':'Full screen';bigBtn.setAttribute('aria-pressed',on);if(!on)scrollTo(0,0)};
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('full'))bigBtn.click()});
function size(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(view&&!fly)go(view,0)}
new ResizeObserver(size).observe(box);size();stage();setPlay(false);go('inside',0);
let seen=true;new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(box);
const v=new T.Vector3();let last=performance.now(),clock=20;
function draw(now){
 const dt=Math.min(.05,(now-last)/1e3);last=now;
 if(!calm||play)clock+=dt;
 if(play){tl=Math.min(1,tl+dt/LEN);$('#time').value=tl*1e3;if(tl>=1)setPlay(false)}
 stage();U.uT.value=tl;U.uTime.value=skyU.uTime.value=clock;for(const [u,f] of drive)u.value=f(tl);
 glow.intensity=env(.1,.26,.7,.84)(tl)*(120+30*Math.sin(clock*9)+20*Math.sin(clock*14.3));glow.position.y=4.4-5.6*ss(.3,.62,tl);
 if(fly){const k=clamp((now-fly.s)/fly.d),e=k*k*(3-2*k);cam.position.lerpVectors(fly.a,fly.p,e);ctl.target.lerpVectors(fly.b,fly.t,e);if(k>=1)fly=null}
 ctl.update();if(cam.position.y<2)cam.position.y=2;R.render(scene,cam);
 const used=[];for(const [e,p,w] of labs){v.copy(p).project(cam);const s=view===w&&!fly&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1;e.style.visibility=s?'visible':'hidden';if(s){const X=(v.x+1)/2*box.clientWidth,W=e.offsetWidth/2+3;let Y=(1-v.y)/2*box.clientHeight;while(used.some(u=>Math.abs(u[0]-X)<u[2]+W&&Math.abs(u[1]-Y)<25))Y-=4;used.push([X,Y,W]);e.style.transform=`translate(${X}px,${Y}px) translate(-50%,-100%)`}}
}
let hold=false;(function loop(now){requestAnimationFrame(loop);if(!hold&&seen&&!document.hidden)draw(now||performance.now());else last=now||last})();
window.__sim={hold:b=>hold=b,set(t,k){tl=t;$('#time').value=t*1e3;setPlay(false);if(k)go(k,0);clock=40;draw(performance.now());draw(performance.now())},cam,ctl,info:()=>R.info.render};
