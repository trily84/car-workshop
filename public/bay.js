// Twelve cars, three motorcycles and two semi trucks. For the cars: body shell, cooling, electrics, brakes, ducting and wiring around each engine.
import { THREE, V, M, box, cyl, ring, lathe, extr, bolt, hose, connector, add, decal, curve, Bay, X, Y, Z, soil, bake } from './kit.js';
import { buildEngine } from './engine.js';
import { buildWiring } from './wiring.js';
import { buildFront } from './body.js';
import { buildMid, EZ } from './mid.js';
import { buildMoto } from './moto.js';
import { buildTruck } from './truck.js';
const PI = Math.PI, each = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const paint = color => new THREE.MeshPhysicalMaterial({ color, metalness: .35, roughness: .38, clearcoat: 1, clearcoatRoughness: .06, vertexColors: true }), tint = m => (m.userData.paint = m.color.getHex(), soil(m, { car: 1, mud: 1, low: -4.6, top: 2.7, dust: .42, scale: .55 }));

export const SPECS = {
  i4: { name: 'I4', full: '2.5L inline-four', style: 'Toyota-style', angle: 'Upright, sits sideways', order: [1, 3, 4, 2], n: 4, s: 1.08, oil: '0W-20', paint: 0xb3201c, pos: [-1.35, 0, -.55], ry: -PI / 2, banks: [{ tilt: 0, I: 1, cyl: [1, 2, 3, 4] }], front: 4.5, inj: 'Port injection' },
  i6: { name: 'I6', full: '3.0L turbo inline-six', style: 'BMW-style', angle: 'Upright, sits front to back', order: [1, 5, 3, 6, 2, 4], n: 6, s: .95, turbo: 1, oil: '0W-30', paint: 0x1d4f9c, pos: [0, 0, .35], ry: 0, banks: [{ tilt: 0, I: 1, cyl: [1, 2, 3, 4, 5, 6] }], front: 5.7, inj: 'Direct injection' },
  v6: { name: 'V6', full: '3.5L V6', style: 'Toyota-style', angle: '60° between banks', order: [1, 2, 3, 4, 5, 6], n: 3, s: 1.12, vee: 60, dy: .38, plenum: 4.75, oil: '0W-20', paint: 0xd8dbdc, pos: [0, -.55, .4], ry: 0, banks: [{ tilt: -30, I: 1, cyl: [1, 3, 5] }, { tilt: 30, I: -1, cyl: [2, 4, 6] }], front: 5.5, inj: 'Port injection' },
  v8: { name: 'V8', full: '5.7L V8', style: 'Toyota truck-style', angle: '90° between banks', order: [1, 8, 7, 3, 6, 5, 4, 2], n: 4, s: 1.12, vee: 90, dy: 0, plenum: 3.75, oil: '0W-20', paint: 0x2f3a34, pos: [0, .1, .2], ry: 0, banks: [{ tilt: 45, I: -1, cyl: [1, 3, 5, 7] }, { tilt: -45, I: 1, cyl: [2, 4, 6, 8] }], front: 5.7, inj: 'Port injection' },
  v12: { name: 'V12', full: '5.4L V12', style: 'BMW-style', angle: '60° between banks', order: [1, 7, 5, 11, 3, 9, 6, 12, 2, 8, 4, 10], n: 6, s: .94, vee: 60, dy: .38, plenum: 4.75, oil: '5W-30', paint: 0x2a2c31, pos: [0, -.55, .25], ry: 0, banks: [{ tilt: -30, I: 1, cyl: [1, 2, 3, 4, 5, 6] }, { tilt: 30, I: -1, cyl: [7, 8, 9, 10, 11, 12] }], front: 5.9, inj: 'Port injection' }
};
// two low sports cars: same engines as the V8 and V12, new bodies
SPECS.s8 = { ...SPECS.v8, name: 'GT8', full: '5.7L V8 sports car', style: 'Front-engine American sports car-style', paint: 0xd9a400, sport: 1, eng: 'v8' };
SPECS.s12 = { ...SPECS.v12, name: 'GT12', full: '5.4L V12 supercar', style: 'Front-engine Italian supercar-style', paint: 0xd4500e, sport: 1, eng: 'v12' };

// two four-door pickups, sized after an F-150 and a Tacoma: w half width, zb back of the cab, wb wheelbase, over rear overhang, h cab height, rail bed side above the doors
SPECS.v8.truck = {};
const slab = y => y > 4.0 ? .1 + .62 * ((y - 4.0) / 1.05) ** 1.3 : y > -.3 ? .1 + .2 * Math.sin(Math.PI * (4.0 - y) / 4.3) ** .8 : .1 + .4 * (-.3 - y) / 2.7; // flat modern sides with a crease under the windows and one along the sill
SPECS.p8 = { ...SPECS.v8, name: 'T8', full: '5.0L V8 pickup', style: 'Full-size American pickup, F-150-style', order: [1, 5, 4, 8, 6, 3, 7, 2], banks: [{ tilt: 45, I: -1, cyl: [5, 6, 7, 8] }, { tilt: -45, I: 1, cyl: [1, 2, 3, 4] }], oil: '5W-20', paint: 0xb10f16, eng: 'v8',
  truck: { crew: 1, w: 9.6, up: 1.15, bot: -3.0, zb: -28.6, wb: 36.8, over: 12.0, h: 8.0, zB: -17.3, zS: -25.8, rail: .3, sill: .075, slab, mir: 1.25, chrome: 1, step: 1, word: 'IRONVALE' } };
SPECS.p6 = { ...SPECS.v6, name: 'T6', full: '3.5L V6 pickup', style: 'Midsize off-road pickup, Toyota Tacoma-style', paint: 0xb39662, eng: 'v6',
  truck: { crew: 1, w: 9.2, up: 1.0, bot: -2.5, zb: -24.8, wb: 32.6, over: 11.2, h: 7.0, zB: -16.2, zS: -22.4, rail: .2, sill: .08, slab, mir: 1.05, flare: 1, rack: 1, word: 'KITSURO' } };
