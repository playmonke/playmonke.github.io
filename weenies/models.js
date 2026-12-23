/* Weenies: the characters. Plain three.js, shared by the concept pictures and later the game. */
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const mat=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.6,...o});
const mesh=(g,m,p,parent)=>{const o=new T.Mesh(g,m);if(p)o.position.copy(p);o.castShadow=o.receiveShadow=true;o.userData.t=self.TAG;parent&&parent.add(o);return o};
const tube=(pts,r,m,parent,seg=24)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),seg,r,10),m,null,parent);
const ball=(r,m,p,s,parent)=>{const o=mesh(new T.SphereGeometry(r,32,24),m,p,parent);if(s)o.scale.set(...s);return o};

/* ---------- weenie skin: grill marks painted on a canvas ---------- */
function skinTex(base,mark,seed,freck){const ky=base+mark;if(self.TXC&&self.TXC[ky])return self.TXC[ky];const R=rng(seed),c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,1024,1024);
 for(let i=0;i<260;i++){x.globalAlpha=.05;x.fillStyle=R()<.5?'#ffb27a':'#7c2413';x.beginPath();x.ellipse(R()*1024,R()*1024,20+R()*70,14+R()*40,R()*3,0,7);x.fill()}
 x.globalAlpha=.16;x.fillStyle='#6d1d10';x.fillRect(0,0,1024,60);x.fillRect(0,964,1024,60);
 /* slanted grill marks round the back and sides; u=.25 is his face, kept clear */
 x.lineCap='round';for(let i=0;i<9;i++){const y=60+i*108;for(const[u0,u1]of i>=6?[[90,420],[600,930]]:[[470,830]]){for(const[w,a,col]of[[44,.25,mark],[26,.55,mark],[13,.6,'#2c0d07']]){x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(u0,y);x.lineTo(u1,y+70);x.stroke()}}}
 if(freck)for(let i=0;i<46;i++){const s=i%2?1:-1;x.globalAlpha=.75;x.fillStyle='#a3643a';x.beginPath();x.arc(256+s*(62+R()*105),455+R()*95,4+R()*5,0,7);x.fill()}
 x.globalAlpha=1;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;(self.TXC=self.TXC||{})[ky]=t;return t}

/* kind: noodle | chonk | dweeb.  p = panic 0..1.  o.run = stride phase, o.hang = being held */
const KIND={
 noodle:{h:1.46,r:.205,bend:.17,base:'#d9764a',mark:'#6a2512',eye:.155,gap:.135,ey:.72,limb:.027,leg:.42,arm:.42},
 chonk:{h:1.0,r:.30,bend:.06,base:'#e08a58',mark:'#74290f',eye:.095,gap:.185,ey:.68,limb:.062,leg:.20,arm:.22},
 dweeb:{h:1.18,r:.235,bend:.11,base:'#cc6040',mark:'#5a1a0e',eye:.135,gap:.155,ey:.70,limb:.032,leg:.34,arm:.36},
 foot:{h:2.05,r:.175,bend:.17,s:1,base:'#dd7f55',mark:'#6a2512',eye:.15,gap:.128,ey:.80,limb:.025,leg:.40,arm:.50,mt:.60},
 derp:{h:1.12,r:.255,bend:.10,base:'#d06a45',mark:'#5e2010',eye:.15,gap:.158,ey:.70,limb:.034,leg:.32,arm:.38,odd:1},
 brat:{h:1.14,r:.27,bend:.09,base:'#e0b689',mark:'#7d4a22',eye:.125,gap:.15,ey:.71,limb:.036,leg:.30,arm:.36,brace:1,freck:1}};
