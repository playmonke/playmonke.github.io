import * as T from './three.module.min.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rnd=(a,b)=>a+Math.random()*(b-a),clamp=T.MathUtils.clamp;
const INK=0x3b332b,BED=.62; // bed height in metres, easy to reach sitting or standing

// ---------- sound: everything is made here
let ac,noise,grind;
function audio(){if(ac){if(ac.state=='suspended')ac.resume();return}
 try{ac=new (window.AudioContext||window.webkitAudioContext)();noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;f.type='bandpass';f.frequency.value=340;f.Q.value=.8;g.gain.value=0;s.connect(f).connect(g).connect(ac.destination);s.start();grind={g:g.gain,f:f.frequency}}catch(e){ac=null}}
function tone(f,o={}){if(!ac)return;const {t=0,len=.18,v=.09,type='sine',to}=o,q=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;q.type=type;q.frequency.setValueAtTime(f,s);if(to)q.frequency.exponentialRampToValueAtTime(to,s+len*.7);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.005);g.gain.exponentialRampToValueAtTime(.0004,s+len);q.connect(g).connect(ac.destination);q.start(s);q.stop(s+len+.02)}
function puff(f,len,v,q=1){if(!ac)return;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noise;l.type='bandpass';l.frequency.value=f;l.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0005,n+len);s.connect(l).connect(g).connect(ac.destination);s.start(n,Math.random());s.stop(n+len+.02)}
const thud=(z=1,v=.16)=>{tone(120/z,{len:.17,v,type:'triangle',to:58/z});puff(260/z,.09,v*.9)};
const pop=z=>{tone(170/z,{len:.17,v:.2,to:620/z});puff(800,.06,.16);thud(z,.2)};
const chime=n=>[523,659,784,1047].slice(0,n).forEach((f,i)=>tone(f,{t:i*.09,len:.5,v:.055,type:'triangle'}));
const plip=()=>{const f=rnd(900,2500);tone(f*.7,{t:rnd(0,.05),len:rnd(.025,.06),v:rnd(.006,.022),to:f*1.5});if(Math.random()<.25)puff(rnd(700,1500),.03,.03,2)};
const chirp=()=>{const f=rnd(2400,3400);for(let i=0;i<2+Math.random()*3;i++)tone(f*rnd(.95,1.1),{t:i*.13,len:.09,v:.012,to:f*1.35})};

// ---------- painted materials
const loader=new T.TextureLoader(),maps={},tex=(n,rx=1,ry=1)=>{const k=n+rx+ry;if(maps[k])return maps[k];const t=loader.load('art/'+n+'.webp');t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return maps[k]=t};
const steps=new T.DataTexture(new Uint8Array([168,168,168,255,222,222,222,255,255,255,255,255]),3,1);steps.minFilter=steps.magFilter=T.NearestFilter;steps.needsUpdate=true;
const mats={},paint=(c,n='wash',rx=1,ry=1)=>mats[c+n+rx+ry]??=new T.MeshToonMaterial({color:c,map:tex(n,rx,ry),gradientMap:steps});
const cut=(c,n)=>mats[c+n+'cut']??=new T.MeshBasicMaterial({color:c,map:tex(n),alphaTest:.45,side:T.DoubleSide});
const inkMat=new T.MeshBasicMaterial({color:INK,side:T.BackSide}),hulls=new Map();
// the drawn outline: the same shape, a little fatter, seen from behind
function hull(geo,w){const k=geo.uuid+w;if(hulls.has(k))return hulls.get(k);const g=geo.clone(),p=g.attributes.position,n=g.attributes.normal,sum={},key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();
 for(let i=0;i<p.count;i++)(sum[key(i)]??=V()).add(V(n.getX(i),n.getY(i),n.getZ(i)));const keys=[...Array(p.count).keys()].map(key);for(let i=0;i<p.count;i++){const s=sum[keys[i]].clone().normalize().multiplyScalar(w);p.setXYZ(i,p.getX(i)+s.x,p.getY(i)+s.y,p.getZ(i)+s.z)}hulls.set(k,g);return g}
function solid(geo,mat,w=.004){const m=new T.Mesh(geo,mat);if(w)m.add(new T.Mesh(hull(geo,w),inkMat));return m}
const put=(m,x=0,y=0,z=0,p)=>{m.position.set(x,y,z);p?.add(m);return m};
function merge(list){const pos=[],nor=[],uv=[],idx=[];let o=0;for(const g of list){pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);for(const i of g.index.array)idx.push(i+o);o+=g.attributes.position.count}
 const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('normal',new T.Float32BufferAttribute(nor,3));m.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.setIndex(idx);return m}
// one leaf, rooted at the origin, bending outward
function leaf(l,w,bend,tilt,turn,y=0){const g=new T.PlaneGeometry(w,l,1,4);g.translate(0,l/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/l;p.setZ(i,bend*t*t*l);p.setY(i,p.getY(i)*(1-.35*Math.abs(bend)*t))}g.rotateX(tilt);g.rotateY(turn);g.translate(0,y,0);g.computeVertexNormals();return g}
const once={},memo=(k,f)=>once[k]??=f();

// ---------- the scene
const canvas=$('c'),R=new T.WebGLRenderer({canvas,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.xr.enabled=true;R.xr.setReferenceSpaceType('local-floor');R.xr.setFoveation(.6);
const scene=new T.Scene();scene.background=new T.Color(0xc6d9d8);const cam=new T.PerspectiveCamera(62,1,.03,90),rig=new T.Group();rig.add(cam);scene.add(rig);
rig.position.set(0,0,.05);cam.position.set(0,1.5,0);let yaw=0,pitch=-.52;
const sun=new T.DirectionalLight(0xfff0d0,2.5);sun.position.set(-3,6,3);scene.add(sun,new T.HemisphereLight(0xffffff,0xb9ab84,1.5));
{const s=new T.Mesh(new T.SphereGeometry(60,40,24),new T.MeshBasicMaterial({map:tex('pano'),side:T.BackSide,fog:false}));s.scale.x=-1;s.position.y=1.2;scene.add(s)}
const lie=(m,y=0)=>{m.rotation.x=-Math.PI/2;m.position.y=y;return m};
scene.add(lie(new T.Mesh(new T.CircleGeometry(58,48),new T.MeshBasicMaterial({color:0xb5af66,map:tex('grass',60,60)}))));
const PATHX=z=>.1*Math.sin(z*1.1);
{const pts=[],n=30;for(let i=0;i<=n;i++){const z=2.4-i*(8.6/n),x=PATHX(z);pts.push(x-.46,.006,z,x+.46,.006,z)}const g=new T.BufferGeometry(),ix=[],uv=[];for(let i=0;i<=n;i++)uv.push(0,i/3,1,i/3);for(let i=0;i<n;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);scene.add(new T.Mesh(g,new T.MeshBasicMaterial({color:0xe2c795,map:tex('wash')})));
 for(let i=0;i<16;i++){const z=2.1-i*.53,m=lie(new T.Mesh(new T.PlaneGeometry(.46,.34),cut(0xc9b797,'stone')),.012);m.position.set(PATHX(z)+rnd(-.05,.05),.012,z);m.rotation.z=rnd(-.4,.4);scene.add(m)}}
const wood=0xd2a06a,box=(w,h,d,c,n='board',o=.004)=>solid(memo('b'+w+h+d,()=>new T.BoxGeometry(w,h,d)),paint(c,n),o);

// greenhouse
{const G=new T.Group();G.position.set(0,0,-7.6);const cr=0xf7efdc,bar=(x,y,z,w,h,d,r=0)=>{const m=box(w,h,d,cr,'wash',.007);m.position.set(x,y,z);m.rotation.z=r;G.add(m)};
 for(const s of [-1,1]){put(box(1.1,.62,.12,0xbe6a42),s*1.02,.31,0,G);put(box(.12,.62,2.4,0xbe6a42),s*1.55,.31,-1.2,G);for(const x of [.47,1.02,1.57])bar(s*x,1.4,0,.07,1.6,.07);bar(s*.8,2.62,0,1.86,.08,.08,-s*.52);bar(s*1.57,1.4,-2.4,.07,1.6,.07);const r=box(1.86,.02,2.5,0xa9c9d0,'wash',.007);r.position.set(s*.8,2.6,-1.2);r.rotation.z=-s*.52;G.add(r)}
 bar(0,2.2,0,3.2,.07,.07);bar(0,1.4,0,3.2,.05,.05);bar(0,2.62,0,.06,.8,.06);
 const glass=new T.MeshBasicMaterial({color:0xb4d0d4,map:tex('wash')}),sh=new T.Shape([[-1.56,.6],[1.56,.6],[1.56,2.2],[0,3.06],[-1.56,2.2]].map(p=>new T.Vector2(...p)));put(new T.Mesh(new T.ShapeGeometry(sh),glass),0,0,-.07,G);
 put(box(.86,2.1,.06,cr,'wash',.008),0,1.05,.04,G);put(box(.64,.8,.04,0x5e8c92,'wash',.005),0,.56,.07,G);put(box(.64,.86,.04,0xcfdfdc,'wash',.005),0,1.52,.07,G);put(solid(new T.SphereGeometry(.03,10,8),paint(0xd9a441)),.33,1.02,.11,G);scene.add(G)}
// trees and fence
function tree(x,z,s,c){const G=new T.Group();G.position.set(x,0,z);G.scale.setScalar(s);put(solid(memo('trunk',()=>new T.CylinderGeometry(.1,.15,1.8,9)),paint(0x8a6240),.018),0,.9,0,G);
 const g=memo('crown',()=>{const g=new T.SphereGeometry(1,30,20),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),k=1+.07*Math.sin(v.x*5+1)*Math.cos(v.y*4)+.05*Math.sin(v.z*7);p.setXYZ(i,v.x*k,v.y*k*.88,v.z*k)}g.computeVertexNormals();return g});
 put(solid(g,paint(c,'wash',2,2),.03),0,2.5,0,G);for(let i=0;i<46;i++){const a=rnd(0,6.3),h=rnd(-.6,.9),q=Math.sqrt(1-h*h),m=new T.Mesh(memo('tl',()=>new T.PlaneGeometry(.07,.17)),cut(0xc3b965,'leaf'));m.position.set(Math.cos(a)*q*1.06,2.5+h*.96,Math.sin(a)*q*1.06);m.lookAt(Math.cos(a)*9,2.5+h*9,Math.sin(a)*9);m.rotateZ(rnd(-.8,.8));G.add(m)}scene.add(G)}
