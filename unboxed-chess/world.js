// Everything you can see: the room, the table, pieces, hats, chairs, auras and boxes.
import * as T from 'three';
export const Q = .095, TOP = .8;
const mats = {};
export const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: c, roughness: .6, ...o });
const geos = {};
const box = (w, h, d) => geos['b' + [w, h, d]] ||= new T.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 20) => geos['c' + [a, b, h, n]] ||= new T.CylinderGeometry(a, b, h, n);
const ball = (r, n = 16) => geos['s' + [r, n]] ||= new T.SphereGeometry(r, n, Math.ceil(n * .7));
const cone = (r, h, n = 20) => geos['o' + [r, h, n]] ||= new T.ConeGeometry(r, h, n);
const tor = (r, t) => geos['t' + [r, t]] ||= new T.TorusGeometry(r, t, 8, 24);
export function add(g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o;
}
// Joins the plain-coloured parts of a model into one mesh, so a headset has far fewer things to draw.
const VC = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5 });
export function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), P = [], N = [], C = [], gone = [];
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.material.isMeshStandardMaterial || o.material.map || o.material.transparent || o.material.vertexColors || o.material.emissive.getHex() || o.userData.spin) return;
    const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), c = o.material.color;
    for (const v of q.attributes.position.array) P.push(v); for (const v of q.attributes.normal.array) N.push(v); for (let i = 0; i < q.attributes.position.count; i++) C.push(c.r, c.g, c.b); gone.push(o);
  });
  if (!gone.length) return null; gone.forEach(o => o.parent.remove(o)); const b = new T.BufferGeometry();
  b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.Mesh(b, VC); g.add(m); return m;
}
const cooked = {};
export const sqPos = s => new T.Vector3(((s & 7) - 3.5) * Q, 0, (3.5 - (s >> 3)) * Q);

