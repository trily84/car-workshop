// The engine itself, built once and configured twice.
// Local frame: crank along Z, belt end +Z, intake side +X, exhaust side -X, crank centre y=0.
import { THREE, V, M, box, cyl, ring, lathe, extr, bolt, hose, connector, pulley, hull, add, decal, X, Y, Z } from './kit.js';
const PI = Math.PI, D = PI / 180, each = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function buildEngine(bay, E, c) {
  // n = cylinders per bank. A V engine is two banks tilted about the crank, sharing one crankcase.
  const { n, s, turbo, vee } = c, N = c.order.length, h = n * s / 2 + .25, zc = i => ((n - 1) / 2 - i) * s;
  const hf = h + (vee ? .22 : 0), dy = c.dy || 0; // room for two chains; taller deck keeps 60 degree banks apart
  const P = (id, sys, ex, f, o) => bay.part(E, id, sys, ex, f, o);
  const throwR = .47, rod = 1.5 + dy;
  const banks = c.banks.map((b, k) => { // b.tilt: degrees toward +X; b.I: which side of the bank the intake ports are on
    const tiltG = new THREE.Group(), B = new THREE.Group(); tiltG.rotation.z = -b.tilt * D; tiltG.position.z = vee ? (k ? -.13 : .13) : 0; B.position.y = dy; tiltG.add(B); E.add(tiltG); E.updateMatrixWorld(true);
    const a = b.tilt * D, z0 = tiltG.position.z;
    return { ...b, B, suf: k ? '2' : '', z0, fire: i => c.order.indexOf(b.cyl[i]) * 720 / N, at: ([x, y, z]) => [x * Math.cos(a) + (y + dy) * Math.sin(a), -x * Math.sin(a) + (y + dy) * Math.cos(a), z + z0] };
  });
  const allCoils = b => b.cyl.map(q => 'coil' + q), sufs = id => banks.map(b => id + b.suf);

  /* ---- moving parts ---- */
  P('crank', 'mech', [0, -3.2, 0], g => {
    const k = bay.mover(g, (o, th) => o.rotation.z = -th * D);
    for (let i = 0; i <= n; i++) cyl(k, M.steel, .3, .24, [0, 0, (n / 2 - i) * s], Z);
    each(n, i => {
      const pins = banks.map(b => (b.tilt - b.fire(i)) * D);
      pins.forEach((a, q) => cyl(k, M.steel, .25, vee ? .27 : s * .42, [Math.sin(a) * throwR, Math.cos(a) * throwR, zc(i) + banks[q].z0], Z));
      if (vee && Math.cos(pins[0] - pins[1]) < .99) extr(k, M.castDark, hull(pins.map(a => [Math.sin(a) * throwR, Math.cos(a) * throwR, .27]), 0), .05, [0, 0, zc(i) - .025], Y, .01); // web between split pins
      for (const e of [-1, 1]) { const a = pins[e > 0 || !vee ? 0 : 1], w = new THREE.Group(); w.position.z = zc(i) + e * s * .29; w.rotation.z = -a; k.add(w);
        extr(w, M.castDark, [[-.28, .72], [.28, .72], [.42, .1], [.72, -.35], [.5, -.78], [0, -.9], [-.5, -.78], [-.72, -.35], [-.42, .1]], s * .1, [0, 0, -s * .05], Y, .02); }
    });
    cyl(k, M.steel, .26, h * 2 + 1.1 + (hf - h), [0, 0, .2 + (hf - h) / 2], Z);
    cyl(k, M.castDark, 1.35, .16, [0, 0, -h - .28], Z, 1.35, 64);
    for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; box(k, M.steel, .07, .1, .14, [Math.cos(a) * 1.38, Math.sin(a) * 1.38, -h - .28], [0, 0, a - PI / 2], .01); }
  }, { needs: ['pan', ...sufs('pistons')] });
  for (const b of banks) { const { B, I, suf, fire, cyl: num } = b, P = (id, sys, ex, f, o) => bay.part(B, id, sys, ex, f, o); // everything in here is in the bank's own tilted frame
  P('pistons' + suf, 'mech', [0, 4.6, 0], g => each(n, i => {
    const pos = th => { const f = (th - fire(i)) * D, x = Math.sin(f) * throwR, y = Math.cos(f) * throwR; return [x, y - dy, y - dy + Math.sqrt(rod * rod - x * x)]; };
    const pis = bay.mover(g, (o, th) => o.position.set(0, pos(th)[2], zc(i)));
    lathe(pis, M.alu, [[.26, -.26], [.405, -.26], [.41, .06], [.38, .06], [.38, .09], [.41, .09], [.41, .14], [.38, .14], [.38, .17], [.41, .17], [.41, .22], [.385, .22], [.385, .245], [.41, .245], [.41, .32], [.3, .32], [.24, .28], [0, .28]], [0, 0, 0], Y);
    cyl(pis, M.steel, .11, .7, [0, 0, 0], Z);
    const rd = bay.mover(g, (o, th) => { const [x, y, t] = pos(th); o.position.set(x, y, zc(i)); o.rotation.z = Math.atan2(x, t - y); });
    ring(rd, M.castDark, .33, .085, [0, 0, 0]); ring(rd, M.castDark, .16, .055, [0, rod, 0]);
    extr(rd, M.castDark, [[-.16, .3], [.16, .3], [.09, rod - .15], [-.09, rod - .15]], .1, [0, 0, -.05], Y, .02);
    for (const e of [-1, 1]) cyl(rd, M.steel, .05, .5, [e * .36, 0, 0], Y, .05, 8);
    const fl = bay.mover(g, (o, th) => { const f = (((th - fire(i)) % 720) + 720) % 720; o.visible = bay.running && f < 70; o.scale.setScalar(1 - f / 90); });
    const m = new THREE.Mesh(new THREE.SphereGeometry(.38, 20, 12), FLASH); m.position.set(0, 2.38, zc(i)); m.scale.y = .45; fl.add(m);
  }), { needs: ['head' + suf] });
  P('cams' + suf, 'mech', [0, 5.6, 0], g => {
    for (const [sx, pk] of [[1, 470], [-1, 250]]) {
      const k = bay.mover(g, (o, th) => { o.position.set(I * sx * .65, 3.32, 0); o.rotation.z = -th / 2 * D; });
      cyl(k, M.steel, .13, h * 2 - .1, [0, 0, 0], Z);
      each(n, i => { for (const e of [-1, 1]) { const w = new THREE.Group(); w.position.z = zc(i) + e * .2; w.rotation.z = -(180 - (fire(i) + pk) / 2) * D; k.add(w);
        extr(w, M.steel, each(40, j => { const a = j / 40 * PI * 2, d = Math.max(0, Math.cos(a)), r = .2 + .12 * d * d * d; return [Math.sin(a) * r, Math.cos(a) * r]; }), .14, [0, 0, -.07], Y, .01); } });
    }
  }, { needs: ['cover' + suf, 'chain' + suf] });
  P('valves' + suf, 'mech', [0, 5, 0], g => each(n, i => { for (const [sx, pk] of [[1, 470], [-1, 250]]) for (const e of [-1, 1]) {
    const tilt = I * sx * -.2, o0 = [I * sx * .23, 2.32, zc(i) + e * .2];
    const v = bay.mover(g, (o, th) => { let f = (((th - fire(i) - pk) % 720) + 1080) % 720 - 360; const l = Math.abs(f) < 115 ? .11 * Math.cos(f / 115 * PI / 2) ** 2 : 0; o.position.set(o0[0] - Math.sin(-tilt) * l, o0[1] - Math.cos(tilt) * l, o0[2]); o.rotation.z = tilt; });
    lathe(v, sx > 0 ? M.steel : M.hot, [[0, 0], [.17, 0], [.175, .03], [.07, .1], [.032, .22], [.032, .9], [0, .9]], [0, 0, 0], Y, 24);
    const sp = new THREE.Group(); sp.position.set(...o0); sp.rotation.z = tilt; g.add(sp);
    hose(sp, M.steel, each(50, j => [Math.cos(j * .75) * .1, .4 + j * .0088, Math.sin(j * .75) * .1]), .015, { seg: 6, dens: 34 }); cyl(sp, M.steel, .12, .05, [0, .86, 0]);
  } }), { needs: ['cams' + suf] });
  const cz = turbo ? -h - .06 : h + .1 + (vee ? (suf ? .13 : .02) - b.z0 : 0); // chain at the back on the six, at the front on the four
  P('chain' + suf, 'mech', [0, 0, turbo ? -1.6 : 2.6], g => {
    const C = [[0, -dy, .3], [.65, 3.32, .56], [-.65, 3.32, .56]];
    extr(g, M.castDark, hull(C, .04), .09, [0, 0, cz - .045], Y, 0, [hull(C, -.03)]);
    const loop = hull(C, .005); let acc = 0; for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (acc < L) { const t = acc / L; cyl(g, M.steel, .035, .13, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, cz], Z, .035, 8); acc += .1; } acc -= L; }
    C.forEach(([x, y, r], j) => { const k = bay.mover(g, (o, th) => { o.position.set(x, y, cz); o.rotation.z = -th * D / (j ? 2 : 1); }); cyl(k, M.steel, r - .02, .08, [0, 0, 0], Z, r - .02, j ? 36 : 18); if (j) { cyl(k, M.cast, .3, .22, [0, 0, .0], Z); bolt(k, [0, 0, .11], Z, .07); } });
    hose(g, M.plastic2, [[1.0, .7, cz], [1.22, 1.8, cz], [1.2, 2.9, cz]], .07); hose(g, M.plastic2, [[-.72, .9, cz], [-1.05, 1.9, cz], [-1.2, 2.9, cz]], .07);
  }, { needs: turbo ? ['cover'] : ['tcover'] });
  }

  /* ---- castings ---- */
  const W = 1.32;
  P('block', 'mech', [0, 0, 0], g => {
    if (vee) {
      for (const b of banks) { const w = new THREE.Group(); w.rotation.z = -b.tilt * D; w.position.set(...b.at([0, 0, 0])); g.add(w); const o = -b.I;
        extr(w, M.cast, [[-1.17, -h], [1.17, -h], [1.17, h], [-1.17, h]], 1.75, [0, 2.2, 0], [PI / 2, 0, 0], .05, each(n, i => each(36, j => [Math.cos(j / 36 * PI * 2) * .43, zc(i) + Math.sin(j / 36 * PI * 2) * .43])));
        each(n, i => { add(w, new THREE.CylinderGeometry(.43, .43, 1.8, 40, 1, true), BORE, [0, 1.32, zc(i)]); cyl(w, M.zinc, .2, .06, [o * 1.24, 1.35, zc(i)], X); cyl(w, M.castDark, .14, .08, [o * 1.24, 1.35, zc(i)], X); });
        each(n + 1, i => box(w, M.cast, .16, 1.5, .1, [o * 1.25, 1.3, (n / 2 - i) * s], Y, .03)); box(w, M.cast, .2, .12, h * 2, [o * 1.24, .62, 0], Y, .03); }
      box(g, M.cast, 2.5, 1.5, h * 2, [0, -.02, 0], Y, .12); extr(g, M.cast, [[-.75, .4], [.75, .4], [.5, vee === 90 ? 1.35 : 1.6], [-.5, vee === 90 ? 1.35 : 1.6]], h * 2 - .1, [0, 0, -h + .05], Y, .02);
      for (const e of [-1, 1]) { each(n + 1, i => box(g, M.cast, .14, 1.2, .1, [e * 1.28, -.1, (n / 2 - i) * s], Y, .03)); box(g, M.cast, .2, .12, h * 2, [e * 1.28, -.66, 0], Y, .03);
        box(g, M.cast, .5, .6, .7, [e * 1.45, -.1, -.2], Y, .1); each(4, k => bolt(g, [e * 1.7, -.1 + (k & 1 ? .2 : -.2), -.2 + (k & 2 ? .22 : -.22)], [0, 0, -e * PI / 2], .07)); }
      return;
    }
    const bore = each(n, i => each(36, j => [Math.cos(j / 36 * PI * 2) * .43, zc(i) + Math.sin(j / 36 * PI * 2) * .43]));
    extr(g, M.cast, [[-W + .15, -h], [W - .15, -h], [W - .15, h], [-W + .15, h]], 1.75, [0, .42, 0], [PI / 2, 0, 0], .05, bore).position.y = 2.2;
    each(n, i => add(g, new THREE.CylinderGeometry(.43, .43, 1.8, 40, 1, true), BORE, [0, 1.32, zc(i)]));
    for (const e of [-1, 1]) {
      box(g, M.cast, .16, 1.25, h * 2, [e * (W + .06), -.1, 0]);
      box(g, M.cast, .3, .14, h * 2 + .1, [e * (W - .02), .5, 0]); box(g, M.cast, .26, .12, h * 2 + .1, [e * (W - .02), -.66, 0]);
      each(n + 1, i => box(g, M.cast, .16, 1.5, .1, [e * (W - .02), 1.28, (n / 2 - i) * s], Y, .03));
      each(n, i => { cyl(g, M.zinc, .2, .06, [e * (W - .08), 1.3, zc(i)], X); cyl(g, M.castDark, .14, .08, [e * (W - .08), 1.3, zc(i)], X); });
      each(n * 2 + 1, i => bolt(g, [e * (W + .12), -.62, (n - i) * s / 2], Z.map((_, k) => k == 2 ? -e * PI / 2 : 0), .06));
      box(g, M.cast, .5, .75, .7, [e * (W + .2), .75, h * .3], Y, .1); each(4, k => bolt(g, [e * (W + .45), .75 + (k & 1 ? .24 : -.24), h * .3 + (k & 2 ? .22 : -.22)], [0, 0, -e * PI / 2], .07));
    }
  }, { shell: 1, lab: 1 });
  P('pan', 'mech', [0, -2.2, 0], g => {
    box(g, M.black, 2.75, .1, h * 2 + .1, [0, -.78, 0], Y, .03);
    box(g, M.castDark, 2.4, .5, h * 2 - .1, [0, -1.02, 0], Y, .18); box(g, M.black, 2.2, .7, h * 1.05, [0, -1.45, -h * .3], Y, .2);
    each(n * 2 + 1, i => { for (const e of [-1, 1]) bolt(g, [e * 1.3, -.83, (n - i) * s / 2], [PI, 0, 0], .055); });
    bolt(g, [1.08, -1.55, -h * .3], [0, 0, -PI / 2], .11, M.brass);
  }, { shell: 1 });
  for (const b of banks) { const { B, I, suf, cyl: num } = b, P = (id, sys, ex, f, o) => bay.part(B, id, sys, ex, f, o);
  P('head' + suf, 'mech', [0, 3.1, 0], g => {
    box(g, M.black, 2.62, .05, h * 2 + .06, [0, 2.23, 0], Y, .01);
    box(g, M.cast, 2.5, 1.1, h * 2 + .04, [0, 2.82, 0], Y, .08); box(g, M.cast, 2.72, .12, h * 2 + .12, [0, 3.36, 0], Y, .03);
    each(n, i => {
      box(g, M.cast, .22, .72, s * .8, [I * 1.3, 2.84, zc(i)], Y, .1); box(g, M.cast, .22, .62, s * .74, [-I * 1.3, 2.74, zc(i)], Y, .1);
      cyl(g, M.black, .22, .02, [I * 1.42, 2.85, zc(i)], X); cyl(g, M.black, .2, .02, [-I * 1.42, 2.74, zc(i)], X);
      for (const e of [-1, 1]) { bolt(g, [I * 1.4, 2.85 + e * .27, zc(i) + e * s * .3], [0, 0, -I * PI / 2], .06); bolt(g, [-I * 1.4, 2.74 + e * .24, zc(i) + e * s * .28], [0, 0, I * PI / 2], .06, M.hot); }
      for (const e of [-1, 1]) box(g, M.cast, .1, .8, .07, [e * 1.26, 2.82, zc(i) + s / 2], Y, .02);
    });
  }, { needs: ['cover' + suf, 'intake', turbo ? 'turbo' : 'exhaust' + suf, 'cams' + suf], shell: 1 });
  }
  P('tcover', 'mech', [0, 0, 1.9], g => {
    if (vee) { // one casting across both banks
      const L = banks.find(b => b.tilt < 0), q = (b, x, y) => b.at([x, y, 0]).slice(0, 2), z = hf + .14, K = banks.find(b => b.tilt > 0);
      const o = [[-1.42, -.7], [1.42, -.7], q(K, 1.3, .9), q(K, 1.38, 3.42), q(K, -1.3, 3.42), [0, vee === 90 ? 2.5 : 3.1], q(L, 1.3, 3.42), q(L, -1.38, 3.42), q(L, -1.3, .9)];
      extr(g, M.cast, o, .16, [0, 0, z], Y, .05); ring(g, M.cast, .5, .07, [0, 0, z + .2]); cyl(g, M.rubber, .4, .06, [0, 0, z + .22], Z); box(g, M.cast, 2.7, .75, .3, [0, -.32, h + .1], Y, .04);
      for (const b of banks) { const w = new THREE.Group(); w.rotation.z = -b.tilt * D; w.position.z = z; g.add(w); for (const x of [-.8, 0, .8]) box(w, M.cast, .08, 2.0 + dy, .1, [x, 2.1 + dy / 2, .23], Y, .03); for (const y of [1.5, 2.5]) box(w, M.cast, 2.3, .08, .09, [0, y + dy, .22], Y, .03);
        for (const e of [-1, 1]) { cyl(w, M.cast, .34, .2, [e * .65, 3.05 + dy, .2], Z); connector(w, [e * .65, 3.05 + dy, .34], Z, M.plastic, .8); } }
      o.forEach((a, i) => { const b = o[(i + 1) % o.length], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .62)); for (let k = 0; k < m; k++) bolt(g, [(a[0] + (b[0] - a[0]) * k / m) * .97, a[1] + (b[1] - a[1]) * k / m - .02, z + .21], Z, .065); });
      return;
    }
    const o = [[-1.42, -.7], [1.42, -.7], [1.5, .4], [1.35, 1.6], [1.38, 3.42], [-1.38, 3.42], [-1.35, 1.6], [-1.5, .4]], z = h + .14;
    extr(g, M.cast, o, .16, [0, 0, z], Y, .05);
    for (const [x, a] of [[-.95, .06], [.95, -.06], [0, 0]]) box(g, M.cast, .09, 2.4, .1, [x, 1.9, z + .24], [0, 0, a], .03);
    for (const y of [.95, 2.4, 3.1]) box(g, M.cast, 2.5, .08, .09, [0, y, z + .23], Y, .03);
    ring(g, M.cast, .5, .07, [0, 0, z + .2]); cyl(g, M.rubber, .4, .06, [0, 0, z + .22], Z);
    o.forEach((a, i) => { const b = o[(i + 1) % 8], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .62)); for (let k = 0; k < m; k++) bolt(g, [(a[0] + (b[0] - a[0]) * k / m) * .96, (a[1] + (b[1] - a[1]) * k / m) * .99 + .01, z + .21], Z, .065); });
    if (!turbo) for (const e of [-1, 1]) { cyl(g, M.cast, .34, .2, [e * .65, 3.05, z + .2], Z); connector(g, [e * .65, 3.05, z + .34], Z, M.plastic, .8); }
  }, { needs: ['belt', 'crankpulley', 'waterpump'], shell: 1 });

  /* ---- valve cover, coils, plugs ---- */
  for (const b of banks) { const { B, I, suf, cyl: num } = b, P = (id, sys, ex, f, o) => bay.part(B, id, sys, ex, f, o);
  P('cover' + suf, 'mech', [0, 2.6, 0], g => {
    const m = turbo ? M.plastic : c.cover || M.castDark, L = h * 2 + .3;
    box(g, m, 2.74, .16, L, [0, 3.5, 0], Y, .05);
    for (const e of [-1, 1]) { extr(g, m, each(25, j => { const a = PI * j / 24; return [Math.cos(a) * .56, Math.sin(a) * .5]; }), L - .3, [e * .72, 3.52, -L / 2 + .15], Y, .06);
      each(n * 2 + 1, i => extr(g, m, each(17, j => { const a = PI * (.08 + .84 * j / 16); return [Math.cos(a) * .64, Math.sin(a) * .56]; }).concat(each(17, j => { const a = PI * (.92 - .84 * j / 16); return [Math.cos(a) * .5, Math.sin(a) * .44]; })), .035, [e * .72, 3.53, (n - i) * s / 2 * .97 - .017], Y, .01)); }
    box(g, m, .8, .24, L - .1, [0, 3.62, 0], Y, .05);
    each(n, i => { ring(g, m, .27, .05, [0, 3.75, zc(i)], [PI / 2, 0, 0]); cyl(g, M.satin, .24, .03, [0, 3.75, zc(i)]); }); // dark plug wells
    each(n + 1, i => { for (const e of [-1, 1]) { cyl(g, m, .12, .18, [e * 1.33, 3.52, (n / 2 - i) * s]); bolt(g, [e * 1.33, 3.61, (n / 2 - i) * s], Y, .065); } });
    if (!vee) hose(g, M.rubber, [[1.0, 3.9, -h * .8], [1.25, 4.15, -h * .8], [1.75, 4.05, -h * .72], [2.1, 3.6, -h * .62]], .085, { clamps: 1 });
    if (turbo) { box(g, M.plastic2, .5, .09, 2.6, [-.72, 4.09, -h * .35], Y, .04); }
  }, { needs: allCoils(b), shell: 1, lab: !suf });
  if (!suf) P('oilcap', 'mech', [0, 1.4, 0], g => {
    const p = [.72, 4.02, h * .72]; cyl(g, M.plastic, .27, .2, p); cyl(g, M.satin, .36, .14, [p[0], p[1] + .15, p[2]], Y, .34); box(g, M.satin, .6, .13, .12, [p[0], p[1] + .27, p[2]], Y, .04);
    each(16, i => { const a = i / 16 * PI * 2; cyl(g, M.satin, .03, .13, [p[0] + Math.cos(a) * .355, p[1] + .15, p[2] + Math.sin(a) * .355], Y, .03, 8); });
    const d = decal(.4, .15, (x, w, H) => { x.fillStyle = '#f2c230'; x.font = `700 ${H * .8}px Barlow,Arial`; x.textAlign = 'center'; x.fillText(c.oil, w / 2, H * .78, w); }); d.position.set(p[0], p[1] + .225, p[2] + .19); d.rotation.x = -PI / 2; g.add(d);
  });
  if (!vee) P('dipstick', 'mech', [.3, 2.2, 0], g => {
    const z = -h * .5, x = turbo ? 1.55 : 1.55; hose(g, M.steel, [[x - .1, .2, z], [x + .12, 1.4, z], [x + .02, 2.9, z + .1], [x + .05, 3.95, z + .15]], .045);
    ring(g, M.yellow, .13, .04, [x + .05, 4.18, z + .15], [0, PI / 2, 0]); cyl(g, M.yellow, .07, .14, [x + .05, 4.0, z + .15]);
  });
  each(n, i => {
    const z = zc(i), id = num[i];
    P('coil' + id, 'spark', [0, 1.9, 0], g => {
      box(g, M.satin, .5, .3, .58, [0, 3.98, z], Y, .07); box(g, turbo ? M.red : M.plastic2, .34, .05, .34, [0, 4.14, z + .06], Y, .02);
      box(g, M.satin, .3, .24, .3, [.36, 3.96, z], Y, .04); connector(g, [.5, 3.97, z], [0, 0, -PI / 2], M.plastic, .8);
      box(g, M.satin, .24, .1, .24, [-.32, 3.9, z - .12], Y, .04); bolt(g, [-.34, 3.95, z - .12], Y, .06);
      cyl(g, M.plastic, .15, .5, [0, 3.6, z]); cyl(g, M.rubber, .12, .75, [0, 3.0, z], Y, .14); cyl(g, M.rubber, .15, .12, [0, 3.74, z]);
    }, { lab: id == 1 });
    P('plug' + id, 'spark', [0, 1.15, 0], g => {
      const p = [0, 2.32, z];
      lathe(g, M.ceramic, [[0, .74], [.035, .74], [.05, .7], [.05, .62], [.062, .6], [.062, .56], [.055, .54], [.065, .5], [.065, .46], [.075, .4], [.08, .34], [0, .34]], p, Y, 24);
      cyl(g, M.steel, .035, .1, [0, 2.32 + .77, z], Y, .035, 16); cyl(g, M.steel, .115, .13, [0, 2.32 + .28, z], Y, .115, 6); cyl(g, M.steel, .1, .06, [0, 2.32 + .37, z]);
      cyl(g, M.copper, .1, .02, [0, 2.32 + .2, z]); each(11, k => ring(g, M.steel, .06, .012, [0, 2.32 + .185 - k * .018, z], [PI / 2, 0, 0])); cyl(g, M.steel, .058, .2, [0, 2.32 + .09, z]);
      cyl(g, M.ceramic, .03, .05, [0, 2.31, z]); cyl(g, M.steel, .012, .05, [0, 2.28, z], Y, .012, 8); hose(g, M.steel, [[.05, 2.33, z], [.055, 2.27, z], [.03, 2.245, z], [-.012, 2.245, z]], .013, { seg: 8, dens: 80 });
    }, { needs: ['coil' + id] });
    bay.pin('coil' + id, B, [.76, 3.97, z], vee ? [[.98, 4.16, z - .1], [.98, 4.16, -h - .1], [.8, 4.3, -h - .5]] : []);
  });
  }

  /* ---- fuel ---- */
  for (const b of banks) { const { B, I, suf, cyl: num } = b, P = (id, sys, ex, f, o) => bay.part(B, id, sys, ex, f, o);
  const inj = turbo ? i => [1.3, 2.5, zc(i) + s * .5] : i => [I * 1.72, 3.28, zc(i)];
  P('rail' + suf, 'fuel', turbo ? [2.2, .6, 0] : [I * 1.6, 2.2, 0], g => {
    const x = turbo ? 1.62 : I * 1.88, y = turbo ? 2.62 : 3.72;
    cyl(g, turbo ? M.steel : M.alu, .11, h * 2 - .7, [x, y, 0], Z); for (const e of [-1, 1]) cyl(g, M.steel, .14, .1, [x, y, e * (h - .37)], Z, .14, 6);
    each(3, i => { box(g, M.steel, .12, .22, .24, [x - I * .1, y - .12, (i - 1) * h * .62], Y, .03); bolt(g, [x - I * .14, y + .02, (i - 1) * h * .62 + .06], Y, .055); });
    if (!vee) { box(g, M.satin, .2, .16, .16, [x + .1, y, h * .55], Y, .03); connector(g, [x + .2, y, h * .55], [0, 0, -PI / 2], M.plastic, .7); }
    if (turbo) hose(g, M.steel, [[x, y, -h + .4], [x + .05, y + .2, -h + .1], [1.5, 3.5, -h + .05], [1.42, 3.9, -h * .74], [1.3, 4.06, -h * .74]], .05);
    else if (vee) hose(g, M.rubber, [[x, y, -h + .4], [x, y, -h - .1], [x - I * .2, y + .1, -h - .6], [x - I * .6, y - .8, -h - 1.0]], .07);
    else hose(g, M.rubber, [[x, y, -h + .4], [x + .05, y - .05, -h - .2], [1.2, 3.4, -h - .9], [-.8, 2.8, -h - 1.0], [-2.6, 1.9, -h - .8]], .07);
  }, { needs: turbo || vee ? ['intake'] : [], lab: !turbo && !suf });
  each(n, i => {
    P('injector' + num[i], 'fuel', turbo ? [1.5, .3, 0] : [I * .9, 1.5, 0], g => {
      const p = inj(i), k = new THREE.Group(); k.position.set(...p); k.rotation.z = turbo ? -1.1 : -.35 * I; g.add(k);
      cyl(k, M.green, .1, .14, [0, -.18, 0]); cyl(k, M.steel, .075, .3, [0, -.3, 0]); cyl(k, M.plastic2, .12, .28, [0, .02, 0]); cyl(k, M.steel, .09, .14, [0, .22, 0]); cyl(k, M.orange, .105, .05, [0, .32, 0]);
      connector(k, [.12, .08, 0], [0, 0, -1.2], turbo ? M.plastic : M.grey, .62);
    }, { needs: ['rail' + suf] });
    const p = inj(i), z0 = i => zc(i) - .1; bay.pin('inj' + num[i], B, [p[0] + .35, p[1] + .12, p[2]], turbo ? [[1.62, 3.4, p[2]]] : vee ? [[I * 1.95, 3.98, z0(i)], [I * 1.95, 3.98, -h - .1], [I * 1.6, 4.3, -h - .6]] : []);
  });
  }
  if (turbo) P('hpfp', 'fuel', [.6, 2.2, -.5], g => {
    const p = [1.05, 3.95, -h * .74]; cyl(g, M.steel, .3, .42, p); cyl(g, M.alu, .24, .2, [p[0], p[1] + .3, p[2]]); ring(g, M.steel, .27, .03, [p[0], p[1] + .2, p[2]], [PI / 2, 0, 0]); box(g, M.steel, .85, .08, .3, [p[0], p[1] - .2, p[2]], Y, .04);
    for (const e of [-1, 1]) bolt(g, [p[0] + e * .35, p[1] - .16, p[2]], Y, .065); box(g, M.satin, .2, .2, .3, [p[0] - .02, p[1], p[2] - .36], Y, .03); cyl(g, M.steel, .1, .12, [p[0] + .33, p[1] + .1, p[2]], X, .1, 6);
    hose(g, M.rubber, [[p[0], p[1] + .4, p[2]], [p[0] + .05, p[1] + .55, p[2] - .25], [p[0] - .3, p[1] + .3, p[2] - .9], [-1.2, 3.6, -h - .9]], .07);
  }, { lab: 1 });

  /* ---- intake ---- */
  const vy = c.plenum || 0; // plenum height for a V engine
  P('intake', 'air', vee ? [0, 3.6, 0] : [2.7, 1.2, 0], g => {
    if (vee) { // runners cross over the valley to a central plenum
      const L = h * 2 - .2;
      box(g, M.plastic, 1.9, .95, L, [0, vy, 0], Y, .3); each(7, i => box(g, M.plastic, 1.96, 1.0, .06, [0, vy, (i - 3) * L / 7.4], Y, .3)); for (const e of [-.5, 0, .5]) box(g, M.plastic, .07, .08, L * .86, [e, vy + .48, 0], Y, .03);
      for (const b of banks) { const f = b.at([b.I * 1.46, 2.85, 0]), sg = Math.sign(b.tilt);
        each(n, i => { const z = zc(i) + b.z0, q = b.at([b.I * 1.75, 2.98, 0]); hose(g, M.plastic, [[f[0], f[1], z], [q[0], q[1], z], [sg * (vee === 90 ? .15 : .1), (q[1] + vy) / 2, z], [-sg * .1, vy - .3, z]], .25, { seg: 24 });
          const w = new THREE.Group(); w.position.set(f[0], f[1], z); w.rotation.z = -b.tilt * D; g.add(w); box(w, M.plastic, .12, .72, s * .84, [0, 0, 0], Y, .05); }); }
      cyl(g, M.plastic, .42, .5, [0, vy, L / 2 + .1], Z); return;
    }
    if (turbo) {
      const L = h * 2 - 1.5, x = 2.55, y = 3.05;
      box(g, M.plastic, 1.35, 1.25, L, [x, y, -.25], Y, .2);
      each(9, i => box(g, M.plastic, 1.4, 1.3, .06, [x, y, -.25 + (i - 4) * L / 9.4], Y, .2));
      box(g, M.cast, 1.15, .16, L * .8, [x, y + .68, -.25], Y, .05); each(12, i => box(g, M.cast, 1.05, .1, .05, [x, y + .78, -.25 + (i - 5.5) * L * .066], Y, .02));
      for (const e of [-1, 1]) each(4, i => bolt(g, [x + e * .5, y + .75, -.25 + (i - 1.5) * L * .24], Y, .06));
      each(n, i => { hose(g, M.plastic, [[1.44, 2.85, zc(i)], [1.8, 2.92, zc(i) * .96 - .02], [2.1, 3.0, zc(i) * .86 - .1]], .27, { seg: 24 }); box(g, M.plastic, .12, .7, s * .82, [1.46, 2.85, zc(i)], Y, .05); });
      for (const e of [-1, 1]) cyl(g, M.plastic, .15, .4, [x + .3 * e, y + .1, -.25 - L / 2 - .15], Z);
      cyl(g, M.cast, .42, .3, [x, y, -.25 + L / 2 + .12], Z);
    } else {
      cyl(g, M.plastic, .52, h * 2 - .5, [2.7, 2.35, 0], Z); for (const e of [-1, 1]) add(g, new THREE.SphereGeometry(.52, 32, 16), M.plastic, [2.7, 2.35, e * (h - .27)]).scale.z = .35;
      each(n, i => { const z = zc(i); hose(g, M.plastic, [[1.44, 2.84, z], [1.75, 3.0, z], [2.2, 3.32, z], [2.75, 3.4, z], [3.2, 3.05, z], [3.28, 2.5, z], [3.0, 2.1, z]], .29, { seg: 28, dens: 14 });
        for (const e of [-.14, 0, .14]) hose(g, M.plastic, [[1.95, 3.42, z + e], [2.35, 3.64, z + e], [2.85, 3.66, z + e], [3.35, 3.32, z + e], [3.55, 2.8, z + e], [3.5, 2.3, z + e]], .03, { seg: 8 });
        box(g, M.plastic, .12, .74, s * .84, [1.46, 2.85, z], Y, .05); for (const e of [-1, 1]) bolt(g, [1.53, 2.85 + e * .3, z + e * s * .33], [0, 0, -PI / 2], .06); });
      each(n - 1, i => box(g, M.plastic, .9, .07, s * .5, [2.7, 3.25, zc(i) - s / 2], [0, 0, -.1], .02));
      cyl(g, M.plastic, .42, .4, [2.7, 2.35, -h - .02], Z);
    }
  }, { needs: ['throttle', ...(turbo || vee ? [] : ['rail'])], lab: 1 });
  const tz = vee ? h + .45 : turbo ? h - .56 : -h - .5, tx = vee ? 0 : turbo ? 2.55 : 2.7, ty = vee ? vy : turbo ? 3.05 : 2.35, fr = turbo || vee;
  P('throttle', 'air', [vee ? 0 : 1.2, 1.4, fr ? 1.8 : -1.8], g => {
    ring(g, M.alu, .37, .1, [tx, ty, tz]); cyl(g, M.black, .33, .02, [tx, ty, tz], [PI / 2 + .12, 0, 0]);
    add(g, new THREE.CylinderGeometry(.46, .46, .42, 40, 1, true), M.alu, [tx, ty, tz], Z); add(g, new THREE.CylinderGeometry(.35, .35, .42, 40, 1, true), BORE, [tx, ty, tz], Z);
    for (const a of [45, 135, 225, 315]) { const q = [tx + Math.cos(a * D) * .52, ty + Math.sin(a * D) * .52, tz]; cyl(g, M.alu, .12, .3, q, Z); bolt(g, [q[0], q[1], tz + (fr ? .15 : -.15)], [fr ? PI / 2 : -PI / 2, 0, 0], .065); }
    cyl(g, M.steel, .06, 1.05, [tx, ty, tz], X); box(g, M.satin, .3, .75, .5, [tx + .62, ty - .05, tz], Y, .07); cyl(g, M.satin, .2, .5, [tx + .55, ty - .42, tz], Z); connector(g, [tx + .72, ty + .3, tz], [0, 0, 0], M.plastic, .85);
  }, { needs: ['duct'], lab: 1 });
  bay.pin('throttle', E, [tx + .72, ty + .6, tz], vee ? [[.78, ty + .56, tz - .6], [.78, ty + .56, -h]] : []);

  /* ---- belt drive ---- */
  const bz = hf + .72, F = vee ? { crank: [0, 0, .72], ac: [-1.95, -.5, .48], alt: [2.05, -.3, .27], ten: [1.25, 1.25, .32], pump: [0, 1.75, .46] } : { crank: [0, 0, .72], ac: [1.95, -.45, .48], alt: [2.05, 1.32, .27], ten: [.95, 1.98, .32], pump: [-.4, 1.72, .46] };
  P('crankpulley', 'mech', [0, 0, 3.2], g => { const k = bay.mover(g, (o, th) => { o.position.set(0, 0, bz); o.rotation.z = -th * D; }); pulley(k, .72, .34, [0, 0, 0], M.black, 6); ring(k, M.rubber, .57, .03, [0, 0, .16]); }, { needs: ['belt'] });
  P('belt', 'mech', [0, .3, 4.2], g => { const C = Object.values(F); extr(g, M.rubber, hull(C, .05), .27, [0, 0, bz - .135], Y, 0, [hull(C, -.015)]); }, { lab: 1 });
  P('tensioner', 'mech', [0, .6, 2.9], g => {
    const [x, y, r] = F.ten; const k = bay.mover(g, (o, th) => { o.position.set(x, y, bz); o.rotation.z = -th * D * .72 / r; }); pulley(k, r, .3, [0, 0, 0], M.satin, 1);
    extr(g, M.cast, hull([[x, y, .15], [x - .15, y - .7, .28]], 0), .14, [0, 0, bz - .36], Y, .03); cyl(g, M.cast, .34, .3, [x - .15, y - .7, bz - .25], Z); bolt(g, [x - .15, y - .7, bz - .1], Z, .09);
  }, { needs: ['belt'] });
  P('waterpump', 'cool', [-1, .4, 2.9], g => {
    const [x, y, r] = F.pump; const k = bay.mover(g, (o, th) => { o.position.set(x, y, bz); o.rotation.z = -th * D * .72 / r; }); pulley(k, r, .3, [0, 0, 0], M.steel, 5);
    lathe(g, M.cast, [[0, 0], [.62, 0], [.62, .12], [.5, .16], [.3, .24], [.24, .42], [0, .42]], [x, y, hf + .2], Z); each(6, i => { const a = i * PI / 3 + .3; bolt(g, [x + Math.cos(a) * .55, y + Math.sin(a) * .55, hf + .32], Z, .06); });
    cyl(g, M.black, .035, .02, [x, y - .26, hf + .5], Z);
  }, { needs: ['belt'], lab: 1 });
  P('alternator', 'charge', [1.4, .5, 2.6], g => {
    const [x, y] = F.alt, z0 = hf + .3, zz = z0 - 1.25;
    const k = bay.mover(g, (o, th) => { o.position.set(x, y, bz); o.rotation.z = -th * D * .72 / .27; }); pulley(k, .27, .32, [0, 0, 0], M.steel, 5);
    cyl(g, M.castDark, .6, .46, [x, y, zz + .62], Z, .6, 48); each(30, i => { const a = i / 30 * PI * 2; box(g, M.castDark, .05, .04, .44, [x + Math.cos(a) * .6, y + Math.sin(a) * .6, zz + .62], [0, 0, a], .01); });
    for (const [zp, e] of [[zz + 1.0, 1], [zz + .24, -1]]) { // vented end frames over copper windings
      ring(g, M.copper, .42, .11, [x, y, zp - e * .02]); each(14, i => { const a = i / 14 * PI * 2; box(g, M.alu, .34, .07, .1, [x + Math.cos(a) * .44, y + Math.sin(a) * .44, zp + e * .14], [0, 0, a], .02); }); ring(g, M.alu, .6, .06, [x, y, zp - e * .06]); ring(g, M.alu, .57, .06, [x, y, zp + e * .12]); cyl(g, M.alu, .26, .2, [x, y, zp + e * .14], Z); }
    each(4, i => { const a = i * PI / 2 + .6; cyl(g, M.steel, .045, 1.05, [x + Math.cos(a) * .66, y + Math.sin(a) * .66, zz + .62], Z, .045, 10); cyl(g, M.alu, .1, .2, [x + Math.cos(a) * .64, y + Math.sin(a) * .64, zz + 1.02], Z); });
    box(g, M.satin, .6, .5, .2, [x, y + .05, zz - .02], Y, .06); cyl(g, M.copper, .06, .26, [x + .32, y + .3, zz - .08], Z, .06, 12); cyl(g, M.red, .12, .1, [x + .32, y + .3, zz - .02], Z); connector(g, [x - .15, y + .2, zz - .1], [-PI / 2, 0, 0], M.plastic, .75);
    for (const e of [-1, 1]) { box(g, M.alu, .3, .32, .3, [x + (e < 0 ? -.55 : 0), y + (e < 0 ? .45 : -.68), zz + 1.02], Y, .1); }
    bay.pin('altB', E, [x + .32, y + .3, zz - .22], vee ? [[2.9, .2, zz + .9], [3.6, 1.6, zz + 1.0], [3.9, 3.6, zz + .4]] : [[1.75, 2.9, zz - .3]]); bay.pin('altL', E, [x - .15, y + .2, zz - .35], vee ? [[2.8, .3, zz + .8], [3.5, 1.7, zz + .9], [3.8, 3.7, zz + .3]] : [[1.7, 2.9, zz - .4]]);
  }, { needs: ['belt'], lab: 1 });
  P('ac', 'mech', [vee ? -1.6 : 1.6, -.9, 2.2], g => {
    const [x, y] = F.ac, z0 = hf + .3, q = Math.sign(x); const k = bay.mover(g, (o, th) => { o.position.set(x, y, bz); o.rotation.z = -th * D * .72 / .48; }); pulley(k, .48, .32, [0, 0, 0], M.steel, 5); cyl(k, M.black, .3, .06, [0, 0, .15], Z);
    cyl(g, M.cast, .5, 1.5, [x, y, z0 - .7], Z); cyl(g, M.cast, .54, .12, [x, y, z0 - .25], Z); cyl(g, M.cast, .54, .12, [x, y, z0 - 1.05], Z); each(5, i => { const a = i / 5 * PI * 2; cyl(g, M.steel, .05, .9, [x + Math.cos(a) * .52, y + Math.sin(a) * .52, z0 - .65], Z, .05, 8); });
    box(g, M.cast, .5, .3, .5, [x, y + .5, z0 - 1.05], Y, .06); hose(g, M.alu, [[x + q * .1, y + .6, z0 - 1.1], [x + q * .75, y + .75, z0 - 1.1], [x + q * 1.0, y + .3, z0 - .3], [x + q * 1.0, y + .2, z0 + .7]], .09); connector(g, [x - .1, y + .6, z0 - .3], Y, M.plastic, .7);
  }, { needs: ['belt'] });

  /* ---- starter, filter, sensors ---- */
  P('starter', 'start', [2.2, -.9, 0], g => {
    const x = vee ? 1.85 : 1.92, y = vee ? -.62 : .12, z = -h + .72;
    cyl(g, M.black, .41, 1.05, [x, y, z + .3], Z, .41, 40); cyl(g, M.cast, .43, .14, [x, y, z + .86], Z); lathe(g, M.cast, [[0, 0], [.46, 0], [.46, .3], [.36, .62], [.2, .7], [0, .7]], [x, y, z - .2], [-PI / 2, 0, 0]);
    for (const a of [.6, 3.74]) cyl(g, M.steel, .035, 1.2, [x + Math.cos(a) * .4, y + Math.sin(a) * .4, z + .32], Z, .035, 8);
    cyl(g, M.black, .23, .75, [x + .1, y + .6, z + .1], Z); cyl(g, M.satin, .23, .12, [x + .1, y + .6, z + .52], Z);
    for (const [dx, dy] of [[-.06, .1], [-.06, -.1]]) { cyl(g, M.copper, .045, .2, [x + .1 + dx, y + .6 + dy, z + .66], Z, .045, 10); cyl(g, M.steel, .08, .05, [x + .1 + dx, y + .6 + dy, z + .66], Z, .08, 6); }
    box(g, M.copper, .06, .32, .04, [x + .04, y + .36, z + .68], Y, .01); box(g, M.satin, .1, .1, .1, [x + .22, y + .6, z + .6], Y, .02); box(g, M.cast, .9, .4, .16, [x, y, z - .3], Y, .08);
    bay.pin('starterB', E, [x + .04, y + .7, z + .78], vee ? [[1.9, .9, -h - .6], [1.5, 2.6, -h - .8]] : [[1.72, 2.2, z + .7]]); bay.pin('starterS', E, [x + .22, y + .6, z + .68], vee ? [[2.0, .9, -h - .5], [1.6, 2.6, -h - .7]] : [[1.8, 2.2, z + .55]]);
  }, { lab: 1 });
  P('oilfilter', 'mech', [1.7, -.6, 0], g => {
    if (turbo) { const p = [1.75, .75, .2]; cyl(g, M.plastic, .4, .8, [p[0] + .1, p[1] + .5, p[2]]); each(20, i => { const a = i / 20 * PI * 2; box(g, M.plastic, .05, .55, .05, [p[0] + .1 + Math.cos(a) * .4, p[1] + .6, p[2] + Math.sin(a) * .4], [0, -a, 0], .01); }); cyl(g, M.plastic, .2, .16, [p[0] + .1, p[1] + .98, p[2]], Y, .2, 6); box(g, M.cast, .7, .4, .9, [1.65, p[1], p[2]], Y, .1); }
    else if (vee) { cyl(g, M.satin, .39, .95, [-1.1, -1.35, h - .55], [0, 0, -.35]); cyl(g, M.cast, .44, .14, [-1.25, -.9, h - .55], [0, 0, -.35]); }
    else { cyl(g, M.satin, .39, .95, [1.98, .3, .55], X); add(g, new THREE.SphereGeometry(.39, 32, 12), M.satin, [2.45, .3, .55]).scale.x = .3; each(14, i => { const a = i / 14 * PI * 2; box(g, M.satin, .2, .1, .04, [2.4, .3 + Math.cos(a) * .37, .55 + Math.sin(a) * .37], [a, 0, 0], .015); }); cyl(g, M.cast, .44, .14, [1.5, .3, .55], X); }
  });
  const sensor = (id, sys, ex, p, r, pin, via, needs = []) => { P(id, sys, ex, g => { const k = new THREE.Group(); k.position.set(...p); k.rotation.set(...r); g.add(k); cyl(k, M.satin, .1, .3, [0, .1, 0]); cyl(k, M.brass, .13, .08, [0, -.03, 0], Y, .13, 6); box(k, M.satin, .2, .06, .4, [0, .06, .12], Y, .02); bolt(k, [0, .09, .24], Y, .045); connector(k, [0, .28, 0], Y, M.plastic, .7); }, { needs }); bay.pin(pin, E, V(0, .55, 0).applyEuler(new THREE.Euler(...r)).add(V(...p)).toArray(), via); };
  sensor('cranksensor', 'sensor', [1.3, -.6, 0], vee ? [-1.35, -.2, -h + .4] : [1.5, .25, h - .35], [0, 0, vee ? PI / 2 : -PI / 2], 'ckp', vee ? [[-1.9, .6, -h - .5], [-1.4, 2.6, -h - .8]] : [[1.95, 1.6, h - 1.6], [1.65, 3.0, h - 1.6]]);
  sensor('camsensor', 'sensor', [0, 1.2, .6], vee ? banks[1].at([0, 3.86, -h + .1]) : [-.72, 4.02, h - .35], vee ? [0, 0, -banks[1].tilt * D] : Y, 'cmp', []);
  sensor('knock', 'sensor', [1.2, -.3, 0], vee ? [0, vee === 90 ? 1.45 : 1.72, -.2] : [1.4, 1.75, -s * .5], vee ? Y : [0, 0, -PI / 2], 'knock', vee ? [[0, vee === 90 ? 2.3 : 2.5, -h - .3]] : [[1.75, 2.6, -s * .5]], ['intake']);
  P('thermostat', 'cool', [-1, 1, 1.2], g => {
    const ff = turbo || vee, p = vee ? [-.05, 2.62, hf + .4] : turbo ? [-.9, 3.0, h + .45] : [-1.75, 2.75, h - .35]; cyl(g, M.cast, .42, .3, p, ff ? Z : X); cyl(g, M.cast, .27, .55, [p[0] - (ff ? 0 : .3), p[1] + (ff ? .1 : 0), p[2] + (ff ? .3 : 0)], ff ? Z : X);
    for (const e of [-1, 1]) bolt(g, ff ? [p[0] + e * .36, p[1], p[2] + .15] : [p[0] - .15, p[1], p[2] + e * .36], ff ? Z : [0, 0, PI / 2], .07);
    cyl(g, M.brass, .1, .16, [p[0], p[1] + .45, p[2]], Y, .1, 6); connector(g, [p[0], p[1] + .56, p[2]], Y, M.green, .7);
    bay.pin('ect', E, [p[0], p[1] + .85, p[2]], vee ? [[-1.4, 3.9, hf + 1.2], [-3.4, 4.1, hf + .9], [-5.1, 4.5, hf - .2]] : []);
  }, { lab: 1 });

  /* ---- exhaust side ---- */
  const o2 = (id, p, r, pin, via) => { P(id, 'sensor', [-1.6, 1.6, 0], g => { const k = new THREE.Group(); k.position.set(...p); k.rotation.set(...r); g.add(k); cyl(k, M.steel, .13, .12, [0, .08, 0], Y, .13, 6); cyl(k, M.steel, .085, .5, [0, .32, 0]); cyl(k, M.steel, .06, .3, [0, -.1, 0]); cyl(k, M.rubber, .075, .12, [0, .6, 0]); }); bay.pin(pin, E, V(0, .66, 0).applyEuler(new THREE.Euler(...r)).add(V(...p)).toArray(), via); };
  if (turbo) {
    const T = [-2.35, 2.0, .35];
    P('turbo', 'air', [-2.6, 1.5, 0], g => {
      each(n, i => { const z = zc(i), e = T[2] - .55 + (i < 3 ? .12 : -.12); hose(g, M.iron, [[-1.45, 2.74, z], [-1.8, 2.72, z * .92], [-2.05, 2.6, z * .55 + e * .45], [-2.25, 2.35, e]], .2, { seg: 20 }); box(g, M.iron, .1, .56, s * .78, [-1.47, 2.74, z], Y, .04); });
      const vol = (z, R, r0, r1, m, dir) => { hose(g, m, each(26, j => { const a = -PI / 2 + dir * j / 25 * PI * 2; const q = R + .09 * j / 25; return [T[0] + Math.cos(a) * q, T[1] + Math.sin(a) * q, z]; }), u => r0 + (r1 - r0) * u, { seg: 24, dens: 16 }); cyl(g, m, R + .05, .34, [T[0], T[1], z], Z); };
      vol(T[2] - .55, .48, .14, .3, M.iron, 1); vol(T[2] + .75, .5, .13, .29, M.cast, 1);
      cyl(g, M.cast, .27, .8, [T[0], T[1], T[2] + .1], Z); cyl(g, M.castDark, .5, .08, [T[0], T[1], T[2] + .42], Z); cyl(g, M.iron, .5, .1, [T[0], T[1], T[2] - .22], Z); each(8, i => { const a = i * PI / 4; bolt(g, [T[0] + Math.cos(a) * .44, T[1] + Math.sin(a) * .44, T[2] + .37], [-PI / 2, 0, 0], .045); });
      add(g, new THREE.CylinderGeometry(.4, .4, .45, 40, 1, true), M.cast, [T[0], T[1], T[2] + 1.12], Z); add(g, new THREE.CylinderGeometry(.35, .33, .44, 40, 1, true), BORE, [T[0], T[1], T[2] + 1.13], Z); ring(g, M.cast, .375, .035, [T[0], T[1], T[2] + 1.34]);
      const w = bay.mover(g, (o, th) => { o.position.set(T[0], T[1], T[2] + 1.0); o.rotation.z = -th * D * 3.7; }); cyl(w, M.alu, .06, .2, [0, 0, .06], Z); each(10, i => { const a = i / 10 * PI * 2; box(w, M.alu, .28, .015, .16, [Math.cos(a) * .18, Math.sin(a) * .18, 0], [.6 * Math.cos(a), .6 * Math.sin(a), a], .005); });
      cyl(g, M.cast, .27, .55, [T[0] + .02, T[1] - .75, T[2] + .75], Y); // compressor outlet
      box(g, M.satin, .42, .42, .6, [T[0] - .75, T[1] + .35, T[2] + .3], Y, .08); connector(g, [T[0] - .75, T[1] + .55, T[2] + .3], Y, M.plastic, .7); cyl(g, M.steel, .035, .9, [T[0] - .72, T[1] + .05, T[2] - .2], Z, .035, 8);
      hose(g, M.steel, [[T[0], T[1] + .27, T[2] + .1], [T[0] + .1, T[1] + .75, T[2] + .1], [-1.7, 2.95, .3], [-1.35, 2.3, .6]], .045); hose(g, M.steel, [[T[0] + .05, T[1] - .27, T[2] + .1], [-2.1, 1.2, .4], [-1.4, .6, .45]], .1);
    }, { lab: 1, needs: ['duct', 'cat'] });
    P('cat', 'air', [-2.4, -.6, -1.6], g => {
      const z = T[2] - 1.0; hose(g, M.hot, [[T[0], T[1], z + .1], [T[0], T[1], z - .15], [T[0] - .05, T[1] - .1, z - .4]], .42, { seg: 32 }); ring(g, M.steel, .44, .07, [T[0], T[1], z + .1]);
      const k = new THREE.Group(); k.position.set(T[0] - .05, T[1] - .35, z - 1.15); k.rotation.x = -.35; g.add(k); lathe(k, M.hot, [[.38, -.85], [.55, -.6], [.6, -.5], [.6, .5], [.55, .6], [.38, .85]], [0, 0, 0], Z); for (const e of [-1, 0, 1]) ring(k, M.hot, .6, .025, [0, 0, e * .42]);
      hose(g, M.hot, [[T[0] - .05, T[1] - .65, z - 1.95], [-2.2, .8, -h - 1.1], [-1.9, -.4, -h - 2], [-1.6, -1.2, -h - 3]], .34, { seg: 24 });
      box(g, M.shield, .06, 1.3, 1.6, [T[0] - .72, T[1] - .3, z - .9], [0, 0, .06], .03);
    }, { lab: 1 });
    o2('o2up', [T[0] - .1, T[1] + .38, T[2] - 1.35], [0, 0, .25], 'o2up', [[-2.6, 3.7, -2.0]]); o2('o2down', [T[0], T[1] - .55, T[2] - 3.1], [0, 0, .5], 'o2down', [[-2.7, 3.2, -3.0]]);
  } else if (vee) {
    for (const b0 of banks) { const b = c.mid ? { ...banks.find(q => q !== b0), suf: b0.suf } : b0, sg = Math.sign(b.tilt), q3 = p => c.mid ? [-p[0], p[1], -p[2]] : p, fx = c.mid ? -1 : 1, turn = g => { if (!c.mid) return g; const r = new THREE.Group(); r.rotation.y = PI; g.add(r); return r; }, p0 = b.at([-b.I * 1.46, 2.74, 0]), X0 = p0[0] + sg * .55, y0 = p0[1] - 1.0, zr = -h * .55;
      P('exhaust' + b.suf, 'air', [fx * sg * 2.4, -.4, 0], g => { g = turn(g);
        each(n, i => { const z = zc(i) + b.z0; hose(g, M.hot, [p0.slice(0, 2).concat(z), [p0[0] + sg * .32, p0[1] - .22, z], [X0 + sg * .05, p0[1] - .62, z - .2], [X0, y0, z * .8 + zr * .35 - .2]], .19, { seg: 20 }); const w = new THREE.Group(); w.position.set(p0[0], p0[1], z); w.rotation.z = -b.tilt * D; g.add(w); box(w, M.hot, .1, .54, s * .8, [0, 0, 0], Y, .04); });
        hose(g, M.hot, [[X0, y0, h * .72], [X0, y0, 0], [X0, y0, -h * .7], [X0 - sg * .05, y0 - .25, -h - .1]], u => .2 + .1 * u, { seg: 24 });
        const sh = [[.18, .1], [.62, -.05], [.82, -.6], [.76, -.6], [.57, -.12], [.18, .04]].map(q => [p0[0] + sg * q[0], p0[1] + q[1] + .3]); extr(g, M.shield, sg > 0 ? sh.reverse() : sh, h * 1.5, [0, 0, -h * .75], Y, .01);
      }, { needs: ['cat' + b.suf], lab: !b.suf });
      P('cat' + b.suf, 'air', [fx * sg * 1.8, -1.6, -.8 * fx], g => { g = turn(g); const w = new THREE.Group(); w.position.set(X0 - sg * .1, y0 - .75, -h - .85); w.rotation.x = -.55; g.add(w); lathe(w, M.hot, [[.32, -.8], [.5, -.55], [.55, -.45], [.55, .45], [.5, .55], [.32, .85]], [0, 0, 0], Z); for (const e of [-.36, 0, .36]) ring(w, M.hot, .55, .025, [0, 0, e]);
        hose(g, M.hot, [[X0 - sg * .12, y0 - 1.15, -h - 1.5], [X0 - sg * .4, y0 - 1.45, -h - 2.1], [sg * 1.6, -1.7, -h - 3]], .3, { seg: 20 }); }, { lab: !b.suf });
      o2('o2up' + b.suf, q3([X0 + sg * .22, y0 + .1, -h + .15]), [0, 0, -sg * .9 * fx], 'o2up' + b.suf, [q3([sg * 3.3, 3.2, -h - .4])]); o2('o2down' + b.suf, q3([X0 + sg * .15, y0 - .95, -h - 1.45]), [0, 0, -sg * .9 * fx], 'o2down' + b.suf, [q3([sg * 3.5, 2.2, -h - 1.2]), q3([sg * 3.0, 3.4, -h - .9])]);
    }
  } else {
    P('exhaust', 'air', [-2.6, 1.0, 0], g => {
      each(n, i => { const z = zc(i); hose(g, M.hot, [[-1.46, 2.74, z], [-1.85, 2.68, z * .95], [-2.1, 2.3, z * .6], [-2.15, 1.75, z * .22]], .2, { seg: 22 }); box(g, M.hot, .1, .56, s * .78, [-1.47, 2.74, z], Y, .04); }); lathe(g, M.hot, [[.3, -.35], [.42, .05], [.5, .3], [.46, .42]], [-2.15, 1.5, 0]);
      const sh = [[-1.62, 3.12], [-2.1, 3.1], [-2.5, 2.75], [-2.62, 2.1], [-2.56, 2.1], [-2.44, 2.7], [-2.08, 3.03], [-1.62, 3.05]]; extr(g, M.shield, sh, h * 1.5, [0, 0, -h * .75], Y, .01); each(4, i => bolt(g, [-1.85, 3.13, (i - 1.5) * h * .42], Y, .07, M.hot));
    }, { needs: ['cat'], lab: 1 });
    P('cat', 'air', [-2.4, -1.4, 0], g => { lathe(g, M.hot, [[.32, -.95], [.55, -.65], [.6, -.55], [.6, .5], [.55, .6], [.34, .9]], [-2.15, .3, 0]); for (const y of [-.45, 0, .42]) ring(g, M.hot, .6, .025, [-2.15, .3 + y, 0], [PI / 2, 0, 0]); hose(g, M.hot, [[-2.15, -.6, 0], [-2.2, -1.1, 0], [-2.8, -1.4, 0], [-4.4, -1.4, .1]], .28, { seg: 24 }); }, { lab: 1 });
    o2('o2up', [-2.55, 1.55, .15], [0, 0, 1.0], 'o2up', [[-2.9, 3.2, -.4], [-1.6, 4.0, -.9]]); o2('o2down', [-2.5, -.85, .05], [0, 0, 1.0], 'o2down', [[-3.0, .8, -1.0], [-2.7, 3.3, -1.4], [-1.6, 4.0, -1.7]]);
  }

  /* ---- transmission ---- */
  P('trans', 'mech', [0, -1, -2.4], g => {
    const z = -h - .15; const long = turbo || vee; lathe(g, M.cast, long ? [[0, 0], [1.75, 0], [1.75, .14], [1.55, .2], [1.45, .7], [1.05, 1.5], [1.0, 3.4], [.8, 3.6], [0, 3.6]] : [[0, 0], [1.7, 0], [1.7, .14], [1.55, .2], [1.45, .9], [1.3, 1.1], [1.25, 2.4], [1.0, 2.75], [0, 2.75]], [0, 0, z], [-PI / 2, 0, 0], 40);
    each(long ? 12 : 11, i => { const a = i / 12 * PI * 2, w = new THREE.Group(); w.rotation.z = a; g.add(w); box(w, M.cast, .09, .5, long ? 1.2 : 2.0, [0, long ? 1.35 : 1.2, z - (long ? .8 : 1.35)], long ? [.34, 0, 0] : [.06, 0, 0], .03); bolt(w, [0, 1.62, z + .0], [-PI / 2, 0, 0], .08); });
    if (!long) { cyl(g, M.cast, 1.0, 1.5, [-1.1, -.75, z - .95], Z); cyl(g, M.steel, .28, 1.4, [-1.1, -.75, z - 2.2], Z); cyl(g, M.black, .18, .9, [.2, 1.45, z - 1.5]); box(g, M.black, 1.6, .16, 1.4, [1.15, .2, z - 1.6], [0, 0, 1.35], .06); }
    else box(g, M.black, 1.7, .3, 1.7, [0, -1.0, z - 2.4], Y, .08);
  }, { lab: 1 });
  return { h, hf, zc, F, bz, banks, throttle: [tx, ty, tz] };
}
export const BORE = new THREE.MeshStandardMaterial({ color: 0x9a9c9e, metalness: 1, roughness: .25, side: THREE.DoubleSide, vertexColors: true });
export const FLASH = new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: .9 });