function weenie(kind,p=0,o={}){const K=KIND[kind],g=new T.Group(),R=rng(o.seed||7),skin=mat('#fff',{map:skinTex(K.base,K.mark,o.seed||7,K.freck),roughness:.34,clearcoat:.65,clearcoatRoughness:.28,sheen:.3}),limb=mat(K.base,{roughness:.4,clearcoat:.5,clearcoatRoughness:.3});limb.color.multiplyScalar(.93);
 const body=new T.Group();g.add(body);const y0=K.leg,h=K.h,r=K.r,lean=o.lean||0,bd=K.bend*(o.flip?-1:1);
 const mid=t=>V((K.s?bd*Math.sin(t*Math.PI*1.9+.3)*1.05:bd*Math.sin(t*Math.PI)-bd*.5)+(o.wob||0)*Math.sin(t*5)*.06,y0+t*h,lean*t*t*h*.5+(-.10*Math.sin(t*Math.PI)*r));
 const prof=t=>{const e=r/h,cap=t<e?Math.sqrt(1-(1-t/e)**2):t>1-e?Math.sqrt(1-(1-(1-t)/e)**2):1;return r*cap*(1+.035*Math.sin(t*9+1)+(kind=='chonk'?.06*Math.sin(t*Math.PI):0))};
 {const N=self.LOW?9:self.MID?22:72,M=self.LOW?8:self.MID?20:48,ps=[],uv=[],ix=[];for(let i=0;i<=N;i++){let t=i/N;t=.5-.5*Math.cos(t*Math.PI);const c=mid(t),q=prof(t);for(let j=0;j<=M;j++){const a=j/M*Math.PI*2;ps.push(c.x+Math.cos(a)*q,c.y,c.z+Math.sin(a)*q);uv.push(j/M,1-t)}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(ps,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);G.computeVertexNormals();/* close the seam */const n=G.attributes.normal;for(let i=0;i<=N;i++){const a=i*(M+1),b=a+M;const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
  mesh(G,skin,null,body)}
 /* the little twisted knot of casing on top */
 const top=mid(1),knot=new T.Group();knot.position.copy(top).add(V(0,-.012,0));body.add(knot);
 for(let i=0;i<7;i++){const a=i/7*6.28;tube([V(Math.cos(a)*r*.34,-.022,Math.sin(a)*r*.34),V(Math.cos(a+.5)*.03,.018,Math.sin(a+.5)*.03),V(Math.cos(a+1.2)*.028,.075,Math.sin(a+1.2)*.028)],.016,limb,knot,10)}
 /* a point on his front: t up, s sideways (radians) */
 const at=(t,s,out=0)=>{const c=mid(t),q=prof(t)+out;return V(c.x+Math.sin(s)*q,c.y,c.z+Math.cos(s)*q)},put=(m,t,s,out)=>{m.position.copy(at(t,s,out));m.rotation.y=s;return m};
 const white=mat('#fffaf0',{roughness:.18,clearcoat:1}),black=mat('#1d100c',{roughness:.12,clearcoat:1}),dark=mat('#3a0d0c',{roughness:.6}),red=mat('#e0645a',{roughness:.35,clearcoat:.6}),brow=mat('#4a170d',{roughness:.6});
 const es=K.eye*(1+p*.42),gap=Math.asin(Math.min(.98,(K.gap+p*.018)/r)),face=new T.Group();body.add(face);const lk=o.look||[0,0];
 for(const s of[-1,1]){const e=new T.Group(),k=es*(K.odd?(s>0?1.25:.80):s>0?1:1-.10*p-.04);put(e,K.ey+p*.02,s*gap,K.eye*.1);e.rotation.y=s*gap*.55;e.scale.setScalar(k);face.add(e);const w=ball(1,white,null,[1,1.12,.72],e);
  const pr=lerp(kind=='chonk'?.66:.46,.20,p),j=p*.12,px=(K.odd?-s*(.42-p*.1):lk[0]*.45-s*.14*(1-p))+(R()-.5)*j,py=lk[1]*.45+(R()-.5)*j,z=.72*Math.sqrt(Math.max(.05,1-px*px-(py/1.12)**2));const pu=ball(pr,black,V(px,py,z-.02),[1,1.06,.22],e);pu.lookAt(e.localToWorld(V(px*2.2,py*2.2,z*2.6)));pu.quaternion.setFromUnitVectors(V(0,0,1),V(px,py/1.2,z*1.6).normalize());
  ball(pr*.26,new T.MeshBasicMaterial({color:'#fff'}),V(px-pr*.32,py+pr*.36,z+pr*.2),null,e);
  if(p>.55){/* bloodshot worry lines */for(let i=0;i<4;i++){const a=(s>0?-.7:2.4)+i*.5,q=.93;tube([V(Math.cos(a)*q,Math.sin(a)*q*1.1,.28),V(Math.cos(a+.12)*q*.82,Math.sin(a+.12)*q*.9,.47),V(Math.cos(a-.05)*q*.64,Math.sin(a-.05)*q*.7,.59)],.016,red,e,8)}}
  if(K.odd&&s<0)continue;const by=K.odd?1.42+p*.3:1.12+.34+p*.36,tilt=lerp(.05,.62,p);const b=K.odd?tube([V(-1.95,-.38,-.1),V(-1.2,-.12+p*.25,.1),V(-.75,-.22,.1),V(-.1,.10+p*.25,.1),V(.65,-.15,0)],.10,brow,e,24):tube([V(-.5,0,0),V(0,.12+p*.05,.1),V(.5,0,0)],.085,brow,e,12);b.position.set(-s*.02,by,.3);b.rotation.z=K.odd?.04:-s*tilt}
 /* mouth */
 const mt=K.mt?K.mt:kind=='noodle'?.42:kind=='chonk'?.40:.41,mo=new T.Group();face.add(mo);
 if(p<.3){const w=r*(kind=='chonk'?.42:.62),pts=[];for(let i=0;i<=10;i++){const u=i/10*2-1;pts.push(at(mt+.075*u*u-(p>.12?.0:.02),Math.asin(clamp(u*w/r,-.95,.95)),.004))}if(p>.12){pts.forEach((q,i)=>{q.y=at(mt+.02,0).y+Math.sin(i*1.9)*.014})}tube(pts,.017,dark,mo,30);
  if(K.odd){const th=mesh(new T.CapsuleGeometry(.036,.05,6,12),white,null,mo);th.scale.set(1,1,.5);put(th,mt+.03,.34,.012);th.rotation.z=.12}
  else if(K.brace){const st=mat('#c3c9cc',{metalness:.9,roughness:.25});const w2=.62;for(let i=-2;i<=2;i++){const a=i*.185,th=mesh(new T.CapsuleGeometry(.027,.030,6,12),white,null,mo);th.scale.set(1,1,.5);put(th,mt-.028+.010*i*i,a,.012);const b=mesh(new T.BoxGeometry(.024,.024,.016),st,null,mo);put(b,mt-.028+.010*i*i,a,.032)}const q=[];for(let i=-10;i<=10;i++){const u=i/5;q.push(at(mt-.028+.010*u*u,u*.185,.036))}tube(q,.006,st,mo,30)}
  else if(kind!='chonk')for(const s of[-1,1]){const th=mesh(new T.CapsuleGeometry(.032,.034,6,12),white,null,mo);th.scale.set(1,1,.5);put(th,mt-.05,s*.145,.012)}}
 else{const w=lerp(.3,.72,p)*r,hh=lerp(.09,kind=='chonk'?.19:.27,p),hy=mt-.02,m=new T.Group();put(m,hy,0,-r*.12);mo.add(m);const sh=o.sq||1;
  const lip=mesh(new T.TorusGeometry(1,.11,12,40),limb,null,m);const zz=r*.14;lip.scale.set(w,hh*.98,r*.55);lip.position.z=zz-.004;ball(1,dark,V(0,0,zz*.6),[w*.98,hh*.96,r*.10],m);
  const tg=ball(1,red,V(0,-hh*.45,zz*1.0),[w*.56,hh*.42,r*.13],m);if(p>.8){tg.scale.y=hh*.5;for(const s of[-1,1]);}
  if(K.odd){const th=mesh(new T.CapsuleGeometry(.040,.06,6,12),white,V(w*.42,-hh*.66,zz*1.3),m);th.scale.set(1.05,1,.5);th.rotation.z=.12}
  else if(K.brace){const st=mat('#c3c9cc',{metalness:.9,roughness:.25}),q=[];for(let i=-2;i<=2;i++){const x=i*.052,y=hh*.80-.012*i*i,th=mesh(new T.CapsuleGeometry(.027,.034,6,12),white,V(x,y,zz*1.25),m);th.scale.set(1,1,.5);mesh(new T.BoxGeometry(.024,.024,.016),st,V(x,y,zz*1.25+.02),m);q.push(V(x,y,zz*1.25+.022))}tube(q,.006,st,m,20)}
  else for(const s of[-1,1]){const th=mesh(new T.CapsuleGeometry(.036,.036,6,12),white,V(s*.041,hh*.80,zz*1.25),m);th.scale.set(1.05,1.0,.5)}
  if(p>.75){/* the wobbly thing at the back */ball(.022,red,V(0,hh*.36,zz*1.05),[1,1.7,.7],m)}}
 if(kind=='dweeb'||o.glasses){const fr=mat('#2a1a14',{roughness:.3,clearcoat:.8}),y=at(K.ey+p*.02,0).y,tp=mat('#f4ead2',{roughness:.8});const G=new T.Group();G.position.set(mid(K.ey).x,y-(p*.05),at(K.ey,0).z+K.eye*.62+p*.05);G.rotation.z=.05+p*.16;face.add(G);const er=K.eye*1.22,ex=K.gap*1.03+.012;
  for(const s of[-1,1]){const t=mesh(new T.TorusGeometry(er,.019,10,40),fr,V(s*ex,0,0),G);t.rotation.y=s*.22;const gl=mesh(new T.CircleGeometry(er,32),new T.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.13,roughness:.05,clearcoat:1}),V(s*ex,0,.004),G);gl.rotation.y=s*.22;gl.castShadow=false;tube([V(s*(ex+er*.96),.02,-.03),V(s*(r+.055),.03,-.16),V(s*(r+.012),.02,-.34)],.016,fr,G,12)}
  const wr=mesh(new T.CapsuleGeometry(.026,.05,6,12),tp,V(0,.012,.012),G);wr.rotation.z=1.57+.12}
 if(kind=='chonk')for(const s of[-1,1]){const b=ball(.062,mat('#e8825e',{roughness:.7}),null,[1,.62,.25],face);put(b,.47,s*.86,.0)}
 /* limbs: o.arm / o.legs take [elbow, hand] offsets, or use a pose */
 const L=K.limb,hand=(q,dir,s,par)=>{const H=new T.Group();H.position.copy(q);H.quaternion.setFromUnitVectors(V(0,1,0),dir.clone().normalize());par.add(H);const u=L*1.0+.028;ball(u*1.25,limb,V(0,u*.7,0),[1,1.1,.8],H);const sp=.35+p*.45;for(let i=-1;i<=1;i++){const f=mesh(new T.CapsuleGeometry(u*.42,u*1.3,5,10),limb,V(i*u*.8,u*2.1-Math.abs(i)*u*.25,0),H);f.rotation.z=-i*sp}const th=mesh(new T.CapsuleGeometry(u*.42,u*.9,5,10),limb,V(-s*u*1.35,u*.8,u*.1),H);th.rotation.z=s*1.05};
 const run=o.run,A=K.arm;
 for(const s of[-1,1]){const sh=at(.50,s*1.45,-L*.6);let e,q;const po=o.pose||(p>.6?'flail':p>.25?'worry':'calm');
  if(po=='calm'){e=sh.clone().add(V(s*A*.42,-A*.42,.03));q=sh.clone().add(s>0&&o.wave?V(A*.8,A*.55,.08):V(s*A*.36,-A*.98,.10));if(s>0&&o.wave)e.copy(sh).add(V(A*.55,-A*.12,.04))}
  else if(po=='worry'){e=sh.clone().add(V(s*A*.55,-A*.25,.10));q=V(mid(.42).x+s*.075,mid(.27).y,at(.27,0).z+.075)}
  else{const w=o.ph!=null?Math.sin(o.ph+(s>0?1.9:0))*.42:Math.sin((o.seed||1)*3+s)*.18;e=sh.clone().add(V(s*A*.62,A*(.12+w*.4),-.02));q=sh.clone().add(V(s*A*(.70+w),A*(1.0+w*.5),.05))}
  if(run!=null&&po!='flail'){e=sh.clone().add(V(s*A*.45,-A*.2,Math.sin(run)*s*.2));q=sh.clone().add(V(s*A*.4,A*.1,Math.sin(run)*s*.4+.1))}
  if(o.hands&&o.hands[s>0?1:0]){q=o.hands[s>0?1:0].clone();e=sh.clone().lerp(q,.5).add(V(s*A*.25,-.05,0))}
  tube([sh,sh.clone().lerp(e,.55).add(V(0,A*.03,0)),e,e.clone().lerp(q,.6),q],L,limb,body,24);hand(q,q.clone().sub(e).add(V(0,po=='worry'?.2:0,0)),s,body);
  const hp=mid(.03).add(V(s*r*.48,.03,0));let k,f,fa=0;const Y=K.leg;
  if(run!=null){const a=run+(s>0?0:Math.PI),sw=Math.sin(a),up=Math.max(0,Math.cos(a));k=hp.clone().add(V(s*.05,-Y*.42+up*Y*.42,sw*Y*.55+up*Y*.25));f=hp.clone().add(V(s*.06,-Y*.92+up*Y*.62-(sw<0?0:0)+Math.max(0,-sw)*Y*.35,sw*Y*1.15));fa=-sw*.7}
  else if(o.hang){const a=(o.ph!=null?o.ph:(o.seed||1)*2)+s*1.4;k=hp.clone().add(V(s*Y*.45,-Y*.25,Math.sin(a)*Y*.5));f=hp.clone().add(V(s*Y*.75,-Y*.72+Math.cos(a)*Y*.35,Math.sin(a)*Y*.9));fa=Math.sin(a)}
  else{const kn=p>.4?-.5:.35;k=hp.clone().add(V(s*Y*.18*kn,-Y*.45,.05));f=hp.clone();f.x+=s*(.05+(p>.4?.04:0));f.y=.045;f.z+=.02}
  if(o.knees)k.add(V(0,0,0));tube([hp,hp.clone().lerp(k,.6),k,k.clone().lerp(f,.6),f],L,limb,body,20);if(kind=='dweeb')ball(L*1.45,limb,k,null,body);
  const ft=ball(1,limb,f.clone().add(V(s*.012,-.005,.05)),[L+.032,L*.5+.028,L*1.2+.062],body);ft.rotation.set(fa,s*.3,0)}
 /* sweat */
 if(p>.35){const drop=mat('#9fd0dc',{roughness:.05,clearcoat:1,transparent:true,opacity:.8});const n=Math.round(p*7);for(let i=0;i<n;i++){const s=i%2?1:-1,a=s*(.9+R()*.6),d=V(Math.sin(a)*(r+.10+R()*.22),mid(.78+R()*.3).y+R()*.12,Math.cos(a)*r*.7);d.x+=mid(.8).x;const q=mesh(new T.SphereGeometry(.017+R()*.011,12,10),drop,d,body);q.scale.set(.85,1.6,.85);q.rotation.z=-s*(.7+R()*.4)}}
 g.K=K;return g}