// ---- chess pieces (about one square wide, googly eyes face the enemy) ----
const lathe = {};
const prof = {
  p: [[.034, 0], [.036, .008], [.03, .016], [.017, .026], [.013, .042], [.021, .046], [.013, .05]],
  r: [[.037, 0], [.039, .01], [.032, .018], [.023, .03], [.021, .06], [.031, .067], [.032, .088], [.022, .088], [.022, .078], [0, .078]],
  n: [[.037, 0], [.039, .01], [.033, .018], [.026, .028], [0, .03]],
  b: [[.036, 0], [.038, .01], [.03, .018], [.017, .034], [.014, .058], [.025, .063], [.014, .068], [.024, .08], [.021, .096], [.006, .112], [0, .113]],
  q: [[.039, 0], [.041, .011], [.033, .02], [.019, .042], [.016, .076], [.028, .082], [.017, .088], [.029, .116], [.022, .114], [0, .11]],
  k: [[.04, 0], [.042, .011], [.034, .02], [.021, .044], [.018, .082], [.03, .088], [.02, .094], [.029, .12], [.027, .126], [0, .13]]
};
const eyeY = { p: .064, r: .074, n: .074, b: .088, q: .1, k: .108 }, eyeR = { p: .019, r: .031, n: .02, b: .022, q: .021, k: .023 };
export function piece(t, c) {
  const w = new T.Group(); if (!cooked[t + c]) { const g = new T.Group(), i = build(t, c); if ('kqbr'.includes(t)) i.scale.y = .84; g.add(i); cooked[t + c] = bake(g).geometry; } w.add(new T.Mesh(cooked[t + c], VC)); return w;
}
function build(t, c) {
  const g = new T.Group();
  if (t === 'x') { add(g, box(Q * .9, .07, Q * .9), '#a4623a', 0, .035); add(g, box(Q * .94, .012, Q * .94), '#7a4426', 0, .055); add(g, box(Q * .94, .012, Q * .94), '#7a4426', 0, .016); return g; }
  const m = mat(c ? '#6d2e8c' : '#fff1d0', { roughness: .4 }), a = mat(c ? '#ff8a3d' : '#1fa39a', { roughness: .4 });
  lathe[t] ||= new T.LatheGeometry(prof[t].map(p => new T.Vector2(...p)), 24);
  add(g, lathe[t], m); add(g, tor(.034, .004), a, 0, .013, 0, Math.PI / 2);
  if (t === 'p') add(g, ball(.021), m, 0, .064);
  if (t === 'r') for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; add(g, box(.014, .012, .01), m, Math.sin(w) * .027, .093, Math.cos(w) * .027, 0, w); }
  if (t === 'b') add(g, ball(.007, 10), a, 0, .118);
  if (t === 'q') { for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; add(g, ball(.006, 8), a, Math.sin(w) * .027, .121, Math.cos(w) * .027); } add(g, ball(.01, 10), a, 0, .122); }
  if (t === 'k') { add(g, box(.008, .034, .008), a, 0, .145); add(g, box(.025, .008, .008), a, 0, .149); }
  if (t === 'n') {
    add(g, box(.03, .055, .034), m, 0, .052, .004, -.12); add(g, box(.028, .028, .05), m, 0, .078, -.016, .25); add(g, box(.008, .062, .012), a, 0, .062, .024, -.12);
    add(g, cone(.007, .02, 6), m, -.009, .1, .004); add(g, cone(.007, .02, 6), m, .009, .1, .004);
  }
  const y = eyeY[t], z = -eyeR[t];
  for (const s of [-1, 1]) { const x = t === 'n' ? s * .016 : s * .0085, zz = t === 'n' ? -.012 : z; add(g, ball(.0072, 10), '#ffffff', x, y, zz); add(g, ball(.0038, 8), '#1a1022', x + (t === 'n' ? s * .004 : 0), y - .001, zz - .0048); }
  if (c) g.rotation.y = Math.PI;
  const w = new T.Group(); w.add(g); return w;
}
export function ice() { const o = new T.Mesh(box(Q * .82, .13, Q * .82), new T.MeshStandardMaterial({ color: '#9fe8ff', transparent: true, opacity: .5, roughness: .1 })); o.position.y = .066; return o; }
export function bubble() { const o = new T.Mesh(ball(.075, 20), new T.MeshStandardMaterial({ color: '#ffe27a', transparent: true, opacity: .34, roughness: .1, emissive: '#8a6a00' })); o.position.y = .06; return o; }