tree(-4.4,-5.8,1.15,0x84813c);tree(4.5,-6.2,1.05,0x7a7836);tree(-6,2.5,1.2,0x7a7836);tree(6.2,1.6,1.1,0x8b8742);
{const N=[];for(let x=-8;x<=8;x+=.34){if(Math.abs(x)>1.9)N.push([x,-7.9,0]);N.push([x,5.6,0])}for(let z=-7.7;z<5.6;z+=.34)N.push([-8,z,1],[8,z,1]);
 const s=new T.Shape([[-.075,0],[.075,0],[.075,.84],[0,.96],[-.075,.84]].map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),M=(geo,mat)=>{const m=new T.InstancedMesh(geo,mat,N.length),o=new T.Object3D();N.forEach(([x,z,r],i)=>{o.position.set(x,0,z);o.rotation.set(0,r*Math.PI/2,(i*7%5-2)*.006);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;scene.add(m)};
 M(g,paint(0xf3e6c8));M(hull(g,.009),inkMat);for(const y of [.3,.66]){for(const s of [-1,1]){put(box(6.1,.07,.03,0xd8bf90),s*4.95,y,-7.93,scene);const m=box(13.4,.07,.03,0xd8bf90);m.position.set(s*8.03,y,-1.1);m.rotation.y=Math.PI/2;scene.add(m)}put(box(16,.07,.03,0xd8bf90),0,y,5.63,scene)}}
// wildflowers
{const g=[],f={};for(let i=0;i<150;i++){const a=rnd(0,6.3),far=rnd(3.1,7.3),x=Math.cos(a)*far*.98,z=-1.6+Math.sin(a)*far*.8;if(Math.abs(x)<2.3&&z<.6&&z>-5.4||Math.abs(x)<.8||z<-7.2)continue;const h=rnd(.14,.3);for(let k=0;k<3;k++){const l=leaf(h,.03,.3,.12,rnd(0,6));l.translate(x+rnd(-.05,.05),0,z);g.push(l)}const c=[0xf8efd8,0xebb23c,0xc65f38,0x7fa0ae][i%4];(f[c]??=[]);for(let k=0;k<6;k++){const l=leaf(.05,.032,0,1.15,k*1.047);l.translate(x,h,z);f[c].push(l)}}
 scene.add(new T.Mesh(merge(g),cut(0x8f8d45,'leaf')));for(const c in f)scene.add(new T.Mesh(merge(f[c]),cut(+c,'petal')))}

// ---------- beds and the places plants can grow
const beds=[],slots=[];
function bed(x,z,w=1.15,l=2){const G=new T.Group();G.position.set(x,0,z);const h=BED/3;for(let i=0;i<3;i++){for(const s of [-1,1]){put(box(w+.08,h,.05,wood),0,h*(i+.5),s*l/2,G);const m=box(l-.05,h,.05,wood);m.position.set(s*w/2,h*(i+.5),0);m.rotation.y=Math.PI/2;G.add(m)}}
 for(const s of [-1,1]){put(box(w+.16,.03,.11,0xe0b582),0,BED+.012,s*l/2,G);const m=box(l+.1,.03,.11,0xe0b582);m.position.set(s*w/2,BED+.014,0);m.rotation.y=Math.PI/2;G.add(m)}
 const s=lie(new T.Mesh(new T.PlaneGeometry(w-.04,l-.04),new T.MeshBasicMaterial({color:0x7a5438,map:tex('soil',1,1.7)})),BED-.045);G.add(s);scene.add(G);const b={x,z,w,l,top:BED-.045};beds.push(b);return b}
const A=bed(-1.09,-1.25),B=bed(1.09,-1.25),C=bed(-1.09,-4.05),D=bed(1.09,-4.05);

// ---------- plants
const lathe=(k,pts,n=14)=>memo(k,()=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n));
const ROOT={carrot:()=>lathe('carrot',[[0,-1],[.012,-.95],[.05,-.7],[.085,-.4],[.115,-.16],[.12,-.06],[.1,0],[.05,.02],[0,.02]]),
 beet:()=>lathe('beet',[[0,-1],[.01,-.86],[.03,-.72],[.12,-.6],[.26,-.42],[.31,-.26],[.27,-.09],[.14,0],[0,.02]],18),radish:()=>lathe('radish',[[0,-1],[.012,-.8],[.03,-.66],[.15,-.55],[.24,-.38],[.26,-.22],[.2,-.05],[.1,.01],[0,.02]],16)};
// need: how far you wiggle before it lets go. len: length in metres. big: how much bigger the giants are.
const KIND={carrot:{one:'carrot',c:0xe5803a,len:.19,need:.42,big:1.55},beet:{one:'beet',c:0x97364a,len:.15,need:.34,big:1.35},radish:{one:'radish',c:0xcf4a55,len:.09,need:.16,big:1.3},
 lettuce:{one:'lettuce',c:0x8d8f45,len:.05,need:.3,big:1.2},tomato:{one:'tomato',c:0xd9533a,len:.03,need:0,big:1.15},sunflower:{one:'sunflower',c:0xebb23c,len:.02,need:0,big:1.1},marigold:{one:'marigold',c:0xdd7a34,len:.02,need:0,big:1.1}};
const plural=(n,k)=>n+' '+(n==1||k=='lettuce'?KIND[k].one:k=='radish'?'radishes':k=='tomato'?'tomatoes':KIND[k].one+'s');
function tops(k){return memo('top'+k,()=>{const L=[],G=new T.Group();
 if(k=='carrot'){for(let i=0;i<8;i++)L.push(leaf(rnd(.2,.27),.105,.45,rnd(.12,.42),i*.785+rnd(-.2,.2)));G.add(new T.Mesh(merge(L),cut(0xa3a257,'fern')))}
 if(k=='beet'||k=='radish'){const b=k=='beet',st=[];for(let i=0;i<7;i++){const a=i*.9+rnd(-.2,.2),t=rnd(.2,.5),l=b?rnd(.2,.25):rnd(.13,.17);L.push(leaf(l,b?.085:.075,.4,t,a));st.push(leaf(l*.5,.014,.1,t,a))}G.add(new T.Mesh(merge(L),cut(b?0x8f9148:0xa9ac5c,'leaf')),new T.Mesh(merge(st),new T.MeshBasicMaterial({color:b?0xa63f52:0xc9c27c,side:T.DoubleSide})))}
 if(k=='lettuce')for(const [n,l,w,t,c] of [[8,.16,.13,1.05,0x8d8f45],[7,.14,.115,.72,0xaaab5c],[6,.115,.09,.36,0xd6d08a]]){const q=[];for(let i=0;i<n;i++)q.push(leaf(l,w,-.35,t,i/n*6.283+t));G.add(new T.Mesh(merge(q),cut(c,'leaf')))}
 return G}).clone()}
function flower(k){return memo('fl'+k,()=>{const G=new T.Group(),big=k=='sunflower',a=[],b=[];const n=big?17:12,l=big?.115:.036;for(let i=0;i<n;i++){a.push(leaf(l,l*.4,.12,Math.PI/2-.12,i/n*6.283));b.push(leaf(l*.78,l*.36,.1,Math.PI/2-.42,i/n*6.283+.2))}
 G.add(new T.Mesh(merge(a),cut(big?0xdda030:0xd9702c,'petal')),new T.Mesh(merge(b),cut(big?0xf0bd4c:0xefaa48,'petal')));const d=solid(new T.CylinderGeometry(big?.05:.012,big?.056:.014,big?.03:.018,18),paint(0x6e4427,big?'disc':'wash'),.003);d.position.y=.012;G.add(d);if(big)G.rotation.x=1.05;const W=new T.Group();W.add(G);return W}).clone()}
const things=[];let giants=0;
class Thing{ // something you can pull, pick, carry, toss and collect
 constructor(kind,z,at,parent){const K=KIND[kind];Object.assign(this,{kind,z,K,base:at.clone(),state:'in',loose:0,rise:0,grow:1,vel:V(),spin:V(),lean:V(),tip:null,slot:null,tick:0});this.len=K.len*z;
  const G=this.g=new T.Group(),I=this.in=new T.Group();G.add(I);
  if(ROOT[kind]){const m=solid(ROOT[kind](),paint(K.c),.016);m.scale.setScalar(this.len);if(kind!='carrot')m.scale.x=m.scale.z=this.len*1.05;I.add(m);this.root=m;this.grip=.07*z;
   if(kind=='carrot'){const r=memo('ring',()=>new T.TorusGeometry(1,.012,4,14,3.6));for(const [y,a] of [[-.14,0],[-.27,2],[-.4,4],[-.55,1]]){const t=new T.Mesh(r,new T.MeshBasicMaterial({color:0x9a4a1c}));t.rotation.set(Math.PI/2,0,a);t.position.y=y;t.scale.setScalar(.118+y*.055);m.add(t)}}}
  if(['carrot','beet','radish','lettuce'].includes(kind)){const t=tops(kind);t.scale.setScalar(.62+.42*z);t.rotation.y=rnd(0,6);I.add(t);this.top=t}
  if(kind=='lettuce')this.grip=.05;
  if(kind=='tomato'){const m=solid(memo('tom',()=>{const g=new T.SphereGeometry(.036,18,14);g.scale(1,.87,1);return g}),paint(K.c),.0026);const c=new T.Mesh(memo('cal',()=>merge([0,1,2,3,4].map(i=>leaf(.03,.013,.3,1.25,i*1.256)))),cut(0x8b8c42,'leaf'));c.position.y=.03;I.add(m,c);I.scale.setScalar(z);this.grip=0}
  if(kind=='sunflower'||kind=='marigold'){I.add(flower(kind));I.scale.setScalar(z);this.grip=0}
  G.position.copy(at);(parent||scene).add(G);things.push(this)}
 handle(o=V()){return this.g.localToWorld(o.set(0,this.state=='in'?this.grip:this.grip*.6,0))}
 drop(){const i=things.indexOf(this);if(i>=0)things.splice(i,1);this.g.removeFromParent()}}

function plant(kind,b,x,z,grow=1,zz){const s={x:b.x+x,z:b.z+z,y:b.top,b,kind,grow,wet:0,state:'plant'};slots.push(s);sprout(s,zz);return s}
function sprout(s,zz){const K=KIND[s.kind],big=zz||(Math.random()<.13?K.big:rnd(.8,1.12)),at=V(s.x,s.y+.004,s.z);s.parts=[];
 if(s.kind=='tomato'||s.kind=='sunflower'||s.kind=='marigold'){const G=s.stalk=new T.Group();G.position.copy(at);scene.add(G);const L=[],add=(kind,p,q)=>{const t=new Thing(kind,q,p.clone().add(at));t.slot=s;s.parts.push(t);return t};
  if(s.kind=='tomato'){put(solid(memo('stake',()=>new T.CylinderGeometry(.009,.011,.95,7)),paint(0xb58a5e),.003),0,.46,0,G);for(let i=0;i<46;i++){const h=.07+i*.0185;L.push(leaf(rnd(.17,.24)*(1.12-h*.4),.1,.45,rnd(.75,1.2),i*2.4,h))}for(let i=0;i<7;i++){const a=i*2.1+rnd(-.3,.3),h=.16+i*.095;add('tomato',V(Math.cos(a)*.1,h,Math.sin(a)*.1),rnd(.85,KIND.tomato.big))}}
  if(s.kind=='sunflower'){const h=rnd(.85,1.1);put(solid(memo('stem',()=>new T.CylinderGeometry(.008,.012,1,7)),paint(0x86873f),.003),0,h/2,0,G).scale.y=h;for(let i=0;i<8;i++)L.push(leaf(.19,.1,.6,1,i*2.4,.14+i*.085));add('sunflower',V(0,h,.012),rnd(.9,1.12))}
  if(s.kind=='marigold'){for(let i=0;i<20;i++)L.push(leaf(rnd(.1,.16),.036,.4,rnd(.25,1),i*2.4,.01));for(let i=0;i<5;i++){const a=i*1.256,q=i?.062:0;add('marigold',V(Math.cos(a)*q,i?.145:.175,Math.sin(a)*q),rnd(.9,1.15))}}
  G.add(new T.Mesh(merge(L),cut(s.kind=='marigold'?0x83853f:0x8f9148,'leaf')))}
 else{const t=new Thing(s.kind,big,at);t.slot=s;s.parts.push(t)}size(s)}
function size(s){const k=.12+.88*s.grow;for(const p of s.parts){if(p.state!='in')continue;if(s.stalk){p.g.visible=s.grow>.72;p.g.scale.setScalar(clamp((s.grow-.72)/.28,.01,1));const o=p.base;p.g.position.set(s.x+(o.x-s.x)*k,s.y+(o.y-s.y)*k,s.z+(o.z-s.z)*k)}else p.g.scale.setScalar(k)}s.stalk?.scale.setScalar(k)}
const grid=(b,kind,cols,rows,x0,x1,z0,z1)=>{for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)plant(kind,b,T.MathUtils.lerp(x0,x1,cols>1?c/(cols-1):.5)+rnd(-.012,.012),T.MathUtils.lerp(z0,z1,rows>1?r/(rows-1):.5)+rnd(-.012,.012),1,kind=='carrot'&&(r*cols+c==4||r*cols+c==11)?KIND.carrot.big:0)};
grid(A,'carrot',3,6,-.33,.38,.8,-.78);grid(B,'radish',4,2,-.4,.38,.82,.6);grid(B,'beet',3,3,-.36,.34,.33,-.24);grid(B,'tomato',2,1,-.26,.26,-.72,-.72);
grid(C,'lettuce',3,3,-.34,.34,.76,.0);grid(C,'marigold',3,2,-.34,.34,-.36,-.76);grid(D,'tomato',2,2,-.28,.28,.7,.15);grid(D,'sunflower',3,2,-.36,.36,-.42,-.78);

