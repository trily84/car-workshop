// Front of the car: one curved skin swept around the nose, with real openings for lamps, grille and wheels.
import { buildRear } from './rear.js';
import { badge } from './badge.js';
import { THREE, V, M, box, cyl, ring, lathe, extr, bolt, hose, connector, add, decal, X, Y, Z } from './kit.js';
const PI = Math.PI, each = (n, f) => Array.from({ length: n }, (_, i) => f(i)), std = o => new THREE.MeshPhysicalMaterial({ vertexColors: true, ...o });
const LENS = std({ color: 0xffffff, roughness: .03, transparent: true, opacity: .16, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), CHROME = std({ color: 0xf2f3f4, metalness: 1, roughness: .08 }), DARK = std({ color: 0x0c0d0e, roughness: .7, side: THREE.DoubleSide });
export const LED = std({ color: 0xf4f8ff, roughness: .25, emissive: 0xeaf3ff, emissiveIntensity: .25 }), BEAM = std({ color: 0x566872, roughness: .02, metalness: .35, clearcoat: 1, emissive: 0xfff3dc, emissiveIntensity: 0 }), AMBER = std({ color: 0xe88415, roughness: .3, clearcoat: 1 });
const TYRE = std({ color: 0x1c1c1d, roughness: .88 }), ALLOY = std({ color: 0xc4c8cc, metalness: .9, roughness: .26, clearcoat: .6 }), ROTOR = std({ color: 0xb8babc, metalness: 1, roughness: .34 });

const LOOKS = { // original shapes, not any maker's face. Points are [distance round the nose from the centre line, height]
  i4: { lamp: [[4.5, 1.75], [5.0, 2.75], [8.6, 3.15], [9.7, 3.05], [8.9, 2.1], [6.6, 1.6]], grille: [[-3.9, 1.95], [3.9, 1.95], [3.5, 1.2], [-3.5, 1.2]], bars: 3, low: [[-4.9, -.15], [4.9, -.15], [5.7, -1.95], [-5.7, -1.95]], spokes: 5 },
  i6: { lamp: [[4.2, 1.75], [4.4, 2.75], [8.4, 3.05], [9.6, 2.9], [9.0, 2.1], [6.8, 1.85]], grille: [[-3.3, 2.75], [3.3, 2.75], [3.65, 1.9], [2.7, .75], [-2.7, .75], [-3.65, 1.9]], mesh: 1, low: [[-4.4, -.5], [4.4, -.5], [5.5, -2.0], [-5.5, -2.0]], spokes: 10 },
  v6: { lamp: [[4.6, 1.5], [4.7, 2.85], [8.2, 3.15], [9.5, 2.95], [8.7, 1.95], [5.6, 1.35]], grille: [[-3.6, 2.7], [3.6, 2.7], [4.0, 1.3], [-4.0, 1.3]], bars: 5, low: [[-4.8, .1], [4.8, .1], [5.4, -1.9], [-5.4, -1.9]], spokes: 5 },
  v8: { lamp: [[5.0, .75], [5.0, 2.95], [8.0, 3.15], [9.0, 3.0], [8.7, 1.0], [7.4, .65]], grille: [[-4.3, 3.0], [4.3, 3.0], [4.4, .45], [3.8, .0], [-3.8, .0], [-4.4, .45]], mesh: 1, bars: 2, low: [[-4.5, -1.1], [4.5, -1.1], [4.9, -2.05], [-4.9, -2.05]], spokes: 6, r: 3.55 },
  v12: { lamp: [[4.3, 1.85], [4.5, 2.7], [8.6, 2.95], [9.4, 2.8], [8.8, 2.05], [6.6, 1.75]], grille: [[-3.5, 2.8], [3.5, 2.8], [3.2, .4], [-3.2, .4]], bars: 9, low: [[-4.7, -.7], [4.7, -.7], [5.6, -2.0], [-5.6, -2.0]], spokes: 10 }
};

export function buildFront(bay, c, P, F, back, tz) {
  const R = bay.root, L = LOOKS[bay.key], part = (id, sys, ex, f, o) => { const p = bay.part(R, id, sys, ex, f, o); p.g.userData.bright = true; return p; };
  const wr = L.r || 3.3, wy = L.r ? -.75 : -.9, wz = tz + .35, ground = wy - wr, WD = 8.95, z0 = 1.6, zN = F + 1.5, top = 3.9, bot = -2.75; bay.ground = ground;
  /* plan curve, measured by arc length from the centre line */
  const plan = [[0, 0, zN, 0, 1]]; for (let i = 1; i <= 240; i++) { const a = PI / 2 * (1 - i / 240), x = WD * Math.cos(a) ** (2 / 3), z = z0 + (zN - z0) * Math.sin(a) ** (2 / 3), q = plan.at(-1); plan.push([q[0] + Math.hypot(x - q[1], z - q[2]), x, z, 0, 0]); }
  for (let i = 1; i < 240; i++) { const a = plan[i - 1], b = plan[i + 1], l = Math.hypot(b[1] - a[1], b[2] - a[2]); plan[i][3] = -(b[2] - a[2]) / l; plan[i][4] = (b[1] - a[1]) / l; } plan[240][3] = 1;
  const sE = plan[240][0], at = s => { const u = Math.abs(s), e = Math.sign(s) || 1; if (u >= sE) return [e * WD, z0 - (u - sE), e, 0]; let lo = 0, hi = 240; while (hi - lo > 1) { const m = lo + hi >> 1; plan[m][0] <= u ? lo = m : hi = m; } const a = plan[lo], b = plan[hi], t = (u - a[0]) / (b[0] - a[0]), m = k => a[k] + (b[k] - a[k]) * t; return [e * m(1), m(2), e * m(3), m(4)]; };
  const inset = y => (y > .9 ? 1.1 * ((y - .9) / 3) ** 2.3 : .5 * ((.9 - y) / 3.6) ** 2) - .07 * Math.exp(-(((y - 2.25) / .2) ** 2)) * 0;
  const S = (s, y, off = 0) => { const [x, z, nx, nz] = at(s), fl = Math.max(0, 1 - Math.abs(Math.hypot(sW - Math.abs(s), y - wy) - ar) / .7) ** 2 * .16, d = off - inset(y) + fl; return [x + nx * d, y, z + nz * d]; };
  const ar = wr + .42, sW = sE + z0 - wz, sB = sW + ar + 1.9, seam = sW - ar - .28;
  /* signed distance to an opening; negative inside */
  const poly = (pts, r) => (s, y) => { let d = 1e9, inn = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], t = Math.max(0, Math.min(1, ((s - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); d = Math.min(d, Math.hypot(s - ax - t * (bx - ax), y - ay - t * (by - ay))); if ((ay > y) !== (by > y) && s < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn; } return (inn ? -d : d) - r; };
  const flip = p => p.map(([s, y]) => [-s, y]), fogP = [[6.7, -.75], [8.3, -.7], [8.5, -1.65], [7.0, -1.75]];
  const H = { lampR: poly(L.lamp, .12), lampL: poly(flip(L.lamp), .12), grille: poly(L.grille, .18), low: poly(L.low, .15), fogR: poly(fogP, .12), fogL: poly(flip(fogP), .12) }, arch = (s, y) => Math.min(Math.hypot(Math.abs(s) - sW, y - wy), y < wy ? Math.abs(Math.abs(s) - sW) : 99) - ar;
  const skin = (g, m, s0, s1, y0, y1, keep, off = 0, h = .1) => { // grid whose vertices snap onto the opening edges
    const nx = Math.ceil((s1 - s0) / h), ny = Math.ceil((y1 - y0) / h), pos = [], D = [], idx = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let s = s0 + (s1 - s0) * i / nx, y = y0 + (y1 - y0) * j / ny, d = keep(s, y); if (Math.abs(d) < h * .75) { for (let k = 0; k < 2; k++) { const e = .004, gx = (keep(s + e, y) - keep(s - e, y)) / 2 / e, gy = (keep(s, y + e) - keep(s, y - e)) / 2 / e, l = gx * gx + gy * gy || 1, q = keep(s, y); s -= q * gx / l; y -= q * gy / l; } y = Math.max(y0, Math.min(y1, y)); s = Math.max(s0, Math.min(s1, s)); d = 0; } D.push(d); pos.push(...S(s, y, off)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, q = a + nx + 1, r = q + 1; for (const t of [[a, b, q], [b, r, q]]) if (t.every(k => D[k] >= 0) && t.some(k => D[k] > 0)) idx.push(...t); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); geo.deleteAttribute('uv'); return add(g, geo, m);
  };
  const edge = (pts, r) => { const f = poly(pts, r), o = []; const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; for (let i = 0; i < 160; i++) { const a = i / 160 * PI * 2; let lo = 0, hi = 9; while (hi - lo > .002) { const m = (lo + hi) / 2; f(cx + Math.cos(a) * m, cy + Math.sin(a) * m) < 0 ? lo = m : hi = m; } o.push([cx + Math.cos(a) * lo, cy + Math.sin(a) * lo]); } return o; };
  const trim = (g, m, E, r, off) => hose(g, m, [...E, E[0], E[1]].map(([s, y]) => S(s, y, off)), r, { seg: 8, dens: 7 });
  const wall = (g, m, E, a, b) => { const pos = [], idx = []; E.forEach(([s, y], i) => { pos.push(...S(s, y, a), ...S(s, y, b)); const j = (i + 1) % E.length; idx.push(i * 2, i * 2 + 1, j * 2, j * 2, i * 2 + 1, j * 2 + 1); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); add(g, q, m); };
  const all = Object.values(H), solid = (s, y) => { let d = arch(s, y); for (const f of all) d = Math.min(d, f(s, y)); return d; };

  /* fenders, with the crowned top that meets the hood opening */
  part('fenders', 'body', [0, 0, 0], g => {
    for (const e of [-1, 1]) {
      skin(g, P, e > 0 ? seam + .03 : -sB, e > 0 ? sB : -seam - .03, bot, top, arch);
      const pos = [], idx = [], n = 90, m = 10; for (let i = 0; i <= n; i++) { const s = e * (7.0 + (sB - 7.0) * i / n), p = S(s, top), q = [e * 5.6, 4.36, Math.min(p[2], F - .25)]; for (let j = 0; j <= m; j++) { const t = j / m, b = 1 - (1 - t) ** 2; pos.push(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * b + .16 * Math.sin(PI * t), p[2] + (q[2] - p[2]) * t); if (i < n && j < m) { const a = i * (m + 1) + j; idx.push(a, a + 1, a + m + 1, a + m + 1, a + 1, a + m + 2); } } }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); add(g, q, P);
      const A = each(61, i => { const a = PI * (i / 60); return S(e * (sW - Math.cos(a) * ar), wy + Math.sin(a) * ar, -.02); }); hose(g, P, A, .08, { seg: 8 });
      const lin = []; const li = []; each(41, i => { const a = PI * (-.1 + 1.2 * i / 40); lin.push(e * 8.65, wy + Math.sin(a) * (ar + .02), wz - Math.cos(a) * (ar + .02), e * 5.75, wy + Math.sin(a) * (ar + .02), wz - Math.cos(a) * (ar + .02)); if (i < 40) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }); const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(lin, 3)); w.setIndex(li); w.computeVertexNormals(); add(g, w, DARK);
    }
  });
  part('undertray', 'body', [0, -4, 0], g => { // closes the car off below the nose and behind the wheels
    box(g, M.black, 10.5, .12, 2.4, [0, bot + .14, F - .9], Y, .04); each(5, i => box(g, M.black, 10, .1, .12, [0, bot + .06, F - 1.9 + i * .45], Y, .03));
  });
  /* bumper skin */
  part('front', 'body', [0, 0, 5], g => {
    skin(g, P, -seam, seam, bot, top, solid, 0, .09);
    const pos = [], idx = [], n = 80; for (let i = 0; i <= n; i++) { const p = S(-7 + 14 * i / n, top); pos.push(...p, Math.max(-5.6, Math.min(5.6, p[0])), 4.14 + .22 * Math.min(1, Math.abs(p[0]) / 5.6) ** 6, F - .25); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const m = M.plastic2.clone(); m.side = THREE.DoubleSide; add(g, q, m); each(8, i => cyl(g, M.satin, .13, .05, [-4.6 + i * 1.31, 4.14, F + .1]));
    if (bay.key !== 'v8') { const gt = Math.max(...L.grille.map(p => p[1])) + .2, y = Math.min(3.42, (gt + top) / 2), q = S(0, y, .015), u = S(0, y + .15), l = S(0, y - .15); badge(g, bay.key, Math.min(.46, (top - gt) * .44), q, [-Math.atan2(l[2] - u[2], .3), 0, 0]); }
    const lo = edge(L.low, .15); trim(g, M.plastic, lo, .07, -.02); wall(g, M.plastic, lo, 0, -.55);
    for (let s = -7; s <= 7; s += .42) for (const k of [-1, 1]) { let run = []; for (let t = -1.4; t <= 1.4; t += .1) { const a = s + k * t * .9, y = -1.2 + t; if (H.low(a, y) < .02) run.push(S(a, y, -.3)); } if (run.length > 2) hose(g, M.satin, run, .035, { seg: 5, dens: 2.5 }); }
    skin(g, DARK, -7, 7, -2.6, .4, (s, y) => .5 - H.low(s, y), -.95, .16);
    for (const e of [1, -1]) { const fp = e > 0 ? fogP : flip(fogP), E = edge(fp, .12); trim(g, M.plastic, E, .055, -.01); wall(g, M.plastic, E, 0, -.5); skin(g, DARK, e > 0 ? 6.4 : -8.8, e > 0 ? 8.8 : -6.4, -2, -.4, (s, y) => .12 - (e > 0 ? H.fogR : H.fogL)(s, y), -.46, .12);
      { const q = S(e * 7.65, -1.22, -.75); (bay.loc ??= {})['fog' + (e > 0 ? 1 : 2)] = q; } const p = S(e * 7.65, -1.22, -.35), [, , nx, nz] = at(e * 7.65), w = new THREE.Group(); w.position.set(...p); w.rotation.y = Math.atan2(nx, nz); g.add(w); ring(w, CHROME, .34, .05, [0, 0, .1]); cyl(w, BEAM, .33, .12, [0, 0, .06], Z); cyl(w, CHROME, .36, .2, [0, 0, -.05], Z); }
    hose(g, M.plastic, each(41, i => S((i / 20 - 1) * (seam - .3), bot + .06, .1)), .13, { seg: 8 }); // chin
    const pl = new THREE.Group(); pl.position.set(0, -.02 + (L.low[0][1] > -.3 ? -.75 : .0), zN + (L.low[0][1] > -.3 ? -.04 : .02)); g.add(pl); box(pl, M.plastic, 3.25, 1.62, .1, [0, 0, 0], Y, .04); const d = decal(3.05, 1.42, (x, a, b) => { x.fillStyle = '#f3f3ee'; x.fillRect(0, 0, a, b); x.strokeStyle = '#1d3f7a'; x.lineWidth = 8; x.strokeRect(12, 12, a - 24, b - 24); x.fillStyle = '#1d3f7a'; x.textAlign = 'center'; x.font = '700 124px Barlow,Arial'; x.fillText(c.name + ' ' + { i4: '250', i6: '300', v6: '350', v8: '570', v12: '540' }[bay.key], a / 2, b * .66); }); d.position.z = .06; pl.add(d); for (const e of [-1, 1]) bolt(pl, [e * 1.2, .6, .05], Z, .05);
  }, { lab: 1 });
  part('grille', 'body', [0, .6, 7], g => {
    if (bay.key === 'v8') badge(g, bay.key, .82, S(0, 1.62, .06));
    const E = edge(L.grille, .18); trim(g, CHROME, E, .085, .02); wall(g, M.satin, E, 0, -.4); const xs = Math.max(...L.grille.map(p => p[0])) + .3, y0 = Math.min(...L.grille.map(p => p[1])) - .2, y1 = Math.max(...L.grille.map(p => p[1])) + .2;
    const line = (f, n, m, r, off) => { let run = []; const out = () => { if (run.length > 2) hose(g, m, run, r, { seg: 6, dens: 3 }); run = []; }; for (let i = 0; i <= n; i++) { const [s, y] = f(i / n); H.grille(s, y) < .03 ? run.push(S(s, y, off)) : out(); } out(); };
    if (L.mesh) for (let s = -xs - 3; s < xs + 3; s += .34) for (const k of [-1, 1]) line(t => [s + k * t * (y1 - y0), y0 + t * (y1 - y0)], 40, M.satin, .04, -.22);
    if (L.bars) each(L.bars, i => line(t => [-xs + 2 * xs * t, y0 + .2 + (y1 - y0 - .4) * (i + 1) / (L.bars + 1)], 60, L.bars > 6 ? CHROME : M.satin, L.bars > 6 ? .035 : L.mesh ? .13 : .075, -.12)); if (!L.mesh) each(9, i => line(t => [(i - 4) * xs / 4.6, y0 + t * (y1 - y0)], 30, M.plastic, .03, -.24));
  }, { needs: ['front'], lab: 1 });

  /* headlamps */
  for (const e of [1, -1]) part('headlight' + (e > 0 ? 1 : 2), 'lamp', [e * 2.5, .4, 6], g => {
    const pts = e > 0 ? L.lamp : flip(L.lamp), f = e > 0 ? H.lampR : H.lampL, E = edge(pts, .12), s0 = Math.min(...pts.map(p => p[0])) - .2, s1 = Math.max(...pts.map(p => p[0])) + .2, y0 = Math.min(...pts.map(p => p[1])) - .2, y1 = Math.max(...pts.map(p => p[1])) + .2;
    skin(g, LENS, s0, s1, y0, y1, (s, y) => -f(s, y), 0, .1); wall(g, DARK, E, -.02, -1.0); skin(g, DARK, s0, s1, y0, y1, (s, y) => -f(s, y), -1.0, .14); trim(g, M.satin, E, .035, -.015);
    const inner = [.24, .78].map((_, q) => { const [a, , ] = [L.lamp[0]]; const s = e * (L.lamp[0][0] + 1.05 + q * 1.45), ys = []; for (let y = y0; y <= y1; y += .02) if (f(s, y) < 0) ys.push(y); return [s, (ys[0] + ys.at(-1)) / 2, Math.min(.56, (ys.at(-1) - ys[0]) / 2 - .1)]; });
    for (const [s, y, r] of inner) { const [, , nx, nz] = at(s), w = new THREE.Group(); w.position.set(...S(s, y, -.52)); w.rotation.y = Math.atan2(nx, nz) * .45; g.add(w);
      lathe(w, CHROME, [[r, .16], [r * 1.02, .1], [r * .96, 0], [r * .82, -.1], [r * .74, -.3]], [0, 0, 0], Z); ring(w, CHROME, r * .98, .025, [0, 0, .16]); cyl(w, M.satin, r * .78, .3, [0, 0, -.2], Z); add(w, new THREE.SphereGeometry(r * .72, 32, 20, 0, PI * 2, 0, PI / 2), BEAM, [0, 0, -.06], Z).scale.y = .62; ring(w, M.satin, r * .74, .03, [0, 0, -.03]); each(12, i => { const a = i / 12 * PI * 2; box(w, M.satin, r * .16, .02, .12, [Math.cos(a) * r * .86, Math.sin(a) * r * .86, .03], [0, 0, a], .005); }); }
    // light guide follows the lower edge of the lamp; amber signal at the outer end
    const low = E.filter(([s, y]) => y < (y0 + y1) / 2 && f(s, y + .16) < 0).sort((a, b) => a[0] - b[0]).map(([s, y]) => [s, y + .15]); if (low.length > 3) hose(g, LED, low.map(([s, y]) => S(s, y, -.2)), .06, { seg: 10 }); if (low.length > 3) hose(g, M.satin, low.map(([s, y]) => S(s, y - .06, -.3)), .11, { seg: 8 });
    const up = E.filter(([s, y]) => y > (y0 + y1) / 2 && Math.abs(s) > Math.abs(inner[1][0]) + .75 && f(s, y - .3) < 0).sort((a, b) => a[0] - b[0]).map(([s, y]) => [s, y - .28]); if (up.length > 3) hose(g, AMBER, up.map(([s, y]) => S(s, y, -.3)), .12, { seg: 10 });
    each(7, i => { const s = e * (Math.abs(inner[1][0]) + .8 + i * .2), y = (y0 + y1) / 2 + .1; if (f(s, y) < -.12) box(g, CHROME, .13, .13, .05, S(s, y, -.55), [0, e * .9, .78], .02); });
    const [bx, by, bz] = S(inner[0][0], inner[0][1], -1.5); box(g, M.satin, 1.6, 1.0, .9, [bx, by, bz], [0, e * .2, 0], .15); (bay.loc ??= {})['head' + (e > 0 ? 1 : 2)] = [bx + e * .55, by + .1, bz - .8]; cyl(g, M.satin, .4, .2, [bx, by, bz - .5], Z); connector(g, [bx + e * .55, by + .1, bz - .5], [-PI / 2, 0, 0], M.plastic, .9);
  }, { needs: ['front'], lab: e < 0 });

  /* wheels, brakes, suspension */
  const truck = bay.key === 'v8', zR = wz - { i4: 27.5, i6: 28.5, v6: 28.5, v8: 33, v12: 31 }[bay.key], tail = zR - (truck ? 11 : 9.8);
  for (const [id, e, wzz] of [[1, 1, wz], [2, -1, wz], [3, 1, zR], [4, -1, zR]]) {
    const at = (g, x) => { const w = new THREE.Group(); w.position.set(e * x, wy, wzz); w.rotation.y = e > 0 ? 0 : PI; g.add(w); return w; }; // local +X points outboard
    part('wheel' + id, 'body', [e * 5, 0, 0], g => { const w = at(g, 7.55), r = wr, rr = r * .68, b = 1.12, ax = [0, 0, -PI / 2];
      const pr = [[rr, -b + .12], [rr + .12, -b], [rr + .35, -b - .06], [r - .45, -b - .02], [r - .12, -b + .14], [r - .02, -b + .3]]; for (const q of [-.55, -.18, .18, .55]) pr.push([r, q - .06], [r - .1, q - .045], [r - .1, q + .045], [r, q + .06]); pr.push([r - .02, b - .3], [r - .12, b - .14], [r - .45, b + .02], [r - .62, b + .06], [r - .64, b + .03], [rr + .35, b + .06], [rr + .12, b], [rr, b - .12]); lathe(w, TYRE, pr, [0, 0, 0], ax, 96);
      each(72, i => { const a = i / 72 * PI * 2; for (const q of [-.78, .78]) { const k = new THREE.Group(); k.rotation.x = a; w.add(k); box(k, TYRE, .36, .07, .11, [q, r - .035, 0], [0, q * .4, 0], .015); } });
      lathe(w, ALLOY, [[rr - .02, -b + .1], [rr + .06, -b + .06], [rr + .03, -b + .3], [rr - .3, -.4], [rr - .3, .5], [rr - .08, b - .36], [rr + .08, b - .1], [rr + .1, b + .02], [rr + .03, b + .04], [rr - .06, b - .06], [rr - .12, b - .3], [rr - .34, .45], [rr - .34, -.4], [rr - .05, -b + .3]], [0, 0, 0], ax, 80);
      const n = L.spokes; each(n, i => { const k = new THREE.Group(); k.rotation.x = i / n * PI * 2; w.add(k); const wd = n > 6 ? .11 : .24; for (const q of n > 6 ? [0] : [-1, 1]) extr(k, ALLOY, [[.45, b - .52], [rr - .12, b - .2], [rr - .06, b - .42], [.45, b - .86]].map(([y, x]) => [x, y]), wd, [0, 0, q * (n > 6 ? 0 : .27) - wd / 2], [q * (n > 6 ? 0 : -.05), 0, 0], .04); });
      cyl(w, ALLOY, .66, .4, [b - .72, 0, 0], ax, .6, 48); cyl(w, M.satin, .27, .1, [b - .5, 0, 0], ax); ring(w, CHROME, .27, .025, [b - .45, 0, 0], [0, PI / 2, 0]); { const o = new THREE.Group(); o.position.set(b - .45, 0, 0); o.rotation.y = PI / 2; w.add(o); badge(o, bay.key, .19, [0, 0, 0]); } each(5, i => { const a = i / 5 * PI * 2; cyl(w, DARK, .1, .03, [b - .51, Math.cos(a) * .45, Math.sin(a) * .45], ax); cyl(w, CHROME, .07, .16, [b - .47, Math.cos(a) * .45, Math.sin(a) * .45], ax, .06, 6); });
      cyl(w, M.rubber, .04, .3, [b - .16, rr - .3, .1], [0, 0, -1.2], .035, 10);
      const d = decal(r * 2, r * 2, (x, S0) => { x.clearRect(0, 0, S0, S0); x.fillStyle = 'rgba(214,214,210,.8)'; x.font = '700 17px Barlow,Arial'; const t = { 5: 'P225/50R17  94V', 10: '245/40R19  98Y', 6: '275/55R20  113T' }[n], q = (r - .52) / r * S0 / 2; for (const o of [0, PI]) [...t].forEach((ch, i) => { x.save(); x.translate(S0 / 2, S0 / 2); x.rotate(o + (i - t.length / 2) * .062); x.fillText(ch, 0, -q); x.restore(); }); }); d.position.x = b + .075; d.rotation.y = PI / 2; w.add(d);
    }, { lab: id === 2 });
    part('disc' + id, 'brake', [e * 3, 0, 0], g => { const w = at(g, 7.05), ax = [0, 0, -PI / 2]; for (const q of [-.11, .11]) lathe(w, ROTOR, [[.75, q - .05], [1.72, q - .05], [1.72, q + .05], [.75, q + .05]], [0, 0, 0], ax, 72); each(36, i => { const k = new THREE.Group(); k.rotation.x = i / 36 * PI * 2; w.add(k); box(k, ROTOR, .14, .9, .05, [0, 1.2, 0], Y, .01); }); cyl(w, M.castDark, .78, .5, [.2, 0, 0], ax); cyl(w, M.steel, .3, .3, [.5, 0, 0], ax); each(5, i => { const a = i / 5 * PI * 2; cyl(w, M.steel, .055, .4, [.6, Math.cos(a) * .45, Math.sin(a) * .45], ax, .055, 10); });
      each(24, i => { const a = i / 24 * PI * 2, q = 1.0 + (i % 3) * .24; cyl(w, DARK, .045, .01, [.162, Math.cos(a) * q, Math.sin(a) * q], ax, .045, 10); });
      const k = new THREE.Group(); k.rotation.x = e > 0 ? -1.9 : 1.9; w.add(k); extr(k, bay.key === 'v8' || bay.key === 'i4' ? M.grey : M.red, [...each(13, i => { const a = -.42 + .84 * i / 12; return [Math.sin(a) * 1.95, Math.cos(a) * 1.95]; }), ...each(13, i => { const a = .42 - .84 * i / 12; return [Math.sin(a) * 1.12, Math.cos(a) * 1.12]; })], .8, [-.42, 0, 0], [0, PI / 2, 0], .06); for (const q of [-.32, .32]) bolt(k, [-.42, 1.5, q * 1.6], [0, 0, PI / 2], .08); hose(k, M.rubber, [[-.4, 1.6, 0], [-.9, 1.9, 0], [-1.3, 2.3, .2]], .06); }, { needs: ['wheel' + id] });
    if (id < 3) part('strut' + id, 'body', [e * 1.8, -.5, 0], g => { const A = V(e * 4.9, 2.9, tz + .05), B = V(e * 6.25, wy + .3, wz), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), A.clone().sub(B).normalize()), k = new THREE.Group(); k.position.copy(B); k.quaternion.copy(q); g.add(k); const len = A.distanceTo(B); cyl(k, M.black, .3, len * .55, [0, len * .28, 0]); cyl(k, CHROME, .12, len * .5, [0, len * .74, 0]); lathe(k, M.black, [[.3, 0], [.85, .02], [.92, .14], [.86, .08], [.3, .08]], [0, len * .42, 0]); const tn = 5.5; hose(k, M.red, each(90, i => { const t = i / 89; return [Math.cos(t * tn * 2 * PI) * .72, len * (.46 + .52 * t), Math.sin(t * tn * 2 * PI) * .72]; }), .1, { seg: 10, dens: 9 }); box(k, M.castDark, .7, 1.1, .8, [e * .2, -.2, 0], Y, .15);
      hose(g, M.black, [[e * 3.4, -2.0, wz - 1.4], [e * 5.0, wy - 1.0, wz - .5], [e * 6.4, wy - .95, wz]], .24, { flat: 1.4 }); hose(g, M.black, [[e * 3.4, -2.0, wz + 1.0], [e * 5.0, wy - 1.0, wz + .4], [e * 6.4, wy - .95, wz]], .2); cyl(g, M.steel, .17, 3.6, [e * 5.2, wy + .05, wz], X); hose(g, M.rubber, [[e * 5.5, wy + .05, wz], [e * 6.4, wy + .05, wz]], u => .28 + .2 * u, { ribs: 1, pitch: .14 }); }, { needs: ['wheel' + id, 'disc' + id] });
  }

  const plate = (x, a, b) => { x.fillStyle = '#f3f3ee'; x.fillRect(0, 0, a, b); x.strokeStyle = '#1d3f7a'; x.lineWidth = 8; x.strokeRect(12, 12, a - 24, b - 24); x.fillStyle = '#1d3f7a'; x.textAlign = 'center'; x.font = '700 124px Barlow,Arial'; x.fillText(c.name + ' ' + { i4: '250', i6: '300', v6: '350', v8: '570', v12: '540' }[bay.key], a / 2, b * .66); };
  bay.zR = zR; bay.geo = { wz, zR, wy, tail, F, L: bay.loc = bay.loc || {} }; buildRear(bay, c, P, { wz, zR, wy, wr, tail, ground, zF: at(sB)[1], WD, plate });
  /* hood, propped open */
  part('hood', 'body', [0, 6, -1], g => {
    const len = F + 1.0 - back - .1, k = new THREE.Group(), W = 5.55, ang = 1.0; k.position.set(0, 4.55, back + .15); k.rotation.x = -ang; g.add(k);
    const zy = (x, z) => { const u = Math.abs(x) / W, v = z / len; return [.34 * (1 - u * u) - .42 * Math.max(0, v - .72) ** 2 / .0784 + .06 * Math.max(0, 1 - Math.abs(u - .55 - .1 * (1 - v)) / .12), z - .75 * u ** 3 * v]; };
    const sheet = (m, off, a, b, z0, z1) => { const pos = [], idx = [], n = 60, q = 50; for (let i = 0; i <= n; i++) for (let j = 0; j <= q; j++) { const x = a + (b - a) * i / n, [y, z] = zy(x, z0 + (z1 - z0) * j / q); pos.push(x, y + off, z); if (i < n && j < q) { const c0 = i * (q + 1) + j; idx.push(c0, c0 + 1, c0 + q + 1, c0 + q + 1, c0 + 1, c0 + q + 2); } } const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setIndex(idx); t.computeVertexNormals(); return add(k, t, m); };
    sheet(P, 0, -W, W, 0, len); sheet(P, -.1, -W + .04, W - .04, .04, len - .04);
    const pt = (x, z, d) => { const [y, q] = zy(x, z); return [x, y - d, q]; }, rib = (p, w, m = P) => hose(k, m, p.map(([x, z]) => pt(x, z, .16)), w, { seg: 10 });
    const rim = [...each(13, i => [-W + .1, .1 + (len - .2) * i / 12]), ...each(20, i => [-W + .1 + (2 * W - .2) * (i + 1) / 20, len - .1]), ...each(12, i => [W - .1, len - .1 - (len - .2) * (i + 1) / 12]), ...each(19, i => [W - .1 - (2 * W - .2) * (i + 1) / 20, .1]), [-W + .1, .1], [-W + .1, .3]]; hose(k, P, rim.map(([x, z]) => pt(x, z, .05)), .09, { seg: 8, dens: 4 });
    const pad = M.rubber.clone(); pad.color.set(0x2b2b2c); // sound pad with quilted panels
    each(4, i => each(5, j => { const x = (i - 1.5) * 2.15, z = 1.9 + j * (len - 3.9) / 4, [y, q] = zy(x, z), w = box(k, pad, 2.05, .16, (len - 3.9) / 4 - .1, [x, y - .19, q], [0, 0, -x * .022], .07); return w; }));
    each(5, i => each(4, j => cyl(k, M.satin, .11, .05, pt((i - 2) * 2.1, 1.9 + (j + .5) * (len - 3.9) / 4, .27))));
    rib([[-4.9, .5], [-4.95, len * .5], [-4.6, len - .9]], .17); rib([[4.9, .5], [4.95, len * .5], [4.6, len - .9]], .17); rib([[-4.6, len - .9], [-2, len - .75], [2, len - .75], [4.6, len - .9]], .17); rib([[-4.8, .55], [0, .6], [4.8, .55]], .17);
    for (const x of [-3.3, -1.1, 1.1, 3.3]) rib([[x * 1.06, len - .8], [x, len - 1.6]], .1);
    const lt = pt(0, len - .72, .3); box(k, M.black, 1.1, .1, .6, lt, Y, .03); const st = new THREE.Group(); st.position.set(lt[0], lt[1] - .05, lt[2]); st.rotation.x = PI; k.add(st); hose(st, M.steel, [[-.22, 0, 0], [-.2, .35, 0], [0, .45, 0], [.2, .35, 0], [.22, 0, 0]], .06); // latch loop
    for (const e of [-1, 1]) { const h = pt(e * 5.0, .7, .25); box(k, M.black, .16, .3, 1.7, [e * 5.1, h[1], .6], Y, .04); hose(g, M.black, [[e * 5.1, 3.9, back + .9], [e * 5.1, 4.4, back + .35], [e * 5.1, 4.75, back + .25]], .11); bolt(g, [e * 5.1, 4.0, back + .85], [0, 0, -e * PI / 2], .09);
      const nozzle = pt(e * 2.4, 1.0, -.12); box(k, M.satin, .45, .12, .28, nozzle, Y, .05); }
    k.updateMatrix(); const hp = (x, z) => V(...pt(x, z, .3)).applyMatrix4(k.matrix); const strut = (a, b, r) => { const m = a.clone().lerp(b, .52); hose(g, M.satin, [a, a.clone().lerp(m, .5), m], r, { seg: 12 }); hose(g, CHROME, [m.clone().lerp(a, .1), b], r * .5, { seg: 10 }); };
    if (/i6|v12/.test(bay.key)) for (const e of [-1, 1]) strut(V(e * 5.35, 4.1, back + 2.6), hp(e * 5.05, 5.2), .15); else { hose(g, M.steel, [V(-5.2, 4.15, F - .5), hp(-4.7, len * .62)], .07, { seg: 8 }); cyl(g, M.rubber, .11, 1.0, V(-5.2, 4.15, F - .5).lerp(hp(-4.7, len * .62), .35).toArray(), [-.52, 0, 0]); }
    bay.hood = { p: V(0, 4.55, back + .15), n: V(0, Math.cos(ang), -Math.sin(ang)) }; // outer face normal
  }, { lab: 1 });
}