// ---- hats, chairs, auras ----
export const HATS = {
  none: ['No hat', 0, () => { }],
  party: ['Party hat', 150, g => { add(g, cone(.09, .22), '#ff6b5e', 0, .11); add(g, ball(.03), '#ffc93c', 0, .23); }],
  propeller: ['Propeller cap', 250, g => { add(g, ball(.13), '#2f8fe0', 0, 0).scale.y = .7; add(g, cyl(.01, .01, .06), '#555555', 0, .12); const p = add(g, box(.26, .01, .05), '#ffc93c', 0, .15); p.userData.spin = 9; }],
  top: ['Top hat', 300, g => { add(g, cyl(.17, .17, .015), '#2b2233', 0, .01); add(g, cyl(.11, .1, .18), '#2b2233', 0, .1); add(g, cyl(.106, .104, .035), '#e8344e', 0, .035); }],
  duck: ['Rubber duck', 350, g => { add(g, ball(.09), '#ffd93b', 0, .07).scale.set(1, .8, 1.2); add(g, ball(.06), '#ffd93b', 0, .17, -.05); add(g, cone(.025, .05, 8), '#ff7a1a', 0, .165, -.12, -Math.PI / 2); for (const s of [-1, 1]) add(g, ball(.01, 8), '#1a1022', s * .03, .19, -.1); }],
  pawn: ['Round pawn hat', 'PAWN', g => { add(g, cyl(.09, .12, .06), '#fff1d0', 0, .03); add(g, ball(.08), '#fff1d0', 0, .12); }],
  knight: ['Horse helmet', 'KNIGHT', g => { add(g, box(.09, .16, .11), '#8a5a33', 0, .08); add(g, box(.08, .08, .16), '#8a5a33', 0, .15, -.07, .25); add(g, box(.03, .2, .04), '#3b1d10', 0, .1, .06); }],
  bishop: ['Pointy bishop hat', 'BISHOP', g => { add(g, ball(.11), '#fff8f0', 0, .1).scale.set(1, 1.5, .8); add(g, box(.02, .2, .19), '#e8344e', 0, .1); add(g, box(.23, .025, .17), '#ffc93c', 0, .01); }],
  rook: ['Castle hat', 'ROOK', g => { add(g, cyl(.12, .11, .13, 12), '#8d95a5', 0, .06); for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; add(g, box(.055, .05, .035), '#8d95a5', Math.sin(w) * .105, .15, Math.cos(w) * .105, 0, w); } }],
  queen: ["Queen's crown", 'QUEEN', g => { add(g, cyl(.12, .1, .06, 24), '#d65adf', 0, .03); for (let i = 0; i < 7; i++) { const w = i * Math.PI * 2 / 7; add(g, cone(.025, .08, 8), '#d65adf', Math.sin(w) * .105, .1, Math.cos(w) * .105); add(g, ball(.014, 8), '#ffffff', Math.sin(w) * .105, .145, Math.cos(w) * .105); } }],
  king: ["King's crown and cape", 'KING', g => { add(g, cyl(.13, .115, .08, 24), '#ffc93c', 0, .04); for (let i = 0; i < 5; i++) { const w = i * Math.PI * 2 / 5; add(g, box(.04, .07, .015), '#ffc93c', Math.sin(w) * .12, .11, Math.cos(w) * .12, 0, w); } add(g, ball(.02, 8), '#e8344e', 0, .05, -.125); add(g, box(.4, .5, .03), '#c81e3a', 0, -.5, .16, .12); add(g, box(.42, .05, .05), '#ffffff', 0, -.26, .13); }]
};
const legs = (g, c, w = .17, h = .4) => { for (const x of [-1, 1]) for (const z of [-1, 1]) add(g, box(.04, h, .04), c, x * w, h / 2, z * w); };
export const CHAIRS = {
  wood: ['Wooden chair', 0, g => { legs(g, '#a4623a'); add(g, box(.42, .05, .42), '#c98a4b', 0, .42); add(g, box(.42, .4, .04), '#c98a4b', 0, .65, .19); }],
  bean: ['Bean bag', 200, g => { add(g, ball(.32, 24), '#ff7eb6', 0, .22).scale.y = .7; add(g, ball(.24, 24), '#ff7eb6', 0, .42, .16); }],
  gamer: ['Gamer chair', 300, g => { add(g, cyl(.24, .24, .04), '#26222e', 0, .03); add(g, cyl(.03, .03, .35), '#888888', 0, .2); add(g, box(.46, .09, .46), '#26222e', 0, .42); add(g, box(.42, .7, .08), '#26222e', 0, .8, .22); for (const x of [-1, 1]) add(g, box(.06, .7, .09), '#12b886', x * .18, .8, .22); }],
  banana: ['Banana chair', 400, g => { for (let i = 0; i < 7; i++) { const a = -.3 + i * .35; add(g, ball(.14), '#ffd93b', 0, .55 - Math.cos(a) * .35, -.12 + Math.sin(a) * .36 + .05).scale.set(1.5, 1, 1); } add(g, box(.06, .1, .06), '#6b4a1c', 0, .93, .27); }],
  cloud: ['Cloud', 500, g => { for (const [x, y, z, r] of [[0, .3, 0, .24], [-.22, .28, 0, .18], [.22, .28, 0, .18], [0, .5, .2, .2], [-.16, .45, .18, .15], [.16, .45, .18, .15]]) add(g, ball(r, 20), '#ffffff', x, y, z); }],
  pawn: ['Tiny wooden stool', 'PAWN', g => { add(g, cyl(.17, .17, .05), '#c98a4b', 0, .36); for (let i = 0; i < 3; i++) { const w = i * 2.1; add(g, box(.04, .36, .04), '#a4623a', Math.sin(w) * .11, .17, Math.cos(w) * .11); } }],
  knight: ['Rocking horse', 'KNIGHT', g => { for (const x of [-1, 1]) add(g, box(.04, .05, .8), '#c8442f', x * .14, .04); legs(g, '#8a5a33', .12, .3); add(g, box(.24, .2, .5), '#b9773f', 0, .38); add(g, box(.12, .3, .14), '#b9773f', 0, .58, -.25); add(g, box(.12, .12, .26), '#b9773f', 0, .72, -.33); add(g, box(.04, .3, .06), '#3b1d10', 0, .62, -.16); }],
  bishop: ['Tall pointy chair', 'BISHOP', g => { legs(g, '#fff8f0'); add(g, box(.44, .06, .44), '#e8344e', 0, .42); add(g, box(.4, .7, .05), '#fff8f0', 0, .8, .2); add(g, cone(.28, .4, 4), '#fff8f0', 0, 1.35, .2, 0, Math.PI / 4).scale.z = .15; }],
  rook: ['Castle tower seat', 'ROOK', g => { add(g, cyl(.27, .3, .42, 12), '#8d95a5', 0, .21); for (let i = 0; i < 7; i++) { const w = i * .5 - 1.5; add(g, box(.13, i % 2 ? .4 : .55, .08), '#8d95a5', Math.sin(w) * .27, .62, Math.cos(w) * .27, 0, w); } }],
  queen: ['Sparkly throne', 'QUEEN', g => { add(g, box(.5, .42, .46), '#9a3fc4', 0, .21); add(g, box(.5, .8, .08), '#d65adf', 0, .82, .22); for (const x of [-1, 0, 1]) add(g, ball(.05), '#ffffff', x * .2, 1.26, .22); }],
  king: ['Giant gold throne', 'KING', g => { add(g, box(.62, .42, .52), '#ffc93c', 0, .21); add(g, box(.5, .06, .44), '#c81e3a', 0, .44); add(g, box(.62, 1.1, .1), '#ffc93c', 0, .95, .26); add(g, box(.44, .8, .04), '#c81e3a', 0, .92, .2); for (const x of [-1, 1]) { add(g, box(.09, .22, .5), '#ffc93c', x * .29, .56); add(g, cone(.07, .2, 8), '#ffc93c', x * .27, 1.6, .26); } add(g, cone(.09, .3, 8), '#ffc93c', 0, 1.64, .26); }]
};
export const AURAS = {
  none: ['No aura', 0, null],
  bubbles: ['Bubbles', 200, ['#8fe3ff', 'ball', 'rise']], snow: ['Snowfall', 250, ['#ffffff', 'ball', 'fall']], fire: ['Fire', 400, ['#ff7a1a', 'cone', 'rise']], stars: ['Star storm', 600, ['#ffe14d', 'gem', 'spin']],
  pawn: ['Marching pawns', 'PAWN', ['#fff1d0', 'pawn', 'march']], knight: ['Galloping dust', 'KNIGHT', ['#d9b98a', 'ball', 'march']], bishop: ['Glowing lines', 'BISHOP', ['#5ff0d0', 'line', 'spin']],
  rook: ['Floating bricks', 'ROOK', ['#b3563c', 'brick', 'spin']], queen: ['Purple sparkles', 'QUEEN', ['#e07bff', 'gem', 'rise']], king: ['Golden glow', 'KING', ['#ffc93c', 'gem', 'spin']]
};
export function aura(id) {
  const g = new T.Group(), a = AURAS[id][2]; if (!a) return g;
  const m = mat(a[0], { emissive: a[0], emissiveIntensity: a[1] === 'pawn' ? .1 : .6 });
  for (let i = 0; i < 14; i++) {
    const s = { ball: ball(.03, 8), cone: cone(.03, .09, 6), gem: geos.gem ||= new T.OctahedronGeometry(.035), line: box(.012, .3, .012), brick: box(.09, .045, .05) }[a[1]];
    const o = a[1] === 'pawn' ? piece('p', 0) : new T.Mesh(s, m); if (a[1] === 'line') o.rotation.z = .7; g.add(o);
  }
  g.userData.tick = t => g.children.forEach((o, i) => {
    const n = 14, w = i / n * Math.PI * 2, k = (t * .35 + i * .37) % 1; let y = .9, r = .5, an = w + t * .7;
    if (a[2] === 'rise') { y = .1 + k * 1.6; an = w * 3; } if (a[2] === 'fall') { y = 1.8 - k * 1.7; an = w * 3; }
    if (a[2] === 'spin') y = .5 + (i % 3) * .45 + Math.sin(t * 2 + i) * .06; if (a[2] === 'march') y = .04 + Math.abs(Math.sin(t * 6 + i)) * .05;
    o.position.set(Math.sin(an) * r, y, Math.cos(an) * r); if (a[2] !== 'spin' || a[1] !== 'line') o.rotation.y = an;
  });
  return g;
}
export function hand(color = '#ffcf9f') {
  const g = new T.Group(), h = new T.Group(); g.add(h);
  add(h, box(.075, .032, .08), color); add(h, box(.072, .026, .045), color, 0, -.004, -.058, .35); add(h, box(.022, .026, .05), color, -.045, -.004, -.018, 0, .5); add(h, box(.07, .036, .025), '#1fa39a', 0, 0, .052); bake(h);
  g.userData.h = h; return g;
}
// A floating blocky person: head, body and hands, no arms.
export function person(o) {
  const g = new T.Group(), skin = o.skin || '#ffcf9f';
  const body = add(g, box(.38, .46, .22), o.shirt || '#1fa39a', 0, .8), head = new T.Group(); head.position.y = 1.2; g.add(head);
  add(g, box(.3, .08, .18), '#3b2a4a', 0, .54);
  add(head, box(.26, .26, .26), skin);
  for (const s of [-1, 1]) { add(head, box(.05, .065, .01), '#ffffff', s * .06, .03, -.132); add(head, box(.026, .036, .01), '#1a1022', s * .06, .025, -.138); }
  add(head, box(.08, .018, .01), '#8a3b2a', 0, -.066, -.132); for (const s of [-1, 1]) add(head, box(.018, .034, .01), '#8a3b2a', s * .047, -.055, -.132);
  const hat = new T.Group(); hat.position.y = .13; head.add(hat); HATS[o.hat || 'none'][2](hat);
  if (o.hat !== 'propeller') bake(head); const L = hand(skin), R = hand(skin); L.position.set(-.3, .85, -.22); R.position.set(.3, .85, -.22); R.scale.x = -1; g.add(L, R);
  g.userData = { head, body, L, R, hat }; return g;
}
export function make(list, id) { const g = new T.Group(); list[id][2](g); bake(g); return g; }

