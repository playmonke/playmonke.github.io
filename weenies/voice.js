/* Weenies: a tiny pretend voice. A buzzing throat goes through a mouth that changes shape. */
const VOW={n:[290,1050,2300],a:[850,1300,2700],A:[1000,1500,2900],e:[560,1950,2750],i:[330,2450,3150],o:[500,900,2600],u:[340,760,2400]};
/* f: pitch over time [[time,hz],...]  v: mouth shapes [[time,vowel],...]  sz: how small the mouth is
   rasp: gravel 0..1  br: breath  vib: [speed, depth]  hic: chops it into sobs per second */
function voice(o,sr){const n=Math.ceil(o.d*sr),y=new Float32Array(n),at=(L,t,k)=>{let i=0;while(i<L.length-1&&L[i+1][0]<=t)i++;const a=L[i],b=L[Math.min(i+1,L.length-1)],q=b[0]>a[0]?Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0]))):0,s=q*q*(3-2*q);return k(a[1],b[1],s)},mix=(a,b,s)=>a+(b-a)*s;
 let ph=0,jit=0,jT=0,s1=0,sub=0,dr=0,lp=0,pv=0,shim=1;const F=[0,1,2,3].map(()=>[0,0]),R=Math.random,sz=o.sz||1.3,vib=o.vib||[7,.03],rp=o.rasp||0,vp=R()*6;
 let C=[];for(let i=0;i<n;i++){const t=i/sr,u=t/o.d;
  if(i%32==0){const f3=[0,1,2].map(k=>at(o.v,u,(a,b,s)=>mix(VOW[a][k],VOW[b][k],s))*sz);f3.push(4300*Math.min(1.25,sz));C=f3.map((f,k)=>{f=Math.min(f,sr*.45);const bw=[110,140,220,320][k]*sz,r=Math.exp(-Math.PI*bw/sr);return[2*r*Math.cos(6.28318*f/sr),-r*r,(1-r)*[3.2,2.6,1.7,.9][k]*1.6]})}
  let f=at(o.f,u,mix);jT-=1;if(jT<0){jT=sr*.004;jit+=(R()-.5)*.5;jit*=.8}
  f*=1+vib[1]*Math.sin(6.28318*vib[0]*t+vp)*Math.min(1,t*6)+jit*(.012+rp*.035);
  const op=ph;ph+=f/sr;if(ph>=1){ph-=1;sub^=1;shim=1-R()*(.06+rp*.3)}
  /* throat: opens softly, snaps shut */const oq=.62,g=ph<oq?Math.sin(Math.PI*ph/oq)**2*(ph/oq):0;let e=(g-pv)*(sr/f)*.16;pv=g;e*=shim*(sub?1:1-rp*.55);
  const no=(R()*2-1);lp+=(no-lp)*.5;e+=(no-lp)*(o.br||.05)*(.4+g*1.5);
  let m=0;for(let k=0;k<4;k++){const q=F[k],c=C[k],v=c[0]*q[0]+c[1]*q[1]+c[2]*e;q[1]=q[0];q[0]=v;m+=(k%2?-1:1)*v}
  let A=Math.min(1,t/(o.at||.02))*Math.min(1,(o.d-t)/(o.re||.12));if(o.hic){const h=(t*o.hic)%1;A*=h<.68?Math.min(1,h/.06)*Math.min(1,(.68-h)/.12):0}
  if(rp)A*=1-rp*.35*(.5+.5*Math.sin(6.28318*(62+rp*25)*t));
  y[i]=Math.tanh(m*A*(1.5+rp*2.2))}
 /* tidy: remove rumble, even out the loudness */let hp=0,px=0,pk=0;for(let i=0;i<n;i++){const x=y[i];hp=.985*(hp+x-px);px=x;y[i]=hp;pk=Math.max(pk,Math.abs(hp))}for(let i=0;i<n;i++)y[i]*=.95/pk;return y}
const J=(L,z)=>L.map(([t,f])=>[t,f*z]);
/* the chipmunk scream: little mouth, sped-up voice, very clean. z: pitch */
const CH={sz:2.05,rasp:.03,br:.035,vib:[13,.022],at:.012,re:.07};
const SCREAMS={
 chip:z=>({...CH,d:.72,f:J([[0,760],[.12,1250],[.7,1330],[1,900]],z),v:[[0,'e'],[.15,'a'],[1,'a']]})};
/* quick worried yips: "ah! eh! ee!" */
const YIPS=[z=>({d:.11,f:J([[0,850],[.4,1250],[1,950]],z),v:[[0,'a'],[1,'a']],sz:2.05,rasp:.03,br:.08,at:.008,re:.06}),z=>({d:.09,f:J([[0,1000],[.5,1420],[1,1150]],z),v:[[0,'e'],[1,'e']],sz:2.05,rasp:.03,br:.07,at:.008,re:.05}),z=>({d:.15,f:J([[0,1000],[.3,1480],[1,900]],z),v:[[0,'u'],[.4,'a'],[1,'a']],sz:2.05,rasp:.03,br:.08,at:.01,re:.08})];
