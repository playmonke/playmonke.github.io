// Everything you can see: the room, the table, pieces, hats, chairs, auras and boxes.
import * as T from 'three';
export const Q = .095, TOP = .8;
const mats = {};
export const mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: c, roughness: .6, ...o });
const geos = {};
// a box with soft round corners
const rb = (w, h, d, r = .03) => geos['rb' + [w, h, d, r]] ||= (() => {
  const g = new T.BoxGeometry(2, 2, 2, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), H = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = [v.x, v.y, v.z].map(x => Math.abs(x) < .01 ? 0 : Math.sign(x)); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, v.x * r + s[0] * H[0], v.y * r + s[1] * H[1], v.z * r + s[2] * H[2]); }
  return g;
})();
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
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), P = [], N = [], C = [], F = [], gone = [];
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.material.isMeshStandardMaterial || o.material.map || o.material.transparent || o.material.vertexColors || o.material.emissive.getHex() || o.userData.spin) return;
    const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)), c = o.material.color;
    for (const v of q.attributes.position.array) P.push(v); for (const v of q.attributes.normal.array) N.push(v); for (let i = 0; i < q.attributes.position.count; i++) { C.push(c.r, c.g, c.b); F.push(o.material.userData.body ? 1 : 0); } gone.push(o);
  });
  if (!gone.length) return null; gone.forEach(o => o.parent.remove(o)); const b = new T.BufferGeometry();
  b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); b.setAttribute('color', new T.Float32BufferAttribute(C, 3)); b.setAttribute('bd', new T.Float32BufferAttribute(F, 1)); const m = new T.Mesh(b, VC); g.add(m); return m;
}
const cooked = {};
// ---- piece skins: painted by the graphics card, so they can move and glow ----
export const clock = { value: 0 };
const FX = {
  galaxy: 'float n=fbm(p*1.5+vec3(0.,uT*.12,0.)),m=fbm(p*2.6-uT*.07);c=mix(A,B,smoothstep(.3,.7,n));c=mix(c,G,smoothstep(.52,.8,m)*.75);vec3 q=p*5.5,i=floor(q);float h=hash(i);vec3 o=fract(q)-.5-(vec3(hash(i+3.1),hash(i+7.7),hash(i+1.3))-.5)*.5;float s=step(.72,h)*smoothstep(.2,.02,length(o))*(.55+.45*sin(uT*3.+h*60.));e=vec3(s*1.4)+G*smoothstep(.5,.85,m)*.35;',
  lava: 'float n=fbm(p*1.8+vec3(0.,-uT*.1,0.));float k=1.-smoothstep(0.,.075,abs(n-.5));c=mix(A,B,fbm(p*4.));e=G*k*(1.1+.4*sin(uT*2.+n*20.));',
  ice: 'float n=fbm(p*2.);c=mix(A,B,n);e=G*(1.-smoothstep(0.,.03,abs(fbm(p*1.2+4.)-.5)))*.35;',
  gold: 'c=mix(A,B,fbm(p*vec3(1.,6.,1.)));',
  neon: 'vec2 g=abs(fract(vec2(atan(vP.z,vP.x)*1.91,p.y*1.6-uT*.25))-.5);float k=smoothstep(.41,.48,max(g.x,g.y));c=A;e=mix(G,B,.5+.5*sin(p.y*2.+uT))*k*1.2;',
  candy: 'float k=fract(atan(vP.z,vP.x)*.4775+p.y*.7);c=mix(A,B,smoothstep(.46,.5,k)-smoothstep(.96,1.,k));',
  ocean: 'float n=fbm(p*1.6+vec3(uT*.15,uT*.1,0.));float k=pow(1.-abs(n*2.-1.),7.);c=mix(A,B,clamp(p.y*.4,0.,1.));e=G*k*.7;',
  rainbow: 'vec3 r=clamp(abs(fract(p.y*.28-uT*.12+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);c=mix(A,r,.8);e=r*.12;'
};
// for each skin: name, price, metal, roughness, then two sets of three colours (cream side, purple side)
export const SKINS = {
  classic: ['Classic', 0], candy: ['Candy cane', 400, 0, .25, ['#ffffff', '#ff5c8a', '#fff'], ['#7a2fd0', '#35d0a5', '#fff']], ocean: ['Ocean', 500, .1, .2, ['#8ff0e0', '#dffcff', '#ffffff'], ['#0b2f7a', '#1668c9', '#5fe0ff']], ice: ['Ice', 500, .1, .08, ['#c4f1ff', '#6fcbff', '#ffffff'], ['#3b6fc4', '#7a5be0', '#bfe6ff']],
  lava: ['Lava', 600, 0, .8, ['#8a7a70', '#c9b3a0', '#ffb01a'], ['#1c1216', '#3a2024', '#ff4a12']], neon: ['Neon robot', 700, .5, .3, ['#c9d3e6', '#ffb000', '#ff5ad0'], ['#15101f', '#7a3cff', '#16f0ff']], galaxy: ['Galaxy', 800, .2, .25, ['#ff5fc0', '#4aa4ff', '#ffe9a0'], ['#0c0a3a', '#4a16a0', '#e03cff']],
  gold: ['Solid gold', 1200, 1, .22, ['#ffd45a', '#fff0a8', '#fff'], ['#8a3f1c', '#c4683a', '#fff']], rainbow: ['Rainbow', 1500, .2, .25, ['#ffffff', '#fff', '#fff'], ['#1a1030', '#fff', '#fff']]
};
const skinMats = {};
export function skinMat(id, c) {
  const k = SKINS[id]; if (!k || id === 'classic') return VC;
  return skinMats[id + c] ||= (() => {
    const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: k[2], roughness: k[3] }), u = k[4 + c].map(x => new T.Color(x));
    m.customProgramCacheKey = () => 'skin-' + id;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uT: clock, A: { value: u[0] }, B: { value: u[1] }, G: { value: u[2] } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bd;varying float vB;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bd;vP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vB;varying vec3 vP;uniform float uT;uniform vec3 A,B,G;vec3 gE=vec3(0.);
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.1+5.)*.3+vn(p*4.3+9.)*.15;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nif(vB>.5){vec3 p=vP*34.,c=diffuseColor.rgb,e=vec3(0.);${FX[id]}diffuseColor.rgb=c;gE=e;}`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(vB<.5){metalnessFactor=0.;roughnessFactor=.45;}')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;if(vB>.5)totalEmissiveRadiance+=G*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.35;');
    }; return m;
  })();
}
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
export function piece(t, c, skin = 'classic') {
  const w = new T.Group(); if (!cooked[t + c]) { const g = new T.Group(), i = build(t, c); if ('kqbr'.includes(t)) i.scale.y = .84; g.add(i); cooked[t + c] = bake(g).geometry; } w.add(new T.Mesh(cooked[t + c], t === 'x' ? VC : skinMat(skin, c))); return w;
}
function build(t, c) {
  const g = new T.Group();
  if (t === 'x') { add(g, box(Q * .9, .07, Q * .9), '#a4623a', 0, .035); add(g, box(Q * .94, .012, Q * .94), '#7a4426', 0, .055); add(g, box(Q * .94, .012, Q * .94), '#7a4426', 0, .016); return g; }
  const m = mat(c ? '#6d2e8c' : '#fff1d0', { roughness: .4 }); m.userData.body = 1; const a = mat(c ? '#ff8a3d' : '#1fa39a', { roughness: .4 });
  lathe[t] ||= new T.LatheGeometry(prof[t].map(p => new T.Vector2(...p)), 32);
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
  // eyebrows and a grin
  for (const s of [-1, 1]) { const n = t === 'n'; add(g, rb(.0125, .0034, .004, .0015), '#1a1022', s * (n ? .0165 : .009), y + .0088, n ? -.016 : z - .0052, 0, n ? s * -.5 : 0, s * .32); }
  if (t !== 'n' && t !== 'p') { const q = add(g, geos.grin ||= new T.TorusGeometry(.006, .0012, 6, 12, Math.PI), '#1a1022', 0, y - .009, z + (t === 'r' ? .002 : .0005)); q.rotation.z = Math.PI; }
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
export function hand(color = '#ffcf9f', cuff = '#1fa39a') {
  const g = new T.Group(), h = new T.Group(); g.add(h);
  add(h, rb(.08, .036, .078, .015), color); for (let i = 0; i < 4; i++) { add(h, rb(.0175, .022, .045, .008), color, -.03 + i * .02, -.002, -.054, .3); add(h, rb(.017, .02, .03, .008), color, -.03 + i * .02, -.017, -.082, .8); }
  add(h, rb(.022, .024, .052, .01), color, -.049, -.004, -.02, 0, .55); add(h, rb(.078, .046, .03, .012), cuff, 0, 0, .05); add(h, rb(.082, .05, .01, .004), '#fff8e7', 0, 0, .036); bake(h);
  g.userData.h = h; return g;
}
const torso = (g, c, c2) => { add(g, rb(.4, .3, .25, .07), c, 0, .9); add(g, rb(.33, .24, .21, .06), c2 || c, 0, .72); add(g, rb(.16, .07, .15, .03), c2 || c, 0, 1.05); };
// outfits: name, price, model, cuff colour
export const OUTFITS = {
  hoodie: ['Hoodie', 0, g => { torso(g, '#1fa39a', '#178a82'); add(g, tor(.09, .032), '#178a82', 0, 1.04, .02, Math.PI / 2 - .25); add(g, rb(.2, .1, .02, .01), '#178a82', 0, .8, -.115); for (const s of [-1, 1]) add(g, cyl(.005, .005, .11, 6), '#ffffff', s * .035, .97, -.135); }, '#1fa39a'],
  varsity: ['Star jacket', 200, g => { torso(g, '#e8344e', '#fff8e7'); add(g, rb(.02, .32, .02, .005), '#fff8e7', 0, .9, -.125); for (const s of [-1, 1]) add(g, rb(.1, .28, .24, .05), '#fff8e7', s * .17, .9); const o = add(g, new T.OctahedronGeometry(.04), '#ffc93c', -.09, .96, -.13); o.scale.z = .3; add(g, rb(.35, .05, .23, .02), '#e8344e', 0, .62); }, '#e8344e'],
  ninja: ['Ninja', 300, g => { torso(g, '#26222e', '#26222e'); add(g, rb(.36, .05, .25, .02), '#e8344e', 0, .77); add(g, rb(.05, .42, .02, .008), '#3d3648', 0, .88, -.125, 0, 0, .6); add(g, rb(.035, .62, .02, .008), '#c9d3e6', .06, 1.02, .17, 0, 0, .7); add(g, rb(.05, .16, .035, .01), '#e8344e', .25, 1.2, .17, 0, 0, .7); }, '#26222e'],
  astro: ['Astronaut', 500, g => { torso(g, '#f4f6fb', '#dfe5f0'); add(g, rb(.2, .13, .03, .01), '#8d95a5', 0, .9, -.13); ['#e8344e', '#ffc93c', '#2f8fe0'].forEach((c, i) => add(g, cyl(.016, .016, .02, 12), c, -.055 + i * .055, .91, -.15, Math.PI / 2)); add(g, rb(.32, .36, .13, .04), '#c9d3e6', 0, .9, .18); add(g, tor(.12, .022), '#ff8a3d', 0, 1.05, 0, Math.PI / 2); }, '#ff8a3d'],
  robot: ['Robot', 600, g => { torso(g, '#8d95a5', '#5f6675'); add(g, rb(.22, .16, .02, .01), '#26222e', 0, .91, -.126); for (let i = 0; i < 5; i++) add(g, box(.02, .03 + (i * 7 % 5) * .016, .01), mat('#16f0ff', { emissive: '#16f0ff', emissiveIntensity: 1 }), -.07 + i * .035, .9, -.14); for (const s of [-1, 1]) add(g, ball(.055), '#5f6675', s * .21, 1); }, '#5f6675'],
  wizard: ['Galaxy wizard', 900, g => { torso(g, '#33207a', '#4a2ba8'); add(g, cone(.27, .5, 24), '#33207a', 0, .72); add(g, tor(.13, .03), '#ffc93c', 0, 1.05, 0, Math.PI / 2); for (let i = 0; i < 9; i++) { const w = i * 2.4; const o = add(g, new T.OctahedronGeometry(.016), mat('#ffe58a', { emissive: '#ffd23f', emissiveIntensity: .8 }), Math.sin(w) * (.2 - i * .008), .58 + i * .045, Math.cos(w) * (.2 - i * .008)); o.scale.z = .5; } }, '#4a2ba8']
};
// A floating blocky person: head, body and hands, no arms.
export function person(o) {
  const g = new T.Group(), skin = o.skin || '#ffcf9f', head = new T.Group(), fit = OUTFITS[o.outfit] || OUTFITS.hoodie, body = new T.Group(); fit[2](body); bake(body); g.add(body); head.position.y = 1.2; g.add(head);
  add(head, rb(.27, .26, .26, .06), skin); for (const s of [-1, 1]) add(head, rb(.03, .06, .05, .012), skin, s * .137, 0, .01);
  if (o.hair !== null) { const h = o.hair || '#5a3420'; add(head, rb(.285, .09, .28, .04), h, 0, .11, .012); add(head, rb(.285, .2, .09, .04), h, 0, .03, .105); add(head, rb(.13, .06, .07, .025), h, -.06, .1, -.12, .2, 0, .2); add(head, rb(.12, .05, .07, .022), h, .05, .105, -.12, .2, 0, -.15); }
  for (const s of [-1, 1]) { const e = add(head, ball(.034, 16), '#ffffff', s * .06, .02, -.122); e.scale.set(1, 1.2, .45); const p = add(head, ball(.021, 14), o.eyes || '#2b6fd0', s * .058, .017, -.134); p.scale.set(1, 1.15, .4); const q = add(head, ball(.013, 12), '#140c1c', s * .058, .017, -.1405); q.scale.set(1, 1.15, .35); add(head, ball(.005, 8), '#ffffff', s * .058 + .007, .028, -.145); add(head, rb(.058, .014, .014, .006), o.hair === null ? '#3a3f4a' : o.hair || '#5a3420', s * .06, .072, -.13, 0, 0, s * (o.mad ? .38 : -.1)); }
  const m = add(head, new T.TorusGeometry(.036, .0075, 8, 16, Math.PI), '#7a2d22', 0, -.05, -.129); m.rotation.z = Math.PI; if (o.mad) add(head, rb(.05, .014, .006, .003), '#ffffff', 0, -.057, -.131);
  if (o.outfit === 'ninja') add(head, rb(.28, .1, .275, .045), '#26222e', 0, -.075, 0); bake(head);
  const hat = new T.Group(); hat.position.y = .135; head.add(hat); HATS[o.hat || 'none'][2](hat); if (o.hat !== 'propeller') bake(hat);
  const L = hand(skin, fit[3]), R = hand(skin, fit[3]); L.position.set(-.3, .85, -.22); R.position.set(.3, .85, -.22); L.scale.x = -1; g.add(L, R);
  g.userData = { head, body, L, R, hat }; return g;
}
export function make(list, id) { const g = new T.Group(); list[id][2](g); bake(g); return g; }

export function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---- the room ----
export const TABLES = [[0, 0], [-4, -1.5], [4, -1.5], [-4, 2], [4, 2], [-1.8, 4.6], [1.8, 4.6]];
export function room(scene, BOXES, R) {
  const clicks = [], W = 14, H = 4.6;
  scene.background = new T.Color('#0f6b6b');
  scene.add(new T.HemisphereLight('#fff4dc', '#7a4a3a', .55));
  const sun = new T.DirectionalLight('#fff1d6', 1.75); sun.position.set(2.2, 5, 2.6); scene.add(sun);
  const fill = new T.DirectionalLight('#fff4e6', .6); fill.position.set(.6, 1.6, 6); scene.add(fill);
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
  const rugM = new T.MeshStandardMaterial({ roughness: .95, transparent: true, map: canvasTex(512, 512, x => { const ring = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); }; ring(254, '#ffc93c'); ring(240, '#5a2478'); for (let i = 0; i < 24; i++) { x.save(); x.translate(256, 256); x.rotate(i * Math.PI / 12); x.fillStyle = i % 2 ? '#ff6b5e' : '#1fa39a'; x.beginPath(); x.moveTo(0, -232); x.lineTo(20, -200); x.lineTo(0, -168); x.lineTo(-20, -200); x.fill(); x.restore(); } ring(156, '#ffc93c'); ring(148, '#6d2e8c'); const g = x.createRadialGradient(256, 256, 20, 256, 256, 150); g.addColorStop(0, '#1a0c2899'); g.addColorStop(1, '#1a0c2800'); ring(148, g); }) });
  // big windows looking out at space
  const sky = canvasTex(512, 384, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0a0b33'); g.addColorStop(.5, '#4a1a8c'); g.addColorStop(1, '#12103f'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const X = i / 26 * w, Y = h * .75 - X * .5 + Math.sin(i * 1.7) * 26, q = x.createRadialGradient(X, Y, 0, X, Y, 70); q.addColorStop(0, i % 2 ? '#ff5ad03a' : '#5ab8ff34'); q.addColorStop(1, '#0000'); x.fillStyle = q; x.fillRect(0, 0, w, h); } for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(255,255,255,${.3 + (i * 37 % 70) / 100})`; const s = i % 17 ? 1.4 : 3; x.beginPath(); x.arc(i * 197.3 % w, i * 131.7 % h, s, 0, 7); x.fill(); } x.fillStyle = '#ffb45a'; x.beginPath(); x.arc(390, 110, 44, 0, 7); x.fill(); x.strokeStyle = '#ffe2a8'; x.lineWidth = 9; x.beginPath(); x.ellipse(390, 110, 76, 17, -.35, 0, 7); x.stroke(); });
  for (const s of [-1, 1]) for (const z of [-3.6, .2, 4]) { const g = new T.Group(); g.position.set(s * 6.95, 2.75, z); g.rotation.y = -s * Math.PI / 2; scene.add(g); g.add(new T.Mesh(new T.PlaneGeometry(2.3, 1.7), new T.MeshBasicMaterial({ map: sky }))); for (const [w, h, x, y] of [[2.5, .12, 0, .88], [2.5, .12, 0, -.88], [.12, 1.88, 1.19, 0], [.12, 1.88, -1.19, 0], [.05, 1.7, 0, 0], [2.3, .05, 0, 0]]) add(g, box(w, h, .1), '#fff1d0', x, y, .03); bake(g); }
  // giant chess piece statues in the corners
  [['k', 1, 'galaxy', -5.6, -5.6], ['q', 0, 'galaxy', 5.6, -5.6], ['n', 0, 'gold', -5.6, 5.6], ['r', 1, 'lava', 5.6, 5.6]].forEach(([t, c, k, x, z]) => { const p = piece(t, c, k); p.scale.setScalar(16); p.position.set(x, .3, z); p.rotation.y = Math.atan2(x, z) + (c ? Math.PI : 0); scene.add(p); add(scene, cyl(.8, .9, .3, 32), '#5a2478', x, .15, z); add(scene, cyl(.82, .82, .05, 32), '#ffc93c', x, .29, z); });
  // strings of lights
  const bulbs = ['#ffd23f', '#ff6b9a', '#5fe0ff', '#7dff9a'].map(c => mat(c, { emissive: c, emissiveIntensity: 1 }));
  for (const z of [-3, 1, 5]) for (let j = 0; j < 4; j++) { const n = new T.InstancedMesh(ball(.05, 8), bulbs[j], 7), M = new T.Matrix4(); for (let i = 0; i < 7; i++) { const k = Math.min(1, (i * 4 + j) / 26); n.setMatrixAt(i, M.makeTranslation(-6.9 + k * 13.8, 4.35 - Math.sin((k * 3 % 1) * Math.PI) * .45, z)); } n.frustumCulled = false; scene.add(n); }
  const board = canvasTex(256, 256, x => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#d9694f' : '#ffe9c2'; x.fillRect(c * 32, r * 32, 32, 32); } });
  const bm = new T.MeshStandardMaterial({ map: board }), pawn = new T.LatheGeometry([...prof.b].map(p => new T.Vector2(...p)), 10);
  const at = TABLES, deco = [], inst = [0, 1].map(c => new T.InstancedMesh(pawn, mat(c ? '#6d2e8c' : '#fff1d0'), at.length * 16)), d = new T.Object3D();
  at.forEach(([x, z], k) => {
    const g = new T.Group(); g.position.set(x, 0, z); table(g, bm);
    for (const s of [-1, 1]) { const ch = make(CHAIRS, ['wood', 'bean', 'pawn'][(k + (s > 0 ? 1 : 0)) % 3]); ch.position.z = s * .85; if (s < 0) ch.rotation.y = Math.PI; g.add(ch); }
    for (let c = 0; c < 2; c++) for (let i = 0; i < 16; i++) { const p = sqPos(c ? 63 - i : i); d.position.set(x + p.x, TOP, z + p.z); d.scale.setScalar(i > 7 ? .7 : 1); d.updateMatrix(); inst[c].setMatrixAt(k * 16 + i, d.matrix); }
    bake(g); scene.add(g); deco.push(g);
    const rug = new T.Mesh(geos.rug ||= new T.CircleGeometry(1.55, 48), rugM); rug.rotation.x = -Math.PI / 2; rug.position.set(x, .004, z); rug.receiveShadow = true; scene.add(rug);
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
  const hide = new T.Matrix4().makeScale(0, 0, 0), all = inst.map(n => Array.from({ length: at.length * 16 }, (_, i) => { const m = new T.Matrix4(); n.getMatrixAt(i, m); return m; }));
  // the table being played on is a real one, so its pretend copy is hidden
  const seat = k => { deco.forEach((g, i) => { g.visible = i !== k; }); inst.forEach((n, c) => { all[c].forEach((m, i) => n.setMatrixAt(i, (i / 16 | 0) === k ? hide : m)); n.instanceMatrix.needsUpdate = true; }); }; seat(0);
  // soft reflections for shiny things
  if (R) { const e = new T.Scene(); e.background = new T.Color('#3a2a38'); for (const [c, x, y, z, w, h, k] of [['#fff4dc', 0, 5, 0, 5, 5, 2.4], ['#8fd6ff', -6, 1, 0, 4, 4, 1.4], ['#ff9ad8', 6, 1, 0, 4, 4, 1.4], ['#ffffff', 0, 2, 6, 5, 2, 1.6]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); } const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(e, .04).texture; g.dispose(); }
  return { clicks, you, sun, seat };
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