export function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---- the room ----
export function room(scene, BOXES) {
  const clicks = [], W = 14, H = 4.6;
  scene.background = new T.Color('#0f6b6b');
  scene.add(new T.HemisphereLight('#fff4dc', '#7a4a3a', 1.5));
  const sun = new T.DirectionalLight('#fff1d6', 2.1); sun.position.set(2.2, 5, 2.6); scene.add(sun);
  const fill = new T.DirectionalLight('#fff4e6', 1.1); fill.position.set(.6, 1.6, 6); scene.add(fill);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 1, far: 9 }); sun.shadow.bias = -.0015;
  const floor = canvasTex(512, 512, (x) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#e8a95b' : '#f3c27c'; x.fillRect(i * 128, j * 128, 128, 128); x.fillStyle = '#00000010'; x.fillRect(i * 128, j * 128 + 122, 128, 6); } });
  floor.wrapS = floor.wrapT = T.RepeatWrapping; floor.repeat.set(5, 5);
  const fl = new T.Mesh(new T.PlaneGeometry(W, W), new T.MeshStandardMaterial({ map: floor, roughness: .8 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
  const wall = canvasTex(1024, 336, (x, w, h) => {
    x.fillStyle = '#159089'; x.fillRect(0, 0, w, h); x.font = '56px serif'; x.textAlign = 'center'; x.fillStyle = '#1b9d95';
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) x.fillText('♟♞♝♜♛♚'[(i + j * 2) % 6], 44 + i * 85 + (j % 2) * 40, 70 + j * 74);
    x.fillStyle = '#ff6b5e'; x.fillRect(0, h - 84, w, 84); x.fillStyle = '#fff1d0'; x.fillRect(0, h - 92, w, 10); x.fillStyle = '#d94f45'; for (let i = 0; i < 16; i++) x.fillRect(i * 64, h - 82, 4, 82);
  });
  for (let i = 0; i < 4; i++) { const p = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({ map: wall, roughness: .9 })); p.position.set(Math.sin(i * Math.PI / 2) * W / 2, H / 2, Math.cos(i * Math.PI / 2) * W / 2); p.rotation.y = i * Math.PI / 2 + Math.PI; scene.add(p); }
  const ceil = new T.Mesh(new T.PlaneGeometry(W, W), mat('#fff1d0')); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; scene.add(ceil);
  // other tables
  const board = canvasTex(256, 256, x => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#d9694f' : '#ffe9c2'; x.fillRect(c * 32, r * 32, 32, 32); } });
  const bm = new T.MeshStandardMaterial({ map: board }), pawn = new T.LatheGeometry([...prof.b].map(p => new T.Vector2(...p)), 10);
  const at = [[-4, -1.5], [4, -1.5], [-4, 2], [4, 2], [-1.8, 4.6], [1.8, 4.6]], inst = [0, 1].map(c => new T.InstancedMesh(pawn, mat(c ? '#6d2e8c' : '#fff1d0'), at.length * 16)), d = new T.Object3D();
  at.forEach(([x, z], k) => {
    const g = new T.Group(); g.position.set(x, 0, z); table(g, bm);
    for (const s of [-1, 1]) { const ch = make(CHAIRS, ['wood', 'bean', 'pawn'][(k + (s > 0 ? 1 : 0)) % 3]); ch.position.z = s * .85; if (s < 0) ch.rotation.y = Math.PI; g.add(ch); }
    for (let c = 0; c < 2; c++) for (let i = 0; i < 16; i++) { const p = sqPos(c ? 63 - i : i); d.position.set(x + p.x, TOP, z + p.z); d.scale.setScalar(i > 7 ? .7 : 1); d.updateMatrix(); inst[c].setMatrixAt(k * 16 + i, d.matrix); }
    bake(g); scene.add(g);
  }); inst.forEach(i => { i.frustumCulled = false; scene.add(i); });
  // box shop on the wall behind the other player
  const shop = new T.Group(); shop.position.set(0, 0, -6.6); scene.add(shop);
  add(shop, box(5.6, 3.5, .1), '#8a4a2a', 0, 1.75, -.3);
  for (let r = 0; r < 4; r++) add(shop, box(5.6, .08, .72), '#c98a4b', 0, .35 + r * .98, 0);
  add(shop, box(5.8, .62, .2), '#ff6b5e', 0, 3.72, .2);
  const sign = new T.Mesh(new T.PlaneGeometry(5.4, .56), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(1024, 106, (x, w) => { x.fillStyle = '#fff8e7'; x.font = '88px "Lilita One",sans-serif'; x.textAlign = 'center'; x.fillText('ABILITY BOXES', w / 2, 84); }) })); sign.position.set(0, 3.72, .31); shop.add(sign);
  BOXES.forEach((b, i) => { const g = crate(b); g.position.set((i % 5 - 2) * 1.08, .39 + (2 - (i / 5 | 0)) * .98, .02); scene.add(g); g.position.z -= 6.6; bake(g); g.userData.go = ['box', i]; clicks.push(g); });
  bake(shop);
  // computer on the floor
  const pc = new T.Group(); pc.position.set(-2.1, 0, -1.7); pc.rotation.y = .7; scene.add(pc);
  add(pc, box(.6, .5, .5), '#e9dcc0', 0, .33); add(pc, box(.66, .08, .56), '#c9b998', 0, .04); add(pc, box(.6, .05, .24), '#e9dcc0', 0, .03, .48);
  const scr = new T.Mesh(new T.PlaneGeometry(.48, .36), new T.MeshBasicMaterial({ map: canvasTex(256, 192, (x) => { x.fillStyle = '#0c3b2e'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#5ff0a0'; x.font = '40px "Lilita One",sans-serif'; x.textAlign = 'center'; x.fillText('CODES', 128, 84); x.font = '26px "Lilita One",sans-serif'; x.fillText('tap me!', 128, 130); }) })); scr.position.set(0, .35, .252); pc.add(scr);
  bake(pc); pc.userData.go = ['codes']; clicks.push(pc);
  // your statue
  const pod = new T.Group(); pod.position.set(2.2, 0, -1.8); pod.rotation.y = Math.PI - .7; scene.add(pod);
  add(pod, cyl(.75, .85, .16, 32), '#ffc93c', 0, .08); add(pod, cyl(.7, .7, .02, 32), '#6d2e8c', 0, .17); bake(pod); const you = new T.Group(); you.position.y = .18; pod.add(you); pod.userData.go = ['style']; clicks.push(pod);
  // lamps
  for (const [x, z] of [[-4, 0], [4, 0], [0, 4.4]]) { add(scene, cyl(.012, .012, 1.4, 6), '#3b2a4a', x, H - .7, z); add(scene, cone(.42, .34, 24), '#ff6b5e', x, H - 1.45, z); add(scene, ball(.12), mat('#fff3b0', { emissive: '#ffe9a0', emissiveIntensity: 1 }), x, H - 1.6, z); }
  return { clicks, you, sun };
}
export function table(g, bm) {
  const w = Q * 8;
  add(g, box(w + .12, .05, w + .12), '#8a4a2a', 0, TOP - .03); add(g, cyl(.07, .1, TOP - .08, 12), '#8a4a2a', 0, (TOP - .08) / 2); add(g, cyl(.26, .3, .05, 20), '#6b3820', 0, .03);
  const b = new T.Mesh(new T.PlaneGeometry(w, w), bm); b.rotation.x = -Math.PI / 2; b.position.y = TOP - .003; b.receiveShadow = true; g.add(b); return b;
}
export function crate(b) {
  const g = new T.Group(), m = mat(b.color), lid = new T.Group();
  add(g, box(.6, .42, .5), m, 0, .21); for (const x of [-1, 1]) add(g, box(.06, .43, .52), '#fff1d0', x * .27, .215);
  lid.position.set(0, .42, -.25); g.add(lid); add(lid, box(.64, .1, .54), m, 0, .05, .25); add(lid, box(.1, .11, .55), '#fff1d0', 0, .052, .25);
  const f = new T.Mesh(new T.PlaneGeometry(.34, .34), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 128, x => { x.fillStyle = '#fff8e7'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.font = '76px "Noto Color Emoji","Segoe UI Emoji","Apple Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.icon, 64, 70); }) })); f.position.set(0, .22, .262); g.add(f);
  g.userData.lid = lid; return g;
}
