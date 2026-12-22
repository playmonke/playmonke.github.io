import * as T from 'three';
import { Q, TOP, mat, add, sqPos, piece, ice, bubble, HATS, CHAIRS, AURAS, aura, hand, person, make, canvasTex, room, table, crate } from './world.js';
const { RAR, BOXES, AB } = UC, $ = id => document.getElementById(id);
try { await Promise.race([Promise.all(['40px "Lilita One"', '700 20px Nunito', '900 20px Nunito'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch { }

// ---- saved stuff (stays in this browser) ----
const KEY = 'unboxed-chess-1', TYPES = 'pnbrqk', PN = { p: 'Pawns', n: 'Knights', b: 'Bishops', r: 'Rooks', q: 'Queen', k: 'King', x: 'Wall' };
const fresh = () => ({ pawns: 1000, own: ['banana', 'splinter', 'gum', 'vine'], load: { p: ['banana', null], n: ['splinter', null], b: ['vine', null], r: [null, null], q: ['gum', null], k: [null, null] }, hat: 'none', chair: 'wood', aura: 'none', have: [], codes: [], name: 'Player', admin: false, free: false, wins: 0 });
let me = fresh();
try { me = { ...me, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { } };
const CODES = ['PAWN', 'KNIGHT', 'BISHOP', 'ROOK', 'QUEEN', 'KING'], ADMIN = 'CHESSBOSS';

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
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.xr.enabled = true;
const scene = new T.Scene(), rig = new T.Group(), cam = new T.PerspectiveCamera(52, 1, .03, 40); scene.add(rig); rig.add(cam);
const W = room(scene, BOXES), main = new T.Group(); scene.add(main);
const plain = canvasTex(512, 512, x => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#d9694f' : '#ffe9c2'; x.fillRect(c * 64, r * 64, 64, 64); } });
table(main, new T.MeshStandardMaterial({ map: plain, roughness: .55 }));
const B = new T.Group(); B.position.y = TOP; main.add(B); // everything on the board
const seats = [0, 1].map(i => { const g = new T.Group(); g.position.set(0, 0, i ? -1.05 : 1.05); if (i) g.rotation.y = Math.PI; scene.add(g); return g; });
const shadows = o => o.traverse(m => { if (m.isMesh) m.castShadow = true; });
let bot, botBase = new T.Vector3(0, -.14, -.84);
function setBot(o) { if (bot) scene.remove(bot); bot = person(o); bot.position.copy(botBase); bot.rotation.y = Math.PI; scene.add(bot); seats[1].clear(); seats[1].add(make(CHAIRS, o.chair)); }
let statue, myAura = aura('none');
function dress() {
  W.you.clear(); const c = make(CHAIRS, me.chair); c.position.z = .28; statue = person({ hat: me.hat, shirt: '#1fa39a' }); statue.position.y = .1; const a = aura(me.aura); statue.userData.aura = a; W.you.add(c, statue, a);
  seats[0].clear(); seats[0].add(make(CHAIRS, me.chair)); scene.remove(myAura); myAura = aura(me.aura); scene.add(myAura);
}
const LV = [{ name: 'Pip', pay: 100, who: { skin: '#8fd6f2', shirt: '#ffc93c', hat: 'propeller', chair: 'bean' } }, { name: 'Blip', pay: 200, who: { skin: '#b7e06a', shirt: '#6d2e8c', hat: 'top', chair: 'gamer' } }, { name: 'Grandmaster Boom', pay: 300, who: { skin: '#ff9a7a', shirt: '#26222e', hat: 'king', chair: 'king' } }];
setBot(LV[0].who); dress();

// ---- animation helpers ----
const tweens = [], bits = [];
const tween = (d, f, done, wait = 0) => tweens.push({ t: -wait, d, f, done });
const ease = k => k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
const bitGeo = new T.BoxGeometry(.014, .014, .014), glow = c => mat(c, { emissive: c, emissiveIntensity: .8 });
function burst(pos, color, n = 14, v = .7) { for (let i = 0; i < n; i++) { const m = new T.Mesh(bitGeo, glow(color)); m.position.copy(pos); B.add(m); bits.push({ m, v: new T.Vector3((Math.random() - .5) * v, Math.random() * v + .2, (Math.random() - .5) * v), t: .8 }); } }

// ---- game state ----
let S = null, mode = 'bot', level = 0, over = null, busy = false, sel = -1, armed = -1, hints = [], botArm = -1, last = [], msg = 'Welcome! Pick a game to play.', gameId = 0, chip = null;
const meshes = new Map(), marks = new T.Group(), traps = new T.Group(); B.add(marks, traps);
const human = () => S && !over && !busy && (mode === 'friend' || S.turn === 0);
const markG = { dot: new T.CylinderGeometry(.016, .016, .003, 16), ring: new T.TorusGeometry(.041, .0045, 6, 28), sq: new T.PlaneGeometry(Q * .96, Q * .96) };
function start(m, lv = 0, st) {
  mode = m; level = lv; gameId++; over = null; busy = false; sel = armed = -1; last = []; bots.length = 0;
  S = st || UC.newGame(structuredClone(me.load), m === 'friend' ? structuredClone(me.load) : UC.botLoad(lv));
  if (m === 'bot') setBot(LV[lv].who); bot.visible = m === 'bot';
  for (const x of meshes.values()) B.remove(x.g); meshes.clear(); sync(); menu.close(); sit(S.turn && m === 'friend' ? 1 : 0); say(m === 'friend' ? 'Cream goes first. Take turns!' : `You vs ${LV[lv].name}! Tap a piece to begin.`); next();
}
const say = t => { msg = t; tray.dirty = true; };
function sync(quick) {
  const seen = new Set();
  S.b.forEach((p, s) => {
    if (!p) return; seen.add(p.id); let x = meshes.get(p.id); const to = sqPos(s), look = p.t + p.c;
    if (!x || x.look !== look) {
      const g = piece(p.t, p.c); shadows(g); if (x) { B.remove(x.g); burst(to.clone().setY(.06), '#ffc93c'); }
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
function pick(s) { sel = s; armed = -1; hints = s >= 0 ? UC.legal(S, s).map(m => m.t) : []; if (s >= 0) chip = null; mark(); }
const slotOf = i => { const p = S && S.b[sel]; return p && S.load[p.c][p.t][i] || null; };
function arm(i) {
  const p = S.b[sel], id = slotOf(i); if (!human() || !id) return; const a = AB[id], w = S.cd[p.c][p.t + i];
  if (armed === i) return pick(sel);
  if (w > 0) { SND.bad(); return say(`${a.name} is ready in ${w} turn${w > 1 ? 's' : ''}.`); }
  const t = UC.targets(S, sel, id); if (!t.length) { SND.bad(); return say(p.f ? 'That piece is stuck right now!' : `Nothing for ${a.name} to do from here.`); }
  SND.tap(); if (t.length === 1 && t[0] === sel) return cast(sel, i, sel);
  armed = i; hints = t; say(`${a.name}: pick a blue circle!`); mark();
}
function tapSquare(s) { // returns true if something happened
  if (!human() || s < 0) return false;
  if (sel >= 0 && hints.includes(s)) { if (armed >= 0) cast(sel, armed, s); else move(UC.legal(S, sel).find(m => m.t === s)); return true; }
  const p = S.b[s];
  if (p && p.c === S.turn) { SND.tap(); pick(s === sel && armed < 0 ? -1 : s); if (sel >= 0 && !hints.length) say(p.f ? 'Frozen! It has to wait.' : UC.inCheck(S, S.turn) ? 'Your king is in danger! Save the king first.' : 'That piece can’t move right now.'); else if (sel >= 0) say(UC.inCheck(S, S.turn) ? 'CHECK! Save your king!' : 'Move it, or use an ability.'); return true; }
  pick(-1); return false;
}
function move(m) { last = [m.f, m.t]; pick(-1); UC.applyMove(S, m); sync(); after(.45); }
function cast(s, i, t) {
  const p = S.b[s], a = AB[S.load[p.c][p.t][i]]; last = [s, t]; pick(-1); busy = true; say(`${a.icon} ${a.name}!`);
  const d = fx(a, s, t), id = gameId; tween(d, () => { }, () => { if (id !== gameId) return; UC.useAbility(S, s, i, t); sync(); after(.6); });
}
function after(d) { busy = true; const id = gameId; tween(d, () => { }, () => { if (id === gameId) { busy = false; next(); } }); }
function next() {
  const r = UC.result(S); if (r) return finish(r);
  const ck = UC.inCheck(S, S.turn), stuck = ck && !UC.allLegal(S).length;
  if (mode === 'friend') { sit(S.turn); say((S.turn ? 'Purple' : 'Cream') + "'s turn." + (ck ? ' CHECK!' : '')); }
  else if (S.turn === 0) { if (S.n) say(stuck ? 'Last chance! Only an ability can save you!' : ck ? 'CHECK! Your king is in danger!' : 'Your turn!'); }
  else { say(`${LV[level].name} is thinking...`); busy = true; const id = gameId, t0 = performance.now(); ask(S, level).then(act => { const wait = Math.max(0, .7 - (performance.now() - t0) / 1000); tween(wait, () => { }, () => { if (id === gameId) botDo(act); }); }); }
  mark();
}
function finish(r) {
  over = r; busy = false; let t; const how = r.why === 'mate' ? 'Checkmate!' : 'The king got knocked out!';
  if (r.w < 0) { t = `It's a tie! ${r.why}.`; if (mode === 'bot') { me.pawns += 50; t += ' +50 pawns'; } SND.magic(); }
  else if (mode === 'friend') { t = `${how} ${r.w ? 'Purple' : 'Cream'} wins!`; SND.win(); }
  else if (r.w === 0) { const p = r.nuke ? 0 : LV[level].pay; me.pawns += p; me.wins++; t = `${r.nuke ? 'BOOM!' : how} YOU WIN!${p ? ` +${p} pawns` : ''}`; SND.win(); for (let i = 0; i < 6; i++) tween(.1, () => { }, () => burst(new T.Vector3((Math.random() - .5) * .7, .25, (Math.random() - .5) * .6), ['#ffc93c', '#ff6b5e', '#29d3c2'][i % 3], 18, 1.2), i * .2); }
  else { me.pawns += 20; t = `${how} ${LV[level].name} wins. +20 pawns for trying!`; SND.lose(); }
  save(); say(t); mark();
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
function nukeGo() {
  if (!human() || !me.admin) return; pick(-1); busy = true; say('CHESS ADMIN NUKE!'); SND.boom(); const id = gameId, by = S.turn;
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
let scr = { p: 'home' }, typed = '', codeMsg = '', nameMode = false, slot = null, page = 0, shop = 'chair';
const go = (p, o = {}) => { scr = { p, ...o }; page = 0; codeMsg = ''; typed = ''; if (p === 'load') slot = null; menu.show(); };
const TITLE = { home: 'Unboxed Chess', boxes: 'Ability boxes', box: '', open: '', load: 'Put abilities on pieces', style: 'My style', codes: 'Code computer', help: 'How to play', admin: 'Chess admin' };
const menu = new Panel(960, 900, $('menu'), 1.15, P => {
  P.rr(0, 0, 960, 900, 34, INK); P.rr(8, 8, 944, 884, 28, CREAM); P.rr(8, 8, 944, 92, 28, '#1fa39a'); P.rr(8, 60, 944, 40, 0, '#1fa39a');
  P.txt(TITLE[scr.p] || BOXES[scr.i]?.name || '', scr.p === 'home' ? 36 : 180, 56, 44, '#ffffff', 'left', 440);
  P.txt(`${me.pawns.toLocaleString()} pawns`, 850, 56, 30, '#ffe58a', 'right', 230);
  if (scr.p !== 'home') P.btn(26, 26, 130, 56, 'Back', () => go(scr.p === 'box' || scr.p === 'open' ? 'boxes' : 'home'), { z: 26 }); P.btn(872, 26, 60, 56, 'X', () => menu.close(), { c: '#ff6b5e', t: '#fff' });
  SCR[scr.p](P);
});
menu.show = () => { if (!menu.open) placeMenu(); menu.open = menu.dirty = true; layout(); }; menu.close = () => { menu.open = false; layout(); };
const owned = (k, id) => LISTS[k][id][1] === 0 || me.have.includes(k + ':' + id), LISTS = { chair: CHAIRS, hat: HATS, aura: AURAS };
const SCR = {
  home(P) {
    P.txt('Play the computer', 40, 140, 30); LV.forEach((l, i) => { P.btn(40 + i * 298, 166, 284, 128, '', () => start('bot', i), { c: ['#8fd6f2', '#b7e06a', '#ff9a7a'][i] }); P.txt(['Easy', 'Medium', 'Hard'][i], 182 + i * 298, 204, 38, INK, 'center'); P.txt(l.name, 182 + i * 298, 242, 22, INK, 'center', 260, 'Nunito'); P.txt(`Win ${l.pay} pawns`, 182 + i * 298, 270, 20, INK, 'center', 260, 'Nunito'); });
    P.btn(40, 316, 880, 76, 'Play a friend here (take turns)', () => start('friend'), { c: '#ffc93c', z: 32 });
    [['📦', 'Ability boxes', 'Open 15 kinds of boxes', 'boxes'], ['♟', 'My abilities', `${me.own.length} of 60 found`, 'load'], ['🎩', 'My style', 'Chairs, hats and auras', 'style'], ['💻', 'Code computer', 'Secret codes and your name', 'codes'], ['❓', 'How to play', 'Moves, abilities, controls', 'help'], ...(me.admin ? [['☢️', 'Chess admin', 'Shh! Top secret', 'admin']] : [])].forEach(([i, t, d, p], n) => { const x = 40 + n % 2 * 447, y = 418 + (n >> 1) * 132; P.btn(x, y, 433, 114, '', () => go(p), { c: '#ffffff' }); P.icon(i, x + 58, y + 57, 54); P.txt(t, x + 112, y + 42, 32, INK, 'left', 300); P.txt(d, x + 112, y + 78, 21, '#6b5a76', 'left', 306, 'Nunito'); });
    P.txt(`Test Edition 1    ${me.name}    ${me.wins} win${me.wins === 1 ? '' : 's'}`, 480, 846, 22, '#6b5a76', 'center', 860, 'Nunito');
  },
  boxes(P) { BOXES.forEach((b, i) => { const x = 32 + i % 5 * 181, y = 122 + (i / 5 | 0) * 250, n = b.items.filter(a => me.own.includes(a.id)).length; P.btn(x, y, 170, 232, '', () => go('box', { i }), { c: b.color }); P.rr(x + 10, y + 10, 150, 128, 12, '#ffffffd8'); P.icon(b.icon, x + 85, y + 76, 82); P.txt(b.name, x + 85, y + 160, 25, '#ffffff', 'center', 154); P.rr(x + 10, y + 180, 150, 42, 10, '#00000040'); P.txt(`${b.price}`, x + 20, y + 202, 24, '#ffe58a', 'left', 80); P.txt(`${n}/${b.items.length}`, x + 150, y + 202, 22, '#fff', 'right'); }); P.txt('Pawns only come from playing. No real money, ever!', 480, 876, 19, '#6b5a76', 'center', 800, 'Nunito'); },
  box(P) {
    const b = BOXES[scr.i], o = UC.odds(b), l = UC.odds(b, true), pc = v => v ? (v < 10 ? v.toFixed(1) : Math.round(v)) + '%' : '-'; P.txt('Normal', 770, 126, 22, INK, 'center'); P.txt('Lucky', 880, 126, 22, '#c47a00', 'center');
    b.items.forEach((a, i) => { const y = 146 + i * 108; P.rr(32, y, 896, 98, 14, me.own.includes(a.id) ? '#ffffff' : '#f1e3c6'); P.rr(32, y, 10, 98, 5, RAR[a.rar].color); P.icon(a.icon, 90, y + 49, 56); P.txt(a.name, 138, y + 26, 28, INK, 'left', 330); P.txt(RAR[a.rar].name + (me.own.includes(a.id) ? '  (got it!)' : ''), 700, y + 26, 21, RAR[a.rar].color, 'right', 220, 'Nunito'); P.wrap(a.desc, 138, y + 56, 20, 560, '#5b4a66', 'left', 1.2); P.txt(pc(o[i]), 770, y + 49, 26, INK, 'center'); P.txt(pc(l[i]), 880, y + 49, 26, '#c47a00', 'center'); });
    const buy = lucky => { const c = me.free ? 0 : b.price * (lucky ? 2 : 1); if (me.pawns < c) { SND.bad(); scr.err = `You need ${c - me.pawns} more pawns. Win a game to earn some!`; return; } me.pawns -= c; const a = UC.openBox(b, lucky), dup = me.own.includes(a.id), back = dup ? Math.round(b.price / 4) : 0; if (dup) me.pawns += back; else me.own.push(a.id); save(); scr = { p: 'open', i: scr.i, a, dup, back, lucky, t: 0 }; note(150, 0, 1, 'sawtooth', .04, 600); };
    const pr = n => me.free ? 'FREE' : `${n} pawns`; P.btn(60, 716, 400, 92, `Open: ${pr(b.price)}`, () => buy(false), { z: 34, off: !me.free && me.pawns < b.price }); P.btn(500, 716, 400, 92, `Lucky: ${pr(b.price * 2)}`, () => buy(true), { z: 34, c: '#ff8a3d', off: !me.free && me.pawns < b.price * 2 }); P.txt(scr.err || 'Lucky boxes only give Legendary, Mythic or Special!', 480, 846, 23, scr.err ? '#c81e3a' : '#6b5a76', 'center', 860, 'Nunito');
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
    ['chair', 'hat', 'aura'].forEach((k, i) => P.btn(40 + i * 298, 118, 284, 62, ['Chairs', 'Hats', 'Auras'][i], () => { shop = k; }, { c: shop === k ? '#ff6b5e' : '#fff', t: shop === k ? '#fff' : INK }));
    Object.entries(LISTS[shop]).forEach(([id, [n, cost]], i) => { const x = 40 + i % 3 * 298, y = 206 + (i / 3 | 0) * 152, own = owned(shop, id), on = me[shop] === id, sec = typeof cost === 'string'; P.btn(x, y, 284, 134, '', () => { if (own) me[shop] = id; else if (sec) { scr.err = 'This one needs a secret code from the code computer!'; return SND.bad(); } else if (me.pawns < cost && !me.free) { scr.err = `You need ${cost - me.pawns} more pawns for that.`; return SND.bad(); } else { if (!me.free) me.pawns -= cost; me.have.push(shop + ':' + id); me[shop] = id; SND.magic(); } scr.err = ''; save(); dress(); }, { c: on ? '#ffc93c' : own ? '#fff' : '#f1e3c6' }); P.wrap(n, x + 142, y + 40, 26, 250, INK, 'center', 1.1); P.txt(on ? 'Wearing it' : own ? 'Tap to use' : sec ? '🔒 Secret code' : `${cost} pawns`, x + 142, y + 104, 22, on ? INK : own ? '#14857c' : '#8a5a00', 'center', 250, 'Nunito'); });
    P.txt(scr.err || 'See your look on the gold stand in the chess room!', 480, 846, 24, scr.err ? '#c81e3a' : '#6b5a76', 'center', 860, 'Nunito');
  },
  codes(P) {
    [['Secret code', false], ['My name', true]].forEach(([t, v], i) => P.btn(40 + i * 447, 118, 433, 62, t, () => { nameMode = v; typed = ''; codeMsg = ''; }, { c: nameMode === v ? '#ff6b5e' : '#fff', t: nameMode === v ? '#fff' : INK })); P.rr(40, 202, 880, 100, 16, '#0c3b2e'); P.txt((typed || (nameMode ? me.name : '')) + '_', 480, 254, 56, '#5ff0a0', 'center', 840);
    P.txt(codeMsg || (nameMode ? 'Make up a fun name. Don’t use your real one!' : 'Type a secret code. Hint: try the chess pieces!'), 480, 334, 26, INK, 'center', 860, 'Nunito');
    ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((r, j) => [...r].forEach((k, i) => P.btn(40 + j * 22 * (j > 0) + i * 88 - (j ? 22 : 0), 366 + j * 88, 78, 74, k, () => type(k), { c: '#fff', z: 34 }))); P.btn(716, 630, 204, 74, 'Erase', () => type('<'), { c: '#ff9a7a' }); P.btn(40, 724, 880, 74, nameMode ? 'Save my name' : 'Enter code', () => type('!'), { z: 34 });
    P.txt('Room codes for playing online come in version 2.', 480, 846, 22, '#6b5a76', 'center', 860, 'Nunito');
  },
  help(P) {
    const L = [['🖱️', 'On a computer', 'Click a piece, then click where it goes. Or drag it! Hold and drag empty space to look around, and use W A S D to float.'], ['🥽', 'In VR', 'Point or reach, and hold the trigger to grab a piece. Let go to drop it. Left stick floats around, right stick turns and goes up or down. Press A or X for the menu.'], ['⚡', 'Abilities', 'Tap a piece to see its abilities. Using one takes your whole turn, then it needs time to get ready again. They all start out not ready.'], ['🛡️', 'The back row', 'Pieces on their own back row are safe from abilities that knock pieces out. If your king walks out, he can get zapped!'], ['👑', 'How to win', 'Trap the king with checkmate, or knock him out with an ability. Then you win pawns to spend on boxes.']];
    L.forEach(([i, t, d], n) => { const y = 120 + n * 148; P.rr(32, y, 896, 136, 16, '#fff'); P.icon(i, 96, y + 68, 64); P.txt(t, 166, y + 28, 30); P.wrap(d, 166, y + 62, 21, 740, '#5b4a66', 'left', 1.2); });
  },
  admin(P) {
    [['☢️', 'Drop the nuke!', 'Wins the game you are playing right now', () => { if (!human()) return scr.err = 'Start a game first, and wait for your turn.'; menu.close(); nukeGo(); }], ['♟', 'Give me 5,000 pawns', 'Ka-ching!', () => { me.pawns += 5000; SND.magic(); }], ['📦', me.free ? 'Free boxes: ON' : 'Free boxes: OFF', 'Boxes and style stuff cost nothing', () => { me.free = !me.free; }], ['🔓', 'Unlock all 60 abilities', 'Great for testing', () => { me.own = Object.keys(AB); SND.magic(); }], ['🧹', 'Start all over', scr.sure ? 'Tap again to erase everything!' : 'Erase my pawns, abilities and style', () => { if (!scr.sure) return scr.sure = true; me = fresh(); dress(); go('home'); }]].forEach(([i, t, d, f], n) => { const y = 124 + n * 128; P.btn(40, y, 880, 112, '', () => { f(); save(); }, { c: n === 4 && scr.sure ? '#ff9a7a' : '#fff' }); P.icon(i, 104, y + 56, 60); P.txt(t, 170, y + 40, 34); P.txt(d, 170, y + 78, 23, '#6b5a76', 'left', 720, 'Nunito'); });
    P.wrap(scr.err || 'Rooms, kicking, banning and the 3-person limit turn on when online play is added in version 2.', 480, 800, 23, 840, scr.err ? '#c81e3a' : '#6b5a76', 'center');
  }
};
function type(k) {
  if (k === '<') typed = typed.slice(0, -1); else if (k !== '!') { if (typed.length < 12) typed += k; } else if (nameMode) { if (typed) { me.name = typed; codeMsg = `Hi, ${typed}!`; typed = ''; save(); SND.magic(); } } else {
    const c = typed; typed = ''; if (c === ADMIN) { me.admin = true; codeMsg = 'You are a CHESS ADMIN! Look on the main menu.'; SND.win(); }
    else if (!CODES.includes(c)) { codeMsg = 'Nope, that is not a code. Try again!'; SND.bad(); } else if (me.codes.includes(c)) codeMsg = 'You already used that code.';
    else { const id = c.toLowerCase(); me.codes.push(c); me.pawns += 500; for (const k of ['chair', 'hat', 'aura']) { me.have.push(k + ':' + id); me[k] = id; } dress(); SND.win(); codeMsg = `${c} set unlocked! Chair, hat, aura and 500 pawns!`; } save();
  } menu.dirty = true;
}
const tray = new Panel(720, 214, $('tray'), .74, P => {
  P.rr(0, 0, 720, 214, 24, INK); P.rr(6, 6, 708, 202, 19, CREAM); P.rr(6, 6, 708, 52, 19, over ? '#ff6b5e' : S && UC.inCheck(S, S.turn) ? '#c81e3a' : '#1fa39a'); P.txt(msg, 22, 33, 25, '#fff', 'left', R.xr.isPresenting || me.admin && human() ? 540 : 676);
  if (R.xr.isPresenting) P.btn(590, 12, 114, 38, 'Menu', () => menu.open ? menu.close() : go('home'), { z: 22 }); else if (me.admin && human()) P.btn(590, 12, 114, 38, '☢️ Nuke', nukeGo, { z: 20, c: '#ff8a3d' });
  if (!S) return P.btn(200, 86, 320, 90, 'Start a game', () => go('home'), { z: 34 });
  if (over) { P.btn(16, 78, 330, 110, 'Play again', () => start(mode, level), { z: 36 }); P.btn(362, 78, 165, 110, 'Boxes', () => go('boxes'), { z: 30, c: '#ff8a3d' }); return P.btn(540, 78, 165, 110, 'Menu', () => go('home'), { z: 30, c: '#fff' }); }
  const p = S.b[sel], c = mode === 'friend' ? S.turn : 0;
  if (p) { [0, 1].forEach(i => { const id = S.load[p.c][p.t][i], w = S.cd[p.c][p.t + i], x = 14 + i * 350; if (!id) { P.rr(x, 68, 342, 134, 14, '#e8d9bd'); return P.txt('No ability here', x + 171, 135, 22, '#8a7a66', 'center'); } const a = AB[id]; P.btn(x, 68, 342, 132, '', () => arm(i), { c: armed === i ? '#9fd0ff' : w ? '#d9ccb8' : '#fff' }); P.rr(x, 68, 10, 132, 5, RAR[a.rar].color); P.icon(a.icon, x + 48, 106, 48); P.txt(a.name, x + 82, 94, 24, INK, 'left', 250); P.txt(armed === i ? 'Tap again to cancel' : w ? `Ready in ${w} turn${w > 1 ? 's' : ''}` : 'READY!', x + 82, 122, 19, w ? '#8a3b2a' : '#14857c', 'left', 250, 'Nunito'); P.wrap(a.desc, x + 22, 150, 17, 312, '#5b4a66', 'left', 1.2); }); return; }
  TYPES.split('').forEach((t, i) => { const x = 14 + i * 117; P.txt(PN[t], x + 54, 76, 18, INK, 'center', 104); [0, 1].forEach(s => { const id = S.load[c][t][s], w = S.cd[c][t + s], y = 92 + s * 56; if (!id) return P.rr(x, y, 108, 50, 10, '#eee0c4'); P.btn(x, y, 108, 50, '', () => { chip = { t, s }; say(`${AB[id].name}${w ? ` (ready in ${w})` : ' is READY'}: tap one of your ${PN[t].toLowerCase()}`); mark(); }, { c: w ? '#d9ccb8' : '#fff' }); P.icon(AB[id].icon, x + 32, y + 25, 32); P.txt(w || 'GO', x + 78, y + 27, 26, w ? '#8a3b2a' : '#14857c', 'center'); }); });
});
tray.open = true;

// ---- camera and controls ----
const C3 = { p: new T.Vector3(0, 1.6, 1.4), yaw: 0, pitch: -.5, go: null }, keys = {};
function sit(side = 0) {
  C3.seat = side; if (R.xr.isPresenting) return; const asp = innerWidth / innerHeight, d = asp < 1 ? 1 + (1 - asp) * 1.5 : 1, z = (side ? -1 : 1), p = new T.Vector3(0, TOP + .96 * d, z * .98 * d), a = C3.p.clone(), y0 = C3.yaw, p0 = C3.pitch, y1 = side ? Math.PI : 0, p1 = -.64 - (d - 1) * .06; let dy = y1 - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (a.distanceTo(p) < .01 && Math.abs(dy) < .01) return; C3.go = {}; const me2 = C3.go; tween(.7, k => { if (C3.go !== me2) return; k = ease(k); C3.p.lerpVectors(a, p, k); C3.yaw = y0 + dy * k; C3.pitch = p0 + (p1 - p0) * k; });
}
function layout() {
  const xr = R.xr.isPresenting; $('menu').hidden = xr || !menu.open; $('tray').hidden = xr || menu.open && innerHeight < 1100; $('top').hidden = xr || menu.open; menu.mesh.visible = xr && menu.open; tray.mesh.visible = xr; tray.dirty = menu.dirty = true;
}
function placeMenu() { const p = new T.Vector3(), d = new T.Vector3(); cam.getWorldPosition(p); cam.getWorldDirection(d); d.y = 0; d.normalize(); menu.mesh.position.copy(p).addScaledVector(d, 1.25); menu.mesh.position.y = Math.max(1.1, p.y - .15); menu.mesh.rotation.y = Math.atan2(-d.x, -d.z); }
tray.mesh.position.set(0, TOP + .06, .56); tray.mesh.rotation.x = -.85;
const ray = new T.Raycaster(), ptr = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), -TOP), V = new T.Vector3();
const toSq = p => { const c = Math.floor(p.x / Q + 4), r = Math.floor(4 - p.z / Q); return c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : -1; };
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
const myHand = hand(); myHand.scale.setScalar(.8); scene.add(myHand); let handAt = null;
view.addEventListener('pointerdown', e => {
  wake(); view.setPointerCapture(e.pointerId); setRay(e); const r = rayPick(ray); drag = { x: e.clientX, y: e.clientY, far: 0 }; if (r.s >= 0) { held = grab(r.s); if (!held && tapSquare(r.s)) drag.used = true; if (held) drag.used = true; }
});
view.addEventListener('pointermove', e => {
  setRay(e); const p = ray.ray.intersectPlane(plane, V); handAt = p && toSq(p) >= 0 && e.pointerType !== 'touch' ? p.clone() : null; if (!drag) { view.style.cursor = handAt ? 'pointer' : 'grab'; return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
  if (held) { if (drag.far > 8 && p) { held.moved = true; held.g.position.set(p.x, .05, p.z); } } else if (!drag.used) { C3.go = null; C3.yaw += dx * .0035; C3.pitch = Math.max(-1.4, Math.min(1.2, C3.pitch + dy * .0035)); }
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
  const c = R.xr.getController(i), g = R.xr.getControllerGrip(i), h = hand(), line = new T.Mesh(new T.CylinderGeometry(.0018, .0018, 1, 6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6 })), dot = new T.Mesh(new T.SphereGeometry(.007, 10, 8), new T.MeshBasicMaterial({ color: '#ffc93c' })); line.geometry.rotateX(Math.PI / 2).translate(0, 0, -.5); c.add(line); scene.add(dot); g.add(h); rig.add(c, g); const o = { c, g, h, line, dot, src: null, held: null };
  c.addEventListener('connected', e => { o.src = e.data; }); c.addEventListener('disconnected', () => { o.src = null; });
  const dn = () => { wake(); o.down = true; const a = o.aim; if (!a) return; if (a.panel) return a.panel.press(a.x, a.y); if (a.s >= 0) { o.held = grab(a.s); if (o.held) { o.held.near = a.near; buzz(o, .5, 40); } else if (tapSquare(a.s)) buzz(o, .7, 60); } else if (a.o) open3(a.o); }, u = () => { o.down = false; if (o.held) { const far = o.held.g.position.distanceTo(sqPos(o.held.s)); o.held.moved = far > .06; drop(o.held, o.aim && o.aim.s >= 0 ? o.aim.s : -1); o.held = null; buzz(o, .3, 30); } };
  c.addEventListener('selectstart', dn); c.addEventListener('selectend', u); c.addEventListener('squeezestart', dn); c.addEventListener('squeezeend', u); return o;
});
const buzz = (o, v, ms) => { try { o.src.gamepad.hapticActuators[0].pulse(v, ms); } catch { } };
const M4 = new T.Matrix4(), O = new T.Vector3(), D = new T.Vector3(); let turned = false;
function vr(dt) {
  for (const o of ctr) {
    o.line.visible = o.dot.visible = o.h.visible = !!o.src; if (!o.src) { o.aim = null; continue; } O.setFromMatrixPosition(o.c.matrixWorld); D.set(0, 0, -1).transformDirection(o.c.matrixWorld); ray.set(O, D); let a = { s: -1, d: 4 };
    const g = B.worldToLocal(O.clone()), near = g.y > -.05 && g.y < .2 && toSq(g) >= 0;
    if (o.held || near) { if (near && (!o.held || o.held.near)) a = { s: toSq(g), d: .02, near: true, p: g }; else { const p = ray.ray.intersectPlane(plane, V); if (p) a = { s: toSq(p), d: p.distanceTo(O), p: B.worldToLocal(p.clone()) }; } }
    else {
      const h = ray.intersectObjects([menu.mesh, tray.mesh].filter(m => m.visible))[0]; if (h) { const P = h.object === menu.mesh ? menu : tray; a = { s: -1, panel: P, x: h.uv.x * P.w, y: (1 - h.uv.y) * P.h, d: h.distance }; }
      const r = rayPick(ray); if (r.s >= 0 && r.d < a.d) a = r; if (!a.panel && a.s < 0) { const w = ray.intersectObjects(W.clicks, true)[0]; if (w) a = { s: -1, o: w.object, d: w.distance }; }
    }
    if (o.was && o.was !== a.panel) o.was.hover(-1, -1); if (a.panel) a.panel.hover(a.x, a.y); o.was = a.panel; o.aim = a; o.line.scale.z = a.near ? .001 : a.d; o.dot.position.copy(O).addScaledVector(D, a.d); o.dot.visible = !a.near && (a.s >= 0 || !!a.panel || !!a.o);
    if (o.held && a.p) o.held.g.position.set(a.p.x, a.near ? Math.max(0, g.y - .07) : .05, a.p.z);
    const gp = o.src.gamepad; if (!gp) continue; const x = gp.axes[2] || 0, y = gp.axes[3] || 0;
    if (o.src.handedness === 'left') { if (Math.hypot(x, y) > .15) { cam.getWorldDirection(D); D.y = 0; D.normalize(); rig.position.addScaledVector(D, -y * dt * 1.9); rig.position.x += -D.z * x * dt * 1.9; rig.position.z += D.x * x * dt * 1.9; rig.position.x = Math.max(-6, Math.min(6, rig.position.x)); rig.position.z = Math.max(-6, Math.min(6, rig.position.z)); } }
    else { if (Math.abs(x) > .7 && !turned) { turned = true; cam.getWorldPosition(O); const an = -Math.sign(x) * Math.PI / 6; rig.position.sub(O).applyAxisAngle(new T.Vector3(0, 1, 0), an).add(O); rig.rotation.y += an; } if (Math.abs(x) < .3) turned = false; if (Math.abs(y) > .5 && Math.abs(x) < .4) rig.position.y = Math.max(-.6, Math.min(2.2, rig.position.y - y * dt * .8)); }
    const ab = gp.buttons[4]?.pressed; if (ab && !o.ab) menu.open ? menu.close() : go('home'); o.ab = ab;
  }
}
navigator.xr?.isSessionSupported('immersive-vr').then(ok => { $('vr').hidden = !ok; }).catch(() => { });
$('vr').onclick = async () => {
  wake(); try { const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); R.shadowMap.autoUpdate = false; await R.xr.setSession(s); cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); rig.position.set(0, 0, .85); rig.rotation.y = 0; menu.close(); layout(); if (!S) setTimeout(() => go('home'), 600); s.addEventListener('end', () => { rig.position.set(0, 0, 0); rig.rotation.y = 0; R.shadowMap.autoUpdate = true; resize(); layout(); sit(C3.seat || 0); }); } catch { say('VR did not start. Try opening the game in your headset’s browser.'); }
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
  for (const h of [bot.userData.hat, statue.userData.hat]) h.children.forEach(o => { if (o.userData.spin) o.rotation.y += dt * o.userData.spin; });
  const near = z => Math.abs(C3.p.x) < .7 && C3.p.z * z > .5 && C3.p.z * z < 3.2; seats[0].visible = xr || !near(1); seats[1].visible = xr || !near(-1);
  if (xr) vr(dt); else {
    const f = (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0), s = (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), u = (keys.KeyE || 0) - (keys.KeyQ || 0);
    if ((f || s || u) && !menu.open) { C3.go = null; const v = dt * 2.4; C3.p.x = Math.max(-6.4, Math.min(6.4, C3.p.x + (-Math.sin(C3.yaw) * f + Math.cos(C3.yaw) * s) * v)); C3.p.z = Math.max(-6.4, Math.min(6.4, C3.p.z + (-Math.cos(C3.yaw) * f - Math.sin(C3.yaw) * s) * v)); C3.p.y = Math.max(.4, Math.min(3.8, C3.p.y + u * v)); }
    cam.position.copy(C3.p); if (shake) cam.position.x += (Math.random() - .5) * shake; cam.rotation.set(C3.pitch, C3.yaw, 0, 'YXZ');
  }
  myHand.visible = !xr && !!handAt && !menu.open; if (myHand.visible) { const z = C3.seat ? -1 : 1; myHand.position.set(handAt.x + .055 * z, TOP + (held && held.moved ? .17 : .12), handAt.z + .075 * z); myHand.rotation.y = C3.seat ? Math.PI : 0; myHand.userData.h.rotation.x = held ? -.9 : -.5; }
  if (scr.p === 'open' && menu.open) { const b = scr.t; scr.t += dt; if (b < 1.3 && scr.t >= 1.3) SND.unbox(scr.a.rar); menu.dirty = true; }
  if (menu.open && menu.dirty) menu.paint(); if (tray.dirty) tray.paint();
}
function loop() { const n = performance.now(), dt = Math.min(.05, (n - clock) / 1000); clock = n; frame(dt); R.render(scene, cam); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, mode, level }));
function boot(d) { C3.p.set(0, 1.75, 2.5); resize(); if (d?.S) start(d.mode, d.level, d.S); else { S = null; go('home'); } $('load').remove(); R.setAnimationLoop(loop); }
window.UCtest = { get S() { return S; }, set S(v) { S = v; }, get me() { return me; }, go, start, sync, next, pick, arm, tapSquare, frame, menu, tray, sit, cast, R, scene, cam, C3, stop: () => R.setAnimationLoop(null), shot: () => { frame(0); R.render(scene, cam); }, get over() { return over; }, get busy() { return busy; } };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