// ---------- things to carry
const props=[];
class Prop{constructor(name,x,y,z,r){this.name=name;this.g=new T.Group();this.g.position.set(x,y,z);this.r=r;this.vel=V();this.spin=V();this.state='free';this.home=V(x,y,z);this.off=V();this.rot=new T.Quaternion();this.grip=V();scene.add(this.g);props.push(this)}handle(o=V()){return this.g.localToWorld(o.copy(this.grip))}}
const stool=(x,z,h)=>{put(box(.44,.035,.4,0xcf9c66),x,h,z,scene);for(const a of [-1,1])for(const b of [-1,1])put(box(.035,h,.035,0xb98450,'wash'),x+a*.17,h/2,z+b*.15,scene)};
stool(-.78,.2,.46);stool(.8,.2,.46);
const basket=new Prop('basket',-.78,.478,.2,.17);{const g=lathe('bask',[[0,0],[.13,0],[.145,.02],[.175,.17],[.185,.175],[.175,.18],[.16,.165],[.132,.025],[0,.02]],22),m=solid(g,paint(0xcb9861,'board',5,1.6),.005);m.material.side=T.DoubleSide;basket.g.add(m);const h=solid(new T.TorusGeometry(.165,.009,8,22,Math.PI),paint(0xa8743f),.003);h.position.y=.17;basket.g.add(h);basket.grip.set(0,.335,0);basket.inside=[]}
const can=new Prop('can',.34,0,.42,.14);{const c=0x86aab0,G=can.g,b=solid(new T.CylinderGeometry(.095,.108,.19,20),paint(c),.004);put(b,0,.095,0,G);put(solid(new T.TorusGeometry(.097,.007,6,22),paint(0x9dbcc1),.003),0,.19,0,G).rotation.x=Math.PI/2;
 const s=solid(new T.CylinderGeometry(.013,.028,.27,10),paint(c),.003);s.position.set(0,.15,-.185);s.rotation.x=-.92;G.add(s);const rose=solid(new T.CylinderGeometry(.038,.018,.04,16),paint(0x9dbcc1),.003);rose.position.set(0,.236,-.3);rose.rotation.x=-.92;G.add(rose);can.rose=new T.Object3D();can.rose.position.set(0,.25,-.32);G.add(can.rose);
 const h=solid(new T.TorusGeometry(.085,.0095,8,20,Math.PI),paint(0x5e8c92),.003);h.rotation.y=Math.PI/2;h.position.y=.19;G.add(h);can.grip.set(0,.272,0)}
