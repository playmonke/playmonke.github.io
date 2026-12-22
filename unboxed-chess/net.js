// Online play: rooms, public lobbies, voice chat and signed admin commands.
// Players connect straight to each other. The first player in a room is its host and passes messages along.
const PRE = 'unboxedchess-', MAX = 8, enc = new TextEncoder(), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), hexy = b => btoa(String.fromCharCode(...new Uint8Array(b)));
export const ADMIN = { pub: 'BBppfX89UHmchkUxhKH0sf8P/yNbo/Mkpl85Gqf5OZOlf9duBaML0JVXynWsKUHxdkk57/YMHZbWJEF17g0WS/Y=', salt: 'gcXL4qCjp/OxhFyLJsJdNQ==', iv: 'iFMj4ADklmrAVOBL', box: 'cKyPfFMe4KJodSPGKRIeq5i6MjPIGcoNgaVSqXcLaKv5raZLIwzAF5pfJyNRTJGn0dBL/vSYOMya5NGuHXFfHGp9Wxy/sJ5mIQftoXy7+JuzegcHfJxyeUSmUM9UgEvD6b+/6xosc55YZozLvztRoN3qSI3pbUGmWa9MXCOkyZxSVaiYHxsSqq865mqus1duGRRBMIIeQXtB7g==' };
export const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');

// ---- names ----
const BAD = atob('ZnVjayxmdWssZmNrLHBodWNrLHNoaXQsc2h0LGJpdGNoLGJ0Y2gsY3VudCxkaWNrLGNvY2sscHVzc3kscGVuaXMsdmFnaW5hLGJvb2IsdGl0cyxzbHV0LHdob3JlLHBvcm4sc2V4LG5pZ2csbmlnYSxmYWcscmV0YXJkLHJhcGUsbmF6aSxoaXRsZXIsa2trLGJhc3RhcmQsYXNzaG9sZSxhcnNlLGRhbW4scGlzcyx3YW5rLHR3YXQsa3lzLGhvcm55LG51ZGUsbmFrZWQsc3RmdSx3dGYsbWlsZixkaWxkbyxidXR0aG9sZQ==').split(',');
export function bad(t) { const m = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' }, s = String(t).toLowerCase().replace(/[0134578]/g, c => m[c]).replace(/[^a-z]/g, '').replace(/peacock|cockatoo|hancock/g, ''), q = s.replace(/(.)\1+/g, '$1'); return BAD.some(w => s.includes(w) || (w.length > 3 && q.includes(w.replace(/(.)\1+/g, '$1')))); }
const AD = ['Brave', 'Sneaky', 'Turbo', 'Cosmic', 'Funky', 'Mighty', 'Speedy', 'Lucky', 'Jolly', 'Zippy', 'Fuzzy', 'Royal'], NO = ['Pawn', 'Knight', 'Bishop', 'Rook', 'Queen', 'King', 'Comet', 'Banana', 'Castle', 'Robot'];
// In public lobbies everyone gets a made-up name, worked out on your own device, so nobody can show you a real or rude one.
export const pubName = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return AD[h % 12] + NO[(h >>> 5) % 10] + (10 + (h >>> 10) % 90); };

// ---- admin key: only the right code can unlock it, and everyone can check what it signs ----
let key = null, pub = null;
const getPub = async () => pub ||= await crypto.subtle.importKey('raw', un(ADMIN.pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
export async function unlock(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']), aes = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: un(ADMIN.salt), iterations: 300000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(ADMIN.iv) }, aes, un(ADMIN.box)); return await loadKey(hexy(p)) ? hexy(p) : null; } catch { return null; }
}
export async function loadKey(b) { try { key = await crypto.subtle.importKey('pkcs8', un(b), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); return true; } catch { key = null; return false; } }
export const dropKey = () => { key = null; };
const body = m => enc.encode(JSON.stringify([m.c, m.to, m.arg ?? null, m.room, m.ts, m.from]));
const seen = new Set();
async function genuine(m) {
  if (!m || typeof m.sig !== 'string' || m.sig.length > 200 || m.room !== net.code || Math.abs(Date.now() - m.ts) > 180000 || seen.has(m.sig)) return false;
  try { const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await getPub(), un(m.sig), body(m)); if (ok) seen.add(m.sig); return ok; } catch { return false; }
}

// ---- rooms ----
export const net = { role: 'off', code: null, id: null, status: '', players: new Map(), matches: new Map(), on: {}, isPublic: () => !!net.code && net.code.startsWith('PUB') };
let peer = null, host = null, conns = new Map(), gen = 0;
const fire = (e, ...a) => { try { net.on[e]?.(...a); } catch (x) { console.warn('online', e, x); } };
const stat = s => { net.status = s; fire('status'); };
const cfg = () => { const q = new URLSearchParams(location.search), c = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] } }; if (/^(localhost|127\.)/.test(location.hostname) && q.get('peerport')) Object.assign(c, { host: '127.0.0.1', port: +q.get('peerport'), path: '/', secure: false }); return c; };
let lib; const needLib = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
export const canOnline = () => /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname) && typeof RTCPeerConnection !== 'undefined';