// two minivans, sized after a Sienna and a Carnival: drop is how far the hood falls toward the nose, zC the back edge of the sliding door
const curvy = (y1, tuck, hollow) => y => y > y1 ? .1 + tuck * Math.min(1.2, (y - y1) / 1.5) ** 1.4 : y > -.4 ? .1 + hollow * Math.sin(Math.PI * (y1 - y) / (y1 + .4)) ** .9 : .1 + .45 * (-.4 - y) / 2.4;
SPECS.m4 = { ...SPECS.i4, name: 'MV4', full: '2.5L inline-four minivan', style: 'Family minivan, Toyota Sienna-style', paint: 0x3d6b8c, eng: 'i4',
  van: { crew: 1, w: 9.7, up: 1.1, drop: 1.0, z0: 1.9, ex: .58, bot: -2.8, bo: .1, hi: .1, zb: -43.2, wb: 30.6, over: 11.4, dp: 4.2, tx: .56, h: 7.2, zB: -17.0, zC: -28.0, zS: -24.6, sill: .05, slab: curvy(3.5, .62, .3), mir: 1.1, chrome: 1, py: -.75, br: .55, fv: 1, curve: 1,
    lamp: [[6.6, 3.95], [9.9, 4.65], [10.7, 4.6], [10.6, 3.7], [7.0, 3.0]], tailH: [[-5.4, 0], [-8.4, .38], [-11.2, .70], [-13.6, .895], [-16.8, .98], [-23, 1], [-31, .97], [-37.2, .90], [-39.6, .80], [-41.2, .60], [-42.6, .24], [-43.2, 0]] } };
SPECS.m6 = { ...SPECS.v6, name: 'MV6', full: '3.5L V6 minivan', style: 'Family minivan, Kia Carnival-style', angle: 'Sits sideways, 60° between banks', pos: [-.9, -.55, -.35], ry: -PI / 2, paint: 0x4a5148, eng: 'v6',
  van: { crew: 1, w: 9.8, up: 1.1, drop: .5, z0: 3.2, ex: .5, bot: -2.8, bo: .16, hi: .75, zb: -43.4, wb: 30.9, over: 11.1, dp: 2.8, tx: .46, h: 7.5, zB: -17.0, zC: -28.2, zS: -24.6, sill: .05, slab: curvy(4.0, .55, .14), mir: 1.15, chrome: 1, py: -.6, br: .62, rails: 1, bar: 1,
    lamp: [[7.3, 4.3], [10.4, 4.5], [10.8, 4.4], [10.7, 3.2], [7.3, 3.2]], tailH: [[-5.4, 0], [-8.2, .38], [-10.9, .72], [-13.0, .905], [-16, .98], [-23, 1], [-33, .985], [-39.6, .94], [-41.3, .85], [-42.3, .60], [-43.1, .24], [-43.4, 0]] } };
// mid-engine supercar: the V12 is turned around behind the seats, gearbox forward (mid.js)
SPECS.x12 = { ...SPECS.v12, name: 'X12', full: '6.5L V12 mid-engine supercar', style: 'Mid-engine Italian supercar, Lamborghini Aventador-style', order: [1, 12, 4, 9, 2, 11, 6, 7, 3, 10, 5, 8], pos: [0, -.55, EZ], ry: 0, turn: Math.PI, oil: '5W-40', paint: 0x5fc41e, sport: 1, mid: 1, eng: 'v12' };

// three motorcycles, built in moto.js
SPECS.b4 = { name: 'SB4', full: '1.0L inline-four sport bike', style: 'Japanese sport bike, Kawasaki Ninja-style', angle: 'Sits sideways, tipped forward', order: [1, 2, 4, 3], inj: 'Fuel injection, chain drive', paint: 0x2fae10, moto: 1 };
SPECS.b2 = { name: 'CR2', full: '1.9L V-twin cruiser', style: 'American cruiser, Harley-Davidson-style', angle: '45° between cylinders, cooled by air', order: [1, 2], inj: 'Fuel injection, belt drive', paint: 0x5c0710, moto: 1 };
SPECS.b1 = { name: 'DB1', full: '450 single dirt bike', style: 'Italian motocross bike, Ducati-style', angle: 'One cylinder, almost upright', order: [1], inj: 'Fuel injection, chain drive', paint: 0xb80a0c, moto: 1 };

// two semi trucks with a sleeper, built in truck.js
const RIG = { rig: 1, turbo: 1, order: [1, 5, 3, 6, 2, 4], inj: 'Diesel, no spark plugs', angle: 'Six in a row, front to back' };
SPECS.r15 = { ...RIG, name: 'BR15', full: '15L diesel long-hood truck', style: 'Classic American semi, Peterbilt 389-style', long: 1, eng2: '15L', paint: 0x14306b, enginePaint: 0xb01712, wood: 1, inside: [0x4a3428, 0xb39a7c, 0x3b2417, 0x6b1f22] };
SPECS.r13 = { ...RIG, name: 'BR13', full: '13L diesel aero truck', style: 'Modern highway semi, Volvo VNL-style', eng2: '13L', paint: 0x8e1117, enginePaint: 0x3f6f52, inside: [0x34383d, 0x8b8f92, 0x24272b, 0x2d4a63] };

