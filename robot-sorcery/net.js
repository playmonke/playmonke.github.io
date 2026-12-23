// Robot Sorcery: rooms, public lobbies and voice. The person who opens the room passes messages between everyone.
export const MAXP=6,VER=2,PRE='robotsorcery2-';
export const canRoom=!!self.RTCPeerConnection&&!!self.Peer&&!/claude|anthropic|usercontent/.test(location.hostname)&&location.protocol!='about:';
export const net={on:false,host:false,busy:false,id:1,code:'',pub:false,peer:null,c:new Map(),h:null,pids:new Map(),blocked:new Set(),muted:new Set(),
 got(){},joined(){},left(){},changed(){},note(){},
 send(m,to){if(!this.on)return;m.f=this.id;if(to)m.to=to;if(this.host){for(const[i,c]of this.c)if((!to||to==i)&&c.open)c.send(m)}else if(this.h?.open)this.h.send(m)}};
const opts=()=>{const q=new URLSearchParams(location.search).get('peer');if(q&&/^(localhost|127\.)/.test(location.hostname)){const[h,p]=q.split(':');return{debug:0,host:h,port:+p,path:'/',secure:false,config:{iceServers:[]}}}return{debug:0}};
const mk=id=>{const p=id?new Peer(id,opts()):new Peer(opts());p.on('call',answer);p.on('disconnected',()=>{try{!p.destroyed&&p.reconnect()}catch{}});return p};
let to=0;
export function leave(say){clearTimeout(to);voiceOff();for(const i of[...ears.keys()])deaf(i);const was=net.on;net.on=net.busy=false;try{net.peer?.destroy()}catch{}net.peer=net.h=null;net.c.clear();net.pids.clear();net.blocked.clear();net.muted.clear();net.code='';net.host=net.pub=false;net.id=1;if(was)net.left(0);if(say)net.note(say);net.changed()}
function open(id,code,pub,taken){const p=net.peer=mk(id);p.on('open',()=>{if(net.peer!=p||net.on)return;Object.assign(net,{on:true,busy:false,host:true,id:1,code,pub});net.pids.set(1,p.id);net.joined(1,true);net.changed()});
 p.on('error',e=>{if(net.peer!=p)return;if(e.type=='unavailable-id')taken();else if(!net.on)leave("Couldn't reach the room service. Check the internet and try again.")});
 p.on('connection',c=>{const no=k=>{c.send({k});setTimeout(()=>c.close(),500)};c.on('open',()=>{if(net.peer!=p)c.close()});
  c.on('data',m=>{if(net.peer!=p||!m||typeof m!='object')return;if(m.k=='hi'&&!c.n){if(m.v!==VER)return no('old');if(net.c.size>=MAXP-1)return no('full');let n=2;while(net.c.has(n))n++;c.n=n;net.c.set(n,c);net.pids.set(n,c.peer);c.send({k:'you',n,code,pub,ids:[1,...net.c.keys()]});ros();net.joined(n);net.changed();return}
   if(!c.n)return;m.f=c.n;if(m.to&&m.to!=1){net.c.get(m.to)?.send(m);return}if(!m.to)for(const[i,o]of net.c)if(i!=c.n&&o.open)o.send(m);hear(m)});
  const bye=()=>{if(c.n&&net.c.get(c.n)==c){net.c.delete(c.n);net.pids.delete(c.n);deaf(c.n);net.left(c.n);ros();net.changed()}};c.on('close',bye);c.on('error',bye)})}