/* ---------- dog: smooth blended shapes turned into one soft skin ---------- */
const cap=(a,b,ra,rb,col,k=.12,o={})=>({a,b,ra,rb,col,k,t:self.TAG,...o});
function sdfMesh(prims,cell,noise,sub=[]){const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);for(const p of prims){const m=Math.max(p.ra,p.rb)*Math.max(1,...(p.s||[1]))+cell*3+.12;for(const q of[p.a,p.b]){lo.min(q.clone().subScalar(m));hi.max(q.clone().addScalar(m))}}
 const P=prims.map(p=>{const d=p.b.clone().sub(p.a);return{ax:p.a.x,ay:p.a.y,az:p.a.z,dx:d.x,dy:d.y,dz:d.z,l:d.lengthSq()||1e-9,ra:p.ra,rb:p.rb,k:p.k,sx:p.s?p.s[0]:1,sy:p.s?p.s[1]:1,sz:p.s?p.s[2]:1,c:new T.Color(p.col)}});
 const one=(p,x,y,z)=>{const X=x-p.ax,Y=y-p.ay,Z=z-p.az,h=Math.min(1,Math.max(0,(X*p.dx+Y*p.dy+Z*p.dz)/p.l)),a=(X-h*p.dx)/p.sx,b=(Y-h*p.dy)/p.sy,c=(Z-h*p.dz)/p.sz;return(Math.sqrt(a*a+b*b+c*c)-p.ra-(p.rb-p.ra)*h)*Math.min(p.sx,p.sy,p.sz)};
 const f=(x,y,z)=>{let d=1e3;for(const p of P){const e=one(p,x,y,z),h=Math.max(p.k-Math.abs(d-e),0)/p.k;d=Math.min(d,e)-h*h*p.k*.25}if(noise&&Math.abs(d)<.3)d-=noise(x,y,z);return d};
 const nx=Math.ceil((hi.x-lo.x)/cell)+1,ny=Math.ceil((hi.y-lo.y)/cell)+1,nz=Math.ceil((hi.z-lo.z)/cell)+1,F=new Float32Array(nx*ny*nz).fill(9);
 /* coarse skip: test every 4th cell, fill only near the surface */
 const S=4;for(let k=0;k<nz;k+=S)for(let j=0;j<ny;j+=S)for(let i=0;i<nx;i+=S){const d=f(lo.x+(i+1.5)*cell,lo.y+(j+1.5)*cell,lo.z+(k+1.5)*cell),far=Math.abs(d)>cell*S*1.5;for(let c=k;c<Math.min(nz,k+S);c++)for(let b=j;b<Math.min(ny,j+S);b++)for(let a=i;a<Math.min(nx,i+S);a++)F[a+nx*(b+ny*c)]=far?d:f(lo.x+a*cell,lo.y+b*cell,lo.z+c*cell)}
 const id=new Int32Array(nx*ny*nz).fill(-1),ps=[],cs=[],ns=[],ix=[],I=(a,b,c)=>a+nx*(b+ny*c),E=[[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
 for(let c=0;c<nz-1;c++)for(let b=0;b<ny-1;b++)for(let a=0;a<nx-1;a++){const v=[];let m=0;for(let q=0;q<8;q++){const e=F[I(a+(q&1),b+(q>>1&1),c+(q>>2))];v.push(e);if(e<0)m|=1<<q}if(!m||m==255)continue;let X=0,Y=0,Z=0,n=0;for(const[u,w]of E)if((v[u]<0)!=(v[w]<0)){const t=v[u]/(v[u]-v[w]);X+=lerp(u&1,w&1,t);Y+=lerp(u>>1&1,w>>1&1,t);Z+=lerp(u>>2,w>>2,t);n++}
  const x=lo.x+(a+X/n)*cell,y=lo.y+(b+Y/n)*cell,z=lo.z+(c+Z/n)*cell,e=cell*.7;id[I(a,b,c)]=ps.length/3;ps.push(x,y,z);const g=V(f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)).normalize();ns.push(g.x,g.y,g.z);
  let r=0,gg=0,bb=0,w=0;for(const p of P){const q=Math.exp(-Math.max(-.12,one(p,x,y,z))*60);r+=p.c.r*q;gg+=p.c.g*q;bb+=p.c.b*q;w+=q}cs.push(r/w,gg/w,bb/w)}
 for(let c=1;c<nz-1;c++)for(let b=1;b<ny-1;b++)for(let a=1;a<nx-1;a++){const s=F[I(a,b,c)]<0;for(const[ex,q]of[[I(a+1,b,c),[[0,0,0],[0,-1,0],[0,-1,-1],[0,0,-1]]],[I(a,b+1,c),[[0,0,0],[0,0,-1],[-1,0,-1],[-1,0,0]]],[I(a,b,c+1),[[0,0,0],[-1,0,0],[-1,-1,0],[0,-1,0]]]])if((F[ex]<0)!=s){const i=q.map(([x,y,z])=>id[I(a+x,b+y,c+z)]);if(i.some(x=>x<0))continue;s?ix.push(i[0],i[1],i[2],i[0],i[2],i[3]):ix.push(i[0],i[2],i[1],i[0],i[3],i[2])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);return g}
/* fur clumps */
const furN=(amp,fr)=>(x,y,z)=>{const a=x*fr+Math.sin(y*fr*.6)*1.2,b=y*fr*.8+Math.sin(z*fr*.55)*1.3,c=z*fr+Math.sin(x*fr*.6+y*fr*.4)*1.2;return amp*(.7*Math.sin(a)*Math.sin(b)*Math.sin(c)+.3*Math.sin(a*1.9+b)*Math.sin(c*1.8-b))};

const DOG={
 wiener:{len:2.7,leg:.62,br:.60,neck:.55,hs:.94,mz:.70,mr:.29,ear:'long',coat:'#8a4a26',belly:'#c98a4e',muz:'#c08046',legc:'#b87840',earc:'#5e2f19',tail:'whip',noise:null,collar:'#b23a26',brow:'#c98a4e'},
 shaggy:{len:1.75,leg:1.25,br:.78,neck:.75,hs:1.12,mz:.66,mr:.36,ear:'flop',coat:'#d9a857',belly:'#f0d9a8',muz:'#f3e2bd',legc:'#e2bb74',earc:'#b27c36',tail:'plume',noise:furN(.055,7.5),collar:'#6d7a35',brow:'#c08c40',mop:1},
 tank:{len:1.45,leg:.72,br:.86,neck:.38,hs:1.22,mz:.36,mr:.46,ear:'rose',coat:'#f1e3cb',belly:'#fbf3e2',muz:'#fbf3e2',legc:'#f1e3cb',earc:'#a8683a',patch:'#a8683a',tail:'stub',noise:null,collar:'#b23a26',brow:'#f1e3cb',jowl:1,under:1},
 beagle:{len:1.85,leg:.92,br:.68,neck:.58,hs:1.04,mz:.56,mr:.33,ear:'long',coat:'#a8622e',belly:'#fbf0da',muz:'#fbf3e2',legc:'#fbf0da',earc:'#7c4220',tail:'flag',tip:'#fbf3e2',saddle:'#33211a',blaze:'#fbf3e2',noise:null,collar:'#d79a2b',brow:'#a8622e'},
 corgi:{len:1.95,leg:.50,br:.70,neck:.48,hs:1.12,mz:.52,mr:.30,ear:'point',coat:'#d68a3f',belly:'#fdf3df',muz:'#fdf3df',legc:'#fdf3df',earc:'#c67830',tail:'stub',blaze:'#fdf3df',noise:null,collar:'#6d7a35',brow:'#d68a3f'},
 scruff:{len:1.35,leg:.88,br:.60,neck:.55,hs:1.10,mz:.44,mr:.33,ear:'rose',coat:'#8d7a62',belly:'#cdb994',muz:'#d8c6a2',legc:'#b9a581',earc:'#5f4d3b',tail:'flag',tip:'#cdb994',noise:furN(.05,10),collar:'#b23a26',brow:'#cdb994',mop:1,beard:1}};
/* faces +z, stands on y=0.  o: open 0..1, pitch, yaw, run phase, happy eyes, crouch */
function dog(kind,o={}){const D=DOG[kind],g=new T.Group(),op=o.open||0,c=o.cell||.045,H=D.leg+D.br*.85-(o.crouch||0),hz=D.len/2,run=o.run,B=[];
 const sag=run!=null?.12*Math.cos(run*2):0,chest=V(0,H+(o.crouch?-.12:0)+sag*.3,hz),rump=V(0,H-.02+(o.crouch?(o.crouch*.75):0)-sag*.3,-hz);
 B.push(cap(chest,V(0,H+sag,0),D.br,D.br*.86,D.coat,.3),cap(V(0,H+sag,0),rump,D.br*.86,D.br*.90,D.coat,.3));
 if(D.saddle)B.push(cap(chest.clone().add(V(0,D.br*.30,-.25)),V(0,H+D.br*.24+sag,0),D.br*.88,D.br*.80,D.saddle,.1),cap(V(0,H+D.br*.24+sag,0),rump.clone().add(V(0,D.br*.26,.1)),D.br*.80,D.br*.80,D.saddle,.1));
 if(D.patch)B.push(cap(V(.2,H+.35,-.3),V(.1,H+.3,-.7),D.br*.62,D.br*.6,D.patch,.1));
 B.push(cap(chest.clone().add(V(0,-D.br*.32,.12)),V(0,H-D.br*.38,-hz*.5),D.br*.76,D.br*.55,D.belly,.12));
 const nk=chest.clone().add(V(0,D.br*.30,D.br*.2)),hd=nk.clone().add(V(0,D.neck,D.neck*.75+.12));if(o.low)hd.add(V(0,-o.low,o.low*.35));
 B.push(cap(nk,hd,D.br*.72,D.hs*.46,D.coat,.3));
 const lr=D.br*.29+.05,m0=B.length,rest={nk,hd,legs:[]};
 for(const s of[-1,1])for(const fr of[1,0]){const base=fr?chest:rump,top=base.clone().add(V(s*D.br*.60,-D.br*.25,fr?.05:-.02));let k,f;const Lh=top.y-.13;
  if(run!=null){const a=run+(fr?0:2.4)+(s>0?.45:0),sw=Math.sin(a),up=Math.max(0,Math.cos(a));k=top.clone().add(V(s*.05,-Lh*.48+up*Lh*.12,sw*Lh*.55+(fr?0:-.08)));f=top.clone().add(V(s*.03,-Lh*.88+up*Lh*.42,sw*Lh*1.12))}
  else{k=top.clone().add(V(s*.03,-Lh*.5,fr?.05:.16));f=V(top.x+s*.02,.13,top.z+(fr?.06:-.06));if(o.crouch&&fr){f.z+=.55;k.y=.32;k.z+=.0}}
  rest.legs.push([top,k]);B.push(cap(top,k,lr*(fr?1.12:1.45),lr*.86,D.coat,.22),cap(k,f,lr*.86,lr*.72,D.legc,.12),cap(f.clone().add(V(0,-.0,.03)),f.clone().add(V(0,-.02,.20)),lr*.80,lr*.72,D.legc,.08));for(const q of[-1,0,1])B.push(cap(f.clone().add(V(q*lr*.5,-.05,.27)),f.clone().add(V(q*lr*.55,-.055,.33)),lr*.36,lr*.33,D.legc,.035))}
 const m1=B.length,tb=rump.clone().add(V(0,D.br*.45,-D.br*.62)),w=o.wag||0;
 if(D.tail=='stub')B.push(cap(tb,tb.clone().add(V(w*.1,.22,-.12)),.17,.13,D.coat,.12));
 else if(D.tail=='flag')B.push(cap(tb,tb.clone().add(V(w*.2,.55,-.28)),.15,.12,D.coat,.12),cap(tb.clone().add(V(w*.2,.55,-.28)),tb.clone().add(V(w*.55,1.05,-.12)),.12,.08,D.tip,.06));
 else if(D.tail=='whip')B.push(cap(tb,tb.clone().add(V(w*.25,.42,-.5)),.15,.10,D.coat,.12),cap(tb.clone().add(V(w*.25,.42,-.5)),tb.clone().add(V(w*.6,1.05,-.62)),.10,.045,D.coat,.08));
 else B.push(cap(tb,tb.clone().add(V(w*.3,.5,-.5)),.19,.28,D.coat,.15),cap(tb.clone().add(V(w*.3,.5,-.5)),tb.clone().add(V(w*.75,1.1,-.42)),.30,.12,D.belly,.12));
 const fur=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.82,sheen:.55,sheenRoughness:.5,sheenColor:new T.Color('#ffe2b0')});
 const body=mesh(o.nomesh?new T.BufferGeometry():sdfMesh(B,c,D.noise),fur,null,g);body.userData.skip=1;
 /* head, in its own space */
 self.TAG='head';const h=new T.Group();h.position.copy(hd);h.rotation.set(o.pitch||0,o.yaw||0,o.roll||0,'YXZ');g.add(h);g.head=h;const s0=D.hs,h1=[],mzS=V(0,-.10*s0,.34*s0),mzE=V(0,-.13*s0,.42*s0+D.mz),jaw=op*.95,jd=V(0,-Math.sin(jaw),Math.cos(jaw)),jS=V(0,-.27*s0,.22*s0),jE=jS.clone().addScaledVector(jd,D.mz*(D.under?1.0:.88)+.18*s0);
 h1.push(cap(V(0,.06*s0,0),V(0,.02*s0,.10*s0),.54*s0,.50*s0,D.coat,.1));if(D.patch)h1.push(cap(V(.26*s0,.18*s0,.18*s0),V(.30*s0,.14*s0,.1*s0),.33*s0,.3*s0,D.patch,.08));
 h1.push(cap(mzS,mzE,D.mr*1.18,D.mr*.92,D.muz,.16,{s:[1.12,.80,1]}));h1.push(cap(jS,jE,D.mr*.86,D.mr*.60,D.muz,.07,{s:[1.10,.62,1],t:'jaw'}));
 if(D.blaze)h1.push(cap(V(0,.44*s0,.20*s0),V(0,.10*s0,.52*s0),.10*s0,.16*s0,D.blaze,.05));
 if(D.beard){for(let i=-2;i<=2;i++)h1.push(cap(mzE.clone().add(V(i*.10,-.10,-.06)),mzE.clone().add(V(i*.17,-.36+Math.abs(i)*.05-.05*(i&1),.02)),.13,.05,i&1?D.muz:D.belly,.05));for(const s of[-1,1])for(let i=0;i<3;i++)h1.push(cap(V(s*(.14+i*.09)*s0,.56*s0,.34*s0),V(s*(.10+i*.17)*s0,(.72-i*.06)*s0,.52*s0),.085,.035,D.belly,.05))}
 if(D.jowl)for(const s of[-1,1])h1.push(cap(V(s*.24*s0,-.16*s0,.46*s0+.1),V(s*.34*s0,-.36*s0,.34*s0),.25*s0,.18*s0,D.muz,.1));
 for(const s of[-1,1]){h1.push(cap(V(s*.23*s0,.31*s0,.20*s0),V(s*.24*s0,.30*s0,.22*s0),.24*s0,.23*s0,D.brow,.08));h1.push(cap(V(s*.30*s0,-.12*s0,.18*s0),V(s*.22*s0,-.12*s0,.34*s0),.27*s0,.22*s0,D.coat,.14))}
 const fl=o.earUp||0;for(const s of[-1,1]){self.TAG=s<0?'earL':'earR';if(D.ear=='long'){const e0=V(s*.44*s0,.26*s0,-.04),e1=V(s*(.66+fl*.45)*s0,(-.22+fl*.62)*s0,-.02-fl*.25),e2=V(s*(.62+fl*.85)*s0,(-.66+fl*1.05)*s0,.06-fl*.5);h1.push(cap(e0,e1,.13,.22,D.earc,.07,{s:[.62,1,1]}),cap(e1,e2,.22,.19,D.earc,.08,{s:[.55,1,1]}))}
  else if(D.ear=='flop'){const e0=V(s*.44*s0,.34*s0,-.06),e1=V(s*(.68+fl*.3)*s0,(.04+fl*.5)*s0,-.02-fl*.2),e2=V(s*(.68+fl*.6)*s0,(-.36+fl*.8)*s0,.06-fl*.35);h1.push(cap(e0,e1,.15,.23,D.earc,.08,{s:[.65,1,1]}),cap(e1,e2,.23,.13,D.earc,.08,{s:[.6,1,1]}))}
  else if(D.ear=='point')h1.push(cap(V(s*.33*s0,.42*s0,-.06),V(s*.58*s0,.96*s0,-.12),.27,.075,D.earc,.08,{s:[1,1,.55]}),cap(V(s*.35*s0,.50*s0,.03),V(s*.555*s0,.83*s0,-.035),.14,.035,'#eab795',.02,{s:[1,1,.5]}));
  else h1.push(cap(V(s*.36*s0,.44*s0,-.04),V(s*.62*s0,.58*s0,-.10),.16,.12,s>0?D.earc:D.coat,.07,{s:[1,1,.6]}),cap(V(s*.62*s0,.58*s0,-.10),V(s*.72*s0,.42*s0,.06),.12,.07,s>0?D.earc:D.coat,.06))}
 self.TAG='head';if(D.mop)for(let i=0;i<7;i++){const a=(i-3)*.32;h1.push(cap(V(Math.sin(a)*.3*s0,.46*s0,.12*s0),V(Math.sin(a)*.56*s0,.34*s0-Math.abs(a)*.12+.07*(i%2),.42*s0-Math.abs(a)*.12),.13,.055,i%2?D.coat:D.belly,.05))}
 mesh(o.nomesh?new T.BufferGeometry():sdfMesh(h1,c*.72,D.noise&&furN(.028,11)),fur,null,h).userData.skip=1;
 const nose=mat('#20120e',{roughness:.22,clearcoat:.9}),nz=mzE.clone().add(V(0,D.mr*.50,D.mr*.62));ball(1,nose,nz,[D.mr*.52,D.mr*.38,D.mr*.34],h);ball(D.mr*.09,new T.MeshBasicMaterial({color:'#fff4e0'}),nz.clone().add(V(-D.mr*.16,D.mr*.24,D.mr*.24)),[1.5,.8,.6],h);
 const wh=mat('#fffaf0',{roughness:.15,clearcoat:1}),er=.25*s0;for(const s of[-1,1]){const e=new T.Group();e.position.set(s*.235*s0,.33*s0,.36*s0);e.rotation.y=s*.16;h.add(e);ball(er,wh,null,[1,1.12,.7],e);const lk=o.look||[0,0],px=lk[0]*er*.4-s*er*.12,py=lk[1]*er*.4;ball(er*.56,mat('#4a2512',{roughness:.1,clearcoat:1}),V(px,py,er*.50),[1,1.05,.4],e);ball(er*.40,nose,V(px,py,er*.62),[1,1.05,.38],e);ball(er*.15,new T.MeshBasicMaterial({color:'#fff'}),V(px-er*.2,py+er*.26,er*.72),null,e);
  const lid=mesh(new T.SphereGeometry(er*1.10,24,12,0,6.3,0,1.05),fur.clone(),null,e);lid.material.vertexColors=false;lid.material.color.set(D.brow);lid.scale.set(1,1.12,.78);lid.rotation.set(o.hungry?.12:-.62,0,s*(o.hungry?.38:-.10),'ZXY')}
 /* inside of the mouth */
 if(op>.05){const dk=mat('#4a1412',{roughness:.7}),mid=jS.clone().lerp(jE,.42).lerp(mzS.clone().lerp(mzE,.35),.45);ball(1,dk,jS.clone().add(V(0,.05*s0,D.mz*.16)),[D.mr*.95,D.mr*.5+op*.16,D.mr*.8],h);
  self.TAG='jaw';const tn=mat('#dd6f63',{roughness:.3,clearcoat:.6}),o1=jS.clone().add(V(0,D.mr*.52,.12)),o2=jE.clone().add(V(0,D.mr*.60,.02));const tl=o.tongue==null?.5:o.tongue,o3=o2.clone().add(V(D.mr*.35*tl,-tl*.35*(1),tl*.30)),G=new T.TubeGeometry(new T.CatmullRomCurve3([o1,o1.clone().lerp(o2,.6),o2,o3]),30,D.mr*.66,14);const pp=G.attributes.position;mesh(G,tn,null,h).scale.set(1,1,1);{const cu=new T.CatmullRomCurve3([o1,o1.clone().lerp(o2,.6),o2,o3]);for(let i=0;i<=30;i++){const q=cu.getPointAt(i/30),tp=Math.min(1,(1-i/30)*8+.6);for(let j=0;j<=14;j++){const n=i*15+j;pp.setXYZ(n,q.x+(pp.getX(n)-q.x)*tp,q.y+(pp.getY(n)-q.y)*.34*tp,q.z+(pp.getZ(n)-q.z)*.6*tp)}}G.computeVertexNormals()}ball(1,tn,o3,[D.mr*.40,D.mr*.17,D.mr*.26],h);
  /* round, silly teeth */for(const s of[-1,1])for(let i=0;i<4;i++){const u=.38+i*.18,q=mzS.clone().lerp(mzE,u).add(V(s*D.mr*(.78-.10*i),-D.mr*.70,0));ball(i==3?.052:.04,wh,q,[1,i==3?1.7:1.15,1],h).userData.t='head';const q2=jS.clone().lerp(jE,.42+i*.17).add(V(s*D.mr*(.62-.09*i),D.mr*.42,0));ball(.036,wh,q2,[1,1.2,1],h)}}
 self.TAG='neck';
 const nd=hd.clone().sub(nk).normalize(),cr=D.br*.72+D.hs*.07,cg=new T.Group();cg.position.copy(nk).addScaledVector(nd,D.neck*.42);cg.quaternion.setFromUnitVectors(V(0,0,1),nd);g.add(cg);const cl=mesh(new T.TorusGeometry(cr*1.06,.075,12,48),mat(D.collar,{roughness:.55}),null,cg);cl.scale.z=1.5;const tag=new T.Group();tag.position.set(0,-cr*1.06-.0,.0);cg.add(tag);const td=mesh(new T.CylinderGeometry(.13,.13,.03,28),mat('#e0b347',{metalness:.7,roughness:.3}),V(0,-.06,.10),cg);td.position.set(0,-cr*1.12,.12);td.rotation.x=.35;tag.visible=false;
 g.mouth=()=>{h.updateWorldMatrix(true,false);return jE.clone().lerp(mzE,.5)};g.D=D;self.TAG=null;Object.assign(rest,{tb,jS,ear:s0});g.bake={B,h1,m0,m1,rest};return g}
