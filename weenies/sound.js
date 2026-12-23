/* Weenies: every sound is made right here, no recordings */
let ac,out,on=true,air;
try{on=localStorage.getItem('weenies-sound')!='off'}catch(e){}
function audio(){if(ac){if(ac.state=='suspended')ac.resume();return}const A=self.AudioContext||self.webkitAudioContext;if(!A)return;ac=new A();const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;out=ac.createGain();out.gain.value=on?.8:0;out.connect(c).connect(ac.destination);air=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=air.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;sizzle();warm()}
function setSound(v){on=v;audio();if(out)out.gain.setTargetAtTime(v?.8:0,ac.currentTime,.03);try{localStorage.setItem('weenies-sound',v?'on':'off')}catch(e){}}
const env=(v,a,h,r)=>{const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+a+h);g.gain.exponentialRampToValueAtTime(.0001,t+a+h+r);return g};
const PITCH={brat:1,noodle:1.1,dweeb:.92};
/* screams are made once by voice.js, then played back */
const VB={},VS=32000;const RAW={};function take(key,o){if(VB[key])return VB[key];const y=RAW[key]||(RAW[key]=voice(o,VS));if(!ac)return;const b=ac.createBuffer(1,y.length,VS);b.copyToChannel(y,0);return VB[key]=b}
const scrBuf=(kind,slow,n)=>{const k='chip',o=SCREAMS[k](PITCH[kind]*(slow?.90:1));if(slow){o.d*=1.65;o.re*=1.6;if(o.hic)o.hic*=.65}return take([k,kind,slow,n].join(),o)};
const yipBuf=(kind,n)=>take('y'+kind+n,YIPS[n](PITCH[kind]));
function warmList(){const L=[];for(const k of['brat','noodle','dweeb']){for(let n=0;n<3;n++)L.push(()=>yipBuf(k,n));for(const s of[0,1])for(let n=0;n<2;n++)L.push(()=>scrBuf(k,s,n))}return L}
function warm(){const L=warmList(),go=()=>{const f=L.shift();if(f){f();setTimeout(go,10)}};go()}
function play(b,v,rate){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(out);s.start()}
function scream(kind,vol,slow=1){if(!ac||!on)return;play(scrBuf(kind,slow>1.3?1:0,Math.random()*2|0),vol*2.1,.96+Math.random()*.09)}
function eek(kind,p,vol){if(!ac||!on||vol<.004)return;play(yipBuf(kind,Math.random()*3|0),vol*1.5,.88+p*.26+Math.random()*.08)}
function noise(v,f,q,a,h,r,ty='bandpass',f2){if(!ac||!on||v<.003)return;const n=ac.createBufferSource(),l=ac.createBiquadFilter(),g=env(v,a,h,r),t=ac.currentTime;n.buffer=air;n.loop=true;l.type=ty;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(f2)l.frequency.exponentialRampToValueAtTime(f2,t+a+h+r);n.connect(l).connect(g).connect(out);n.start(t,Math.random());n.stop(t+a+h+r+.05)}
function tone(f,f2,v,d,ty='sine'){if(!ac||!on||v<.003)return;const t=ac.currentTime,o=ac.createOscillator(),g=env(v,.012,d*.35,d*.65);o.type=ty;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.06)}
const pant=(v,i)=>noise(v,i?1500:900,1.1,.05,.03,.11);
function bark(v,z=1){if(!ac||!on||v<.004)return;const t=ac.currentTime,o=ac.createOscillator(),l=ac.createBiquadFilter(),g=env(v,.012,.05,.12);o.type='sawtooth';o.frequency.setValueAtTime(210*z,t);o.frequency.exponentialRampToValueAtTime(390*z,t+.05);o.frequency.exponentialRampToValueAtTime(150*z,t+.18);l.type='bandpass';l.frequency.value=820*z;l.Q.value=.9;o.connect(l).connect(g).connect(out);o.start(t);o.stop(t+.22);noise(v*.35,900,.8,.01,.03,.08)}
const DZ={wiener:1.35,tank:.72,beagle:1,corgi:1.25};
function chomp(v){noise(v,1900,.7,.004,.02,.07,'bandpass',600);tone(190,85,v*1.1,.1)}
function gulp(v){tone(190,420,v,.10);setTimeout(()=>tone(360,110,v*1.2,.20),95)}
function burp(v){if(!ac||!on)return;const t=ac.currentTime,o=ac.createOscillator(),l=ac.createBiquadFilter(),g=env(v,.04,.34,.2),a=ac.createOscillator(),q=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(78,t);o.frequency.linearRampToValueAtTime(112,t+.2);o.frequency.linearRampToValueAtTime(64,t+.58);a.frequency.value=27;q.gain.value=22;a.connect(q).connect(o.frequency);l.type='lowpass';l.frequency.value=620;l.Q.value=5;o.connect(l).connect(g).connect(out);o.start(t);a.start(t);o.stop(t+.65);a.stop(t+.65)}
const boing=v=>tone(240,620,v,.16,'triangle'),thud=v=>{tone(130,60,v,.12);noise(v*.4,500,.6,.004,.01,.07)},tick=v=>tone(660,640,v,.07,'triangle'),yay=v=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,f*1.01,v,.16,'triangle'),i*85)),aww=v=>[392,349,294].forEach((f,i)=>setTimeout(()=>tone(f,f*.97,v,.24,'triangle'),i*170)),sniff=v=>[0,130,260].forEach(d=>setTimeout(()=>noise(v,2600,1.4,.02,.02,.06),d)),knock=v=>noise(v,420+Math.random()*200,3,.004,.01,.06);
let szG;function sizzle(){const n=ac.createBufferSource(),h=ac.createBiquadFilter();szG=ac.createGain();n.buffer=air;n.loop=true;h.type='highpass';h.frequency.value=4200;szG.gain.value=0;n.connect(h).connect(szG).connect(out);n.start()}
function siz(v){if(szG)szG.gain.setTargetAtTime(v*(.7+Math.random()*.6),ac.currentTime,.08)}