const words=(w,h,draw,bg='#FBF3DF')=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const go=()=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle='#3B332B';x.lineWidth=7;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#3B332B';x.textBaseline='alphabetic';draw(x,w,h);t.needsUpdate=true};go();document.fonts?.load('italic 40px Fell').then(go,()=>{});return {t,go}};
[['carrot','Carrots','#B9531F','A quarter inch deep'],['beet','Beets','#8E2F3E','Half an inch deep'],['radish','Radishes','#A93240','Half an inch deep'],['lettuce','Lettuce','#6B6E2E','Barely covered']].forEach(([k,n,c,d],i)=>{const p=new Prop('seeds',.68+(i%2)*.16,.478,.13+(i>>1)*.13,.05),W=words(200,280,(x,w,h)=>{x.fillStyle=c;x.fillRect(7,7,w-14,64);x.fillStyle='#FFF9EC';x.font='italic 38px Fell,serif';x.textAlign='center';x.fillText(n,w/2,51);const im=new Image();im.onload=()=>{const s=Math.min(130/im.width,120/im.height);x.drawImage(im,w/2-im.width*s/2,86,im.width*s,im.height*s);W.t.needsUpdate=true};im.src=`art/pk_${k}.webp`;x.fillStyle='#3B332B';x.font='23px Fell,serif';x.fillText(d,w/2,242)});
 const f=new T.MeshBasicMaterial({map:W.t}),e=new T.MeshBasicMaterial({color:0xefe3c6}),m=new T.Mesh(new T.BoxGeometry(.1,.14,.012),[e,e,e,e,f,f]);m.add(new T.Mesh(hull(m.geometry,.0022),inkMat));m.position.y=.07;p.g.add(m);p.seed=k;p.grip.set(0,.09,0);p.g.rotation.y=-.2+i*.1});

// the garden sign
const sign=words(1000,620,(x,w,h)=>{x.textAlign='center';x.font='italic 78px Fell,serif';x.fillText('The garden',w/2,92);x.textAlign='left';x.font='39px Fell,serif';const vr=R.xr.isPresenting;(vr?['Squeeze to grip. Wiggle a root loose, then pull it up.','Toss your harvest in the basket. You can move the basket, too.','Hold a seed packet over a bare hole and tip it.','Tip the watering can. Dry soil drinks, then the plant grows.','Left stick: walk.   Right stick: turn in small steps.','Push the right stick forward to hop to a spot.','A or X: sit lower or stand taller.']:['Press and hold a plant to grip it. Wiggle, then pull up.','Let go near the basket to drop it in.','Click the watering can or seeds to carry them.','Press while carrying to pour or sow.','Drag the view to look. W, A, S, D to walk.']).forEach((l,i)=>x.fillText(l,56,172+i*62))});
{const G=new T.Group();const m=new T.Mesh(new T.BoxGeometry(1.0,.62,.03),[0,0,0,0,1,0].map(f=>f?new T.MeshBasicMaterial({map:sign.t}):paint(0xb98450)));m.position.y=1.25;G.add(m);put(box(.06,1.6,.05,0xa8743f),0,.75,-.04,G);G.position.set(-2.15,0,-2.65);G.rotation.y=.86;scene.add(G)}

// ---------- hands
const gloveM=0xc0633c,cuffM=0xdba845;
function glove(side){const G=new T.Group(),P=new T.Group();G.add(P);const cap=(r,l)=>memo('cap'+r+l,()=>new T.CapsuleGeometry(r,l,4,10));
 const palm=solid(memo('palm',()=>{const g=new T.SphereGeometry(1,20,16);g.scale(.043,.02,.05);return g}),paint(gloveM),.0028);palm.position.z=.012;P.add(palm);
 const cuff=solid(memo('cuff',()=>new T.CylinderGeometry(.031,.038,.075,18)),paint(cuffM),.0028);cuff.rotation.x=-Math.PI/2;cuff.position.z=.088;P.add(cuff);G.cuff=cuff;
 const F=[];[[-.031,.029,.0105],[-.0105,.034,.0112],[.0105,.032,.011],[.03,.025,.0098]].forEach(([x,l,r])=>{const a=new T.Group();a.position.set(x*side,.002,-.028);const m=solid(cap(r,l),paint(gloveM),.0024);m.rotation.x=Math.PI/2;m.position.z=-l/2-.002;a.add(m);const b=new T.Group();b.position.z=-l-.006;const n=solid(cap(r*.94,l*.72),paint(gloveM),.0024);n.rotation.x=Math.PI/2;n.position.z=-l*.36-.003;b.add(n);a.add(b);P.add(a);F.push([a,b])});
 const t=new T.Group();t.position.set(-.036*side,-.004,.008);const m=solid(cap(.012,.026),paint(gloveM),.0024);m.rotation.x=Math.PI/2;m.position.z=-.016;t.add(m);const u=new T.Group();u.position.z=-.034;const n=solid(cap(.011,.017),paint(gloveM),.0024);n.rotation.x=Math.PI/2;n.position.z=-.01;u.add(n);t.add(u);P.add(t);
 G.curl=0;G.set=c=>{F.forEach(([a,b],i)=>{a.rotation.x=-.14-c*1.15-i*.02;b.rotation.x=-.18-c*1.35;a.rotation.y=(1.5-i)*.05*side*(1-c)});t.rotation.set(-.15-c*.75,(.75-c*.35)*side,0);u.rotation.x=-.1-c*.7};G.set(0);G.traverse(o=>o.frustumCulled=false);return G}
class Hand{constructor(side){this.side=side;this.m=glove(side);scene.add(this.m);this.m.visible=false;this.pos=V();this.prev=V();this.vel=V();this.q=new T.Quaternion();this.down=false;this.was=false;this.hold=null;this.on=false;this.src=null;this.bz=0;this.tense=0}
 buzz(a,ms){const p=this.src?.gamepad?.hapticActuators?.[0];try{p?.pulse?p.pulse(clamp(a,0,1),ms):this.src?.gamepad?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:clamp(a,0,1),weakMagnitude:clamp(a,0,1)})}catch(e){}if(!R.xr.isPresenting&&a>.3)try{navigator.vibrate?.(ms)}catch(e){}}}
const hands=[new Hand(-1),new Hand(1)],mouse=new Hand(1);

