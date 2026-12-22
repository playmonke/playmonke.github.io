import * as T from 'three';
import { Q, TOP, mat, add, sqPos, piece, ice, bubble, HATS, CHAIRS, AURAS, OUTFITS, SKINS, TABLES, clock as fxClock, aura, hand, person, make, canvasTex, room, table, crate } from './world.js';
import { net, voice, bad, pubName, sha, unlock, loadKey, dropKey, send, command, leave, join, joinPublic, newCode, accept, endMatch, hang, voiceTick, voicePlace, canOnline } from './net.js';
const { RAR, BOXES, AB } = UC, $ = id => document.getElementById(id);
try { await Promise.race([Promise.all(['40px "Lilita One"', '700 20px Nunito', '900 20px Nunito'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch { }

// ---- saved stuff (stays in this browser) ----
const KEY = 'unboxed-chess-1', TYPES = 'pnbrqk', PN = { p: 'Pawns', n: 'Knights', b: 'Bishops', r: 'Rooks', q: 'Queen', k: 'King', x: 'Wall' };
const fresh = () => ({ pawns: 1000, own: ['banana', 'splinter', 'gum', 'vine'], load: { p: ['banana', null], n: ['splinter', null], b: ['vine', null], r: [null, null], q: ['gum', null], k: [null, null] }, hat: 'none', chair: 'wood', aura: 'none', outfit: 'hoodie', skin: 'classic', gifts: {}, key: null, band: null, voice: false, pin: null, banned: false, have: [], codes: [], name: 'Player', admin: false, free: false, wins: 0 });
let me = fresh();
try { me = { ...me, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
if (!me.key) me.admin = false; else loadKey(me.key).then(ok => { if (!ok) { me.admin = false; me.key = null; } });
// The parent PIN and age group are shared with Play Monke when both are on the same device.
const monke = (() => { try { return JSON.parse(localStorage.getItem('monke.profile') || '{}') || {}; } catch { return {}; } })();
const pinHash = () => monke.pinH || me.pin, band = () => me.band || (monke.ageBand === 'teen' ? 'teen' : monke.ageBand ? 'kid' : null); let parentUntil = 0; const parent = () => Date.now() < parentUntil;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { } };
const CODES = ['PAWN', 'KNIGHT', 'BISHOP', 'ROOK', 'QUEEN', 'KING'];

// ---- sound ----
let ac; const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { } };
function note(f, t = 0, d = .15, type = 'triangle', v = .12, to = f) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); }
function noise(t = 0, d = .4, v = .2, f = 900) { if (!ac) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(l).connect(g).connect(ac.destination); s.start(ac.currentTime + t); }
const SND = {
  tap: () => note(520, 0, .06), put: () => { noise(0, .08, .3, 1400); note(180, 0, .08); }, bad: () => note(160, 0, .18, 'square', .05, 110), take: () => { noise(0, .16, .3, 2200); note(300, 0, .15, 'square', .06, 90); },
  beam: () => { note(110, 0, .5, 'sawtooth', .08, 440); note(440, .4, .9, 'sawtooth', .1, 300); noise(.4, .9, .25, 2600); }, boom: () => { noise(0, .9, .5, 600); note(90, 0, .7, 'sine', .3, 30); },
  magic: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .06, .2)), ice: () => [1568, 1319, 1760].forEach((f, i) => note(f, i * .07, .25, 'sine', .08)), win: () => [523, 523, 523, 698, 880, 1047].forEach((f, i) => note(f, i * .13, .3)), lose: () => [392, 349, 311, 262].forEach((f, i) => note(f, i * .2, .35)),
  rook: () => { [196, 196, 196, 155].forEach((f, i) => note(f, i * .2, i > 2 ? .9 : .17, 'sawtooth', .1)); try { const u = new SpeechSynthesisUtterance('And he sacrifices... THE ROOK!'); u.rate = 1.05; u.pitch = 1.2; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { } },
  unbox: r => { SND.magic(); if ('LMS'.includes(r)) [784, 988, 1175, 1568].forEach((f, i) => note(f, .3 + i * .1, .4)); }
};

// ---- scene ----
const view = $('view'), R = new T.WebGLRenderer({ canvas: view, antialias: true });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.SRGBColorSpace; R.xr.enabled = true;
const scene = new T.Scene(), rig = new T.Group(), cam = new T.PerspectiveCamera(52, 1, .03, 40); scene.add(rig); rig.add(cam);
const W = room(scene, BOXES, R), main = new T.Group(); scene.add(main);
const plain = canvasTex(512, 512, x => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#d9694f' : '#ffe9c2'; x.fillRect(c * 64, r * 64, 64, 64); } });
// ---- online ----
const acts = []; let lastFoe = null, invite = null, band0 = null;
const foeId = () => match ? (match.a === net.id ? match.b : match.a) : lastFoe, has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const myLook = () => ({ n: me.name, hat: me.hat, chair: me.chair, aura: me.aura, outfit: me.outfit, skin: me.skin, load: me.load });
function lookOf(id) { const l = net.players.get(id)?.look || {}; return { hat: has(HATS, l.hat) ? l.hat : 'none', chair: has(CHAIRS, l.chair) ? l.chair : 'wood', aura: has(AURAS, l.aura) ? l.aura : 'none', outfit: has(OUTFITS, l.outfit) ? l.outfit : 'hoodie', skin: has(SKINS, l.skin) ? l.skin : 'classic', n: l.n }; }
function nameOf(id) { if (!id) return 'Player'; if (net.isPublic()) return pubName(id); const n = String(id === net.id ? me.name : net.players.get(id)?.look?.n || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12); return n && !bad(n) ? n : pubName(id); }
const people = new Map(), hidden = new Set();
function sendLook() { net.look = myLook(); if (net.role === 'host' || net.role === 'client') { const p = net.players.get(net.id); if (p) p.look = net.look; send('look', { look: net.look }); } }
function avatar(id) {
  dropAvatar(id); if (id === net.id || hidden.has(id)) return; const l = lookOf(id); let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const g = person({ ...l, skin: ['#ffcf9f', '#e0a374', '#a86a42', '#f7dcc0', '#7a4a2c'][h % 5], hair: ['#5a3420', '#26222e', '#ffcf5a', '#c8502a', '#7a3cff'][(h >>> 4) % 5], eyes: ['#2b6fd0', '#3a8a4a', '#7a4a2c'][(h >>> 8) % 3] });
  const tag = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(512, 96, x => { x.fillStyle = '#3b1d4ad0'; x.beginPath(); x.roundRect(6, 6, 500, 84, 30); x.fill(); x.fillStyle = net.players.get(id)?.admin ? '#ffc93c' : '#fff'; x.font = '54px "Lilita One",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((net.players.get(id)?.admin ? 'ADMIN ' : '') + nameOf(id), 256, 52, 470); }), transparent: true })); tag.scale.set(.5, .094, 1); tag.position.y = 1.62; g.add(tag); const a = aura(l.aura); g.add(a); g.visible = false; scene.add(g); people.set(id, { g, a, tag, p: null, t: null, say: null });
}
function dropAvatar(id) { const q = people.get(id); if (q) { scene.remove(q.g); people.delete(id); } }
const num = (v, n) => Array.isArray(v) && v.length === n && v.every(x => Number.isFinite(x) && Math.abs(x) < 20);
Object.assign(net.on, {
  status() { menu.dirty = true; }, players() { [...people.keys()].forEach(i => avatar(i)); menu.dirty = true; },
  in() { for (const id of net.players.keys()) avatar(id); if (me.admin) command('badge', '*'); say(net.isPublic() ? 'You are in a public lobby!' : `You are in room ${net.code}!`); SND.magic(); go('online'); },
  join(id) { avatar(id); if (me.admin) command('badge', '*'); say(`${nameOf(id)} came in!`); SND.magic(); menu.dirty = true; }, left(id) { gone(id); dropAvatar(id); hang(id); if (invite === id) invite = null; menu.dirty = true; },
  look(id) { avatar(id); menu.dirty = true; }, free() { menu.dirty = true; }, hostgone() { if (match && !over) gone(foeId()); }, off() { [...people.keys()].forEach(dropAvatar); invite = null; menu.dirty = true; tray.dirty = true; },
  match(m) { menu.dirty = true; if (m.a !== net.id && m.b !== net.id) return; invite = null; SND.magic(); start('online', 0, null, { match: m, side: m.b === net.id ? 1 : 0 }); },
  msg(m) {
    if (hidden.has(m.from)) return; const q = people.get(m.from);
    if (m.t === 'pose' && q && num(m.h, 5) && num(m.l, 3) && num(m.r, 3)) { q.t = m; if (!q.p) q.p = { h: m.h.slice(), l: m.l.slice(), r: m.r.slice() }; }
    if (m.t === 'say' && SAYS[m.i]) { bubbleSay(q, SAYS[m.i]); if (match && m.from === foeId() || !match) say(`${nameOf(m.from)}: ${SAYS[m.i]}`); note(700, 0, .08); note(900, .08, .1); }
    if (m.t === 'chal') { if (match && !over || invite) return send('no', {}, m.from); invite = m.from; SND.magic(); go('invite'); } if (m.t === 'no') say(`${nameOf(m.from)} can't play right now.`);
    if (match && m.m === match.id && m.from === foeId() && !over) { if (m.t === 'act' && acts.length < 3) { acts.push(m.act); runAct(); } if (m.t === 'resign') finish({ w: mySide, why: 'quit', who: nameOf(m.from) }); }
  },
  admin(m) {
    if (m.c === 'nuke') { if (match && m.arg === match.id && m.from === foeId() && !over) nukeGo(true); return; } if (m.c === 'kick' || m.c === 'ban') { if (m.c === 'ban') { me.banned = true; save(); } leave(true); net.status = m.c === 'ban' ? 'A Chess Admin banned this device from online play.' : 'A Chess Admin kicked you out of the room.'; return go('online'); }
    const a = m.arg || {}; let t = ''; if (Number.isInteger(a.pawns) && a.pawns > 0 && a.pawns <= 5000) { me.pawns += a.pawns; t = `${a.pawns} pawns`; } if (Number.isInteger(a.box) && BOXES[a.box]) { const k = a.box + (a.lucky ? 'L' : ''); me.gifts[k] = (me.gifts[k] || 0) + 1; t = `a ${a.lucky ? 'LUCKY ' : ''}${BOXES[a.box].name}! Open it in Ability boxes`; } if (has(AB, a.ab)) { if (!me.own.includes(a.ab)) me.own.push(a.ab); t = AB[a.ab].name; } if (t) { save(); SND.win(); say(`A Chess Admin gave you ${t}!`); menu.dirty = true; }
  }
});
const SAYS = ['Hi!', 'Good game!', 'Nice move!', 'Whoa!', 'Oops!', 'Rematch?'];
function bubbleSay(q, t) { if (!q) return; if (q.say) q.g.remove(q.say); const s = q.say = new T.Sprite(new T.SpriteMaterial({ transparent: true, map: canvasTex(384, 128, x => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(8, 8, 368, 100, 40); x.fill(); x.fillStyle = '#3b1d4a'; x.font = '52px "Lilita One",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 192, 62, 340); }) })); s.scale.set(.48, .16, 1); s.position.y = 1.8; q.g.add(s); setTimeout(() => { if (q.say === s) { q.g.remove(s); q.say = null; } }, 4000); }
function runAct() { if (busy || over || !match || S.turn === mySide || !acts.length) return; const a = acts.shift(), v = UC.check(S, a); if (!v) { say('Oops, the two games got mixed up. This one ends in a tie.'); return finish({ w: -1, why: 'The games got mixed up' }); } if (v.move) move(v.move); else cast(v.ability.s, v.ability.slot, v.ability.t); }
function gone(id) { if (match && id === foeId() && !over) finish({ w: mySide, why: 'left', who: nameOf(id) }); }
function quitMatch() { if (match && !over) { send('resign', { m: match.id }, foeId()); finish({ w: 1 - mySide, why: 'quit', who: nameOf(foeId()) }); } }
let poseT = 0, voiceT = 0; const Pv = new T.Vector3(), Pd = new T.Vector3(), Pl = new T.Vector3(), Pr = new T.Vector3();
function netTick(dt) {
  if (net.role !== 'host' && net.role !== 'client') return; cam.getWorldPosition(Pv); cam.getWorldDirection(Pd); const yaw = Math.atan2(-Pd.x, -Pd.z), pit = Math.asin(Math.max(-1, Math.min(1, Pd.y)));
  // someone sitting at a computer is shown sitting in the chair, not hovering where their camera is
  const sz = mySide ? -1 : 1, sat = !R.xr.isPresenting && match && Math.hypot(C3.p.x - main.position.x, C3.p.z - main.position.z - .98 * sz) < .35; if (sat) { Pv.set(main.position.x, 1.14, main.position.z + .84 * sz); }
  if ((poseT -= dt) <= 0) {
    poseT = .1; const f = v => v.toArray().map(x => +x.toFixed(2)); if (R.xr.isPresenting && ctr.some(o => o.src)) for (const o of ctr) o.g.getWorldPosition(o.src?.handedness === 'left' ? Pl : Pr); else { const c = Math.cos(yaw), s = Math.sin(yaw); Pl.set(Pv.x - c * .3 - s * .25, Pv.y - .4 + (sat ? .06 : 0), Pv.z + s * .3 - c * .25); if (myHand.visible) Pr.copy(myHand.position); else Pr.set(Pv.x + c * .3 - s * .25, Pv.y - .4, Pv.z - s * .3 - c * .25); }
    send('pose', { h: [...f(Pv), +yaw.toFixed(2), +(sat ? pit * .35 : pit).toFixed(2)], l: f(Pl), r: f(Pr) });
  }
  for (const [id, q] of people) { if (!q.p) continue; const k = Math.min(1, dt * 10), P = q.p, N = q.t; for (const n of 'hlr') for (let i = 0; i < P[n].length; i++) { let d = N[n][i] - P[n][i]; if (n === 'h' && i === 3) d = Math.atan2(Math.sin(d), Math.cos(d)); P[n][i] += d * k; } q.g.visible = true; q.g.position.set(P.h[0], P.h[1] - 1.22, P.h[2]); q.g.rotation.y = P.h[3]; const u = q.g.userData; u.head.rotation.x = P.h[4]; q.g.updateMatrixWorld(); u.L.position.copy(q.g.worldToLocal(Pv.fromArray(P.l))); u.R.position.copy(q.g.worldToLocal(Pv.fromArray(P.r))); q.a.userData.tick?.(time); q.a.position.y = 1.22 - P.h[1]; }
  voice.ac = ac; voice.on = me.voice; if ((voiceT -= dt) <= 0) { voiceT = 1.5; voiceTick(); } voicePlace(id => { if (id) { const q = people.get(id); return q && q.p && { x: q.p.h[0], y: q.p.h[1], z: q.p.h[2] }; } cam.getWorldPosition(Pv); return { p: Pv, f: Pd }; });
}
table(main, new T.MeshStandardMaterial({ map: plain, roughness: .55 }));
const B = new T.Group(); B.position.y = TOP; main.add(B); // everything on the board
const seats = [0, 1].map(i => { const g = new T.Group(); g.position.set(0, 0, i ? -1.05 : 1.05); if (i) g.rotation.y = Math.PI; main.add(g); return g; });
const shadows = o => o.traverse(m => { if (m.isMesh) m.castShadow = true; });
let bot, botBase = new T.Vector3(0, -.14, -.84);
function setBot(o) { if (bot) main.remove(bot); bot = person(o); bot.position.copy(botBase); bot.rotation.y = Math.PI; main.add(bot); seats[1].clear(); seats[1].add(make(CHAIRS, o.chair)); }
let statue, myAura = aura('none');
function dress() {
  W.you.clear(); const c = make(CHAIRS, me.chair); c.position.z = .28; statue = person({ hat: me.hat, outfit: me.outfit }); statue.position.y = .1; const a = aura(me.aura); statue.userData.aura = a; const sk = piece('k', 1, me.skin), s2 = piece('q', 0, me.skin); sk.scale.setScalar(3); s2.scale.setScalar(3); sk.position.set(-.5, 0, -.3); sk.rotation.y = Math.PI; s2.position.set(.5, 0, -.3); W.you.add(c, statue, a, sk, s2); sendLook();
  if (mode !== 'bot' || !S) { } const mine = seats[S && mode === 'online' ? mySide : 0]; mine.clear(); mine.add(make(CHAIRS, me.chair)); scene.remove(myAura); myAura = aura(me.aura); scene.add(myAura);
}
const LV = [{ name: 'Pip', pay: 100, skin: 'classic', who: { skin: '#8fd6f2', outfit: 'varsity', hat: 'propeller', chair: 'bean', hair: '#ff8a3d', eyes: '#7a3cff' } }, { name: 'Blip', pay: 200, skin: 'neon', who: { skin: '#b9c4d6', outfit: 'robot', hat: 'none', chair: 'gamer', hair: null, eyes: '#ff3c5a' } }, { name: 'Grandmaster Boom', pay: 300, skin: 'lava', who: { skin: '#ff8a68', outfit: 'wizard', hat: 'king', chair: 'king', hair: '#26222e', eyes: '#ff8a00', mad: true } }];
setBot(LV[0].who);

// ---- animation helpers ----
const tweens = [], bits = [];
const tween = (d, f, done, wait = 0) => tweens.push({ t: -wait, d, f, done });
const ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
const bitGeo = new T.BoxGeometry(.014, .014, .014), glow = c => mat(c, { emissive: c, emissiveIntensity: .8 });
function burst(pos, color, n = 14, v = .7) { for (let i = 0; i < n; i++) { const m = new T.Mesh(bitGeo, glow(color)); m.position.copy(pos); B.add(m); bits.push({ m, v: new T.Vector3((Math.random() - .5) * v, Math.random() * v + .2, (Math.random() - .5) * v), t: .8 }); } }

// ---- game state ----
let S = null, mode = 'bot', level = 0, over = null, busy = false, sel = -1, armed = -1, hints = [], mySide = 0, match = null, table0 = 0, popAt = -1, botArm = -1, last = [], msg = 'Welcome! Pick a game to play.', gameId = 0, chip = null;
const meshes = new Map(), marks = new T.Group(), traps = new T.Group(); B.add(marks, traps);
const human = () => S && !over && !busy && (mode === 'friend' || S.turn === mySide);
const markG = { dot: new T.CylinderGeometry(.016, .016, .003, 16), ring: new T.TorusGeometry(.041, .0045, 6, 28), sq: new T.PlaneGeometry(Q * .96, Q * .96) };
let skins = ['classic', 'classic'];
function moveTable(k) { table0 = k; main.position.set(TABLES[k][0], 0, TABLES[k][1]); W.seat(k); W.sun.position.set(main.position.x + 2.2, 5, main.position.z + 2.6); W.sun.target.position.copy(main.position); W.sun.target.updateMatrixWorld(); }
function start(m, lv = 0, st, o = {}) {
  if (match && m !== 'online') quitMatch(); mode = m; level = lv; gameId++; over = null; busy = false; sel = armed = popAt = -1; last = []; acts.length = 0; mySide = o.side || 0; match = o.match || null; moveTable(match ? match.tb : 0);
  S = st || (m === 'online' ? UC.newGame(UC.cleanLoad(match.la), UC.cleanLoad(match.lb), match.seed) : UC.newGame(structuredClone(me.load), m === 'friend' ? structuredClone(me.load) : UC.botLoad(lv)));
  skins = m === 'online' ? (mySide ? [lookOf(foeId()).skin, me.skin] : [me.skin, lookOf(foeId()).skin]) : [me.skin, m === 'bot' ? LV[lv].skin : me.skin];
  if (m === 'bot') setBot(LV[lv].who); bot.visible = m === 'bot'; seats.forEach((g, i) => { g.clear(); g.add(make(CHAIRS, m === 'bot' && i ? LV[lv].who.chair : m === 'online' && i !== mySide ? lookOf(foeId()).chair : me.chair)); });
  for (const x of meshes.values()) B.remove(x.g); meshes.clear(); sync(); menu.close(); placeTray(); sit(m === 'friend' ? S.turn : mySide); if (R.xr.isPresenting) vrSeat();
  say(m === 'friend' ? 'Cream goes first. Take turns!' : m === 'online' ? `You vs ${nameOf(foeId())}! You are ${mySide ? 'purple' : 'cream'}.` : `You vs ${LV[lv].name}! ${R.xr.isPresenting ? 'Grip a piece to grab it' : 'Tap a piece to begin'}.`); next();
}
const say = t => { msg = t; tray.dirty = true; };
function sync(quick) {
  const seen = new Set();
  S.b.forEach((p, s) => {
    if (!p) return; seen.add(p.id); let x = meshes.get(p.id); const to = sqPos(s), look = p.t + p.c;
    if (!x || x.look !== look) {
      const g = piece(p.t, p.c, skins[p.c]); shadows(g); if (x) { B.remove(x.g); burst(to.clone().setY(.06), '#ffc93c'); }
      g.position.copy(to); B.add(g); const isNew = !x && meshes.size > 31; x = { g, look, s }; meshes.set(p.id, x);
      if (isNew) { g.scale.setScalar(.01); tween(.35, k => g.scale.setScalar(Math.max(.01, ease(k)))); burst(to.clone().setY(.05), '#7dffb0'); }
    } else if (x.s !== s || quick) {
      const a = x.g.position.clone(), h = quick ? 0 : .05 + a.distanceTo(to) * .12; x.s = s;
      tween(quick ? .12 : .34, k => { x.g.position.lerpVectors(a, to, ease(k)); x.g.position.y += Math.sin(k * Math.PI) * h; }, () => SND.put());
    }
    for (const [k, on, f] of [['ice', p.f, ice], ['bub', p.s, bubble]]) { if (on && !x[k]) x.g.add(x[k] = f()); if (!on && x[k]) { x.g.remove(x[k]); x[k] = null; } }
  });
  for (const [id, x] of meshes) if (!seen.has(id)) { meshes.delete(id); const g = x.g, wall = x.look[0] === 'x'; if (!wall) SND.take(); burst(g.position.clone().setY(.05), x.look[1] === '1' ? '#b06ae0' : '#fff1d0', wall ? 5 : 16); tween(.3, k => { g.scale.setScalar(1 - k * .99); g.rotation.y += .3; g.position.y = k * .16; }, () => B.remove(g)); }
  traps.clear(); S.traps.forEach(t => { const p = sqPos(t.s), m = add(traps, new T.CylinderGeometry(Q * .42, Q * .42, .003, 24), t.lava ? glow('#ff6a1a') : '#1d1420', p.x, .002, p.z); add(traps, markG.ring, t.c ? '#b06ae0' : '#1fa39a', p.x, .004, p.z, Math.PI / 2); });
  mark();
}
const mats2 = {}, mm = (c, o = .85) => mats2[c + o] ||= new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
function mark() {
  marks.clear(); const flat = (s, c, o) => { const p = sqPos(s), m = new T.Mesh(markG.sq, mm(c, o)); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .0008, p.z); marks.add(m); };
  last.forEach(s => flat(s, '#ffd93b', .35)); if (sel >= 0) flat(sel, '#29d3c2', .7);
  if (S && !over) for (const c of [0, 1]) if (UC.inCheck(S, c)) flat(UC.king(S, c), '#ff1f3d', .75);
  if (chip && human() && sel < 0) S.b.forEach((p, s) => { if (p && p.c === S.turn && p.t === chip.t) flat(s, '#ffc93c', .6); });
  for (const s of hints) { const p = sqPos(s), foe = S.b[s], m = new T.Mesh(foe || armed >= 0 ? markG.ring : markG.dot, mm(armed >= 0 ? '#2b7bff' : foe ? '#ff1f3d' : '#149c8f', .95)); if (foe || armed >= 0) m.rotation.x = Math.PI / 2; m.position.set(p.x, .005, p.z); marks.add(m); }
  tray.dirty = true;
}
function pick(s) { sel = s; armed = popAt = -1; layoutPop(); hints = s >= 0 ? UC.legal(S, s).map(m => m.t) : []; if (s >= 0) chip = null; mark(); }
const slotOf = i => { const p = S && S.b[sel]; return p && S.load[p.c][p.t][i] || null; };
function arm(i) {
  const p = S.b[sel], id = slotOf(i); if (!human() || !id) return; const a = AB[id], w = S.cd[p.c][p.t + i];
  if (armed === i) return pick(sel);
  if (w > 0) { SND.bad(); return say(`${a.name} is ready in ${w} turn${w > 1 ? 's' : ''}.`); }
  const t = UC.targets(S, sel, id); if (!t.length) { SND.bad(); return say(p.f ? 'That piece is stuck right now!' : `Nothing for ${a.name} to do from here.`); }
  SND.tap(); if (t.length === 1 && t[0] === sel) return cast(sel, i, sel);
  armed = i; popAt = -1; layoutPop(); hints = t; say(`${a.name}: pick a blue circle!`); mark();
}
function tapSquare(s) { // returns true if something happened
  if (!human() || s < 0) return false;
  if (sel >= 0 && hints.includes(s)) { if (armed >= 0) cast(sel, armed, s); else move(UC.legal(S, sel).find(m => m.t === s)); return true; }
  const p = S.b[s];
  if (p && p.c === S.turn) { SND.tap(); pick(s === sel && armed < 0 ? -1 : s); if (sel >= 0 && !hints.length) say(p.f ? 'Frozen! It has to wait.' : UC.inCheck(S, S.turn) ? 'Your king is in danger! Save the king first.' : 'That piece can’t move right now.'); else if (sel >= 0) say(UC.inCheck(S, S.turn) ? 'CHECK! Save your king!' : 'Move it, or use an ability.'); return true; }
  pick(-1); return false;
}
function tell(a) { if (mode === 'online' && match && S.turn === mySide) send('act', { m: match.id, act: { ...a, n: S.n } }, foeId()); }
function move(m) { tell({ k: 'm', f: m.f, t: m.t }); last = [m.f, m.t]; pick(-1); UC.applyMove(S, m); sync(); after(.45); }
function cast(s, i, t) {
  tell({ k: 'a', s, i, t });
  const p = S.b[s], a = AB[S.load[p.c][p.t][i]]; last = [s, t]; pick(-1); busy = true; say(`${a.icon} ${a.name}!`);
  const d = fx(a, s, t), id = gameId; tween(d, () => { }, () => { if (id !== gameId) return; UC.useAbility(S, s, i, t); sync(); after(.6); });
}
function after(d) { busy = true; const id = gameId; tween(d, () => { }, () => { if (id === gameId) { busy = false; next(); } }); }
function next() {
  const r = UC.result(S); if (r) return finish(r);
  const ck = UC.inCheck(S, S.turn), stuck = ck && !UC.allLegal(S).length;
  if (mode === 'online') { const mine = S.turn === mySide; if (S.n || !mine) say(mine ? (stuck ? 'Last chance! Only an ability can save you!' : ck ? 'CHECK! Your king is in danger!' : 'Your turn!') : `${nameOf(foeId())} is thinking...` + (ck ? ' CHECK!' : '')); if (!mine) runAct(); }
  else if (mode === 'friend') { sit(S.turn); say((S.turn ? 'Purple' : 'Cream') + "'s turn." + (ck ? ' CHECK!' : '')); }
  else if (S.turn === 0) { if (S.n) say(stuck ? 'Last chance! Only an ability can save you!' : ck ? 'CHECK! Your king is in danger!' : 'Your turn!'); }
  else { say(`${LV[level].name} is thinking...`); busy = true; const id = gameId, t0 = performance.now(); ask(S, level).then(act => { const wait = Math.max(0, .7 - (performance.now() - t0) / 1000); tween(wait, () => { }, () => { if (id === gameId) botDo(act); }); }); }
  mark();
}
function finish(r) {
  over = r; busy = false; let t; const how = r.why === 'mate' ? 'Checkmate!' : 'The king got knocked out!';
  if (r.w < 0) { t = `It's a tie! ${r.why}.`; if (mode === 'bot' && !r.none) { me.pawns += 50; t += ' +50 pawns'; } SND.magic(); }
  else if (mode === 'friend') { t = `${how} ${r.w ? 'Purple' : 'Cream'} wins!`; SND.win(); }
  else if (r.w === mySide) { const p = r.nuke ? 0 : mode === 'online' ? 150 : LV[level].pay; me.pawns += p; me.wins++; t = `${r.nuke ? 'BOOM!' : r.why === 'left' ? `${r.who} left.` : r.why === 'quit' ? `${r.who} gave up.` : how} YOU WIN!${p ? ` +${p} pawns` : ''}`; SND.win(); for (let i = 0; i < 6; i++) tween(.1, () => { }, () => burst(new T.Vector3((Math.random() - .5) * .7, .25, (Math.random() - .5) * .6), ['#ffc93c', '#ff6b5e', '#29d3c2'][i % 3], 18, 1.2), i * .2); }
  else { const p = r.why === 'quit' ? 0 : 20; me.pawns += p; t = `${r.nuke ? 'An admin dropped the NUKE!' : r.why === 'quit' ? 'You gave up.' : how} ${mode === 'online' ? r.who || nameOf(foeId()) : LV[level].name} wins.${p ? ' +20 pawns for trying!' : ''}`; SND.lose(); }
  if (mode === 'online' && match) { if (net.role === 'host') endMatch(match.id); else send('over', { m: match.id }, 'unboxedchess-' + net.code); lastFoe = foeId(); match = null; }
  popAt = -1; layoutPop(); save(); say(t); mark();
}
// computer player thinks in a worker so VR stays smooth
let wk; const waits = {}; let wn = 0;
try { wk = new Worker('engine.js'); wk.onmessage = e => { waits[e.data.n]?.(e.data.act); delete waits[e.data.n]; }; wk.onerror = () => { wk = null; for (const n in waits) waits[n](null); }; } catch { }
const ask = (S, level) => new Promise(r => { if (!wk) return setTimeout(() => r(UC.think(S, level)), 60); const n = ++wn; waits[n] = a => r(a || UC.think(S, level)); setTimeout(() => waits[n] && (delete waits[n], r(UC.think(S, Math.min(level, 1)))), 9000); wk.postMessage({ n, S, level }); });
const bots = [];
function botDo(act) {
  const from = act.move ? act.move.f : act.ability.s, to = act.move ? act.move.t : act.ability.t, h = bot.userData.R, home = new T.Vector3(.3, .85, -.22), loc = s => bot.worldToLocal(B.localToWorld(sqPos(s).setY(.13))), a = loc(from), b = loc(to), id = gameId;
  tween(.35, k => h.position.lerpVectors(home, a, ease(k)), () => {
    if (id !== gameId) return h.position.copy(home); if (act.move) move(act.move); else cast(act.ability.s, act.ability.slot, act.ability.t);
    tween(.34, k => h.position.lerpVectors(a, act.move ? b : a, ease(k)), () => tween(.35, k => h.position.lerpVectors(act.move ? b : a, home, ease(k))));
  });
}
function nukeGo(remote) {
  if (remote !== true) { if (!human() || !me.admin) return; if (mode === 'online') command('nuke', foeId(), match.id); } pick(-1); busy = true; say('CHESS ADMIN NUKE!'); SND.boom(); const id = gameId, by = remote === true ? 1 - mySide : S.turn;
  const m = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.MeshBasicMaterial({ color: '#fff3b0', transparent: true })); m.position.set(0, .05, by ? .2 : -.2); B.add(m);
  tween(1.3, k => { m.scale.setScalar(.02 + ease(k) * .75); m.material.opacity = 1 - k * k; shake = R.xr.isPresenting ? 0 : .02 * (1 - k); }, () => { B.remove(m); shake = 0; });
  tween(.35, () => { }, () => { if (id !== gameId) return; UC.nuke(S, by); sync(); finish({ w: by, why: 'king', nuke: true }); });
}
let shake = 0;
function fx(a, s, t) { // draws the ability, returns how long to wait before it hits
  const p = sqPos(s).setY(.06), q = sqPos(t).setY(.06), c = a.id === 'bluebeam' ? '#3aa0ff' : a.color, tmp = (o, d, f) => { B.add(o); tween(d, k => f(k), () => B.remove(o)); };
  const line = (from, to, r, d, wait = 0) => { const len = from.distanceTo(to), o = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 18), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .75 })), i = new T.Mesh(new T.CylinderGeometry(.5, .5, 1.02, 14), new T.MeshBasicMaterial({ color: '#ffffff' })); o.add(i); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()); o.visible = false; B.add(o); tween(d, k => { o.visible = true; const g = Math.min(1, k * 5), w = r * (k > .7 ? (1 - k) / .3 : 1) * (1 + Math.sin(k * 60) * .12); o.scale.set(w, len * g, w); o.position.lerpVectors(from, to, g / 2); }, () => B.remove(o), wait); };
  const boom = (r, wait = 0) => { const o = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: c, transparent: true })); o.visible = false; B.add(o); tween(.5, k => { o.visible = true; o.position.copy(q); o.scale.setScalar(.01 + r * ease(k)); o.material.opacity = .9 * (1 - k); }, () => B.remove(o), wait); };
  const icon = (to, d = .5) => { const o = sprite(a.icon); tmp(o, d, k => { o.position.lerpVectors(p, to, ease(k)); o.position.y += Math.sin(k * Math.PI) * .22 + .04; }); };
  if (a.kind === 'beam') { const d = q.clone().sub(p).normalize(), e = p.clone(); while (Math.abs(e.x) < Q * 4.6 && Math.abs(e.z) < Q * 4.6) e.addScaledVector(d, .02); SND.beam(); const o = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: c })); tmp(o, .45, k => { o.position.copy(p); o.scale.setScalar(.008 + k * .035 + Math.sin(k * 50) * .003); }); line(p, e, a.id === 'bluebeam' ? .045 : .022, 1, .42); return .75; }
  if (a.kind === 'blast') { icon(q); boom(a.p.shape === 'huge' ? .26 : a.p.shape === 'square' ? .17 : .13, .45); setTimeout(SND.boom, 430); return .6; }
  if (a.kind === 'rain') { SND.boom(); for (let i = 0; i < 8; i++) { const x = new T.Vector3((Math.random() - .5) * .7, 0, (Math.random() - .5) * .6), o = sprite(a.icon); o.position.set(x.x, .7, x.z); tmp(o, .7, k => { o.position.y = .7 * (1 - Math.min(1, k * 1.4 * (1 + i * .05))); }); } return .7; }
  if (a.kind === 'sac') { SND.rook(); const g = meshes.get(S.b[s].id).g; tween(1, k => { g.position.y = Math.sin(k * Math.PI / 2) * .14; g.rotation.y = k * 14; }); boom(.12, 1); return 1.05; }
  if (a.kind === 'freeze') { SND.ice(); icon(q); boom(a.p.rad ? .16 : .07, .4); return .55; }
  if (a.kind === 'zap') { icon(q, .45); setTimeout(() => note(200, 0, .2, 'square', .1, 60), 420); return .45; }
  SND.magic(); icon(t === s ? p.clone().setY(.2) : q); if (['burst', 'wave'].includes(a.kind)) boom(.2); return .45;
}
const sp = {}; function sprite(i) { sp[i] ||= new T.SpriteMaterial({ map: canvasTex(128, 128, x => { x.font = `96px ${EMO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i, 64, 70); }) }); const o = new T.Sprite(sp[i]); o.scale.setScalar(.1); return o; }

// ---- panels: one drawing used on the computer screen and floating in VR ----
const EMO = '"Noto Color Emoji","Segoe UI Emoji","Apple Color Emoji",sans-serif', INK = '#3b1d4a', CREAM = '#fff4dc';
class Panel {
  constructor(w, h, el, wide, draw) {
    Object.assign(this, { w, h, el, draw, hits: [], hot: -1, dirty: true, open: false }); el.width = w * 1.5; el.height = h * 1.5; this.x = el.getContext('2d');
    this.tex = new T.CanvasTexture(el); this.tex.colorSpace = T.SRGBColorSpace; this.mesh = new T.Mesh(new T.PlaneGeometry(wide, wide * h / w), new T.MeshBasicMaterial({ map: this.tex, transparent: true })); this.mesh.visible = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
    const at = e => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
    el.addEventListener('pointermove', e => { this.hover(...at(e)); el.style.cursor = this.hot >= 0 ? 'pointer' : ''; }); el.addEventListener('pointerleave', () => this.hover(-1, -1)); el.addEventListener('pointerdown', e => { wake(); this.press(...at(e)); });
  }
  find(x, y) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return i; } return -1; }
  hover(x, y) { const i = this.find(x, y); if (i !== this.hot) { this.hot = i; this.dirty = true; } }
  press(x, y) { const i = this.find(x, y); if (i >= 0) { SND.tap(); this.hits[i].f(); this.dirty = true; } }
  paint() { const x = this.x; x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.clearRect(0, 0, this.w, this.h); this.hits = []; this.draw(this); this.dirty = false; this.tex.needsUpdate = true; }
  rr(X, Y, w, h, r, c) { const x = this.x; x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); }
  txt(s, X, Y, z, c = INK, al = 'left', max = 9999, f = 'Lilita One') { const x = this.x; x.font = `${f === 'Nunito' ? '900 ' : ''}${z}px "${f}","Arial Rounded MT Bold",Arial,sans-serif,${EMO}`; const w = x.measureText(s).width; if (w > max) x.font = x.font.replace(/[\d.]+px/, (z * max / w).toFixed(1) + 'px'); x.fillStyle = c; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, X, Y); }
  wrap(s, X, Y, z, w, c = INK, al = 'left', lh = 1.25) { const x = this.x; x.font = `900 ${z}px Nunito,Arial,sans-serif,${EMO}`; let l = '', n = 0; const out = q => this.txt(q, X, Y + n++ * z * lh, z, c, al, 9999, 'Nunito'); for (const q of s.split(' ')) { const t = l ? l + ' ' + q : q; if (x.measureText(t).width > w && l) { out(l); l = q; } else l = t; } out(l); return Y + n * z * lh; }
  btn(X, Y, w, h, s, f, o = {}) { const hot = this.hot === this.hits.length, c = o.c || '#ffc93c'; this.rr(X, Y + 5, w, h, 14, '#00000038'); this.rr(X, Y + (hot ? 2 : 0), w, h, 14, o.off ? '#cdbfae' : c); if (hot && !o.off) this.rr(X, Y + 2, w, h, 14, '#ffffff38'); if (s) this.txt(s, X + w / 2, Y + h / 2 + 2, o.z || 28, o.off ? '#83766a' : o.t || INK, 'center', w - 16); this.hits.push({ x: X, y: Y, w, h, f }); }
  icon(i, X, Y, z) { const x = this.x; x.font = `${z}px ${EMO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText(i, X, Y + z * .06); }
}
// little abilities card
function abil(P, X, Y, w, h, id, f, o = {}) {
  const a = id && AB[id]; P.btn(X, Y, w, h, '', f, { c: a ? '#ffffff' : '#e8d9bd' }); if (!a) return P.txt(o.empty || 'Empty', X + w / 2, Y + h / 2, 22, '#8a7a66', 'center');
  P.rr(X, Y, 10, h, 5, RAR[a.rar].color); P.icon(a.icon, X + 42, Y + h / 2, Math.min(40, h * .6)); P.txt(a.name, X + 74, Y + h * .36, 23, INK, 'left', w - 82); P.txt(o.note || RAR[a.rar].name, X + 74, Y + h * .7, 18, RAR[a.rar].color, 'left', w - 82, 'Nunito'); if (o.on) { P.x.strokeStyle = '#1fa39a'; P.x.lineWidth = 6; P.x.beginPath(); P.x.roundRect(X, Y, w, h, 14); P.x.stroke(); }
}
let scr = { p: 'home' }, typed = '', codeMsg = '', kb = 'code', slot = null, page = 0, shop = 'skin';
const go = (p, o = {}) => { scr = { p, ...o }; page = 0; codeMsg = ''; typed = ''; if (p === 'load') slot = null; if (p === 'codes') kb = o.kb || 'code'; menu.show(); };
const TITLE = { home: 'Unboxed Chess', boxes: 'Ability boxes', box: '', open: '', load: 'Put abilities on pieces', style: 'My style', online: 'Play online', invite: 'Want to play?', person: '', gift: 'Pick a gift', codes: 'Code computer', help: 'How to play', admin: 'Chess admin' };
const menu = new Panel(960, 900, $('menu'), 1.15, P => {
  P.rr(0, 0, 960, 900, 34, INK); P.rr(8, 8, 944, 884, 28, CREAM); P.rr(8, 8, 944, 92, 28, '#1fa39a'); P.rr(8, 60, 944, 40, 0, '#1fa39a');
  P.txt(TITLE[scr.p] || (scr.id ? nameOf(scr.id) : BOXES[scr.i]?.name) || '', scr.p === 'home' ? 36 : 180, 56, 44, '#ffffff', 'left', 440);
  P.txt(`${me.pawns.toLocaleString()} pawns`, 850, 56, 30, '#ffe58a', 'right', 230);
  if (scr.p !== 'home') P.btn(26, 26, 130, 56, 'Back', () => { const id = scr.id; go(scr.p === 'box' || scr.p === 'open' ? 'boxes' : scr.p === 'gift' ? 'person' : scr.p === 'person' || kb !== 'code' && kb !== 'name' && scr.p === 'codes' ? 'online' : 'home', scr.p === 'gift' ? { id } : {}); }, { z: 26 }); P.btn(872, 26, 60, 56, 'X', () => menu.close(), { c: '#ff6b5e', t: '#fff' });
  SCR[scr.p](P);
});
menu.show = () => { if (!menu.open) placeMenu(); menu.open = menu.dirty = true; layout(); }; menu.close = () => { menu.open = false; layout(); };
const owned = (k, id) => LISTS[k][id][1] === 0 || me.have.includes(k + ':' + id), LISTS = { chair: CHAIRS, hat: HATS, aura: AURAS, outfit: OUTFITS, skin: SKINS };
const SCR = {
  home(P) {
    P.txt('Play the computer', 40, 140, 30); LV.forEach((l, i) => { P.btn(40 + i * 298, 166, 284, 128, '', () => start('bot', i), { c: ['#8fd6f2', '#b7e06a', '#ff9a7a'][i] }); P.txt(['Easy', 'Medium', 'Hard'][i], 182 + i * 298, 204, 38, INK, 'center'); P.txt(l.name, 182 + i * 298, 242, 22, INK, 'center', 260, 'Nunito'); P.txt(`Win ${l.pay} pawns`, 182 + i * 298, 270, 20, INK, 'center', 260, 'Nunito'); });
    P.btn(40, 316, 433, 76, 'Play ONLINE', () => go('online'), { c: '#ff6b5e', t: '#fff', z: 34 }); P.btn(487, 316, 433, 76, 'Two players here', () => start('friend'), { z: 32 });
    [['📦', 'Ability boxes', 'Open 15 kinds of boxes', 'boxes'], ['♟', 'My abilities', `${me.own.length} of 60 found`, 'load'], ['🎩', 'My style', 'Outfits, galaxy pieces, more', 'style'], ['💻', 'Code computer', 'Secret codes and your name', 'codes'], ['❓', 'How to play', 'Moves, abilities, controls', 'help'], ...(me.admin ? [['☢️', 'Chess admin', 'Shh! Top secret', 'admin']] : [])].forEach(([i, t, d, p], n) => { const x = 40 + n % 2 * 447, y = 418 + (n >> 1) * 132; P.btn(x, y, 433, 114, '', () => go(p), { c: '#ffffff' }); P.icon(i, x + 58, y + 57, 54); P.txt(t, x + 112, y + 42, 32, INK, 'left', 300); P.txt(d, x + 112, y + 78, 21, '#6b5a76', 'left', 306, 'Nunito'); });
    if (S && !over) return P.btn(300, 814, 360, 58, 'Give up this game', () => { if (match) quitMatch(); else { finish({ w: 1 - mySide, why: 'quit' }); } menu.close(); }, { c: '#fff', z: 26 });
    P.txt(`Test Edition 2    ${me.name}    ${me.wins} win${me.wins === 1 ? '' : 's'}`, 480, 846, 22, '#6b5a76', 'center', 860, 'Nunito');
  },
  boxes(P) { BOXES.forEach((b, i) => { const x = 32 + i % 5 * 181, y = 122 + (i / 5 | 0) * 250, n = b.items.filter(a => me.own.includes(a.id)).length; P.btn(x, y, 170, 232, '', () => go('box', { i }), { c: b.color }); P.rr(x + 10, y + 10, 150, 128, 12, '#ffffffd8'); P.icon(b.icon, x + 85, y + 76, 82); P.txt(b.name, x + 85, y + 160, 25, '#ffffff', 'center', 154); P.rr(x + 10, y + 180, 150, 42, 10, '#00000040'); P.txt(`${b.price}`, x + 20, y + 202, 24, '#ffe58a', 'left', 80); if (me.gifts[i] || me.gifts[i + 'L']) { P.rr(x + 96, y - 6, 80, 34, 17, '#ff1f5a'); P.txt('GIFT', x + 136, y + 12, 20, '#fff', 'center'); } P.txt(`${n}/${b.items.length}`, x + 150, y + 202, 22, '#fff', 'right'); }); P.txt('Pawns only come from playing. No real money, ever!', 480, 876, 19, '#6b5a76', 'center', 800, 'Nunito'); },
  box(P) {
    const b = BOXES[scr.i], o = UC.odds(b), l = UC.odds(b, true), pc = v => v ? (v < 10 ? v.toFixed(1) : Math.round(v)) + '%' : '-'; P.txt('Normal', 770, 126, 22, INK, 'center'); P.txt('Lucky', 880, 126, 22, '#c47a00', 'center');
    b.items.forEach((a, i) => { const y = 146 + i * 108; P.rr(32, y, 896, 98, 14, me.own.includes(a.id) ? '#ffffff' : '#f1e3c6'); P.rr(32, y, 10, 98, 5, RAR[a.rar].color); P.icon(a.icon, 90, y + 49, 56); P.txt(a.name, 138, y + 26, 28, INK, 'left', 330); P.txt(RAR[a.rar].name + (me.own.includes(a.id) ? '  (got it!)' : ''), 700, y + 26, 21, RAR[a.rar].color, 'right', 220, 'Nunito'); P.wrap(a.desc, 138, y + 56, 20, 560, '#5b4a66', 'left', 1.2); P.txt(pc(o[i]), 770, y + 49, 26, INK, 'center'); P.txt(pc(l[i]), 880, y + 49, 26, '#c47a00', 'center'); });
    const gk = l => scr.i + (l ? 'L' : ''), buy = lucky => { const gift = me.gifts[gk(lucky)] > 0; if (gift) me.gifts[gk(lucky)]--; const c = me.free || gift ? 0 : b.price * (lucky ? 2 : 1); if (me.pawns < c) { SND.bad(); scr.err = `You need ${c - me.pawns} more pawns. Win a game to earn some!`; return; } me.pawns -= c; const a = UC.openBox(b, lucky), dup = me.own.includes(a.id), back = dup ? Math.round(b.price / 4) : 0; if (dup) me.pawns += back; else me.own.push(a.id); save(); scr = { p: 'open', i: scr.i, a, dup, back, lucky, t: 0 }; note(150, 0, 1, 'sawtooth', .04, 600); };
    const pr = (n, l) => me.gifts[gk(l)] > 0 ? 'GIFT!' : me.free ? 'FREE' : `${n} pawns`; P.btn(60, 716, 400, 92, `Open: ${pr(b.price)}`, () => buy(false), { z: 34, off: !me.free && !me.gifts[gk()] && me.pawns < b.price }); P.btn(500, 716, 400, 92, `Lucky: ${pr(b.price * 2, true)}`, () => buy(true), { z: 34, c: '#ff8a3d', off: !me.free && !me.gifts[gk(true)] && me.pawns < b.price * 2 }); P.txt(scr.err || 'Lucky boxes only give Legendary, Mythic or Special!', 480, 846, 23, scr.err ? '#c81e3a' : '#6b5a76', 'center', 860, 'Nunito');
  },
  open(P) {
    const b = BOXES[scr.i], a = scr.a, t = scr.t, x = P.x, k = Math.min(1, t / 1.3), c = RAR[a.rar].color; P.rr(24, 116, 912, 760, 22, b.color); x.save(); x.beginPath(); x.roundRect(24, 116, 912, 760, 22); x.clip();
    if (t > 1.3) { x.translate(480, 420); for (let i = 0; i < 14; i++) { x.rotate(Math.PI / 7); x.fillStyle = '#ffffff30'; x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -800); x.lineTo(90, -800); x.rotate(t * .004); x.fill(); } } x.restore();
    if (t < 1.3) { x.save(); x.translate(480 + Math.sin(t * 50) * 16 * k, 500); x.rotate(Math.sin(t * 38) * .07 * k); const z = 1 + k * .25; x.scale(z, z); P.rr(-150, -90, 300, 200, 16, '#fff4dc'); P.rr(-165, -130, 330, 60, 14, scr.lucky ? '#ffc93c' : '#ff6b5e'); P.icon(b.icon, 0, 20, 120); x.restore(); P.txt('What will it be?', 480, 190, 48, '#fff', 'center'); return; }
    const s = Math.min(1, (t - 1.3) * 4), y = 440; P.rr(480 - 250 * s, y - 250 * s, 500 * s, 500 * s, 30, '#ffffff'); if (s < 1) return; P.rr(230, 190, 500, 70, 30, c); P.txt(RAR[a.rar].name, 480, 227, 38, '#fff', 'center'); P.icon(a.icon, 480, 370, 150); P.txt(a.name, 480, 494, 44, INK, 'center', 460); P.wrap(a.desc, 480, 548, 25, 440, '#5b4a66', 'center');
    P.txt(scr.dup ? `You already had it! Here's ${scr.back} pawns back.` : 'NEW ability!', 480, 662, 28, scr.dup ? INK : c, 'center', 460); P.btn(90, 736, 380, 90, 'Open another', () => go('box', { i: scr.i })); P.btn(490, 736, 380, 90, 'Put it on a piece', () => go('load'), { c: '#fff' });
  },
  load(P) {
    TYPES.split('').forEach((t, i) => { const y = 116 + i * 100; P.txt(PN[t], 32, y + 46, 27, INK, 'left', 108); for (const s of [0, 1]) abil(P, 146 + s * 398, y, 386, 88, me.load[t][s], () => { slot = slot && slot[0] === t && slot[1] === s ? null : [t, s]; }, { on: slot && slot[0] === t && slot[1] === s, empty: 'Tap to add an ability' }); });
    if (!slot) { P.txt('Tap a spot, then pick an ability for it.', 480, 750, 30, INK, 'center'); P.txt('Each kind of piece can hold 2 abilities. Changes count in your next game.', 480, 796, 22, '#6b5a76', 'center', 860, 'Nunito'); return; }
    const l = [null, ...me.own.filter(id => !AB[id].p.piece || AB[id].p.piece === slot[0]).sort((a, b) => 'SMLERC'.indexOf(AB[a].rar) - 'SMLERC'.indexOf(AB[b].rar))]; P.rr(20, 716, 920, 166, 16, '#1fa39a');
    l.slice(page * 3, page * 3 + 3).forEach((id, i) => { const x = 100 + i * 256, on = me.load[slot[0]][slot[1]] === id; abil(P, x, 728, 248, 76, id, () => { if (id) for (const t of TYPES) me.load[t] = me.load[t].map(v => v === id ? null : v); me.load[slot[0]][slot[1]] = id; save(); }, { on, empty: 'Take it off' }); if (id) P.wrap(AB[id].desc, x + 124, 820, 16, 236, '#fff', 'center', 1.15); });
    if (page) P.btn(30, 740, 60, 100, '<', () => page--); if ((page + 1) * 3 < l.length) P.btn(872, 740, 60, 100, '>', () => page++);
  },
  style(P) {
    ['skin', 'outfit', 'hat', 'chair', 'aura'].forEach((k, i) => P.btn(40 + i * 178, 118, 168, 62, ['Pieces', 'Outfits', 'Hats', 'Chairs', 'Auras'][i], () => { shop = k; }, { c: shop === k ? '#ff6b5e' : '#fff', t: shop === k ? '#fff' : INK }));
    Object.entries(LISTS[shop]).forEach(([id, [n, cost]], i) => { const x = 40 + i % 3 * 298, y = 206 + (i / 3 | 0) * 152, own = owned(shop, id), on = me[shop] === id, sec = typeof cost === 'string'; P.btn(x, y, 284, 134, '', () => { if (own) me[shop] = id; else if (sec) { scr.err = 'This one needs a secret code from the code computer!'; return SND.bad(); } else if (me.pawns < cost && !me.free) { scr.err = `You need ${cost - me.pawns} more pawns for that.`; return SND.bad(); } else { if (!me.free) me.pawns -= cost; me.have.push(shop + ':' + id); me[shop] = id; SND.magic(); } scr.err = shop === 'skin' && S && !over ? 'Your new pieces show up in your next game!' : ''; save(); dress(); }, { c: on ? '#ffc93c' : own ? '#fff' : '#f1e3c6' }); if (shop === 'skin') { const k = SKINS[id]; (k[4] ? [k[4], k[5]] : [['#fff1d0', '#fff1d0', '#1fa39a'], ['#6d2e8c', '#6d2e8c', '#ff8a3d']]).forEach((c, j) => { const X = x + 112 + j * 60, g = P.x.createRadialGradient(X - 8, y + 28, 3, X, y + 36, 24); g.addColorStop(0, c[2]); g.addColorStop(.35, c[1]); g.addColorStop(1, c[0]); P.x.fillStyle = id === 'rainbow' && j ? 'hsl(' + (time * 90 % 360) + ' 90% 60%)' : g; P.x.beginPath(); P.x.arc(X, y + 36, 22, 0, 7); P.x.fill(); P.x.lineWidth = 3; P.x.strokeStyle = j ? '#ff8a3d' : '#1fa39a'; P.x.stroke(); }); P.txt(n, x + 142, y + 78, 25, INK, 'center', 250); } else P.wrap(n, x + 142, y + 40, 26, 250, INK, 'center', 1.1); P.txt(on ? 'Wearing it' : own ? 'Tap to use' : sec ? '🔒 Secret code' : `${cost} pawns`, x + 142, y + 104, 22, on ? INK : own ? '#14857c' : '#8a5a00', 'center', 250, 'Nunito'); });
    P.txt(scr.err || 'See your look on the gold stand in the chess room!', 480, 846, 24, scr.err ? '#c81e3a' : '#6b5a76', 'center', 860, 'Nunito');
  },
  codes(P) {
    const top = { code: 'Type a secret code. Hint: try the chess pieces!', name: 'Make up a fun name. Don’t use your real one!', room: 'Type a room code. Friends type the same one!', pin: pinHash() ? 'Grown-ups: type the parent PIN.' : 'Grown-ups: make up a parent PIN (4 or more).' };
    if (kb === 'code' || kb === 'name') [['Secret code', 'code'], ['My name', 'name']].forEach(([t, v], i) => P.btn(40 + i * 447, 118, 433, 62, t, () => { kb = v; typed = ''; codeMsg = ''; }, { c: kb === v ? '#ff6b5e' : '#fff', t: kb === v ? '#fff' : INK })); else P.txt(kb === 'room' ? 'Room code' : 'Parent PIN', 480, 150, 38, INK, 'center');
    P.rr(40, 202, 880, 100, 16, '#0c3b2e'); P.txt((kb === 'pin' ? '*'.repeat(typed.length) : typed || (kb === 'name' ? me.name : '')) + '_', 480, 254, 56, '#5ff0a0', 'center', 840); P.txt(codeMsg || top[kb], 480, 334, 26, INK, 'center', 860, 'Nunito');
    ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((r, j) => [...r].forEach((k, i) => P.btn(40 + j * 22 * (j > 0) + i * 88 - (j ? 22 : 0), 366 + j * 88, 78, 74, k, () => type(k), { c: '#fff', z: 34 }))); P.btn(716, 630, 204, 74, 'Erase', () => type('<'), { c: '#ff9a7a' }); P.btn(40, 724, 880, 74, { code: 'Enter code', name: 'Save my name', room: 'Go to this room', pin: 'OK' }[kb], () => type('!'), { z: 34 });
    P.txt(kb === 'name' ? 'Friends in your room see this name. In public lobbies everyone gets a made-up one.' : kb === 'pin' ? 'This is the same PIN as Play Monke if you made one there.' : '', 480, 846, 22, '#6b5a76', 'center', 860, 'Nunito');
  },
  online(P) {
    const on = net.role === 'host' || net.role === 'client', T2 = (t, y, c = '#6b5a76', z = 24) => P.txt(t, 480, y, z, c, 'center', 860, 'Nunito');
    if (window.UC_ONLINE === false) { P.icon('🔒', 480, 300, 130); P.txt('Online play is coming soon!', 480, 430, 42, INK, 'center', 860); return T2('It turns on when a grown-up says it is okay.', 490); }
    if (!canOnline()) { P.icon('🌐', 480, 300, 130); P.txt('Online play works on the real website!', 480, 430, 38, INK, 'center', 860); return T2('Go to playmonke.github.io/unboxed-chess to play with friends.', 490); }
    if (me.banned) { P.txt('This device is banned from online play.', 480, 400, 36, INK, 'center', 860); return T2('A Chess Admin can fix that by typing the admin code here.', 460); }
    if (net.role === 'wait') { P.icon('📡', 480, 330, 130); P.txt('Connecting' + '.'.repeat(1 + time % 3), 480, 470, 44, INK, 'center'); return P.btn(330, 560, 300, 74, 'Cancel', () => leave(true), { c: '#fff' }); }
    if (!on) {
      if (!band()) { P.txt('How old are you?', 480, 300, 48, INK, 'center'); P.btn(80, 380, 390, 120, 'Under 13', () => { me.band = 'kid'; save(); }, { z: 38, c: '#8fd6f2' }); P.btn(490, 380, 390, 120, '13 or older', () => { me.band = 'teen'; save(); }, { z: 38, c: '#b7e06a' }); return T2('Public lobbies only put you with people who picked the same group.', 560); }
      P.btn(40, 130, 880, 124, '', () => joinPublic(band() === 'kid' ? 'K' : 'T', myLook()), { c: '#ff6b5e' }); P.txt('Join a public lobby', 480, 176, 42, '#fff', 'center'); P.txt(`${band() === 'kid' ? 'Under 13' : '13 and older'} group. Made-up names, quick phrases, no voice.`, 480, 222, 22, '#fff', 'center', 840, 'Nunito');
      P.btn(40, 276, 433, 124, '', () => join(newCode(), myLook()), {}); P.txt('Make a private room', 256, 322, 34, INK, 'center', 400); P.txt('You get a code for your friends', 256, 366, 21, INK, 'center', 400, 'Nunito'); P.btn(487, 276, 433, 124, '', () => go('codes', { kb: 'room' }), {}); P.txt('Type a room code', 703, 322, 34, INK, 'center', 400); P.txt('Join a friend’s room', 703, 366, 21, INK, 'center', 400, 'Nunito');
      P.rr(40, 430, 880, 330, 18, '#e8d9bd'); P.txt('Grown-up settings', 70, 466, 30); P.txt(parent() ? 'Unlocked for 10 minutes' : 'Locked with the parent PIN', 890, 466, 22, parent() ? '#14857c' : '#8a3b2a', 'right', 380, 'Nunito'); const need = f => () => parent() ? (f(), save()) : go('codes', { kb: 'pin' });
      P.btn(64, 500, 832, 104, '', need(() => { me.voice = !me.voice; }), { c: '#fff' }); P.txt('Voice chat in private rooms: ' + (me.voice ? 'ON' : 'OFF'), 90, 536, 31); P.txt('Only with people who have the room code. Never in public lobbies.', 90, 574, 21, '#6b5a76', 'left', 790, 'Nunito'); P.btn(64, 624, 832, 104, '', need(() => { me.band = band() === 'kid' ? 'teen' : 'kid'; }), { c: '#fff' }); P.txt('Age group: ' + (band() === 'kid' ? 'under 13' : '13 or older'), 90, 660, 31); P.txt('Picks which public lobbies you can join.', 90, 698, 21, '#6b5a76', 'left', 790, 'Nunito');
      return net.status && T2(net.status, 810, '#c81e3a', 26);
    }
    const ids = [...net.players.keys()], busyP = id => [...net.matches.values()].some(m => m.a === id || m.b === id); P.rr(32, 116, 896, 84, 16, '#0c3b2e'); P.txt(net.isPublic() ? 'Public lobby ' + net.code.slice(4) : 'Room code: ' + net.code, 60, 160, 42, '#5ff0a0', 'left', 560); P.txt(`${ids.length} of 8 players`, 900, 160, 26, '#5ff0a0', 'right');
    ids.slice(0, 8).forEach((id, i) => { const x = 32 + i % 2 * 452, y = 216 + (i >> 1) * 104, mine = id === net.id, bz = busyP(id), adm = net.players.get(id).admin; P.btn(x, y, 444, 92, '', () => mine ? go('style') : go('person', { id }), { c: mine ? '#ffe58a' : '#fff' }); P.txt((adm ? '⭐ ' : '') + nameOf(id), x + 20, y + 34, 29, INK, 'left', 260); P.txt(mine ? 'This is you!' : hidden.has(id) ? 'Blocked' : bz ? 'Playing a game' : adm ? 'Chess Admin, ready' : 'Ready to play', x + 20, y + 66, 20, bz ? '#8a3b2a' : '#14857c', 'left', 250, 'Nunito'); if (!mine && !bz && !hidden.has(id) && !(match && !over)) P.btn(x + 296, y + 16, 134, 58, 'Play!', () => challenge(id), { c: '#ff6b5e', t: '#fff', z: 26 }); });
    if (ids.length < 2) T2(net.isPublic() ? 'Nobody else is here yet. You can play Pip while you wait!' : 'Tell your friend the room code! You can play Pip while you wait.', 380, INK, 27);
    SAYS.forEach((t, i) => P.btn(32 + i * 150, 644, 142, 62, t, () => { send('say', { i }); say('You: ' + t); }, { c: '#8fd6f2', z: 22 }));
    P.btn(32, 726, 440, 74, net.isPublic() ? 'No voice in public lobbies' : !me.voice ? 'Voice: OFF (ask a grown-up)' : voice.muted ? 'Voice: MUTED, tap to talk' : 'Voice: ON, tap to mute', () => { if (net.isPublic()) return; if (!me.voice) return parent() ? (me.voice = true, save()) : go('codes', { kb: 'pin' }); voice.muted = !voice.muted; }, { c: !net.isPublic() && me.voice && !voice.muted ? '#7dff9a' : '#e8d9bd', z: 25 }); P.btn(488, 726, 440, 74, 'Leave', () => { quitMatch(); leave(); }, { c: '#ff9a7a', z: 30 }); T2(net.status || 'Tap a player to block them or see more.', 844);
  },
  invite(P) { if (!invite) return P.txt('They changed their mind!', 480, 400, 40, INK, 'center'); P.icon('⚔️', 480, 260, 140); P.txt(nameOf(invite), 480, 396, 60, INK, 'center', 800); P.txt('wants to play chess with you!', 480, 456, 32, INK, 'center'); P.btn(90, 540, 380, 120, "Let's go!", () => { const i = invite; invite = null; if (S && !over) finish({ w: -1, why: 'You went to play online', none: 1 }); accept(i); menu.close(); }, { c: '#7dff9a', z: 42 }); P.btn(490, 540, 380, 120, 'No thanks', () => { send('no', {}, invite); invite = null; menu.close(); }, { c: '#fff', z: 38 }); },
  person(P) {
    const id = scr.id, p = net.players.get(id); if (!p) return P.txt('That player left.', 480, 400, 40, INK, 'center'); const h = hidden.has(id), row = (y, t, d, f, c = '#fff') => { P.btn(40, y, 880, 92, '', f, { c }); P.txt(t, 70, y + 34, 31); P.txt(d, 70, y + 68, 21, '#6b5a76', 'left', 820, 'Nunito'); };
    row(130, 'Challenge to a game', 'Winner gets 150 pawns', () => challenge(id), '#ffc93c'); row(236, h ? 'Unblock' : 'Block', h ? 'See and hear them again' : 'You won’t see them, hear them, or get challenges from them', () => { if (h) { hidden.delete(id); voice.blocked.delete(id); avatar(id); } else { hidden.add(id); voice.blocked.add(id); hang(id); dropAvatar(id); } }); if (!me.admin) return;
    P.txt('Chess Admin powers', 40, 370, 30, '#a8323e'); const C = (c, arg, t) => () => { command(c, id, arg); codeMsg = t; SND.magic(); }; row(396, 'Give 500 pawns', 'Tap more than once to give more', C('give', { pawns: 500 }, 'Sent 500 pawns!')); row(502, 'Give a box or an ability', 'Pick any one you want', () => go('gift', { id }));
    P.btn(40, 612, 433, 92, 'Kick', C('kick', null, 'Kicked!'), { c: '#ff9a7a', z: 34 }); P.btn(487, 612, 433, 92, scr.sure ? 'Tap again to ban' : 'Ban', () => { if (!scr.sure) return scr.sure = true; C('ban', null, 'Banned!')(); scr.sure = false; }, { c: '#e8344e', t: '#fff', z: 34 }); P.txt(codeMsg, 480, 770, 30, '#14857c', 'center');
  },
  gift(P) {
    const tab = scr.tab || 'box'; [['Boxes', 'box'], ['Lucky boxes', 'lucky'], ['Abilities', 'ab']].forEach(([t, v], i) => P.btn(40 + i * 298, 118, 284, 62, t, () => { scr.tab = v; page = 0; }, { c: tab === v ? '#ff6b5e' : '#fff', t: tab === v ? '#fff' : INK })); const give = (arg, t) => { command('give', scr.id, arg); codeMsg = `Sent: ${t}!`; SND.magic(); };
    if (tab !== 'ab') BOXES.forEach((b, i) => { const x = 40 + i % 5 * 178, y = 206 + (i / 5 | 0) * 190; P.btn(x, y, 168, 174, '', () => give({ box: i, lucky: tab === 'lucky' }, b.name), { c: b.color }); P.icon(b.icon, x + 84, y + 74, 84); P.txt(b.name, x + 84, y + 146, 23, '#fff', 'center', 154); });
    else { const l = Object.values(AB); l.slice(page * 15, page * 15 + 15).forEach((a, i) => abil(P, 40 + i % 3 * 298, 206 + (i / 3 | 0) * 104, 284, 92, a.id, () => give({ ab: a.id }, a.name))); if (page) P.btn(40, 742, 160, 62, 'Back', () => page--); if (page < 3) P.btn(760, 742, 160, 62, 'More', () => page++); } P.txt(codeMsg, 480, 840, 30, '#14857c', 'center');
  },
  help(P) {
    const L = [['🖱️', 'On a computer', 'Float up close with W A S D. Click a piece, then click where it goes, or drag it! Its abilities pop up at the bottom.'], ['🥽', 'In VR', 'Go right up to a piece and squeeze the GRIP to grab it. While you hold it, pull the TRIGGER to pick an ability. Sticks float and turn. A or X opens the menu.'], ['⚡', 'Abilities', 'Using one takes your whole turn, then it needs time to get ready again. They all start out not ready. Blue circles show where you can aim.'], ['🛡️', 'The back row', 'Pieces on their own back row are safe from abilities that knock pieces out. If your king walks out, he can get zapped!'], ['👑', 'How to win', 'Trap the king with checkmate, or knock him out with an ability. Then you win pawns to spend on boxes.']];
    L.forEach(([i, t, d], n) => { const y = 120 + n * 148; P.rr(32, y, 896, 136, 16, '#fff'); P.icon(i, 96, y + 68, 64); P.txt(t, 166, y + 28, 30); P.wrap(d, 166, y + 62, 21, 740, '#5b4a66', 'left', 1.2); });
  },
  admin(P) {
    [['☢️', 'Drop the nuke!', 'Wins the game you are playing right now', () => { if (!human()) return scr.err = 'Start a game first, and wait for your turn.'; menu.close(); nukeGo(); }], ['♟', 'Give me 5,000 pawns', 'Ka-ching!', () => { me.pawns += 5000; SND.magic(); }], ['📦', me.free ? 'Free boxes: ON' : 'Free boxes: OFF', 'Boxes and style stuff cost nothing', () => { me.free = !me.free; }], ['🔓', 'Unlock all 60 abilities', 'Great for testing', () => { me.own = Object.keys(AB); SND.magic(); }], ['🧹', 'Start all over', scr.sure ? 'Tap again to erase everything!' : 'Erase my pawns, abilities and style', () => { if (!scr.sure) return scr.sure = true; me = fresh(); dropKey(); dress(); go('home'); }]].forEach(([i, t, d, f], n) => { const y = 124 + n * 128; P.btn(40, y, 880, 112, '', () => { f(); save(); }, { c: n === 4 && scr.sure ? '#ff9a7a' : '#fff' }); P.icon(i, 104, y + 56, 60); P.txt(t, 170, y + 40, 34); P.txt(d, 170, y + 78, 23, '#6b5a76', 'left', 720, 'Nunito'); });
    P.wrap(scr.err || `Go online and tap a player to give presents, kick or ban. Admins in your room right now: ${[...net.players.values()].filter(p => p.admin).length}.`, 480, 800, 23, 840, scr.err ? '#c81e3a' : '#6b5a76', 'center');
  }
};
function challenge(id) { if (match && !over) return say('Finish your game first!'); send('chal', {}, id); say(`Asked ${nameOf(id)} to play. Waiting...`); menu.close(); }
async function type(k) {
  if (k === '<') typed = typed.slice(0, -1); else if (k !== '!') { if (typed.length < (kb === 'code' || kb === 'pin' ? 16 : kb === 'room' ? 10 : 12)) typed += k; } else if (kb === 'room') { const c = typed; if (c.length < 3) codeMsg = 'Room codes have 3 letters or more.'; else if (c.startsWith('PUB')) codeMsg = 'Use the public lobby button for that!'; else { go('online'); join(c, myLook()); } }
  else if (kb === 'pin') { const t = typed; typed = ''; if (!pinHash()) { if (t.length < 4) codeMsg = 'Pick at least 4 letters or numbers.'; else { me.pin = await sha('monke-pin:' + t); parentUntil = Date.now() + 6e5; save(); go('online'); } } else if (await sha('monke-pin:' + t) === pinHash()) { parentUntil = Date.now() + 6e5; SND.win(); go('online'); } else { codeMsg = 'That is not the parent PIN.'; SND.bad(); } }
  else if (kb === 'name') { if (typed && bad(typed)) { typed = ''; codeMsg = 'Pick a nicer name than that!'; SND.bad(); } else if (typed) { me.name = typed; codeMsg = `Hi, ${typed}!`; typed = ''; save(); sendLook(); SND.magic(); } } else {
    const c = typed; typed = ''; if (c.length > 11) { codeMsg = 'Checking...'; menu.dirty = true; const k = await unlock(c); if (k) { me.key = k; me.admin = true; me.banned = false; codeMsg = 'You are a CHESS ADMIN! Look on the main menu.'; SND.win(); if (net.role === 'host' || net.role === 'client') command('badge', '*'); } else { codeMsg = 'Nope, that is not a code. Try again!'; SND.bad(); } }
    else if (!CODES.includes(c)) { codeMsg = 'Nope, that is not a code. Try again!'; SND.bad(); } else if (me.codes.includes(c)) codeMsg = 'You already used that code.';
    else { const id = c.toLowerCase(); me.codes.push(c); me.pawns += 500; for (const k of ['chair', 'hat', 'aura']) { me.have.push(k + ':' + id); me[k] = id; } dress(); SND.win(); codeMsg = `${c} set unlocked! Chair, hat, aura and 500 pawns!`; } save();
  } menu.dirty = true;
}
const tray = new Panel(720, 214, $('tray'), .74, P => {
  P.rr(0, 0, 720, 214, 24, INK); P.rr(6, 6, 708, 202, 19, CREAM); P.rr(6, 6, 708, 52, 19, over ? '#ff6b5e' : S && UC.inCheck(S, S.turn) ? '#c81e3a' : '#1fa39a'); P.txt(msg, 22, 33, 25, '#fff', 'left', R.xr.isPresenting ? 540 : 676);
  if (R.xr.isPresenting) P.btn(590, 12, 114, 38, 'Menu', () => menu.open ? menu.close() : go('home'), { z: 22 });
  if (!S) return P.btn(200, 86, 320, 90, 'Start a game', () => go('home'), { z: 34 });
  if (over) { P.btn(16, 78, 330, 110, 'Play again', () => mode === 'online' ? (net.players.has(lastFoe) ? challenge(lastFoe) : go('online')) : start(mode, level), { z: 36 }); P.btn(362, 78, 165, 110, 'Boxes', () => go('boxes'), { z: 30, c: '#ff8a3d' }); return P.btn(540, 78, 165, 110, 'Menu', () => go('home'), { z: 30, c: '#fff' }); }
  const p = S.b[sel], c = mode === 'friend' ? S.turn : mySide, nk = me.admin && human() && p, cw = nk ? 280 : 342;
  if (p) { [0, 1].forEach(i => { const id = S.load[p.c][p.t][i], w = S.cd[p.c][p.t + i], x = 14 + i * (cw + 8); if (!id) { P.rr(x, 68, cw, 134, 14, '#e8d9bd'); return P.txt('No ability here', x + cw / 2, 135, 22, '#8a7a66', 'center'); } const a = AB[id]; P.btn(x, 68, cw, 132, '', () => arm(i), { c: armed === i ? '#9fd0ff' : w ? '#d9ccb8' : '#fff' }); P.rr(x, 68, 10, 132, 5, RAR[a.rar].color); P.icon(a.icon, x + 48, 106, 48); P.txt(a.name, x + 82, 94, 24, INK, 'left', cw - 92); P.txt(armed === i ? 'Tap again to cancel' : w ? `Ready in ${w} turn${w > 1 ? 's' : ''}` : 'READY!', x + 82, 122, 19, w ? '#8a3b2a' : '#14857c', 'left', 250, 'Nunito'); P.wrap(a.desc, x + 20, 148, nk ? 16 : 17, cw - 30, '#5b4a66', 'left', 1.2); }); if (nk) { P.btn(590, 68, 116, 132, '', nukeGo, { c: '#ff8a3d' }); P.icon('☢️', 648, 116, 54); P.txt('NUKE', 648, 172, 26, INK, 'center'); } return; }
  TYPES.split('').forEach((t, i) => { const x = 14 + i * 117; P.txt(PN[t], x + 54, 76, 18, INK, 'center', 104); [0, 1].forEach(s => { const id = S.load[c][t][s], w = S.cd[c][t + s], y = 92 + s * 56; if (!id) return P.rr(x, y, 108, 50, 10, '#eee0c4'); P.btn(x, y, 108, 50, '', () => { chip = { t, s }; say(`${AB[id].name}${w ? ` (ready in ${w})` : ' is READY'}: tap one of your ${PN[t].toLowerCase()}`); mark(); }, { c: w ? '#d9ccb8' : '#fff' }); P.icon(AB[id].icon, x + 32, y + 25, 32); P.txt(w || 'GO', x + 78, y + 27, 26, w ? '#8a3b2a' : '#14857c', 'center'); }); });
});
tray.open = true; main.add(tray.mesh);
function placeTray() { const z = mySide ? -1 : 1; tray.mesh.position.set(0, TOP + .06, .56 * z); tray.mesh.rotation.set(-.85, 0, 0); if (mySide) { tray.mesh.rotation.order = 'YXZ'; tray.mesh.rotation.y = Math.PI; } else tray.mesh.rotation.order = 'XYZ'; }
// the pop-up you get from pulling the trigger while holding a piece in VR
const pop = new Panel(460, 430, document.createElement('canvas'), .34, P => {
  P.rr(0, 0, 460, 430, 26, INK); P.rr(6, 6, 448, 418, 21, CREAM); const p = S && S.b[popAt]; if (!p) return; P.txt('Pick an ability!', 230, 38, 32, INK, 'center'); const n = me.admin ? 3 : 2, h = n > 2 ? 86 : 118;
  for (let i = 0; i < 2; i++) { const id = S.load[p.c][p.t][i], w = S.cd[p.c][p.t + i], y = 66 + i * (h + 10); if (!id) { P.rr(16, y, 428, h, 14, '#e8d9bd'); P.txt('No ability here', 230, y + h / 2, 26, '#8a7a66', 'center'); continue; } const a = AB[id]; P.btn(16, y, 428, h, '', () => arm(i), { c: w ? '#d9ccb8' : '#fff' }); P.rr(16, y, 10, h, 5, RAR[a.rar].color); P.icon(a.icon, 68, y + h / 2, 56); P.txt(a.name, 112, y + h * .35, 31, INK, 'left', 320); P.txt(w ? `Ready in ${w} turn${w > 1 ? 's' : ''}` : 'READY!', 112, y + h * .7, 24, w ? '#8a3b2a' : '#14857c', 'left', 320, 'Nunito'); }
  if (n > 2) { P.btn(16, 66 + 2 * (h + 10), 428, h, '', () => nukeGo(), { c: '#ff8a3d' }); P.icon('☢️', 68, 66 + 2.5 * h + 20, 56); P.txt('NUKE', 112, 66 + 2.5 * h + 21, 36); } P.btn(16, 356, 428, 56, 'Never mind', () => pick(-1), { c: '#ff9a7a', z: 26 });
});
function layoutPop() { if (typeof pop === 'undefined') return; pop.mesh.visible = R.xr.isPresenting && popAt >= 0; if (!pop.mesh.visible) return; pop.dirty = true; const w = B.localToWorld(sqPos(popAt).setY(.36)), h = cam.getWorldPosition(new T.Vector3()); pop.mesh.position.copy(w); pop.mesh.lookAt(h); }

// ---- camera and controls ----
const C3 = { p: new T.Vector3(0, 1.6, 1.4), yaw: 0, pitch: -.5, go: null }, keys = {};
function sit(side = 0) {
  C3.seat = side; if (R.xr.isPresenting) return; const asp = innerWidth / innerHeight, d = asp < 1 ? 1 + (1 - asp) * 1.5 : 1, z = (side ? -1 : 1), p = new T.Vector3(main.position.x, TOP + .96 * d, main.position.z + z * .98 * d), a = C3.p.clone(), y0 = C3.yaw, p0 = C3.pitch, y1 = side ? Math.PI : 0, p1 = -.64 - (d - 1) * .06; let dy = y1 - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (a.distanceTo(p) < .01 && Math.abs(dy) < .01) return; C3.go = {}; const me2 = C3.go; tween(.7, k => { if (C3.go !== me2) return; k = ease(k); C3.p.lerpVectors(a, p, k); C3.yaw = y0 + dy * k; C3.pitch = p0 + (p1 - p0) * k; });
}
function layout() {
  const xr = R.xr.isPresenting; $('menu').hidden = xr || !menu.open; $('tray').hidden = xr || menu.open && innerHeight < 1100; $('top').hidden = xr || menu.open; menu.mesh.visible = xr && menu.open; tray.mesh.visible = xr; tray.dirty = menu.dirty = true;
}
function placeMenu() { const p = new T.Vector3(), d = new T.Vector3(); cam.getWorldPosition(p); cam.getWorldDirection(d); d.y = 0; d.normalize(); menu.mesh.position.copy(p).addScaledVector(d, 1.25); menu.mesh.position.y = Math.max(1.1, p.y - .15); menu.mesh.rotation.y = Math.atan2(-d.x, -d.z); }
placeTray();
const ray = new T.Raycaster(), ptr = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), -TOP), V = new T.Vector3();
const toSq = p => sqL({ x: p.x - main.position.x, z: p.z - main.position.z }), sqL = p => { const c = Math.floor(p.x / Q + 4), r = Math.floor(4 - p.z / Q); return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : -1; };
// a ray hits a tall piece before the square under it
function rayPick(rc) { if (armed >= 0) { // aiming: snap to the closest blue circle
    let best = -1, bd = .055; for (const s of hints) { const w = B.localToWorld(sqPos(s).setY(S.b[s] ? .04 : 0)), d = rc.ray.distanceToPoint(w); if (d < bd) { bd = d; best = s; } } if (best >= 0) { const w = B.localToWorld(sqPos(best)); return { s: best, d: w.distanceTo(rc.ray.origin), p: w }; }
  }
  const hits = rc.intersectObjects([...meshes.values()].map(x => x.g), true); if (hits.length) { let o = hits[0].object; while (o.parent !== B) o = o.parent; for (const x of meshes.values()) if (x.g === o) return { s: x.s, d: hits[0].distance, p: hits[0].point }; } const p = rc.ray.intersectPlane(plane, V), q = p ? toSq(p) : -1;
  if (S && p && !hints.includes(q) && !(q >= 0 && S.b[q])) { let b = null, bd = .035; for (const x of meshes.values()) { const w = B.localToWorld(x.g.position.clone().setY(.055)), d = rc.ray.distanceToPoint(w); if (d < bd) { bd = d; b = x; } } if (b) return { s: b.s, d: p.distanceTo(rc.ray.origin), p: p.clone() }; } // a near miss still counts
  return p ? { s: q, d: p.distanceTo(rc.ray.origin), p: p.clone() } : { s: -1, d: 99 }; }
let drag = null, held = null;
function grab(s) { const p = S && S.b[s]; if (!human() || !p || p.c !== S.turn || armed >= 0 && hints.includes(s)) return null; const was = sel === s; if (!was) tapSquare(s); return { s, was, g: meshes.get(p.id).g, moved: false }; }
function drop(h, s) { // let go of a held piece over square s
  const id = S.b[h.s] && human(); if (id && s >= 0 && s !== h.s && armed < 0 && hints.includes(s)) { move(UC.legal(S, h.s).find(m => m.t === s)); return; }
  const g = h.g, a = g.position.clone(), to = sqPos(h.s); tween(.15, k => g.position.lerpVectors(a, to, k)); if (h.moved && s !== h.s) SND.bad(); else if (h.was && !h.moved) pick(-1);
}
const setRay = e => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, cam); };
const myHand = hand('#ffcf9f'); myHand.scale.setScalar(.8); scene.add(myHand); let handAt = null;
view.addEventListener('pointerdown', e => {
  wake(); view.setPointerCapture(e.pointerId); setRay(e); const r = rayPick(ray); if (r.s >= 0 && r.d > 2.6) { r.s = -1; say('Get closer to the table first!'); } drag = { x: e.clientX, y: e.clientY, far: 0 }; if (r.s >= 0) { held = grab(r.s); if (!held && tapSquare(r.s)) drag.used = true; if (held) drag.used = true; }
});
view.addEventListener('pointermove', e => {
  setRay(e); const p = ray.ray.intersectPlane(plane, V); handAt = p && toSq(p) >= 0 && e.pointerType !== 'touch' ? p.clone() : null; if (!drag) { view.style.cursor = handAt ? 'pointer' : 'grab'; return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
  if (held) { if (drag.far > 8 && p) { held.moved = true; held.g.position.set(p.x - main.position.x, .05, p.z - main.position.z); } } else if (!drag.used) { C3.go = null; C3.yaw += dx * .0035; C3.pitch = Math.max(-1.4, Math.min(1.2, C3.pitch + dy * .0035)); }
});
const up = e => {
  if (!drag) return; setRay(e); if (held) { const p = ray.ray.intersectPlane(plane, V); drop(held, held.moved ? p ? toSq(p) : -1 : held.s); held = null; } else if (!drag.used && drag.far < 8) { const h = ray.intersectObjects(W.clicks, true)[0]; if (h) open3(h.object); else if (sel >= 0) pick(-1); } drag = null;
};
view.addEventListener('pointerup', up); view.addEventListener('pointercancel', () => { if (held) drop(held, held.s); held = drag = null; });
function open3(o) { while (o && !o.userData.go) o = o.parent; if (!o) return; const [p, i] = o.userData.go; SND.tap(); go(p, { i }); }
addEventListener('keydown', e => {
  if (menu.open && scr.p === 'codes') { const k = e.key.toUpperCase(); if (/^[A-Z0-9]$/.test(k)) type(k); else if (k === 'BACKSPACE') type('<'); else if (k === 'ENTER') { type('!'); e.preventDefault(); } else if (k === 'ESCAPE') menu.close(); return; }
  if (e.key === 'Escape') { if (menu.open) menu.close(); else if (sel >= 0) pick(-1); else go('home'); return; } if (human() && sel >= 0 && '12'.includes(e.key)) arm(+e.key - 1); keys[e.code] = 1;
}); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
$('bMenu').onclick = () => { wake(); go('home'); }; $('bSit').onclick = () => sit(C3.seat || 0);

// ---- VR ----
const ctr = [0, 1].map(i => {
  const c = R.xr.getController(i), g = R.xr.getControllerGrip(i), h = hand(), line = new T.Mesh(new T.CylinderGeometry(.0018, .0018, 1, 6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6 })), dot = new T.Mesh(new T.SphereGeometry(.007, 10, 8), new T.MeshBasicMaterial({ color: '#ffc93c' })); line.geometry.rotateX(Math.PI / 2).translate(0, 0, -.5); c.add(line); scene.add(dot); g.add(h); rig.add(c, g); const ring = new T.Mesh(markG.ring, new T.MeshBasicMaterial({ color: '#ffd23f' })); ring.rotation.x = Math.PI / 2; ring.visible = false; B.add(ring); const o = { ring, c, g, h, line, dot, src: null, held: null };
  c.addEventListener('connected', e => { o.src = e.data; }); c.addEventListener('disconnected', () => { o.src = null; });
  // GRIP grabs a piece you are touching, just like MONKE. TRIGGER opens its abilities, presses buttons and aims.
  const grab1 = () => { wake(); const s = o.touch; if (s === undefined || s < 0 || !human()) return; if (armed >= 0) return; const p = S.b[s]; if (sel !== s) tapSquare(s); o.held = { s, was: false, g: meshes.get(p.id).g, moved: true, near: true }; buzz(o, .6, 50); };
  const drop1 = () => { const h = o.held; if (!h) return; o.held = null; buzz(o, .3, 30); if (popAt >= 0 || armed >= 0) return drop({ ...h, moved: false }, h.s); drop(h, o.over ?? -1); };
  const trig = () => { wake(); const a = o.aim; if (o.held && popAt < 0 && armed < 0) { if (!human()) return; popAt = o.held.s; pop.dirty = true; layoutPop(); SND.magic(); buzz(o, .5, 40); return; } if (!a) return; if (a.panel) { buzz(o, .3, 20); return a.panel.press(a.x, a.y); } if (armed >= 0 && a.s >= 0 && hints.includes(a.s)) { tapSquare(a.s); buzz(o, .8, 80); } else if (armed >= 0) pick(-1); else if (a.o) open3(a.o); };
  c.addEventListener('selectstart', trig); c.addEventListener('squeezestart', grab1); c.addEventListener('squeezeend', drop1); return o;
});
const buzz = (o, v, ms) => { try { o.src.gamepad.hapticActuators[0].pulse(v, ms); } catch { } };
const M4 = new T.Matrix4(), O = new T.Vector3(), D = new T.Vector3(); let turned = false;
function vr(dt) {
  for (const o of ctr) {
    o.line.visible = o.dot.visible = o.h.visible = !!o.src; if (!o.src) { o.aim = null; o.ring.visible = false; continue; } O.setFromMatrixPosition(o.c.matrixWorld); D.set(0, 0, -1).transformDirection(o.c.matrixWorld); ray.set(O, D); let a = { s: -1, d: 4 };
    const g = B.worldToLocal(o.g.localToWorld(new T.Vector3(0, -.015, -.06))), over3 = g.y > -.06 && g.y < .3 ? sqL(g) : -1; o.over = over3; o.touch = -1; let bd = .1;
    if (human() && !o.held && armed < 0) for (const x of meshes.values()) { const p = S.b[x.s]; if (!p || p.c !== S.turn) continue; const d = Math.hypot(g.x - x.g.position.x, (g.y - .05) * .8, g.z - x.g.position.z); if (d < bd) { bd = d; o.touch = x.s; } }
    const h = ray.intersectObjects([menu.mesh, tray.mesh, pop.mesh].filter(m => m.visible)).sort((a, b) => a.distance - b.distance)[0]; if (h) { const P = h.object === menu.mesh ? menu : h.object === pop.mesh ? pop : tray; a = { s: -1, panel: P, x: h.uv.x * P.w, y: (1 - h.uv.y) * P.h, d: h.distance }; }
    else if (armed >= 0) { if (over3 >= 0 && hints.includes(over3)) a = { s: over3, d: .05 }; else { const r = rayPick(ray); if (r.s >= 0) a = r; } } else if (!o.held) { const w = ray.intersectObjects(W.clicks, true)[0]; if (w) a = { s: -1, o: w.object, d: w.distance }; }
    if (o.was && o.was !== a.panel) o.was.hover(-1, -1); if (a.panel) a.panel.hover(a.x, a.y); o.was = a.panel; o.aim = a; o.line.visible = !!(a.panel || a.o || a.s >= 0); o.line.scale.z = a.d; o.ring.visible = o.touch >= 0; if (o.ring.visible) o.ring.position.copy(sqPos(o.touch)).setY(.006); o.dot.position.copy(O).addScaledVector(D, a.d); o.dot.visible = (a.s >= 0 || !!a.panel || !!a.o);
    if (o.held) o.held.g.position.set(g.x, Math.max(0, g.y - .06), g.z - .02 * (mySide ? -1 : 1));
    const gp = o.src.gamepad; if (!gp) continue; const x = gp.axes[2] || 0, y = gp.axes[3] || 0;
    if (o.src.handedness === 'left') { if (Math.hypot(x, y) > .15) { cam.getWorldDirection(D); D.y = 0; D.normalize(); rig.position.addScaledVector(D, -y * dt * 1.9); rig.position.x += -D.z * x * dt * 1.9; rig.position.z += D.x * x * dt * 1.9; rig.position.x = Math.max(-6, Math.min(6, rig.position.x)); rig.position.z = Math.max(-6, Math.min(6, rig.position.z)); } }
    else { if (Math.abs(x) > .7 && !turned) { turned = true; cam.getWorldPosition(O); const an = -Math.sign(x) * Math.PI / 6; rig.position.sub(O).applyAxisAngle(new T.Vector3(0, 1, 0), an).add(O); rig.rotation.y += an; } if (Math.abs(x) < .3) turned = false; if (Math.abs(y) > .5 && Math.abs(x) < .4) rig.position.y = Math.max(-.6, Math.min(2.2, rig.position.y - y * dt * .8)); }
    const ab = gp.buttons[4]?.pressed; if (ab && !o.ab) menu.open ? menu.close() : go('home'); o.ab = ab;
  }
}
function vrSeat() { const z = mySide ? -1 : 1; cam.position.y; rig.rotation.y = mySide ? Math.PI : 0; const h = cam.position.clone().applyAxisAngle(new T.Vector3(0, 1, 0), rig.rotation.y); rig.position.set(main.position.x - h.x, 0, main.position.z + .62 * z - h.z); }
navigator.xr?.isSessionSupported('immersive-vr').then(ok => { $('vr').hidden = !ok; }).catch(() => { });
$('vr').onclick = async () => {
  wake(); try { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); await R.xr.setSession(s); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); rig.position.set(main.position.x, 0, main.position.z + .7 * (mySide ? -1 : 1)); rig.rotation.y = mySide ? Math.PI : 0; menu.close(); layout(); if (!S) setTimeout(() => go('home'), 600); s.addEventListener('end', () => { rig.position.set(0, 0, 0); rig.rotation.y = 0; resize(); layout(); sit(C3.seat || 0); }); } catch { say('VR did not start. Try opening the game in your headset’s browser.'); }
};