function shell(bay, c) { // painted body: one smooth surface swept around the bay opening
  const T = c.truck || c.van, up = T?.up || 0, R = bay.root, P = tint(paint(c.paint)), F = c.front + .75, W = 5.55, back = -4.9, tz = c.ry ? -2.7 : -2.0, fall = bay.fall = z => { if (!T?.drop) return 0; const t = Math.max(0, Math.min(1, (z + 4.5) / (F + 5.5))); return T.drop * t * t * (3 - 2 * t); };
  bay.part(R, 'body', 'body', [0, 0, 0], g => {
    P.side = THREE.DoubleSide; for (const e of [-1, 1]) hose(g, M.rubber, [[e * 5.68, 4.42 + up, back], [e * 5.68, 4.45 + up - fall(0), 0], ...(T?.drop ? [[e * 5.67, 4.44 + up - fall(F / 2), F / 2]] : []), [e * 5.66, 4.4 + up - fall(F), F - .4]], .09, { seg: 10 });
    if (up) { for (const e of [-1, 1]) if (T.drop) { const zz = each(9, i => back + .1 + (F - back - .4) * i / 8); extr(g, P, [...zz.map(z => [-z, 3.6]), ...zz.slice().reverse().map(z => [-z, 4.38 + up - fall(z)])], .08, [e * 5.6 - .04, 0, 0], [0, PI / 2, 0], .01); } else box(g, P, .1, up + .75, F - back - .3, [e * 5.6, 4.02 + up / 2, (F + back) / 2], Y, .03); box(g, M.black, 11.2, up + .3, .12, [0, 4.3 + up / 2, back - .02], Y, .03); } // hood seal
    for (const e of [-1, 1]) {
      box(g, P, .12, 4.4, F - back - 1.1, [e * (W - .02), 1.6, (F + back) / 2 - .5], Y, .04); box(g, P, .55, .1, F - back - 1.4, [e * (W - .25), 3.7, (F + back) / 2 - .4], Y, .04); each(9, i => bolt(g, [e * (W - .22), 3.75, back + 1 + i * (F - back - 2.4) / 8], Y, .075, M.black));
      box(g, P, .75, .95, F - back - .4, [e * 4.95, -.7, (F + back) / 2], Y, .12); // frame rail
      lathe(g, P, [[1.35, -1.8], [1.18, 0], [1.05, .22], [.85, .3], [.42, .3]], [e * 4.5, 3.35, tz]); cyl(g, M.rubber, .42, .2, [e * 4.5, 3.68, tz]); lathe(g, M.black, [[.42, .06], [.36, .18], [.2, .22], [0, .22]], [e * 4.5, 3.66, tz]); bolt(g, [e * 4.5, 3.86, tz], Y, .12); each(3, i => { const a = i * PI * 2 / 3 + .5; bolt(g, [e * 4.5 + Math.cos(a) * .7, 3.66, tz + Math.sin(a) * .7], Y, .1); });
    }
    box(g, P, 11, 5.8, .14, [0, 1.36, back + .1], Y, .04); box(g, M.rubber, 9.4, 3.4, .16, [0, 1.6, back + .22], Y, .08); each(14, i => cyl(g, M.satin, .13, .05, [-4.2 + (i % 7) * 1.4, i < 7 ? .6 : 2.6, back + .32], Z));
    box(g, M.plastic, 11, .16, 1.15, [0, 4.32 + up, back - .2], [.1, 0, 0], .05); each(46, i => box(g, M.satin, .1, .05, .7, [-4.9 + i * .218, 4.42 + up, back - .2], [.1, 0, 0], .01));
    for (const x of [-3.2, 1.2]) { cyl(g, M.black, .16, .3, [x, 4.5 + up, back - .2]); box(g, M.black, 3.6, .1, .16, [x + 1.7, 4.62 + up, back - .45], [0, .06, 0], .03); }
    const lk = bay.latch = new THREE.Group(); lk.userData.bright = true; box(lk, M.black, 9.6, .42, .5, [0, 4.02, F - .45], Y, .08); box(g, M.black, 9.2, .5, .5, [0, -1.35, F - .5], Y, .08); each(8, i => bolt(lk, [-4.2 + i * 1.2, 4.24, F - .45], Y, .08)); // radiator support, tucked away when the hood is shut
    box(lk, M.steel, .7, .12, .4, [0, 4.28, F - .35], Y, .04); ring(lk, M.steel, .15, .04, [0, 4.42, F - .35], [0, 0, 0], PI); g.parent.add(lk); lk.userData.part = null; bake(lk); lk.position.y += T?.drop ? up - T.drop + .02 : up * .8;
    box(g, M.black, 9.2, .45, 1.1, [0, -2.15, -1.2], Y, .15); for (const e of [-1, 1]) box(g, M.black, .9, .5, 2.4, [e * 4.3, -1.85, -1.2], Y, .15);
  });
  buildFront(bay, c, P, F, back, tz);
}