// ---------- words on screen and in the air
const msg={a:'',b:''};let hintT=0,counts={};const board=words(900,230,(x,w,h)=>{x.textAlign='center';x.font='italic 66px Fell,serif';x.fillText(msg.a,w/2,96,w-60);x.font='40px Fell,serif';x.fillText(msg.b,w/2,168,w-60)});
const float=new T.Mesh(new T.PlaneGeometry(.5,.128),new T.MeshBasicMaterial({map:board.t,transparent:true,depthTest:false}));float.renderOrder=9;float.visible=false;scene.add(float);
function say(a,b='',s=4){hintT=s;msg.a=a;msg.b=b;board.go();const h=$('hint');h.hidden=R.xr.isPresenting;h.firstChild.textContent=a;h.lastChild.textContent=b}
function tally(){const e=Object.entries(counts);$('count').textContent='Basket: '+(e.map(([k,n])=>plural(n,k)).join(', ')||'empty')}

// ---------- little bits: soil, water, paint
const MAX=420,bitG=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),MAX),bits=[],dum=new T.Object3D(),col=new T.Color();bitG.frustumCulled=false;for(let i=0;i<MAX;i++)bitG.setColorAt(i,col.set(0xffffff));scene.add(bitG);
const fling=(p,n,cs,v=.8,r=.006,life=.8)=>{for(let i=0;i<n&&bits.length<MAX;i++)bits.push({p:p.clone().add(V(rnd(-.02,.02),0,rnd(-.02,.02))),v:V(rnd(-v,v)*.6,rnd(.35,1)*v*1.7,rnd(-v,v)*.6),r:rnd(.5,1.4)*r,c:cs[i%cs.length],life})},DIRT=[0x8a6245,0x5a3d2a,0x6f4c35];
const holeG=new T.CircleGeometry(1,16),holeM=new T.MeshBasicMaterial({color:0x3a261a}),wetM=()=>new T.MeshBasicMaterial({color:0x2c1a10,transparent:true,opacity:0,depthWrite:false}),moundG=(()=>{const g=new T.SphereGeometry(1,12,6,0,6.3,0,1.57);g.scale(1,.35,1);return g})();
function hole(s,r){s.state='hole';s.grow=0;s.hole=lie(new T.Mesh(holeG,holeM),s.y+.003);s.hole.position.x=s.x;s.hole.position.z=s.z;s.hole.scale.setScalar(r);scene.add(s.hole)}

// ---------- pulling: a root is held by the soil until you work it loose
function grab(h){let best=null,d=.11*(h===mouse?1.4:1);const p=V();for(const t of things){if(t.state=='basket'||t.held||t.state=='in'&&t.slot.grow<.99)continue;const q=t.handle(p).distanceTo(h.pos)*(t.state=='in'?1:.8);if(q<d){d=q;best=t}}
 let pd=.17;for(const q of props){if(q.held)continue;const k=q.handle(p).distanceTo(h.pos);if(k<pd&&(!best||k<d*.9)){pd=k;best=q}}
 if(!best){puff(1800,.04,.03);return}h.hold=best;best.held=h;h.g0=h.pos.clone();h.t0=0;
 if(best instanceof Prop){best.state='held';best.rot.copy(h.q).invert().multiply(best.g.quaternion);best.off.copy(best.handle(p)).sub(best.g.position).applyQuaternion(best.g.quaternion.clone().invert());thud(.7,.08);h.buzz(.35,30);if(best===can)say('Tip it to pour','Move along the row.');if(best.seed)say(`${best.seed=='lettuce'?'Lettuce':best.seed[0].toUpperCase()+best.seed.slice(1)} seeds`,'Tip the packet over a bare hole.')}
 else if(best.state=='in'){puff(3200,.09,.1);h.buzz(.3,25);if(best.K.need)say(best.z>1.3?'Ooh, a big one!':'Wiggle it side to side',best.z>1.3?'It’s holding on tight.':'Feel the soil let go.',6)}
 else{best.state='held';best.tip=null;h.buzz(.25,20)}}
function letgo(h){const o=h.hold;if(!o)return;h.hold=null;o.held=null;h.tense=0;if(o instanceof Prop){o.state='free';o.vel.copy(h.vel).multiplyScalar(.8);return}
 if(o.state=='in')return;o.state='free';o.vel.copy(h.vel).multiplyScalar(1.15);o.vel.clampLength(0,4.5);
 {const b=basket.g.position,c=o.g.position,v=o.vel.y,drop=c.y-(b.y+.17),q=v*v+19.6*drop;if(q>0){const s=Math.max(.12,(v+Math.sqrt(q))/9.8);if(Math.hypot(c.x+o.vel.x*s-b.x,c.z+o.vel.z*s-b.z)<.45){o.vel.x=(b.x-c.x)/s;o.vel.z=(b.z-c.z)/s;o.aim=true}}} /* a good toss gets a little help */o.spin.set(rnd(-4,4),rnd(-3,3),rnd(-4,4));if(h===mouse){const b=basket.g.position,c=o.g.position;const t=.55;o.vel.set((b.x-c.x)/t,(b.y+.2-c.y)/t+4.9*t,(b.z-c.z)/t);o.aim=true}}
const _a=V(),_b=V(),_q=new T.Quaternion(),UP=V(0,1,0),DN=V(0,-1,0);
function pull(t,h,dt){const off=_a.copy(h.pos).sub(h.g0),lat=Math.hypot(off.x,off.z),up=off.y,z3=t.z**2.6,mv=Math.hypot(h.vel.x,h.vel.z)*dt,K=t.K;
 if(lat>.42||up>.5&&t.loose<1){puff(4200,.08,.14);h.buzz(.5,30);say('It slipped!','Wiggle first, then pull.',2.5);h.hold=null;t.held=null;h.tense=0;return}
 if(K.need){if(t.loose<1&&lat<.2){const w=Math.floor(t.loose*8);t.loose=Math.min(1,t.loose+mv*(h===mouse?.42:1)/(K.need*z3));
   if(t.loose>=1){thud(t.z,.3);tone(300,{t:.03,len:.2,v:.05,type:'triangle'});h.buzz(1,70);fling(t.handle(_b).setY(t.slot.y),12,DIRT,.7);say('It’s loose!','Now pull it up.',4)}
   else if(Math.floor(t.loose*8)>w){thud(t.z*(1.2-t.loose*.4),.17);h.buzz(.45+.35*Math.min(1,t.z-.6),35);fling(_b.set(t.slot.x,t.slot.y,t.slot.z),4,DIRT,.5)}
   else if((h.bz-=dt)<0&&mv>0){h.bz=.045;h.buzz(clamp(mv/dt*.5,.05,.45)*(.6+.4*t.z),40)}}
  h.tense=t.loose<1?clamp(up/.12,0,1):0;if(h.tense>.25&&(h.bz-=dt)<0){h.bz=.05;h.buzz(.15+.5*h.tense,45)}
  if(grind&&ac){grind.g.setTargetAtTime(t.loose<1?clamp(mv/dt*.22+h.tense*.05,0,.16):clamp(up*.9,0,.1),ac.currentTime,.03);grind.f.setTargetAtTime(420/t.z,ac.currentTime,.05)}}
 else{h.tense=clamp(up/.05+lat/.07,0,1);if(h.tense>.2&&(h.bz-=dt)<0){h.bz=.05;h.buzz(.1+.35*h.tense,40)}}
 t.lean.x+=(clamp(off.x*3.4,-.5,.5)-t.lean.x)*Math.min(1,dt*18);t.lean.z+=(clamp(off.z*3.4,-.5,.5)-t.lean.z)*Math.min(1,dt*18);
 const want=K.need?t.loose*.012*t.z+(t.loose<1?h.tense*.007:up*.62):h.tense*.012;t.rise+=(want-t.rise)*Math.min(1,dt*22);
 if(K.need?t.loose>=1&&up>.05+t.len*.32:lat+Math.max(0,up)>.06)free(t,h)}