export function send(t, d = {}, to) { const m = { ...d, t, from: net.id }; if (to) m.to = to; if (net.role === 'host') { if (t === 'chal') asks.add(net.id + '>' + to); if (to === net.id) return handle(m); relay(m); if (!to) return; } else if (host?.open) host.send(m); }
function relay(m, not) { for (const [id, c] of conns) if (id !== not && c.open && (!m.to || m.to === '*' || m.to === id)) c.send(m); }
export async function command(c, to, arg) {
  if (!key || net.role === 'off') return false; const m = { c, to, arg: arg ?? null, room: net.code, ts: Date.now(), from: net.id }; m.sig = hexy(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, body(m)));
  if (net.role === 'host') handle({ ...m, t: 'adm' }); relay({ ...m, t: 'adm', to: m.to }, null); if (net.role === 'client') { send('adm', m); handle({ ...m, t: 'adm' }); } return true;
}
export function leave(quiet) { gen++; hangAll(); try { peer?.destroy(); } catch { } peer = host = null; conns = new Map(); net.role = 'off'; net.code = null; net.id = null; const ids = [...net.players.keys()]; net.players.clear(); net.matches.clear(); ids.forEach(i => fire('left', i)); fire('off'); if (!quiet) stat('You left the room.'); }
export const newCode = () => Array.from({ length: 5 }, () => 'BCDFGHJKMNPQRTVWXZ23456789'[Math.random() * 26 | 0]).join('');
export async function join(code, look, next) {
  leave(true); code = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); const g = gen; net.role = 'wait'; net.code = code; net.look = look; stat('Connecting...');
  try { await needLib(); } catch { if (g === gen) { leave(true); stat('Online play could not load. Check the internet.'); } return; } if (g !== gen) return; tryJoin(code, g, next, 0);
}
export const joinPublic = (band, look, n = 1) => n > 9 ? (leave(true), stat('All the lobbies are full. Try again soon!')) : join('PUB' + band + n, look, () => joinPublic(band, look, n + 1));
function tryJoin(code, g, next, tries) {
  const p = peer = new Peer(undefined, cfg()); let ok = false, moved = false; const alive = () => g === gen && peer === p;
  const beHost = () => { if (moved || !alive()) return; moved = true; try { p.destroy(); } catch { } becomeHost(code, g, next, tries); };
  p.on('call', c => answer(c));
  p.on('open', id => {
    if (!alive()) return; const c = p.connect(PRE + code, { reliable: true, serialization: 'json' });
    c.on('open', () => { if (!alive()) return; ok = true; host = c; net.id = id; c.send({ t: 'hello', look: net.look }); });
    c.on('data', m => { if (alive()) handle(m); }); c.on('close', () => { if (!alive()) return; if (net.role === 'client') { fire('hostgone'); leave(true); stat('The room host left. Joining again...'); setTimeout(() => net.role === 'off' && join(code, look0(), next), 400 + Math.random() * 1600); } });
    setTimeout(() => { if (!ok) beHost(); }, 7000);
  });
  p.on('error', e => { if (!alive()) return; if (e.type === 'peer-unavailable') beHost(); else if (!ok) { leave(true); stat('Could not connect. Try again in a minute.'); } });
}
const look0 = () => net.look;
function becomeHost(code, g, next, tries) {
  const p = peer = new Peer(PRE + code, cfg()), alive = () => g === gen && peer === p;
  p.on('call', c => answer(c));
  p.on('open', id => { if (!alive()) return; net.id = id; net.role = 'host'; net.players.set(id, { look: net.look }); stat(''); fire('in'); });
  p.on('connection', c => {
    let hi = false, rate = 0, last = 0;
    c.on('data', m => {
      if (!alive() || !m || typeof m !== 'object') return; const n = Date.now(); if (n - last > 1000) { last = n; rate = 0; } if (++rate > 60) return; m.from = c.peer;
      if (!hi) { if (m.t !== 'hello') return; if (net.players.size >= MAX) { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); return; } if (banned.has(c.peer)) return c.close(); hi = true; conns.set(c.peer, c); net.players.set(c.peer, { look: m.look }); c.send({ t: 'hi', players: [...net.players].map(([i, x]) => [i, x.look]), matches: [...net.matches.values()] }); relay({ t: 'join', id: c.peer, look: m.look }, c.peer); fire('join', c.peer); return; }
      if (m.t === 'chal') asks.add(c.peer + '>' + m.to);
      if (HOSTY.has(m.t)) return; // only the host may say these
      if (m.t === 'look') net.players.get(c.peer).look = m.look;
      if (m.to && m.to !== net.id && m.t !== 'adm') return relay(m, c.peer); if (!m.to || m.t === 'adm') relay(m.t === 'adm' ? { ...m, to: m.to } : m, c.peer); handle(m);
    });
    c.on('close', () => { if (!hi || !alive()) return; conns.delete(c.peer); drop(c.peer); });
  });
  p.on('error', e => { if (!alive()) return; if (e.type === 'unavailable-id' && tries < 4) { try { p.destroy(); } catch { } setTimeout(() => g === gen && tryJoin(code, g, next, tries + 1), 500 + Math.random() * 1200); } else if (net.role !== 'host') { leave(true); stat('Could not connect. Try again in a minute.'); } });
  p.on('disconnected', () => { if (alive()) setTimeout(() => { try { alive() && p.reconnect(); } catch { } }, 2000); });
}
const HOSTY = new Set(['hi', 'join', 'left', 'match', 'free', 'full']), banned = new Set(), asks = new Set();
function drop(id) { net.players.delete(id); relay({ t: 'left', id }); for (const m of [...net.matches.values()]) if (m.a === id || m.b === id) endMatch(m.id); fire('left', id); }
export function endMatch(id) { if (net.role !== 'host' || !net.matches.has(id)) return; net.matches.delete(id); relay({ t: 'free', id }); fire('free', id); }
function pair(a, b) { // the host gives two players a free table
  const busy = [...net.matches.values()], P = net.players; if (a === b || !P.has(a) || !P.has(b) || busy.some(m => [m.a, m.b].some(x => x === a || x === b))) return; const tb = [1, 2, 3, 4, 5, 6].find(k => !busy.some(m => m.tb === k)), flip = Math.random() < .5, w = flip ? b : a, k = flip ? a : b;
  const m = { id: Math.random().toString(36).slice(2, 10), a: w, b: k, tb, seed: Math.random() * 4294967296 >>> 0, la: P.get(w).look?.load, lb: P.get(k).look?.load }; net.matches.set(m.id, m); relay({ t: 'match', m }); fire('match', m);
}
async function handle(m) {
  if (!m || typeof m !== 'object') return; const P = net.players;
  if (net.role === 'wait' && m.t === 'full') { const nx = net.next, c = net.code; leave(true); return c.startsWith('PUB') ? joinPublic(c[3], net.look, +c.slice(4) + 1) : stat('That room is full.'); }
  if (net.role === 'wait' && m.t === 'hi') { net.role = 'client'; if (Array.isArray(m.players)) m.players.slice(0, MAX).forEach(([i, l]) => P.set(String(i), { look: l })); (m.matches || []).slice(0, 7).forEach(x => net.matches.set(x.id, x)); stat(''); return fire('in'); }
  if (m.t === 'join') { P.set(String(m.id), { look: m.look }); return fire('join', m.id); } if (m.t === 'left') { P.delete(m.id); return fire('left', m.id); }
  if (m.t === 'match' && m.m) { net.matches.set(m.m.id, m.m); return fire('match', m.m); } if (m.t === 'free') { net.matches.delete(m.id); return fire('free', m.id); }
  if (m.t === 'adm') { if (!P.has(m.from) || !await genuine(m)) return; if (m.c === 'badge') { P.get(m.from).admin = true; return fire('players'); } if (net.role === 'host' && (m.c === 'kick' || m.c === 'ban') && m.to !== net.id) { const id = m.to; if (m.c === 'ban') banned.add(id); setTimeout(() => { try { conns.get(id)?.close(); } catch { } }, 900); } return m.to === net.id && fire('admin', m); }
  if (!P.has(m.from) || m.from === net.id) return;
  if (m.t === 'look') { P.get(m.from).look = m.look; return fire('look', m.from); }
  if (m.t === 'yes' && net.role === 'host') return asks.delete(m.with + '>' + m.from) && pair(m.with, m.from); if (m.t === 'over' && net.role === 'host') { const x = net.matches.get(m.m); if (x && (x.a === m.from || x.b === m.from)) endMatch(x.id); return; }
  fire('msg', m);
}
export function accept(id) { if (net.role === 'host') { if (asks.delete(id + '>' + net.id)) pair(id, net.id); } else send('yes', { with: id }, PRE + net.code); }