// only private rooms share the addresses that voice needs
const ros=()=>net.send({k:'ros',L:[1,...net.c.keys()].map(i=>[i,net.pub?'':net.pids.get(i)])});
const hear=m=>{if(!net.blocked.has(m.f))net.got(m)};
function dial(id,no){const p=net.peer=mk();clearTimeout(to);to=setTimeout(()=>{if(net.peer==p&&!net.on)no('slow')},9000);p.on('error',e=>{if(net.peer==p&&!net.on)no(e.type)});p.on('open',()=>{if(net.peer!=p||net.h)return;const c=net.h=p.connect(id,{reliable:true});c.on('open',()=>c.send({k:'hi',v:VER}));
 c.on('data',m=>{if(net.peer!=p||!m)return;if(m.k=='full'||m.k=='old')return no(m.k);if(m.k=='you'){clearTimeout(to);Object.assign(net,{on:true,busy:false,host:false,id:m.n,code:m.code,pub:!!m.pub});net.joined(m.n,true);for(const i of m.ids)if(i!=m.n)net.joined(i);net.changed();return}if(m.k=='ros'){const L=new Set(m.L.map(q=>q[0]));for(const[i,q]of m.L){if(q)net.pids.set(i,q);if(i!=net.id&&net.on)net.joined(i)}net.left(-1,L);callAll();net.changed();return}if(m.k=='kick')return leave('The host asked you to leave.');hear(m)});
 c.on('close',()=>{if(net.peer==p&&net.on)leave(net.pub?'That lobby closed. You can find another one.':'The room closed because the host left.')})})}
export function makeRoom(n=0){leave();net.busy=true;net.changed();const code=String(Math.floor(1e5+Math.random()*9e5));open(PRE+code,code,false,()=>n<5?makeRoom(n+1):leave('Try again in a moment.'))}
export function joinRoom(code){leave();net.busy=true;net.changed();dial(PRE+code,w=>leave(w=='full'?'That room is full.':w=='old'?'Someone needs to reload the page to get the newest version.':`No room called ${code}. Check the code.`))}
// public lobbies: try each one in turn, and open the first one nobody has opened
export function publicLobby(n=1){leave();net.busy=true;net.changed();if(n>25)return leave('Every lobby is full right now. Try again soon.');const id=PRE+'public-'+n;dial(id,w=>{if(w=='peer-unavailable'){leave();net.busy=true;net.changed();open(id,'',true,()=>publicLobby(n))}else if(w=='full'||w=='slow'||w=='old')publicLobby(n+1);else leave("Couldn't reach the room service. Check the internet and try again.")})}
export function kick(i){if(!net.host)return;const c=net.c.get(i);if(c){c.send({k:'kick'});setTimeout(()=>c.close(),300)}}
export function block(i){net.blocked.add(i);deaf(i);net.send({k:'blk'},i);net.left(i)}

// ---------- voice: private rooms only, and off until you turn it on ----------
export const voice={on:false,mic:null,out:new Map()};const ears=new Map();
export async function voiceOn(){if(net.pub||!net.on)return false;try{voice.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch{net.note("The microphone is blocked. Allow it in the browser's settings.");return false}if(!net.on||net.pub){voiceOff();return false}voice.on=true;callAll();net.changed();return true}
export function voiceOff(){voice.on=false;for(const c of voice.out.values())try{c.close()}catch{}voice.out.clear();voice.mic?.getTracks().forEach(t=>t.stop());voice.mic=null}
export function callAll(){if(!voice.on||net.pub)return;for(const[i,pid]of net.pids){if(i==net.id||!pid||net.blocked.has(i)||voice.out.has(i))continue;const c=net.peer.call(pid,voice.mic);if(c){voice.out.set(i,c);c.on('close',()=>voice.out.get(i)==c&&voice.out.delete(i))}}}
function answer(c){const i=[...net.pids].find(([,p])=>p==c.peer)?.[0];if(!net.on||net.pub||!i||net.blocked.has(i)){c.close();return}c.answer();c.on('stream',s=>{deaf(i);const a=new Audio();a.srcObject=s;a.autoplay=true;a.play().catch(()=>{});ears.set(i,{a,c});loud(i,1)});c.on('close',()=>deaf(i))}
function deaf(i){const e=ears.get(i);if(e){ears.delete(i);e.a.srcObject=null;e.a.remove();try{e.c.close()}catch{}}voice.out.get(i)&&!net.pids.has(i)&&voice.out.delete(i)}
export const talking=i=>ears.has(i);
export function loud(i,v){const e=ears.get(i);if(e)e.a.volume=net.muted.has(i)?0:Math.max(0,Math.min(1,v))}