function free(t,h){const s=t.slot,p=_b.set(s.x,s.y,s.z).clone();t.state='held';t.tip=null;t.g.scale.setScalar(1);h.tense=0;if(grind&&ac)grind.g.setTargetAtTime(0,ac.currentTime,.02);s.parts=s.parts.filter(q=>q!==t);
 if(t.K.need){pop(t.z);h.buzz(1,60+90*t.z);if(t.z>1.25)setTimeout(()=>h.buzz(.8,120),150);fling(p,Math.round(20*t.z*t.z),DIRT,1.1*t.z,.007,1);hole(s,t.kind=='lettuce'?.05:t.kind=='carrot'?.03*t.z:.042*t.z);
  if(t.z>1.25){chime(4);giants++;flutter(p);say(`A giant ${t.K.one}!`,t.kind=='carrot'?`${Math.round(t.len*39.4)} inches long. Worth the wiggle.`:'Worth the wiggle.',4)}else{chime(2);say(t.kind=='carrot'?`A ${Math.round(t.len*39.4)}-inch carrot!`:`Got a ${t.K.one}!`,'Toss it in the basket.',3)}}
 else{puff(3000,.07,.2);tone(520,{len:.1,v:.08,to:880});h.buzz(.8,45);fling(t.g.position,5,[0x8b8c42,t.K.c],.4,.005,.6);say(`Picked a ${t.K.one}!`,'Toss it in the basket.',2.5);if(!s.parts.length)setTimeout(()=>{s.stalk?.removeFromParent();s.stalk=null;hole(s,.05)},2500)}}
const moths=[];function flutter(p){for(let i=0;i<4;i++){const G=new T.Group(),c=[0xebb23c,0xc8602f,0xf5ebd5,0x7fa3aa][i],w=[-1,1].map(s=>{const m=new T.Mesh(memo('wing'+s,()=>{const g=new T.PlaneGeometry(.036,.05);g.translate(s*.018,0,0);return g}),cut(c,'petal'));m.rotation.x=-1.2;const q=new T.Group();q.add(m);G.add(q);return q});G.position.copy(p).add(V(rnd(-.1,.1),.05,rnd(-.1,.1)));G.w=w;G.a=rnd(0,6);G.t=0;scene.add(G);moths.push(G)}}

// falling, landing, and the basket
function floor(p){for(const b of beds)if(Math.abs(p.x-b.x)<b.w/2+.05&&Math.abs(p.z-b.z)<b.l/2+.05&&p.y>b.top-.12)return b.top;for(const s of [-.78,.8])if(Math.abs(p.x-s)<.22&&Math.abs(p.z-.2)<.2&&p.y>.38)return .478;return 0}
function physics(o,r,dt){o.vel.y-=9.8*dt;const p=o.g.position,y0=p.y;p.addScaledVector(o.vel,dt);const f=floor(V(p.x,y0,p.z))+r;if(p.y<f){p.y=f;if(o.vel.y<-1){thud(.9,clamp(-o.vel.y*.04,.03,.16));o.vel.y*=-.25}else o.vel.y=0;o.vel.x*=.7;o.vel.z*=.7;return true}return false}
function collect(t){const h=basket.held;t.state='basket';basket.g.attach(t.g);const n=basket.inside.length,a=n*2.4,q=Math.min(.1,.03+n*.007);t.g.position.set(Math.cos(a)*q,.045+Math.min(.15,n*.009),Math.sin(a)*q);t.g.rotation.set(rnd(1.1,1.9),a,rnd(-.4,.4));basket.inside.push(t);if(basket.inside.length>22)basket.inside.shift().drop();counts[t.kind]=(counts[t.kind]||0)+1;tally();thud(.8,.14);tone([523,587,659,784,880][n%5],{t:.03,len:.3,v:.07,type:'triangle'});h?.buzz(.6,50);basket.bump=1}

// ---------- every frame
let time=0,bird=4,pouring=0,tele=null;const spot=lie(new T.Mesh(new T.RingGeometry(.16,.21,28),new T.MeshBasicMaterial({color:0xfbf3df})),.03);spot.visible=false;scene.add(spot);
const blocked=(x,z)=>beds.some(b=>Math.abs(x-b.x)<b.w/2+.13&&Math.abs(z-b.z)<b.l/2+.13)||z<-7.2||z>5||Math.abs(x)>7.3;
const head=o=>cam.getWorldPosition(o);
function walk(dx,dz){const c=head(_a),x=c.x+dx,z=c.z+dz;if(!blocked(x,z)){rig.position.x+=dx;rig.position.z+=dz}else if(!blocked(x,c.z))rig.position.x+=dx;else if(!blocked(c.x,z))rig.position.z+=dz}
function useHand(h,dt){h.vel.lerp(_a.copy(h.pos).sub(h.prev).divideScalar(Math.max(dt,.001)),.5);h.prev.copy(h.pos);if(h.down&&!h.was){audio();grab(h)}if(!h.down&&h.was)letgo(h);h.was=h.down;
 const o=h.hold;h.m.position.copy(h.pos);h.m.quaternion.copy(h.q);
 if(o&&!(o instanceof Prop)&&o.state=='in'){pull(o,h,dt);if(h.hold===o&&o.state=='in'){o.handle(_b);h.m.position.lerp(_b,.85)}} // your hand stays with the plant while the soil holds on
 const c=h.hold?(h.hold instanceof Prop?.78:.72):h.down?.95:.12;h.m.curl+=(c-h.m.curl)*Math.min(1,dt*18);h.m.set(h.m.curl)}