// ---- voice: friends' room codes only, and only when a grown-up has turned it on ----
export const voice = { on: false, muted: false, calls: new Map(), stream: null, ac: null, blocked: new Set() }; let getting = false;
const okVoice = () => voice.on && ['host', 'client'].includes(net.role) && !net.isPublic();
async function mic() { if (voice.stream || getting) return voice.stream; getting = true; try { voice.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { voice.on = false; stat('The microphone is not allowed, so voice is off.'); } getting = false; if (!okVoice()) hangAll(); return voice.stream; }
function hook(c) { const id = c.peer; voice.calls.set(id, { c }); c.on('stream', st => { const v = voice.calls.get(id); if (!v || v.el || !voice.ac) return; v.el = new Audio(); v.el.srcObject = st; v.el.muted = true; v.el.play().catch(() => { }); const s = voice.ac.createMediaStreamSource(st), p = v.pan = voice.ac.createPanner(); p.panningModel = 'HRTF'; p.refDistance = 1.5; p.maxDistance = 30; p.rolloffFactor = 1; s.connect(p).connect(voice.ac.destination); }); c.on('close', () => voice.calls.delete(id)); c.on('error', () => voice.calls.delete(id)); }
async function answer(c) { if (!okVoice() || !net.players.has(c.peer) || voice.blocked.has(c.peer)) return c.close(); const s = await mic(); if (!s || !okVoice()) return c.close(); c.answer(s); hook(c); }
export function hang(id) { const v = voice.calls.get(id); if (v) { try { v.pan?.disconnect(); v.c.close(); } catch { } voice.calls.delete(id); } }
export function hangAll() { [...voice.calls.keys()].forEach(hang); voice.stream?.getTracks().forEach(t => t.stop()); voice.stream = null; }
export async function voiceTick(where) { // where(id) gives a player's position, where() gives your own head
  if (!okVoice()) { if (voice.stream) hangAll(); return; } const s = await mic(); if (!s || !okVoice()) return; s.getAudioTracks().forEach(t => { t.enabled = !voice.muted; });
  for (const id of net.players.keys()) if (id !== net.id && net.id < id && !voice.calls.has(id) && !voice.blocked.has(id)) { const c = peer?.call(id, s); if (c) hook(c); }
}
export function voicePlace(where) { const L = voice.ac?.listener, h = where(); if (!L || !h) return; if (L.positionX) { L.positionX.value = h.p.x; L.positionY.value = h.p.y; L.positionZ.value = h.p.z; L.forwardX.value = h.f.x; L.forwardY.value = h.f.y; L.forwardZ.value = h.f.z; } else { L.setPosition(h.p.x, h.p.y, h.p.z); L.setOrientation(h.f.x, h.f.y, h.f.z, 0, 1, 0); } for (const [id, v] of voice.calls) { const q = where(id); if (v.pan && q) { if (v.pan.positionX) { v.pan.positionX.value = q.x; v.pan.positionY.value = q.y; v.pan.positionZ.value = q.z; } else v.pan.setPosition(q.x, q.y, q.z); } } }