// ---- main loop ----
function resize() { if (R.xr.isPresenting) return; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = 58; cam.setViewOffset(innerWidth, innerHeight * 1, 0, Math.min(110, innerHeight * .13), innerWidth, innerHeight); cam.updateProjectionMatrix(); layout(); }
addEventListener('resize', () => { resize(); if (S) sit(C3.seat || 0); });
let clock = performance.now(), time = 0;
function frame(dt) {
  time += dt; const xr = R.xr.isPresenting;
  for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; if (t.t < 0) continue; const k = t.d ? Math.min(1, t.t / t.d) : 1; t.f(k); if (k >= 1) { tweens.splice(tweens.indexOf(t), 1); t.done?.(); } }
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t -= dt; b.v.y -= dt * 2.6; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 9; b.m.scale.setScalar(Math.max(.01, b.t)); if (b.t <= 0) { B.remove(b.m); bits.splice(i, 1); } }
  bot.position.y = botBase.y + Math.sin(time * 1.6) * .025; bot.userData.head.rotation.x = -.16 + Math.sin(time * .9) * .05; bot.userData.head.rotation.y = Math.sin(time * .5) * .14; statue.userData.aura.userData.tick?.(time); statue.position.y = .1 + Math.sin(time * 1.3) * .03;
  myAura.userData.tick?.(time); cam.getWorldPosition(V); myAura.position.set(V.x, 0, V.z); myAura.visible = xr || C3.p.distanceTo(new T.Vector3(0, C3.p.y, 1.06)) > .8 ? xr : false;
  people.forEach(q => q.g.userData.hat.children.forEach(o => { if (o.userData.spin) o.rotation.y += dt * o.userData.spin; })); for (const h of [bot.userData.hat, statue.userData.hat]) h.children.forEach(o => { if (o.userData.spin) o.rotation.y += dt * o.userData.spin; });
  const near = z => Math.abs(C3.p.x - main.position.x) < .7 && (C3.p.z - main.position.z) * z > .5 && (C3.p.z - main.position.z) * z < 3.2; seats[0].visible = xr || !near(1); seats[1].visible = xr || !near(-1); fxClock.value = time; netTick(dt);
  if (xr) vr(dt); else {
    const f = (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0), s = (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), u = (keys.KeyE || 0) - (keys.KeyQ || 0);
    if ((f || s || u) && !menu.open) { C3.go = null; const v = dt * 2.4; C3.p.x = Math.max(-6.4, Math.min(6.4, C3.p.x + (-Math.sin(C3.yaw) * f + Math.cos(C3.yaw) * s) * v)); C3.p.z = Math.max(-6.4, Math.min(6.4, C3.p.z + (-Math.cos(C3.yaw) * f - Math.sin(C3.yaw) * s) * v)); C3.p.y = Math.max(.4, Math.min(3.8, C3.p.y + u * v)); }
    cam.position.copy(C3.p); if (shake) cam.position.x += (Math.random() - .5) * shake; cam.rotation.set(C3.pitch, C3.yaw, 0, 'YXZ');
  }
  myHand.visible = !xr && !!handAt && !menu.open; if (myHand.visible) { const z = C3.seat ? -1 : 1; myHand.position.set(handAt.x + .055 * z, TOP + (held && held.moved ? .17 : .12), handAt.z + .075 * z); myHand.rotation.y = C3.seat ? Math.PI : 0; myHand.userData.h.rotation.x = held ? -.9 : -.5; }
  if (scr.p === 'open' && menu.open) { const b = scr.t; scr.t += dt; if (b < 1.3 && scr.t >= 1.3) SND.unbox(scr.a.rar); menu.dirty = true; }
  if (menu.open && menu.dirty) menu.paint(); if (tray.dirty) tray.paint(); if (pop.mesh.visible && pop.dirty) pop.paint(); if (menu.open && scr.p === 'online' && net.role === 'wait') menu.dirty = true;
}
function loop() { const n = performance.now(), dt = Math.min(.05, (n - clock) / 1000); clock = n; frame(dt); R.render(scene, cam); }
const hot = window.claude?.hot; hot?.snapshot?.(() => mode === 'online' ? {} : { S, mode, level });
function boot(d) { dress(); C3.p.set(0, 1.75, 2.5); resize(); if (d?.S) start(d.mode, d.level, d.S); else { S = null; go('home'); } $('load').remove(); R.setAnimationLoop(loop); }
window.UCtest = { net, voice, pop, people, main, ctr, dress, get match() { return match; }, get mySide() { return mySide; }, get popAt() { return popAt; }, get msg() { return msg; }, type: async t => { for (const c of t) await type(c); await type('!'); }, get codeMsg() { return codeMsg; }, get skins() { return skins; }, set skins(v) { skins = v; }, scr: () => scr, get S() { return S; }, set S(v) { S = v; }, get me() { return me; }, go, start, sync, next, pick, arm, tapSquare, frame, menu, tray, sit, cast, R, scene, cam, C3, stop: () => R.setAnimationLoop(null), shot: () => { frame(0); R.render(scene, cam); }, get over() { return over; }, get busy() { return busy; } };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