const ref=V();
function tick(ms,frame){const now=ms/1000,dt=clamp(now-time,.001,.04);time=now;const xr=R.xr.isPresenting;
 if(xr){const ses=R.xr.getSession(),space=R.xr.getReferenceSpace();rig.updateMatrixWorld();let used=[0,0];
  for(const s of ses.inputSources){const i=s.handedness=='left'?0:1,h=hands[i];if(s.handedness=='none')continue;h.src=s;let ok=false;
   if(s.hand&&frame.getJointPose){const J=n=>frame.getJointPose(s.hand.get(n),space),a=J('index-finger-tip'),b=J('thumb-tip'),w=J('wrist'),k=J('middle-finger-phalanx-proximal');if(a&&b&&w&&k){const P=q=>V(q.transform.position.x,q.transform.position.y,q.transform.position.z),A=P(a),B=P(b),W=P(w),M=P(k),d=A.distanceTo(B);h.down=h.was?d<.045:d<.022;h.pos.copy(M).lerp(W,.35);const o=w.transform.orientation;h.q.set(o.x,o.y,o.z,o.w);ok=true}}
   else if(s.gripSpace){const g=frame.getPose(s.gripSpace,space),r=frame.getPose(s.targetRaySpace,space);if(g&&r){h.pos.set(g.transform.position.x,g.transform.position.y,g.transform.position.z);const o=r.transform.orientation;h.q.set(o.x,o.y,o.z,o.w);const b=s.gamepad?.buttons||[];h.down=(b[0]?.value||0)>.4||(b[1]?.value||0)>.4;ok=true;
     const ax=s.gamepad?.axes||[],x=ax[2]||0,y=ax[3]||0;if(i==0&&Math.hypot(x,y)>.18){cam.getWorldDirection(_a);const a=Math.atan2(_a.x,_a.z),v=1.15*dt;walk((-Math.sin(a)*y-Math.cos(a)*x)*v,(-Math.cos(a)*y+Math.sin(a)*x)*v)}
     if(i==1){if(Math.abs(x)>.65&&!h.snap&&Math.abs(y)<.6){h.snap=true;const c=head(V()),t=-Math.sign(x)*Math.PI/6;rig.position.sub(c).applyAxisAngle(UP,t).add(c);rig.rotation.y+=t}if(Math.abs(x)<.3)h.snap=false;
      if(y<-.6){_a.set(0,-.25,-1).applyQuaternion(h.q).applyQuaternion(rig.quaternion);const p=rig.localToWorld(_b.copy(h.pos)),k=_a.y<-.05?p.y/-_a.y:9;const X=p.x+_a.x*Math.min(k,5),Z=p.z+_a.z*Math.min(k,5);tele=blocked(X,Z)?null:V(X,0,Z);spot.visible=!!tele;if(tele)spot.position.set(X,.03,Z)}else if(tele){const c=head(V());rig.position.x+=tele.x-c.x;rig.position.z+=tele.z-c.z;tele=null;spot.visible=false;tone(420,{len:.08,v:.05})}else spot.visible=false}
     const ab=b[4]?.pressed;if(ab&&!h.ab){rig.position.y=rig.position.y>.05?0:.32;tone(500,{len:.08,v:.05})}h.ab=ab}}
   if(ok){used[i]=1;rig.localToWorld(h.pos);h.q.premultiply(rig.quaternion);if(!h.on){h.prev.copy(h.pos);h.on=true}h.m.visible=true;useHand(h,dt)}}
  hands.forEach((h,i)=>{if(!used[i]){if(h.hold)letgo(h);h.on=h.m.visible=false;h.was=h.down=false}})}
 else desk(dt);
 // things in the soil, in your hand, and in the air
 for(const t of [...things]){if(t.state=='in'){if(!t.held){t.lean.multiplyScalar(1-Math.min(1,dt*9));t.rise+=(t.loose*.012*t.z-t.rise)*Math.min(1,dt*10)}if(!t.slot.stalk){const s=t.slot;t.g.position.set(s.x,s.y+.004+t.rise,s.z);t.g.rotation.set(t.lean.z+Math.sin(time*1.4+s.x*9)*.012,0,-t.lean.x+Math.sin(time*1.1+s.z*7)*.014)}else{const k=.12+.88*t.slot.grow;t.g.rotation.set(t.lean.z,0,-t.lean.x);t.g.position.set(t.slot.x+(t.base.x-t.slot.x)*k+t.lean.x*.05,t.slot.y+(t.base.y-t.slot.y)*k+t.rise,t.slot.z+(t.base.z-t.slot.z)*k+t.lean.z*.05)}}
  else if(t.state=='held'){const h=t.held,L=Math.max(.05,t.len+t.grip);t.at??=t.g.position.clone();if(!t.tip){t.tip=h.pos.clone().addScaledVector(UP,-L);t.tv=V()}t.tv.y-=9.8*dt;t.tv.multiplyScalar(1-2.2*dt);t.tip.addScaledVector(t.tv,dt);const d=_a.copy(t.tip).sub(h.pos),n=d.length()||1,q=V().copy(h.pos).addScaledVector(d,L/n);t.tv.add(_b.copy(q).sub(t.tip).divideScalar(dt).multiplyScalar(.9));t.tip.copy(q); // it hangs and swings from your fingers
    _q.setFromUnitVectors(DN,_a.copy(t.tip).sub(h.pos).normalize());t.g.quaternion.slerp(_q,Math.min(1,dt*16));t.g.position.lerp(_b.set(0,-t.grip*.6,0).applyQuaternion(t.g.quaternion).add(h.pos),Math.min(1,dt*26))}
  else if(t.state=='free'){if(physics(t,.03,dt)){t.spin.multiplyScalar(.6);t.aim=false}t.g.rotation.x+=t.spin.x*dt;t.g.rotation.y+=t.spin.y*dt;t.g.rotation.z+=t.spin.z*dt;const b=basket.g.position,p=t.g.position;if(Math.hypot(p.x-b.x,p.z-b.z)<(t.aim?.24:.19)&&p.y<b.y+.26&&p.y>b.y&&t.vel.y<=.5)collect(t)}}
 for(const o of props){if(o.held){const h=o.held;_q.copy(h.q).multiply(o.rot);if(o===basket){const e=new T.Euler().setFromQuaternion(_q,'YXZ');_q.setFromAxisAngle(UP,e.y)}if(h===mouse){_q.setFromAxisAngle(UP,yaw+(o===can?-.5:0));if(h.use)_q.multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),o===can?-.75:-2.3))}o.g.quaternion.slerp(_q,Math.min(1,dt*18));o.g.position.lerp(_a.copy(o.off).applyQuaternion(o.g.quaternion).negate().add(h.pos),Math.min(1,dt*24))}
  else{if(physics(o,0,dt)){const e=new T.Euler().setFromQuaternion(o.g.quaternion,'YXZ');o.g.quaternion.slerp(_q.setFromAxisAngle(UP,e.y),Math.min(1,dt*9))}if(o.g.position.y<-1)o.g.position.copy(o.home)}}
 if(basket.bump){basket.bump=Math.max(0,basket.bump-dt*4);const s=1+Math.sin(basket.bump*Math.PI)*.07;basket.g.scale.set(s,2-s,s)}
 // pouring: many small drops
 can.g.updateMatrixWorld();const ro=can.rose.getWorldPosition(V()),bk=can.g.localToWorld(V(0,.2,0));
 if(can.held&&ro.y<bk.y-.005){pouring+=dt*70;const f=_a.copy(ro).sub(bk).setY(0).normalize().clone();while(pouring>1){pouring--;if(bits.length<MAX)bits.push({p:ro.clone().add(V(rnd(-.03,.03),0,rnd(-.03,.03))),v:f.clone().multiplyScalar(.5).add(V(rnd(-.12,.12),-.2,rnd(-.12,.12))),r:.0042,c:Math.random()<.5?0x9cc3cd:0xd6e6e8,life:1.4,water:1});if(Math.random()<.5)plip()}if((can.held.bz-=dt)<0){can.held.bz=.07;can.held.buzz(rnd(.05,.16),30)}}
 // sowing
 for(const h of [...hands,mouse]){const o=h.hold;if(!o?.seed)continue;const tip=_a.set(0,1,0).applyQuaternion(o.g.quaternion).y<.45||h.vel.length()>.9&&h!==mouse;if(tip)for(const s of slots)if(s.state=='hole'&&Math.hypot(s.x-o.g.position.x,s.z-o.g.position.z)<.13&&o.g.position.y-s.y<.6){s.state='sown';s.kind=o.seed;const m=new T.Mesh(moundG,paint(0x7a5438));m.position.set(s.x,s.y,s.z);m.scale.setScalar(.001);scene.add(m);s.mound=m;s.hole.removeFromParent();for(let i=0;i<4;i++)bits.push({p:o.g.position.clone().add(V(rnd(-.02,.02),.02,rnd(-.02,.02))),v:V(0,-.3,0),r:.005,c:0xe9ddb8,life:.6});tone(rnd(600,900),{t:.18,len:.12,v:.07,type:'triangle'});h.buzz(.4,30);say('Planted!','Now give it some water.',3);break}}
 // soil drinks, plants grow
 for(const s of slots){if(s.mound){const k=s.mound.scale.x;s.mound.scale.setScalar(k+(.045-k)*Math.min(1,dt*8))}if(s.wetM){s.wetM.material.opacity=clamp(s.wet,0,1)*.45}s.wet=Math.max(0,s.wet-dt*.16);
  if(s.go>0){const d=Math.min(s.go,dt*.24);s.go-=d;s.grow=Math.min(1,s.grow+d);size(s);if(s.go<=.0001){s.go=0;tone([523,659,784][Math.min(2,Math.floor(s.grow*3))],{len:.35,v:.05,type:'triangle'});if(s.grow>=.99){s.grow=1;size(s);s.state='plant';fling(_b.set(s.x,s.y+.12,s.z),10,[KIND[s.kind].c,0xbdb862,0xebb23c],.5,.006,.9)}}}
  else if(s.state=='sown'&&s.wet>.75||s.state=='growing'&&s.grow<.99&&s.wet>.75){if(s.state=='sown'){s.state='growing';s.grow=.02;sprout(s);s.mound?.removeFromParent();s.mound=null}s.go=.34;s.wet=.15}}
 // drops and crumbs
 for(const b of bits){b.life-=dt;b.v.y-=(b.water?7:6)*dt;b.p.addScaledVector(b.v,dt);if(b.water){const f=floor(b.p);if(b.p.y<f+.005){b.life=0;for(const s of slots){const d=Math.hypot(s.x-b.p.x,s.z-b.p.z);if(d<.13&&f>.3){s.wet=Math.min(1,s.wet+.035);if(!s.wetM){s.wetM=lie(new T.Mesh(holeG,wetM()),s.y+.0015);s.wetM.position.x=s.x;s.wetM.position.z=s.z;s.wetM.scale.setScalar(.12);scene.add(s.wetM)}}}}}}
 for(let i=bits.length;i--;)if(bits[i].life<=0)bits.splice(i,1);for(let i=0;i<MAX;i++){const b=bits[i];if(b){dum.position.copy(b.p);dum.scale.set(b.r,b.r*(b.water?2:1),b.r)}else dum.scale.setScalar(0);dum.updateMatrix();bitG.setMatrixAt(i,dum.matrix);if(b)bitG.setColorAt(i,col.set(b.c))}bitG.instanceMatrix.needsUpdate=true;bitG.instanceColor.needsUpdate=true;
 for(let i=moths.length;i--;){const m=moths[i];m.t+=dt;m.position.x+=Math.sin(m.t*2+m.a)*.2*dt;m.position.z+=Math.cos(m.t*1.7+m.a)*.2*dt;m.position.y+=(.17+Math.sin(m.t*6)*.12)*dt;const f=Math.sin(m.t*26)*.9;m.w[0].rotation.z=f;m.w[1].rotation.z=-f;m.rotation.y=m.t*.6+m.a;if(m.t>9){m.removeFromParent();moths.splice(i,1)}}
 if(![...hands,mouse].some(h=>h.hold?.state=='in')&&grind&&ac)grind.g.setTargetAtTime(0,ac.currentTime,.04);
 if(hintT>0){hintT-=dt;if(xr){float.visible=true;const c=head(_a).clone();cam.getWorldDirection(_b);const p=c.addScaledVector(_b,1.15);p.y+=.23;float.position.lerp(p,float.t?Math.min(1,dt*4):1);float.t=1;float.lookAt(head(_a));float.material.opacity=clamp(hintT*2,0,1)}if(hintT<=0){float.visible=false;float.t=0;$('hint').hidden=true}}
 if((bird-=dt)<0){bird=rnd(5,13);chirp()}
 R.render(scene,cam)}