export function buildBay(key) {
  const c = SPECS[key], bay = new Bay(key), R = bay.root, E = new THREE.Group(); bay.spec = c; if (c.moto) return buildMoto(bay, c); if (c.rig) return buildTruck(bay, c);
  E.position.set(...c.pos); E.rotation.y = c.turn ?? c.ry; R.add(E); R.updateMatrixWorld(true);
  c.exh = c.turbo ? 'turbo' : 'exhaust';
  const G = buildEngine(bay, E, c), W = p => E.localToWorld(V(...p)).toArray(), P = (id, sys, ex, f, o) => bay.part(R, id, sys, ex, f, o);
  if (c.mid) { const PT = tint(paint(c.paint)); bay.plate = (x, a, b) => { x.fillStyle = '#f3f3ee'; x.fillRect(0, 0, a, b); x.strokeStyle = '#1d3f7a'; x.lineWidth = 8; x.strokeRect(12, 12, a - 24, b - 24); x.fillStyle = '#1d3f7a'; x.textAlign = 'center'; x.font = '700 124px Barlow,Arial'; x.fillText(c.name + ' 770', a / 2, b * .68); };
    buildMid(bay, c, E, G, { P: PT, circuits, route: (TP, trunk) => { for (const t of Object.values(bay.term)) { t.w = t.parent.localToWorld(t.p.clone()); t.viaW = t.via.map(a => t.parent.localToWorld(a.clone())); } const near = v => TP.reduce((b, p, i) => { const d = p.distanceToSquared(v); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
      P('harness', 'charge', [0, 1.9, 0], g => { hose(g, M.satin, TP.filter((_, i) => i % 5 == 0), .13, { ribs: 1, pitch: .07, seg: 14 }); for (const [name, t] of Object.entries(bay.term)) { if (name === 'Bneg') continue; const i = near(t.viaW.at(-1) || t.w), big = /Bpos|starterB|altB/.test(name), up = t.w.clone().add(V(0, .1, 0)); hose(g, big ? M.red : M.satin, [t.w, ...(t.viaW.length ? t.viaW : [up, up.clone().lerp(TP[i], .5).add(V(0, .14, 0))]), TP[i]], big ? .085 : .05, { seg: 8, dens: 7 }); } }); } }); return bay; }
  shell(bay, c);
  const side = !!c.ry, fz = c.front; // side = engine sits sideways

  /* cooling pack */
  P('radiator', 'cool', [0, 1.6, 2.6], g => { const z = fz + .12; box(g, M.fins, 7.6, 3.9, .34, [0, 1.35, z], Y, .02); for (const e of [-1, 1]) { box(g, M.plastic, .55, 4.1, .6, [e * 4.05, 1.35, z], Y, .14); each(9, i => box(g, M.plastic, .6, .06, .64, [e * 4.05, -.4 + i * .44, z], Y, .02)); } for (const y of [-.68, 3.38]) box(g, M.alu, 7.7, .14, .4, [0, y, z], Y, .03); box(g, M.fins, 7.4, 3.5, .16, [0, 1.3, z + .42], Y, .02);
    cyl(g, M.plastic, .27, .6, [-3.95, 2.9, z - .45], Z); cyl(g, M.plastic, .27, .6, [3.95, -.1, z - .45], Z); if (side) { cyl(g, M.plastic, .3, .3, [-3.0, 3.6, z], Y); cyl(g, M.satin, .36, .16, [-3.0, 3.8, z]); const d = decal(.5, .5, (x, w) => { x.fillStyle = '#f2c230'; x.beginPath(); x.arc(w / 2, w / 2, w * .48, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = '800 120px Barlow,Arial'; x.textAlign = 'center'; x.fillText('HOT', w / 2, w * .5); x.font = '600 58px Barlow,Arial'; x.fillText('16 PSI', w / 2, w * .68); }); d.position.set(-3, 3.89, z); d.rotation.x = -PI / 2; g.add(d); } }, { needs: ['fan', 'hoseup', 'hoselow'], lab: 1 });
  const fans = side ? [[-1.95, 1.4, 1.65], [1.95, 1.4, 1.65]] : [[0, 1.35, 1.85]];
  P('fan', 'cool', [0, 2.6, .6], g => { const z = fz - .28; const holes = fans.map(f => each(48, i => [f[0] + Math.cos(i / 48 * PI * 2) * f[2], f[1] + Math.sin(i / 48 * PI * 2) * f[2]]));
    extr(g, M.plastic, [[-3.75, -.55], [3.75, -.55], [3.75, 3.2], [-3.75, 3.2]], .12, [0, 0, z + .1], Y, .04, holes);
    for (const [x, y, r] of fans) { add(g, new THREE.CylinderGeometry(r, r, .4, 56, 1, true), M.plastic2, [x, y, z], Z).material.side = THREE.DoubleSide; ring(g, M.plastic, r, .05, [x, y, z - .2]); each(5, i => { const a = i / 5 * PI * 2 + .3; box(g, M.plastic, r - .3, .1, .08, [x + Math.cos(a) * (r + .3) / 2, y + Math.sin(a) * (r + .3) / 2, z - .16], [0, 0, a], .02); }); cyl(g, M.satin, .4, .3, [x, y, z - .18], Z); cyl(g, M.black, .36, .06, [x, y, z - .34], Z); connector(g, [x + .1, y + .5, z - .22], Y, M.plastic, .8);
      const k = bay.mover(g, (o, th) => { o.position.set(x, y, z + .08); o.rotation.z = th * .021; }); cyl(k, M.satin, .42, .2, [0, 0, 0], Z); ring(k, M.satin, r - .08, .035, [0, 0, 0]); each(9, i => { const a = i / 9 * PI * 2, w = new THREE.Group(); w.rotation.z = a; k.add(w); extr(w, M.satin, [[.38, -.12], [r * .6, -.24], [r - .09, -.38], [r - .09, .1], [r * .6, .14], [.38, .12]], .025, [0, 0, 0], [.42, 0, 0], .01); }); }
    bay.pin('fan', R, [fans[0][0] + .1, fans[0][1] + .85, z - .22], c.vee ? [[-.1, 3.5, z - .35], [-3.2, 3.65, z - .35], [-5.15, 3.9, z - 1.2], [-5.15, 3.9, 1.6]] : [[fans[0][0] + .3, 3.4, z - .3]]); if (side) bay.pin('fan2', R, [2.05, 2.25, z - .22], [[2.2, 3.4, z - .3]]); }, { needs: side || c.vee ? ['hoseup'] : ['hoseup', 'charge'], lab: 1 });
  const th = c.vee ? W([-.05, 2.72, G.hf + .95]) : c.turbo ? W([-.9, 3.1, G.h + 1.0]) : W([-2.3, 2.75, G.h - .35]);
  const pu = [-3.95, 2.9, fz - .55];
  P('hoseup', 'cool', [-.6, 2.4, .6], g => hose(g, M.rubber, side ? [th, [th[0], th[1] + .1, th[2] - .3], [-4.7, 3.3, -2.6], [-4.95, 3.4, -.6], [-4.75, 3.2, 1.6], [-4.2, 3.0, 3.0], pu] : [th, [th[0] - .15, th[1] + .1, th[2] + .25], [-1.6, 3.35, fz - .75], [-3.2, 3.2, fz - 1.0], pu], .27, { clamps: 1 }), { lab: 1 });
  const wp = W(c.vee ? [.75, 1.3, G.hf + .35] : c.turbo ? [-1.0, 1.35, G.h + .3] : [-1.0, 1.35, G.h + .3]);
  P('hoselow', 'cool', [.6, -1.6, 1], g => hose(g, M.rubber, side ? [wp, [wp[0] - .1, wp[1] - .5, wp[2] + .2], [-4.6, -.6, 1.2], [-2, -1.1, 2.9], [2.5, -.8, 3.1], [3.95, -.1, fz - .5]] : [wp, [wp[0] + (c.vee ? .3 : -.4), wp[1] - .9, wp[2] - .05], [c.vee ? 1.1 : -1.6, -1.25, fz - 1.3], [2.4, -1.2, fz - 1.1], [3.95, -.1, fz - .5]], .27, { clamps: 1 }));
  const tp = side ? [-4.55, 2.9, 1.9] : [4.55, 2.95, 2.9];
  P('reservoir', 'cool', [side ? -1 : 1, 2.2, 0], g => { box(g, M.tank, 1.25, 1.5, 1.5, tp, Y, .28); box(g, M.coolant, 1.12, .85, 1.36, [tp[0], tp[1] - .28, tp[2]], Y, .22); cyl(g, M.tank, .3, .25, [tp[0], tp[1] + .82, tp[2]]); cyl(g, M.satin, .36, .24, [tp[0], tp[1] + 1.0, tp[2]]); each(12, i => { const a = i / 12 * PI * 2; box(g, M.satin, .06, .22, .06, [tp[0] + Math.cos(a) * .36, tp[1] + 1.0, tp[2] + Math.sin(a) * .36], [0, -a, 0], .02); });
    const d = decal(.42, .42, (x, w) => { x.strokeStyle = '#f2c230'; x.lineWidth = 34; x.beginPath(); x.moveTo(w / 2, 50); x.lineTo(w - 50, w - 60); x.lineTo(50, w - 60); x.closePath(); x.stroke(); x.fillStyle = '#f2c230'; x.font = '800 230px Barlow,Arial'; x.textAlign = 'center'; x.fillText('!', w / 2, w * .78); }); d.position.set(tp[0], tp[1] + 1.13, tp[2]); d.rotation.x = -PI / 2; g.add(d);
    hose(g, M.rubber, [[tp[0], tp[1] + .75, tp[2] + .5], [tp[0] + (side ? .3 : -.3), tp[1] + .95, tp[2] + 1.0], [side ? -3.5 : 3.9, 3.5, fz - .4]], .07); }, { lab: 1 });
  const ws = side ? [-4.75, 2.9, 3.35] : [-4.75, 3.1, -.2];
  P('washer', 'body', [-1, 2, 0], g => { cyl(g, M.tank, .28, 1.2, [ws[0], ws[1] + .3, ws[2]]); box(g, M.tank, .9, .9, .9, [ws[0] - .1, ws[1] - .6, ws[2]], Y, .2); cyl(g, M.blue, .36, .16, [ws[0], ws[1] + .96, ws[2]]); });

  /* electrics */
  const battery = (g, p) => { const [w, H, d] = side ? [2.4, 1.85, 1.7] : [2.5, 1.85, 1.75]; box(g, M.satin, w, H * .8, d, [p[0], p[1] - H * .1, p[2]], Y, .06); box(g, M.plastic2, w + .02, H * .22, d + .02, [p[0], p[1] + H * .4, p[2]], Y, .06); for (const e of [-1, 1]) { const x = p[0] + e * w * .36, y = p[1] + H * .5, z = p[2] - d * .3; cyl(g, M.grey, .13, .28, [x, y + .12, z], Y, .115); const m = e > 0 ? M.zinc : M.zinc; ring(g, m, .16, .055, [x, y + .16, z], [PI / 2, 0, 0]); box(g, m, .2, .14, .34, [x, y + .16, z - .26], Y, .03); bolt(g, [x + .0, y + .22, z - .32], Y, .05); if (e > 0) box(g, M.red, .5, .1, .5, [x + .02, y + .33, z + .05], [0, 0, .25], .04); }
      each(6, i => cyl(g, M.satin, .1, .03, [p[0] - w * .36 + i * w * .145, p[1] + H * .51, p[2] + d * .28])); box(g, M.black, w * 1.1, .1, .2, [p[0], p[1] + H * .53, p[2] + .05], Y, .03); box(g, M.plastic, w + .3, .14, d + .3, [p[0], p[1] - H * .52, p[2]], Y, .05);
      const l = decal(1.5, .42, (x, a, b) => { x.fillStyle = '#ecebe6'; x.fillRect(0, 0, a, b); x.fillStyle = '#c3261d'; x.fillRect(0, 0, a, b * .3); x.fillStyle = '#fff'; x.font = `700 ${b * .24}px Barlow,Arial`; x.fillText('+        CORROSIVE        −', 14, b * .24); x.fillStyle = '#111'; x.font = `700 ${b * .36}px Barlow,Arial`; x.fillText('12V  70Ah  650 CCA', 14, b * .76); }); l.position.set(p[0], p[1] + H * .52, p[2] + d * .13); l.rotation.x = -PI / 2; l.position.z += .2; g.add(l); return p[1] + H * .5 + .3; };
  const trunkBatt = /^(i6|v12|s12)$/.test(key), bp = side ? [4.0, 2.55, 2.75] : [-3.95, 2.5, 3.0];
  if (!trunkBatt) { let y; P('battery', 'charge', [0, 2.6, .3], g => { y = battery(g, bp); }, { lab: 1 }); bay.pin('Bpos', R, [bp[0] + .87, y, bp[2] - .75]); bay.pin('Bneg', R, [bp[0] - .87, y, bp[2] - .75]); }
  else { const j = [-4.75, 3.75, 1.4]; P('jump', 'charge', [0, 1.8, 0], g => { box(g, M.satin, .7, .5, .9, j, Y, .08); box(g, M.red, .6, .14, .8, [j[0], j[1] + .32, j[2]], Y, .05); cyl(g, M.copper, .09, .35, [j[0] + .42, j[1] + .05, j[2]], X); }, { lab: 1 }); bay.pin('Bpos', R, [j[0] + .6, j[1] + .05, j[2]], [[-5.0, 4.05, .6], [-5.15, 4.05, -2.9]]); bay.pin('Bneg', R, [-4.9, 3.85, 2.5]); P('battery', 'charge', [0, 5, -1], g => battery(g, [-3.2, .95, bay.zR - 5.4]), { lab: 1 }); P('battcable', 'charge', [-1, -2, 0], g => hose(g, M.red, [[-2.3, 2.1, bay.zR - 5.9], [-1.4, 1.2, bay.zR - 4.6], [-2.7, -.3, bay.zR - 2.5], [-2.75, -.35, -23], [-2.75, -2.6, -20.5], [-2.75, -2.6, -8], [-3.6, .5, -5.6], [-4.9, 3.6, -3.6], [-4.95, 3.8, 1.0]], .11, { seg: 10 })); P('groundpost', 'charge', [0, 1.4, 0], g => { cyl(g, M.steel, .12, .3, [-4.95, 3.85, 2.5]); bolt(g, [-4.95, 3.98, 2.5], Y, .13); }); }
  const fb = side ? [4.85, 3.3, .35] : [-4.75, 3.35, trunkBatt ? -4.0 : -.0], fw = trunkBatt ? 1.35 : 1.15; if (!side && !trunkBatt) { fb[2] = .55; ws[2] = -.7; }
  P('fusebox', 'charge', [side ? .8 : -.8, 1.9, 0], g => { const L = trunkBatt ? 1.2 : 1.8; box(g, M.plastic, fw, .75, L, fb, Y, .08); // open box so fuses and relays show
    box(g, M.plastic2, fw - .16, .06, L - .16, [fb[0], fb[1] + .38, fb[2]], Y, .02); for (const e of [-1, 1]) { box(g, M.plastic, .07, .2, L, [fb[0] + e * (fw / 2 - .03), fb[1] + .44, fb[2]], Y, .02); box(g, M.plastic, fw, .2, .07, [fb[0], fb[1] + .44, fb[2] + e * (L / 2 - .03)], Y, .02); }
    each(4, i => box(g, i % 2 ? M.grey : M.satin, .24, .3, .24, [fb[0] - fw * .27 + (i % 2) * .28, fb[1] + .52, fb[2] - L * .3 + (i >> 1) * .3], Y, .02));
    each(18, i => box(g, [M.red, M.blue, M.yellow, M.green, M.orange, M.ceramic][(i * 5 + (i >> 2)) % 6], .09, .16, .045, [fb[0] - fw * .34 + (i % 6) * fw * .135, fb[1] + .47, fb[2] + L * .08 + (i / 6 | 0) * L * .13], Y, .01)); each(2, i => box(g, M.orange, .16, .2, .26, [fb[0] + fw * .3, fb[1] + .48, fb[2] - L * .3 + i * .32], Y, .02)); }, { lab: 1 });
  bay.pin('fuse', R, [fb[0] + (side ? -fw / 2 : fw / 2), fb[1] + .1, fb[2] - .3]); bay.pin('relay', R, [fb[0] + (side ? -fw / 2 : fw / 2), fb[1] + .1, fb[2]]);
  const ec = side ? [4.75, 3.2, -1.05] : [4.75, 3.35, .1]; if (side) ec[2] = -4.1, ec[0] = 4.6;
  P('ecu', 'sensor', [side ? .6 : 1, 1.8, 0], g => { box(g, M.cast, 1.0, .28, 1.5, ec, Y, .06); each(8, i => box(g, M.cast, .9, .1, .05, [ec[0], ec[1] + .17, ec[2] - .55 + i * .155], Y, .01)); for (const e of [-1, 1]) { box(g, M.satin, .3, .3, .62, [ec[0] - .58, ec[1], ec[2] + e * .36], Y, .04); box(g, M.grey, .08, .34, .5, [ec[0] - .72, ec[1] + .04, ec[2] + e * .36], Y, .02); } }, { lab: 1 });
  const ev = c.turbo ? [[3.75, 3.95, -.9], [3.0, 4.15, -2.7], [1.6, 4.25, -3.2]] : []; bay.pin('ecuA', R, [ec[0] - .78, ec[1] + .05, ec[2] + .36], ev); bay.pin('ecuB', R, [ec[0] - .78, ec[1] + .05, ec[2] - .36], ev);

  /* brakes */
  const br = side ? [2.6, 3.0, -4.35] : [3.3, 3.0, -4.35];
  P('brakes', 'brake', [.3, 2.2, 1], g => { lathe(g, M.black, [[0, 0], [.95, 0], [1.08, .1], [1.12, .3], [1.04, .5], [.7, .66], [.4, .72], [0, .72]], [br[0], br[1] - .3, br[2] - .2], Z); cyl(g, M.alu, .23, 1.05, [br[0], br[1] - .3, br[2] + 1.0], Z); box(g, M.tank, .62, .5, 1.05, [br[0], br[1] + .28, br[2] + 1.0], Y, .14); box(g, M.yellow, .5, .22, .92, [br[0], br[1] + .18, br[2] + 1.0], Y, .08); cyl(g, M.satin, .25, .18, [br[0], br[1] + .62, br[2] + 1.15]); for (const e of [-1, 1]) hose(g, M.steel, [[br[0] + .2, br[1] - .3, br[2] + 1.0 + e * .25], [br[0] + .55, br[1] - .35, br[2] + 1.0 + e * .25], [br[0] + .7, br[1] - 1.2, br[2] + .8 + e * .1], [4.75, 1.3, br[2] + 1.3 + e * .1]], .04); }, { lab: 1 });
  const ab = side ? [-4.75, 1.9, .2] : [4.7, 1.55, .3];
  bay.loc.abs = ab; P('abs', 'brake', [ab[0] > 0 ? 1 : -1, 2.4, 0], g => { box(g, M.alu, .8, .8, .8, ab, Y, .05); cyl(g, M.black, .33, .7, [ab[0], ab[1], ab[2] + .7], Z); box(g, M.satin, .85, .9, .4, [ab[0], ab[1], ab[2] - .58], Y, .06); each(6, i => { const p = [ab[0] - .25 + (i % 3) * .25, ab[1] + .42, ab[2] - .15 + (i / 3 | 0) * .32]; cyl(g, M.zinc, .08, .14, p, Y, .08, 6); hose(g, M.steel, [p, [p[0], p[1] + .35, p[2]], [p[0] * .98, p[1] + .5, p[2] - .5 - i * .06], [ab[0] - Math.sign(ab[0]) * .1 + (i - 3) * .06, ab[1] + .3, -3.6]], .035, { seg: 8 }); }); });

  /* air in */
  const tb = W(G.throttle), dual = (c.eng || key) === 'v12', ax = side ? [[3.2, 2.95, .1]] : dual ? [[-3.9, 2.9, 3.6], [3.4, 3.2, 4.6]] : [[c.turbo ? -4.2 : 3.9, 2.8, c.turbo ? 3.6 : 4.0]];
  if (dual) ax.pop(); const A = ax[0], in1 = side ? [A[0] - 1.05, A[1] + .35, A[2] + .3] : [A[0], A[1] + .3, A[2] - .95];
  if (!side && !c.turbo && !dual) { tp[2] = 1; } 
  P('airbox', 'air', [A[0] > 0 ? 1.2 : -1.2, 2.3, 0], g => { const w = side ? 1.9 : 1.75; box(g, M.plastic, w, .95, 1.7, [A[0], A[1] - .45, A[2]], Y, .14); box(g, M.plastic, w + .1, .1, 1.8, [A[0], A[1] + .05, A[2]], Y, .03); box(g, M.plastic, w, .7, 1.7, [A[0], A[1] + .38, A[2]], Y, .18); each(5, i => box(g, M.plastic, w * .8, .08, .07, [A[0], A[1] + .75, A[2] - .5 + i * .25], Y, .03)); each(4, i => box(g, M.steel, .2, .4, .04, [A[0] + (i & 1 ? .5 : -.5), A[1] + .05, A[2] + (i & 2 ? .91 : -.91)], Y, .01));
    cyl(g, M.plastic, .42, .5, in1, side ? X : Z); hose(g, M.plastic, side ? [[A[0], A[1] - .3, A[2] + .6], [A[0] - .6, A[1] - .2, A[2] + 1.6], [1.6, 3.2, 3.2], [1.4, 3.5, fz - .1]] : [[A[0], A[1] - .1, A[2] + .7], [A[0] * .92, A[1] + .2, fz - .35], [A[0] * .8, 3.55, fz + .2]], .33, { flat: 1.2 }); }, { needs: ['duct'], lab: 1 });
  P('duct', 'air', [0, 2.4, .6], g => {
    const dir = side ? [-1, 0, 0] : [0, 0, -1], m = V(...in1).add(V(...dir).multiplyScalar(.45)).toArray();
    cyl(g, M.satin, .4, .55, m, side ? X : Z); box(g, M.satin, .3, .2, .4, [m[0], m[1] + .44, m[2]], Y, .04); connector(g, [m[0], m[1] + .55, m[2]], Y, M.plastic, .8); bay.pin('maf', R, [m[0], m[1] + .85, m[2]], side ? [] : m[0] < 0 ? [[-5.15, 3.95, m[2] - .3], [-5.15, 3.95, -2.9]] : [[5.15, 3.95, m[2] - .3], [5.15, 3.95, .9]]);
    const a = V(...m).add(V(...dir).multiplyScalar(.25)).toArray(), ribs = u => .4;
    if (side && c.vee) hose(g, M.rubber, [a, [a[0] - .5, a[1] + .45, a[2] + .25], [.4, 4.35, 1.0], [-2.2, 4.4, .9], [tb[0] - .75, tb[1] + .35, .1], [tb[0] - .8, tb[1], tb[2]], [tb[0] - .15, tb[1], tb[2]]], u => .37, { ribs: 1, clamps: 1, pitch: .16, seg: 26 });
    else if (side) hose(g, M.rubber, [a, [a[0] - .35, a[1], a[2] + .15], [tb[0] + .75, 2.9, 1.1], [tb[0] + .75, tb[1] + .1, tb[2] - .1], [tb[0] + .15, tb[1], tb[2]]], ribs, { ribs: 1, clamps: 1, pitch: .16, seg: 26 });
    else if (c.turbo) hose(g, M.rubber, [a, [a[0] + .1, a[1] - .1, a[2] - .3], [-2.7, 2.35, 2.55], [-2.35, 2.02, 2.05]], ribs, { ribs: 1, clamps: 1, pitch: .16, seg: 26 });
    else { const s = Math.sign(A[0]); hose(g, M.rubber, [a, [a[0], a[1] + .15, a[2] - .3], [s * 2.6, Math.max(3.7, tb[1] - .2), tb[2] + .55], [s * 1.0, tb[1] + .05, tb[2] + 1.05], [0, tb[1], tb[2] + .75], [0, tb[1], tb[2] + .2]], ribs, { ribs: 1, clamps: 1, pitch: .16, seg: 26 }); }
  }, { needs: c.turbo ? ['charge'] : [], lab: 1 });
  if (c.turbo) P('charge', 'air', [0, 1.6, 2.6], g => { hose(g, M.alu, [[-2.33, 1.0, 1.45], [-2.35, .55, 1.6], [-2.75, .3, 2.6], [-3.1, 1.2, 3.9], [-2.7, 2.7, 4.65], [-1, 3.15, 4.85], [1.4, 3.2, 4.75], [2.45, 3.1, 4.1], tb.map((v, i) => i == 2 ? v + .2 : v)], .3, { seg: 24 }); for (const [u, r] of [[[-2.33, .98, 1.46], Y], [[2.55, 3.06, tb[2] + .42], Z]]) { cyl(g, M.rubber, .35, .42, u, r); } const s = [-1, 3.45, 4.85]; box(g, M.satin, .3, .2, .3, s, Y, .04); connector(g, [s[0], s[1] + .12, s[2]], Y, M.plastic, .7); }, { lab: 1 });

  /* wiring: every circuit runs through the visible main harness */
  bay.root.updateMatrixWorld(true);
  const ctop = i => W(G.banks[0].at([G.banks[0].tilt ? 0 : 1.45, 4.12, i]));
  const trunk = curve(side && c.vee ? [[4.2, 3.55, -.2], [3.6, 3.95, -1.0], [2.9, 4.3, -1.5], [2.1, 4.75, -2.9], [.4, 4.75, -3.5], [-1.5, 4.7, -3.5], [-3.0, 4.4, -3.2], [-4.1, 4.0, -2.4]] : side ? [[4.2, 3.55, -.2], [3.6, 3.9, -1.15], [2.2, 3.95, -1.3], [1.35, 4.2, -.2], [.9, 4.2, .85], [-.6, 4.2, .95], [-2.2, 4.2, .95], [-3.7, 4.15, .7]]
    : c.vee ? [[-4.05, 3.7, trunkBatt ? -3.9 : .3], [-3.7, 3.95, -2.2], [-3.3, 4.1, -3.4], [-1.5, 4.15, -3.7], [.4, 4.15, -3.75], [2.2, 4.1, -3.5], [3.3, 4.05, -2.2], [3.8, 3.8, -.4]]
      : [[-4.0, 3.8, -4.0], [-2.6, 4.1, -3.7], [-.4, 4.25, -3.5], [1.0, 4.3, -3.1], [1.42, 4.22, -2.1], [1.45, 4.2, 0], [1.45, 4.2, 2.6]]);
  const TP = trunk.getSpacedPoints(160), near = v => TP.reduce((b, p, i) => { const d = p.distanceToSquared(v); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
  bay.route = (a, b, k = 0) => { // path from terminal a along the harness to terminal b
    const A = bay.term[a], B = bay.term[b], ia = near(A.viaW.at(-1) || A.w), ib = near(B.viaW.at(-1) || B.w), o = V(Math.cos(k * 2.4), Math.sin(k * 2.4), Math.sin(k * 1.7)).multiplyScalar(.045 + .02 * (k % 5));
    const mid = []; const st = ia < ib ? 1 : -1; for (let i = ia; i !== ib + st; i += st) if ((i - ia) % 8 == 0 || i == ib) mid.push(TP[i].clone().add(o));
    const up = t => t.w.clone().add(V(0, .12, 0)); return curve([A.w, ...(A.viaW.length ? A.viaW.map(v => v.clone().add(o)) : [up(A)]), ...mid, ...(B.viaW.length ? [...B.viaW].reverse().map(v => v.clone().add(o)) : [up(B)]), B.w].filter((p, i, q) => !i || p.distanceTo(q[i - 1]) > .02));
  };
  bay.done0 = bay.done; for (const t of Object.values(bay.term)) { t.w = t.parent.localToWorld(t.p.clone()); t.viaW = t.via.map(a => t.parent.localToWorld(a.clone())); }
  P('harness', 'charge', [0, 1.9, 0], g => {
    hose(g, M.satin, TP.filter((_, i) => i % 5 == 0), .13, { ribs: 1, pitch: .07, seg: 14 }); each(7, i => { const p = TP[12 + i * 22], T = trunk.getTangentAt((12 + i * 22) / 160), k = new THREE.Group(); k.position.copy(p); k.quaternion.setFromUnitVectors(V(0, 1, 0), T); g.add(k); cyl(k, M.plastic2, .16, .1, [0, 0, 0]); });
    for (const [name, t] of Object.entries(bay.term)) { if (name === 'Bneg') continue; const i = near(t.viaW.at(-1) || t.w), big = /Bpos|starterB|altB/.test(name); const up = t.w.clone().add(V(0, .1, 0)); hose(g, big ? M.red : M.satin, [t.w, ...(t.viaW.length ? t.viaW : [up, up.clone().lerp(TP[i], .5).add(V(0, .14, 0))]), TP[i]], big ? .085 : .05, { seg: 8, dens: 7 }); }
  });
  const end = side ? [3.2, .4, .5] : c.vee ? [-1.6, .2, -2.6] : [-2.0, -.6, -2.6];
  if (!trunkBatt) P('ground', 'charge', [0, 1.6, 0], g => { const b = bay.term.Bneg.w; hose(g, M.black, [b, b.clone().add(V(-.2, .1, -.3)), V(b.x - .6, 2.2, b.z - 1.0), V(...end)], .085, { seg: 10 }); bolt(g, end, Y, .1); }); 
  bay.pin('gnd', R, side ? [1.0, 4.0, -1.3] : c.vee ? [.4, 3.6, -3.9] : [.9, 3.9, -3.4]);
  bay.circuits = circuits(c, side, trunkBatt);
  bay.loc.washer = [ws[0] + .2, ws[1] - .9, ws[2] + .3]; buildWiring(bay, c, TP);
  bay.done(); return bay;
}

/* wire: [from, to, colour, thickness, what it does] */
function circuits(c, side, trunk, mid) {
  const cyl = [...c.order].sort((a, b) => a - b), red = '#d3271c', blk = '#2b2b2b', yel = '#e2a900', blu = '#1f6fd0', grn = '#1f9a55', org = '#ea6a12', pur = '#8a45b8', src = mid ? 'jump post, fed by the battery in the nose' : trunk ? 'jump post, fed by the battery in the trunk' : 'battery positive', b2 = c.vee;
  return {
    start: { name: 'Starting', test: 'While cranking, battery voltage should stay above about 9.6 V. Lower means a weak battery or a starter pulling too much current.', wires: [['Bpos', 'starterB', red, .075, `Heavy cable from the ${src} to the starter. Always live.`], ['Bpos', 'relay', red, .045, 'Battery feed to the starter relay in the fuse box.'], ['ecuA', 'relay', blu, .028, 'The computer switches the relay on when you press start.'], ['relay', 'starterS', yel, .04, 'Relay output to the solenoid. 12 V here with no crank means a bad starter or ground.'], ['gnd', 'Bneg', blk, .07, 'Ground path back to battery negative.']] },
    charge: { name: 'Charging', test: 'Engine running: 13.5 to 14.8 V at the battery. Around 12.6 V or falling means the alternator is not charging.', wires: [['altB', 'Bpos', red, .075, 'Alternator output back to the battery.'], ['ecuA', 'altL', blu, .028, 'Computer control: sets how hard the alternator works.'], ['Bpos', 'fuse', red, .05, 'Main feed that powers the fuse box.'], ['gnd', 'Bneg', blk, .06, 'Ground path back to battery negative.']] },
    ignite: { name: 'Ignition', test: 'Key on: 12 V at every coil power pin. Misfire on one cylinder? Swap its coil with a neighbor and see if the code moves.', wires: [...cyl.map(i => ['fuse', 'coil' + i, red, .026, 'Fused 12 V to the coils.']), ...cyl.map(i => ['ecuA', 'coil' + i, yel, .024, 'One trigger wire per coil, so the computer times each spark.']), ['ckp', 'ecuB', grn, .026, 'Crank sensor signal: engine speed and position.'], ['cmp', 'ecuB', pur, .026, 'Cam sensor signal: which cylinder is on its power stroke.']] },
    inject: { name: 'Injection', test: c.turbo ? 'Direct injectors fire at about 65 V from the computer. Check them with a scan tool, never with a test light.' : 'Key on: 12 V at every injector. The computer opens each one by grounding its other wire.', wires: [...(c.turbo ? [] : cyl.map(i => ['fuse', 'inj' + i, red, .026, 'Fused 12 V to the injectors.'])), ...cyl.map(i => ['ecuB', 'inj' + i, org, .024, c.turbo ? 'Boosted high-voltage pulse from the computer to each injector.' : 'The computer grounds this wire to open one injector.']), ['maf', 'ecuB', grn, .026, 'Airflow sensor: how much air is coming in.'], ['throttle', 'ecuA', pur, .026, 'Throttle motor drive and position feedback.'], ['o2up', 'ecuA', blu, .026, 'Upstream oxygen sensor: is the mix rich or lean?'], ['o2down', 'ecuA', '#17a3a3', .026, 'Downstream oxygen sensor: is the catalytic converter working?'], ...(b2 ? [['o2up2', 'ecuA', blu, .026, 'Upstream oxygen sensor: is the mix rich or lean?'], ['o2down2', 'ecuA', '#17a3a3', .026, 'Downstream oxygen sensor: is the catalytic converter working?']] : [])] },
    fan: { name: 'Cooling fan', test: 'Fan not running when hot? Check the fuse, then swap the relay, then look for 12 V at the fan plug. Power but no spin means a dead motor.', wires: [['Bpos', 'fuse', red, .045, 'Battery feed to the fuse box.'], ['relay', 'fan', red, .045, 'Fused power from the fan relay to the fan motor.'], ...(side || mid ? [['relay', 'fan2', red, .045, 'Fused power from the fan relay to the fan motor.']] : []), ['ect', 'ecuB', grn, .028, 'Coolant temperature sensor tells the computer the engine is hot.'], ['ecuA', 'relay', blu, .028, 'The computer switches the fan relay on.'], ['gnd', 'Bneg', blk, .05, 'Ground path back to battery negative.']] }
  };
}
