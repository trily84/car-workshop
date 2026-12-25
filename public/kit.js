// Shared modelling kit: materials, geometry helpers and part bookkeeping.
// Units: 1 = 10 cm. +Y up, +Z front of car, +X driver side (left-hand drive).
import * as THREE0 from './lib/three/three.module.min.js';
import { LITE, lighten, share, paintOf } from './lite.js';
import { RoundedBoxGeometry } from './lib/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
export const THREE = LITE ? lighten(THREE0) : THREE0;
export { LITE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

/* ---------- procedural surface textures ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function noise(size, cells, oct) { // tileable value noise
  const out = new Float32Array(size * size);
  let amp = 1;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= .55) {
    const g = Array.from({ length: cells * cells }, rnd);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * cells, fy = y / size * cells, ix = fx | 0, iy = fy | 0;
      let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells];
      const c = g[(iy + 1) % cells * cells + ix], d = g[(iy + 1) % cells * cells + (ix + 1) % cells];
      out[y * size + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    }
  }
  return out;
}
function tex(size, fill, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), im = x.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const p = fill(i); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function normalTex(cells, oct, k) {
  const S = 256, h = noise(S, cells, oct);
  return tex(S, i => {
    const x = i % S, y = i / S | 0;
    const dx = (h[y * S + (x + 1) % S] - h[i]) * k, dy = (h[((y + 1) % S) * S + x] - h[i]) * k, l = Math.hypot(dx, dy, 1);
    return [(-dx / l * .5 + .5) * 255, (-dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255];
  });
}
const castN = LITE ? null : normalTex(48, 2, 1.6), fineN = LITE ? null : normalTex(96, 1, .9);
const gn = LITE ? null : noise(256, 5, 5);
const grime = LITE ? null : tex(256, i => { const v = Math.min(255, 150 + gn[i] * 52); return [v, v, v]; });
const dirt = LITE ? null : tex(256, i => { const v = Math.min(255, 178 + gn[i] * 42); return [v, v * .985, v * .96]; }, true);

const mat = (color, metalness, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, vertexColors: true, ...o });
/* ---------- dirt: road mud that climbs from the bottom, dust that settles on top, oily grime in patches ---------- */
export const DIRT = { car: { value: .8 } }; // how dirty the car on the lift is, 0 to 1
export function soil(m, o = {}) {
  if (LITE) { // light version: only the customer's car gets muddy, worked out per corner instead of per pixel
    if (!o.car) { m.color.multiplyScalar(1 - .28 * (o.oil ?? 0)).lerp(new THREE.Color(.3, .245, .175), .12 * (o.dust ?? 0)); return m; }
    m.userData.grime = 1; m.customProgramCacheKey = () => 'soil'; m.onBeforeCompile = s => { s.uniforms.gCar = DIRT.car;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vMud; uniform float gCar;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec3 q = position; float w = sin(q.x * 1.7 + q.z * .9) * sin(q.z * 1.3 - q.y * 1.1) * .5 + sin(q.z * 3.7 + q.y * 2.3) * .22, h = clamp((${(o.top ?? 0).toFixed(2)} - q.y + w * 2.4) / ${((o.top ?? 0) - (o.low ?? -4)).toFixed(2)}, 0., 1.); vMud = gCar * clamp(smoothstep(.12, .85, h) * .85 + .16 * clamp(normal.y, 0., 1.) * (.6 + w), 0., .9); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMud;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .138, .1), vMud);'); };
    return m;
  }
  const u = { gMud: { value: o.mud ?? 0 }, gLow: { value: o.low ?? -4 }, gTop: { value: o.top ?? 0 }, gDust: { value: o.dust ?? 0 }, gOil: { value: o.oil ?? 0 }, gScale: { value: o.scale ?? .8 }, gCar: o.car ? DIRT.car : { value: 1 } };
  m.userData.grime = 1; m.customProgramCacheKey = () => 'soil'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGr; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGr = position; vUp = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGr; varying float vUp; uniform float gMud, gLow, gTop, gDust, gOil, gScale, gCar; float grD = 0.;
float gh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float gf(vec3 p){ return gn(p) * .55 + gn(p * 2.3 + 7.) * .28 + gn(p * 5.7 + 3.) * .17; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vGr * gScale; float a = gf(q), b = gf(q * 3.1 + 11.), fine = gn(q * 17.);
  float h = clamp((gTop - vGr.y + (a - .5) * (gTop - gLow) * .95) / max(.01, gTop - gLow), 0., 1.), mud = gMud * gCar * smoothstep(.02, .62, h) * (.3 + .7 * smoothstep(.3, .56, b)) + gMud * gCar * .8 * smoothstep(.8, .87, fine) * smoothstep(-.1, .5, h);
  float dust = gDust * gCar * smoothstep(.25, .75, a) * (.45 + .55 * clamp(vUp, 0., 1.)), oil = gOil * smoothstep(.44, .62, a * .7 + b * .3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.047, .032, .02), oil); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .245, .175), dust); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.125, .1, .072), vec3(.215, .178, .13), fine), clamp(mud, 0., .94)); grD = clamp(mud + dust * .8, 0., 1.); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .93, grD);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - grD * .9;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - grD;\n#endif'); };
  return m;
}
export const twin = m => { const k = m.clone(); if (m.userData.grime) { k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; } return k; }; // clone() forgets the dirt
export const M = {
  cast: mat(0xb4b6b8, .85, .62, { normalMap: castN, normalScale: new THREE.Vector2(.7, .7), roughnessMap: grime, map: dirt }),
  castDark: mat(0x75787b, .8, .62, { normalMap: castN, normalScale: new THREE.Vector2(.4, .4), roughnessMap: grime, map: dirt }),
  iron: mat(0x6d5a4e, .6, .8, { normalMap: castN, normalScale: new THREE.Vector2(1.1, 1.1), map: dirt }),
  alu: mat(0xd3d5d8, .95, .3, { roughnessMap: grime }),
  steel: mat(0xc2c4c6, 1, .28),
  zinc: mat(0xcdbf94, .95, .36),
  black: mat(0x26282a, .55, .5, { roughnessMap: grime }),
  plastic: mat(0x25272a, 0, .62, { normalMap: fineN, normalScale: new THREE.Vector2(.5, .5), roughnessMap: grime }),
  plastic2: mat(0x3a3d40, 0, .55, { normalMap: fineN, normalScale: new THREE.Vector2(.4, .4) }),
  satin: mat(0x17181a, 0, .32, { clearcoat: .3, clearcoatRoughness: .4 }),
  rubber: mat(0x1d1e1f, 0, .82, { normalMap: fineN, map: dirt }),
  grey: mat(0x8c9094, 0, .6),
  tank: mat(0xeef0ea, 0, .35, { transmission: 0, transparent: true, opacity: .62, side: THREE.DoubleSide }),
  coolant: mat(0xd8467f, 0, .25, { transparent: true, opacity: .85 }),
  washer: mat(0x3b8fd6, 0, .25, { transparent: true, opacity: .8 }),
  copper: mat(0xc6713d, 1, .34),
  brass: mat(0xc9a14e, 1, .32),
  ceramic: mat(0xf4f3ee, 0, .22, { clearcoat: .6 }),
  shield: mat(0xb9b6ae, .95, .42, { normalMap: castN, normalScale: new THREE.Vector2(1.4, 1.4) }),
  hot: mat(0x8d7866, .9, .5, { map: dirt, roughnessMap: grime }),
  red: mat(0xc3261d, 0, .5), blue: mat(0x2c5f9e, 0, .5), yellow: mat(0xe8b61c, 0, .5), green: mat(0x3f8f4f, 0, .5), orange: mat(0xe0701a, 0, .5),
  gold: mat(0xa8925a, .95, .38),
  glass: mat(0xe9eef0, 0, .06, { transparent: true, opacity: .35, clearcoat: 1 }),
  fins: null
};
for (const k of ['cast', 'castDark', 'iron', 'alu', 'shield']) soil(M[k], { oil: .72, dust: .12, scale: .75 }); for (const k of ['black', 'plastic', 'plastic2', 'satin', 'grey', 'red', 'blue']) soil(M[k], { oil: .3, dust: .2, scale: .8 }); soil(M.rubber, { dust: .5, scale: .8 }); for (const k of ['steel', 'zinc', 'hot']) soil(M[k], { oil: .42, scale: 1.3 });
{ // radiator fin pattern
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#15171a'; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) { x.fillStyle = '#6f7478'; x.fillRect(0, r * 32, 128, 7); x.strokeStyle = '#9a9ea1'; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i <= 16; i++) x.lineTo(i * 8, r * 32 + (i % 2 ? 9 : 31)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(3, 3);
  M.fins = mat(0xffffff, .5, .5, { map: t });
}
export function decal(w, h, draw) { // printed label, keeps its own uv
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, 0, .55, { map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.userData.keepUV = true; return m;
}

/* ---------- geometry helpers: each adds a mesh to group g ---------- */
export function add(g, geo, m, p = [0, 0, 0], r = [0, 0, 0]) {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); g.add(o); return o;
}
export const box = (g, m, w, h, d, p, r, rad = .06) => add(g, LITE ? rad < .07 || Math.max(w, h, d) < .6 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)) : rad <= .025 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, rad <= .05 ? 1 : 3, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), m, p, r);
export const X = [0, 0, PI / 2], Y = [0, 0, 0], Z = [PI / 2, 0, 0]; // cylinder axis directions
export const cyl = (g, m, r, h, p, r3 = Y, r2 = r, seg = 32) => add(g, new THREE.CylinderGeometry(r2, r, h, seg), m, p, r3);
export const ring = (g, m, r, t, p, r3 = [0, 0, 0], arc = PI * 2) => add(g, new THREE.TorusGeometry(r, t, 12, 48, arc), m, p, r3);
export const lathe = (g, m, pts, p, r3 = Y, seg = 48) => add(g, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), seg), m, p, r3);
export function extr(g, m, pts, depth, p, r, bevel = .05, holes = []) {
  const s = new THREE.Shape(pts.map(a => new THREE.Vector2(...a)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(a => new THREE.Vector2(...a))));
  return add(g, new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 }), m, p, r);
}
export function bolt(g, p, r3 = Y, s = .085, m = M.steel) { // flanged hex bolt, head along local +Y
  const o = new THREE.Group(); o.position.set(...p); o.rotation.set(...r3); g.add(o);
  cyl(o, m, s * 1.45, s * .35, [0, s * .17, 0], Y, s * 1.35, 18); cyl(o, m, s, s * .95, [0, s * .8, 0], Y, s * .97, 6);
}
export const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), false, 'centripetal');
export function hose(g, m, pts, r, o = {}) { // tube with a radius profile: r may be number or u=>r
  const c = curve(pts), len = c.getLength(), rf = typeof r === 'function' ? r : () => r;
  const rs = LITE ? 2 : 6, n = o.ribs ? Math.min(LITE ? 90 : 420, Math.ceil(len / (o.pitch || .13)) * rs) : LITE ? Math.max(8, Math.min(60, Math.ceil(len * Math.min(3, o.dens || 10)))) : Math.max(24, Math.ceil(len * (o.dens || 10)));
  const seg = LITE ? Math.min(o.seg || 18, rf(.5) > .5 ? 12 : rf(.5) > .15 ? 8 : 5) : o.seg || 18, F = c.computeFrenetFrames(n, false), pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, P = c.getPointAt(u); let R = rf(u);
    if (o.ribs && u > .04 && u < .96) R *= LITE ? i % 2 ? 1.1 : 1 : [1, 1.07, 1.1, 1.1, 1.07, 1][i % 6];
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * PI * 2, k = Math.cos(a) * (o.flat || 1), s = Math.sin(a);
      pos.push(P.x + R * (k * F.normals[i].x + s * F.binormals[i].x), P.y + R * (k * F.normals[i].y + s * F.binormals[i].y), P.z + R * (k * F.normals[i].z + s * F.binormals[i].z));
      if (i < n && j < seg) { const a0 = i * (seg + 1) + j, b0 = a0 + seg + 1; idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  // weld the seam normals
  const N = geo.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (seg + 1), b = a + seg; const v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  add(g, geo, m);
  if (o.clamps) for (const u of [.035, .965]) {
    const P = c.getPointAt(u), T = c.getTangentAt(u), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), T), k = new THREE.Group();
    k.position.copy(P); k.quaternion.copy(q); g.add(k);
    cyl(k, M.steel, rf(u) * 1.09, .12, [0, 0, 0], Y); box(k, M.steel, .16, .15, .12, [rf(u) * 1.13, 0, 0], Y, .02); cyl(k, M.zinc, .045, .26, [rf(u) * 1.2, 0, 0], Z, .045, 10);
  }
  return c;
}
export function connector(g, p, r3, m = M.plastic, s = 1, seal = M.grey) { // sealed electrical plug, wire exits +Y
  const o = new THREE.Group(); o.position.set(...p); o.rotation.set(...r3); o.scale.setScalar(s); g.add(o);
  box(o, m, .3, .3, .2, [0, .12, 0], Y, .03); box(o, seal, .32, .06, .22, [0, -.02, 0], Y, .02); box(o, m, .1, .2, .05, [0, .16, .125], Y, .015);
  cyl(o, M.rubber, .07, .14, [0, .32, 0], Y, .05, 12);
}
export function pulley(g, r, w, p, m = M.black, grooves = 5) { // ribbed pulley, axis Z
  const pts = [[.0, -w / 2], [r * .9, -w / 2], [r + .04, -w / 2], [r + .04, -w / 2 + .03]];
  for (let i = 0; i < grooves; i++) { const y = -w / 2 + .05 + i * (w - .1) / grooves, d = (w - .1) / grooves; pts.push([r, y], [r - .045, y + d / 2]); }
  pts.push([r, w / 2 - .05], [r + .04, w / 2 - .03], [r + .04, w / 2], [r * .86, w / 2], [r * .82, w / 2 - .1], [r * .34, w / 2 - .1], [r * .3, w / 2], [0, w / 2]);
  const o = new THREE.Group(); o.position.set(...p); g.add(o);
  lathe(o, m, pts, [0, 0, 0], Z);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; cyl(o, M.satin, r * .13, .03, [Math.cos(a) * r * .58, Math.sin(a) * r * .58, w / 2 - .09], Z, r * .13, 16); }
  bolt(o, [0, 0, w / 2], Z, Math.max(.07, r * .16));
  return o;
}
export function hull(circles, off) { // convex wrap around [x,y,r] circles
  const P = []; for (const [x, y, r] of circles) for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2; P.push([x + Math.cos(a) * (r + off), y + Math.sin(a) * (r + off)]); }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = q => { const h = []; for (const p of q) { while (h.length > 1 && cr(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}

/* ---------- parts ---------- */
function boxUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); let u, v;
    if (a > b && a > c) { u = p.getZ(i); v = p.getY(i); } else if (b > c) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * .55; uv[i * 2 + 1] = v * .55;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function trimGeo(geo) { // a copy without corners that no face uses (panels with openings leave many behind)
  const q = geo.clone(); if (!q.index) return q; const ix = q.index.array, n = q.attributes.position.count, to = new Int32Array(n).fill(-1), from = [];
  for (const i of ix) if (to[i] < 0) { to[i] = from.length; from.push(i); } if (from.length === n) return q;
  for (const [k, a] of Object.entries(q.attributes)) { const w = a.itemSize, d = new Float32Array(from.length * w); from.forEach((f, i) => { for (let j = 0; j < w; j++) d[i * w + j] = a.array[f * w + j]; }); q.setAttribute(k, new THREE.BufferAttribute(d, w)); }
  q.setIndex(Array.from(ix, i => to[i])); return q;
}
export function bake(group) { // merge everything static in a group into one mesh per material
  const movers = []; group.traverse(o => { if (o !== group && o.userData.mover) movers.push(o); });
  const top = movers.filter(m => { let p = m.parent; while (p && p !== group) { if (p.userData.mover) return false; p = p.parent; } return true; });
  const homes = top.map(m => { m.updateMatrix(); return m; });
  homes.forEach(m => { if (m.parent !== group) group.attach(m); group.remove(m); });
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), by = new Map();
  group.traverse(o => {
    if (!o.isMesh) return;
    const q = trimGeo(o.geometry), sm = share(o.material, THREE); if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); // corners are shared between faces: far less to store and to draw
    q.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    if (!o.userData.keepUV) boxUV(q);
    for (const k of Object.keys(q.attributes)) if (!(k === 'color' && o.material.userData.shared) && (!['position', 'normal', 'uv'].includes(k) || k === 'uv' && LITE && !sm.map && !sm.emissiveMap)) q.deleteAttribute(k);
    if (sm !== o.material) { const k = paintOf(o.material), c = new Float32Array(q.attributes.position.count * 4); for (let i = 0; i < c.length; i++) c[i] = k[i & 3]; q.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
    if (!by.has(sm)) by.set(sm, []); by.get(sm).push(q);
  });
  group.clear();
  for (const [m, list] of by) {
    const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = !m.transparent; o.receiveShadow = !LITE; group.add(o);
  }
  homes.forEach(m => { bake(m); group.add(m); });
}
export function paintIn(o, c) { const b = o.material.userData.shared && o.geometry.attributes.color; if (b) { for (let i = 0; i < b.count * 4; i++) if ((i & 3) < 3) b.array[i] *= c[(i >> 2) * 3 + (i & 3)]; b.needsUpdate = true; return; } o.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); } // light level times the part's own color
export function shade(root) { // darken surfaces deep in the bay, where little light reaches
  root.updateMatrixWorld(true); const v = V();
  root.traverse(o => {
    if (!o.isMesh) return; let q = o; while (q && !q.userData.part && !q.userData.bright) q = q.parent; const bright = q?.userData.bright; // outside panels get full light
    const p = o.geometry.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const t = Math.min(1, Math.max(0, (v.y + 2.4) / 5.6)), k = bright ? 1 : .42 + .58 * t * t * (3 - 2 * t); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
    paintIn(o, c);
  });
}
export class Bay {
  constructor(key) { this.key = key; this.root = new THREE.Group(); this.parts = new Map(); this.term = {}; this.movers = []; }
  part(parent, id, sys, ex, build, o = {}) { // ex: explode direction in parent's frame
    const g = new THREE.Group(); parent.add(g); build(g); bake(g);
    const p = { id, sys, g, ex: V(...ex), needs: o.needs || [], n: o.n, shell: o.shell, lab: o.lab, off: false, t: 0 };
    g.userData.part = p; this.parts.set(id, p); return p;
  }
  mover(g, fn) { const o = new THREE.Group(); o.userData.mover = true; g.add(o); this.movers.push([o, fn]); return o; }
  pin(name, parent, p, via = []) { this.term[name] = { parent, p: V(...p), via: via.map(a => V(...a)) }; }
  done() {
    shade(this.root);
    for (const t of Object.values(this.term)) { t.w = t.parent.localToWorld(t.p.clone()); t.viaW = t.via.map(a => t.parent.localToWorld(a.clone())); }
    for (const p of this.parts.values()) { p.box = new THREE.Box3().setFromObject(p.g); p.mid = p.box.getCenter(V()); }
  }
}