// ---------- on a computer or phone: look, walk, and one hand
const keys={},ptr={x:innerWidth/2,y:innerHeight*.6,down:false,look:false},ray=new T.Raycaster(),v2=new T.Vector2();let playing=false,plane=null;
function size_(){cam.aspect=innerWidth/innerHeight;cam.fov=innerWidth<innerHeight?76:62;cam.updateProjectionMatrix();R.setSize(innerWidth,innerHeight,false)}addEventListener('resize',()=>{if(!R.xr.isPresenting)size_()});size_();
function aim(){v2.set(ptr.x/innerWidth*2-1,1-ptr.y/innerHeight*2);ray.setFromCamera(v2,cam);return ray.ray}
function near(r){let best=null,d=1;const p=V(),q=V();for(const t of things){if(t.state=='basket'||t.held||t.state=='in'&&t.slot.grow<.99)continue;t.handle(p);const m=p.distanceTo(r.origin);if(m>2.3)continue;const k=r.distanceToPoint(p)/(t.kind=='tomato'||t.kind=='marigold'?.05:.085);if(k<d){d=k;best=t}}for(const o of props){if(o.held)continue;o.g.getWorldPosition(p).y+=.1;const m=p.distanceTo(r.origin);if(m>2.6)continue;const k=r.distanceToPoint(p)/(o.r+.02);if(k<d){d=k;best=o}}return best}
function desk(dt){const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),s=(keys.d?1:0)-(keys.a?1:0);yaw+=((keys.arrowleft||keys.q?1:0)-(keys.arrowright||keys.e?1:0))*1.5*dt;cam.rotation.set(pitch,yaw,0,'YXZ');const v=1.5*dt;if(f||s)walk((-Math.sin(yaw)*f+Math.cos(yaw)*s)*v,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*v);cam.updateMatrixWorld();rig.updateMatrixWorld(true);if(!playing){mouse.m.visible=false;return}
 const h=mouse,r=aim(),o=h.hold;h.m.visible=true;
 if(o&&plane){const p=r.intersectPlane(plane,V());if(p)h.pos.lerp(p,Math.min(1,dt*30))}
 else if(o instanceof Prop){const p=r.intersectPlane(new T.Plane(UP,-(BED+(o===can?.42:.34))),V())||r.at(1,V());if(p.distanceTo(r.origin)>1.35)r.at(1.1,p);h.pos.lerp(p,Math.min(1,dt*16));h.use=ptr.down&&h.t0>.2}
 else{const t=near(r);let p;if(t)p=t instanceof Prop?t.handle(V()):t.handle(V());else{p=r.intersectPlane(new T.Plane(UP,-BED-.05),V());if(!p||p.distanceTo(r.origin)>1.7)p=r.at(1.05,V())}h.pos.lerp(p,Math.min(1,dt*20));h.near=t}
 h.t0+=dt;h.q.setFromEuler(new T.Euler(-.04,yaw+.5,-.1,'YXZ'));useHand(h,dt);h.m.scale.setScalar(1.18);h.m.cuff.scale.y=.5}
canvas.addEventListener('pointerdown',e=>{if(!playing)return;audio();canvas.focus();canvas.setPointerCapture(e.pointerId);ptr.x=e.clientX;ptr.y=e.clientY;ptr.down=true;ptr.sx=e.clientX;ptr.sy=e.clientY;const h=mouse;cam.updateMatrixWorld();
 if(h.hold instanceof Prop){h.t0=0;ptr.carry=true;return}const t=near(aim());if(t){h.pos.copy(t.handle(V()));h.prev.copy(h.pos);if(t instanceof Prop){h.hold=null;grabThis(h,t);ptr.fresh=true}else{h.down=true;const n=cam.getWorldDirection(V()).setY(0).normalize();plane=new T.Plane().setFromNormalAndCoplanarPoint(n,h.pos)}}else ptr.look=true});
function grabThis(h,t){h.pos.copy(t.handle(V()));h.was=h.down=true;grab(h);h.t0=0;plane=null}
canvas.addEventListener('pointermove',e=>{if(ptr.look){yaw+=(e.clientX-ptr.x)*.0034;pitch=clamp(pitch+(e.clientY-ptr.y)*.0034,-1.35,.7)}ptr.x=e.clientX;ptr.y=e.clientY});
const up=e=>{const still=Math.hypot(e.clientX-ptr.sx,e.clientY-ptr.sy)<8,h=mouse;if(plane){h.down=false;plane=null}else if(h.hold instanceof Prop){if(ptr.fresh)ptr.fresh=false;else if(still&&h.t0<.22){h.was=h.down=true;h.down=false}}ptr.down=ptr.look=ptr.carry=false;h.use=false};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(!playing)return;keys[e.key.toLowerCase()]=1;if(/^Arrow| /.test(e.key))e.preventDefault()});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
document.querySelectorAll('#pad button').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();keys[b.dataset.k]=1};b.onpointerup=b.onpointerleave=b.onpointercancel=()=>delete keys[b.dataset.k]});

// ---------- the way in
$('how').textContent=matchMedia('(hover:none)').matches?'Drag to look around and use the arrows to walk. Press and hold a carrot’s leaves, wiggle side to side, then pull up.':'Drag to look around and press W, A, S and D to walk. Press and hold a carrot’s leaves, wiggle side to side, then pull up.';
function begin(){playing=true;$('intro').hidden=true;$('count').hidden=false;$('pad').classList.add('on');audio();sign.go();say('Pick a carrot, any carrot','Press and hold its leaves, wiggle, then pull up.',9)}
$('walk').onclick=begin;$('walk').className='go';
(async()=>{let ok=false;try{ok=await navigator.xr?.isSessionSupported('immersive-vr')}catch(e){}
 if(ok){$('vr').hidden=false;$('walk').className='';$('how').textContent='Squeeze to grip a carrot’s leaves, wiggle it until the soil lets go, then pull it up. You’ll feel it in your hands.';$('vr').onclick=async()=>{audio();try{const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});rig.position.set(0,0,.05);rig.rotation.y=0;cam.position.set(0,0,0);await R.xr.setSession(s);$('intro').hidden=true;$('hint').hidden=true;mouse.m.visible=false;sign.go();say('Reach for a carrot','Squeeze its leaves, wiggle, then pull up.',9);s.addEventListener('end',()=>{$('intro').hidden=false;rig.position.y=0;rig.rotation.y=0;cam.position.set(0,1.5,0);playing=false;$('count').hidden=true;size_()})}catch(e){$('why').textContent='The headset view couldn’t start here. ('+e.message+')'}}}
 else $('why').textContent='To step inside with your hands, open this page in your headset’s browser.'})();
tally();R.setAnimationLoop(tick);
if(new URLSearchParams(location.search).has('test'))window.GARDEN={things,slots,props,hands,mouse,rig,cam,basket,can,counts,V,near,aim,set:(y,p)=>{yaw=y;pitch=p}};
