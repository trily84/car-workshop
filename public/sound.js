// All game sounds, generated in code: no recordings to load. Every fn returns mono samples at RATE; engine loops repeat without a seam.
export const RATE = 32000;
const PI2 = Math.PI * 2, R = RATE; let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, nz = () => rnd() * 2 - 1, rr = (a, b) => a + (b - a) * rnd();
const buf = s => new Float32Array(Math.round(s * R)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function filt(x, type, f, q = .8, loop = false) { // biquad; loop=true runs twice so the end flows into the start
  const w = PI2 * Math.min(f, R * .47) / R, c = Math.cos(w), al = Math.sin(w) / 2 / q, a0 = 1 + al; let b0, b1, b2; if (type === 'lp') { b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; }
  const a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let p = loop ? 0 : 1; p < 2; p++) for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
const mix = (o, x, g = 1, at = 0, wrap = false) => { const s = Math.round(at * R); for (let i = 0; i < x.length; i++) { let j = i + s; if (wrap) j %= o.length; if (j < o.length) o[j] += x[i] * g; } return o; };
const map = (x, f) => { for (let i = 0; i < x.length; i++) x[i] = f(x[i], i / R, i); return x; }, noise = s => map(buf(s), nz);
const level = (x, rms = .15, peak = .92) => { let e = 0; for (const v of x) e += v * v; const g = rms / Math.sqrt(e / x.length || 1); return map(x, v => peak * Math.tanh(v * g / peak)); }, top = (x, p = .8) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); return map(x, v => v * p / m); };
const fade = (x, a = .004, b = .02) => { const n = x.length; return map(x, (v, t, i) => v * Math.min(1, t / a, (n - i) / R / b)); };
const ping = (s, fs, d, g = 1) => map(buf(s), (_, t) => fs.reduce((a, f, i) => a + Math.sin(PI2 * f * t + i) * Math.exp(-t * d * (1 + i * .35)) / (1 + i * .45), 0) * g); // struck metal
const hit = (s, f, d, q = 1) => filt(map(buf(s), (_, t) => nz() * Math.exp(-t * d)), 'bp', f, q), thud = (f = 80, s = .3, d = 16) => map(buf(s), (_, t) => Math.sin(PI2 * (f * t + f * .5 * (1 - Math.exp(-t * 30)) / 30)) * Math.exp(-t * d));
const seq = (s, items) => { const o = buf(s); for (const [at, x, g = 1] of items) mix(o, x, g, at); return o; };
const wave = (s, f, h = [1]) => { const o = buf(s); let ph = 0; for (let i = 0; i < o.length; i++) { ph += PI2 * (typeof f === 'function' ? f(i / R) : f) / R; for (let k = 0; k < h.length; k++) o[i] += h[k] * Math.sin(ph * (k + 1)); } return o; };

/* ---------- engines ---------- */
const ENG = { // res: exhaust resonances. second bank gets its own pipe length, which gives a V8 its burble
  i4: { order: [1, 3, 4, 2], rpm: 780, res: [[98, 1], [205, .8], [430, .5], [900, .25]], bank: () => 0 },
  i6: { order: [1, 5, 3, 6, 2, 4], rpm: 720, res: [[112, 1], [228, .9], [470, .5], [1150, .3]], bank: () => 0 },
  v6: { order: [1, 2, 3, 4, 5, 6], rpm: 720, res: [[104, 1], [190, .8], [410, .55], [980, .25]], bank: c => 1 - c % 2, bg: .8, bd: .0022 },
  v8: { order: [1, 8, 7, 3, 6, 5, 4, 2], rpm: 640, res: [[72, 1.2], [138, 1], [290, .6], [640, .28]], bank: c => 1 - c % 2, bg: .55, bd: .0055 },
  v12: { order: [1, 7, 5, 11, 3, 9, 6, 12, 2, 8, 4, 10], rpm: 680, res: [[135, .9], [270, .9], [560, .6], [1350, .4]], bank: c => c > 6 ? 1 : 0, bg: .92, bd: .001 }
};
const c2e = k => ({ s8: 'v8', s12: 'v12' })[k] || k; // the sports cars share these engines
export function engine(key = 'i6', fault = 'normal') {
  key = c2e(key); seed = 11; const e = ENG[key], n = e.order.length, slow = /hunt|stumble/.test(fault), C = slow ? 28 : 14, bad = fault === 'misfire' ? (key === 'v12' ? 5 : 1) : -1, ev = [], step = 720 / n; let t = 0, dip = 0;
  for (let c = 0; c < C; c++) for (let k = 0; k < n; k++) { const f = (c + k / n) / C, cyl = e.order[k]; let w = e.rpm * 6 * (1 + .006 * nz()), a = 1 + .07 * nz(); if (fault === 'hunt') w *= 1 + .3 * Math.sin(PI2 * f * 2) + .06 * Math.sin(PI2 * f * 5); let miss = cyl === bad; if (fault === 'stumble' && rnd() < .13) miss = true; if (miss) { a = .06; dip = 1; } w *= 1 - .13 * dip; dip *= .62; ev.push({ t, a, cyl, c, k, d: step / w, miss }); t += step / w; }
  const N = Math.round(t * R), L = N / R, ex = new Float32Array(N), mech = new Float32Array(N), env = new Float32Array(N); const put = (o, at, x, g) => { const s = Math.round(at * R) + N; for (let i = 0; i < x.length; i++) o[(s + i) % N] += x[i] * g; };
  const open = fault === 'boostleak' ? 1.2 : 1, loud = fault === 'loud';
  for (const v of ev) { const b = e.bank(v.cyl), g = v.a * (b ? e.bg : 1), pl = map(buf(.014), (_, q) => { const u = q / .0024; return (u * Math.exp(1 - u) - .32 * Math.exp(-((q - .0065) ** 2) / 6e-6)) + .22 * nz() * Math.exp(-q * 260); }); put(ex, v.t + (b ? e.bd : 0), pl, g * open); put(env, v.t, map(buf(Math.min(.06, v.d * 1.6)), (_, q) => Math.exp(-q * 45)), 1); for (const o of [.35, .8]) put(mech, v.t + v.d * o + rr(-3e-4, 3e-4), map(buf(.005), (_, q) => nz() * Math.exp(-q * 900)), .5 * rr(.6, 1)); }
  const o = new Float32Array(N); for (const [f, g] of e.res) mix(o, filt(ex, 'bp', f, 1.7, true), g * 1.9); mix(o, filt(ex, 'lp', 1500, .7, true), .22); map(o, v => Math.tanh(v * 2.6)); { const mid = filt(filt(o, 'hp', 260, .7, true), 'lp', 2400, .7, true), low = filt(filt(o, 'hp', 60, .7, true), 'lp', 260, .7, true); level(mid, .13, 2); level(low, .13, 2); map(o, (v, q, i) => low[i] + mid[i]); } // keep the growl audible on small tablet speakers
  if (loud) { mix(o, filt(ex, 'bp', 620, .6, true), 2.4); mix(o, map(filt(map(new Float32Array(N), nz), 'bp', 950, .6, true), (v, q, i) => v * env[i]), 1.1); map(o, v => Math.tanh(v * 2.2)); }
  const air = new Float32Array(N); map(air, nz); mix(o, filt(map(filt(air, 'bp', 620, .7, true), (v, q, i) => v * (.35 + env[i])), 'lp', 1800, .7, true), .28); mix(o, filt(mech, 'bp', 2600, 1.3, true), .5); level(o, .15);
  const add = (x, r) => mix(o, level(x, r, 2)), rev = (h, i) => { const u = i / N; return PI2 * Math.round(h * C * 2) * u; }; // rev(h): h cycles per crank turn, locked to the loop
  const fresh = () => new Float32Array(N);
  if (fault === 'tick' || fault === 'exhtick') { const x = fresh(), cy = fault === 'tick' ? [2, 3] : [1]; for (const v of ev) if (cy.includes(v.cyl)) put(x, v.t + v.d * .5, fault === 'tick' ? mix(hit(.03, 3600, 260, 3), ping(.03, [2900, 4300], 220)) : hit(.045, 1500, 95, .9), v.a * rr(.8, 1)); add(x, fault === 'tick' ? .075 : .13); }
  if (fault === 'catrattle') { const x = fresh(); for (const v of ev) for (let j = 0; j < 5; j++) if (rnd() < .75) put(x, v.t + rr(0, v.d), ping(.05, [rr(1500, 2300), rr(2700, 3900), rr(4300, 6200)], rr(60, 130)), rr(.15, 1)); add(x, .13); }
  if (fault === 'squeal' || fault === 'chirp') { const x = map(fresh(), (_, q, i) => { const ph = rev(168, i) + 2.2 * Math.sin(rev(1, i)) + .8 * Math.sin(rev(3, i)); const am = fault === 'squeal' ? .75 + .25 * Math.sin(rev(2, i)) : Math.max(0, Math.sin(rev(.5, i))) ** 24; return (Math.sin(ph) + .5 * Math.sin(ph * 2) + .22 * Math.sin(ph * 3) + .25 * nz()) * am; }); add(filt(x, 'bp', 2300, .8, true), fault === 'squeal' ? .17 : .085); }
  if (fault === 'altwhine') add(map(fresh(), (_, q, i) => (Math.sin(rev(60, i)) + .7 * Math.sin(rev(120, i)) + .4 * Math.sin(rev(180, i) + 1)) * (.8 + .2 * Math.sin(rev(2.5, i)))), .085);
  if (fault === 'growl') { const x = filt(map(fresh(), nz), 'bp', 340, 1.1, true), y = filt(map(fresh(), nz), 'bp', 1250, 2, true); add(map(x, (v, q, i) => (v + .6 * y[i]) * (.35 + .65 * Math.max(0, Math.sin(rev(1.5, i))) ** 2 + .25 * Math.sin(rev(9, i)))), .15); }
  if (fault === 'hunt') add(filt(filt(map(fresh(), nz), 'hp', 3000, .7, true), 'bp', 5200, .8, true), .055);
  if (fault === 'boostleak') add(map(filt(map(fresh(), nz), 'bp', 1500, .6, true), (v, q, i) => v * (.7 + .3 * Math.sin(PI2 * 2 * i / N))), .13);
  if (fault === 'turbowhine') add(map(fresh(), (_, q, i) => { const s = Math.sin(PI2 * i / N), ph = rev(230, i) - 520 * Math.cos(PI2 * i / N) * .9; return (Math.sin(ph) + .35 * Math.sin(ph * 2.01) + .15 * nz()) * (.65 + .35 * s); }), .1);
  level(o, loud ? .24 : .16); return o;
}

/* ---------- cranking ---------- */
function crank(s, { cps = 5.2, sag = 0, end = 0, whine = 1 } = {}) { seed = 5; const o = buf(s); let ph = 0; for (let i = 0; i < o.length; i++) { const t = i / R, u = t / s, sp = Math.min(1, t * 9) * (1 - sag * u); ph += cps * sp / R; const load = .5 + .5 * Math.sin(PI2 * ph), m = PI2 * ph * 62; o[i] = (Math.sin(m + 1.3 * load) * .5 + Math.sin(m * 2.02) * .28 + Math.sin(m * 3.01) * .16) * (.45 + .55 * load) * whine + nz() * .22 * (.3 + load) + Math.sin(PI2 * ph * 2) * .5 * load; }
  const x = filt(filt(o, 'lp', 2600), 'hp', 90); mix(x, ping(.12, [420, 1130, 2300], 45), .6); level(x, .15); { const hi = level(filt(x, 'hp', 320), .11, 2); mix(x, hi, 1); } if (end) mix(x, hit(.1, 700, 40), .6, s - .1); return fade(level(x, .15), .003, .06); }
const click = (g = 1) => mix(hit(.03, 2400, 300, 1.5), ping(.05, [900, 2100], 160), .7 * g), relay = () => seq(.12, [[0, click()], [.012, thud(190, .05, 90), .5]]);
const road = (s, g = .05) => level(filt(filt(noise(s), 'lp', 420, .7, true), 'hp', 60, .7, true), g);
const loopy = (s, f) => { const o = buf(s), n = o.length; for (let i = 0; i < n; i++) o[i] = f(i / R, i / n, i); return o; };
const chord = (fs, gap, len, h = [1, .35, .12]) => seq(gap * fs.length + len, fs.map((f, i) => [i * gap, map(wave(len, f, h), (v, t) => v * Math.min(1, t * 200) * Math.exp(-t * 5.5 / len)), .5]));
const bubbles = (s, rate, lo, hi, d = 28) => { const o = buf(s); for (let i = 0; i < s * rate; i++) { const f = rr(lo, hi); mix(o, map(wave(.09, t => f * (1 + t * 9)), (v, t) => v * Math.exp(-t * d) * Math.min(1, t * 400)), rr(.2, 1), rr(0, s - .1)); } return o; };
const spray = (s, f = 4200, q = .6) => fade(level(filt(noise(s), 'bp', f, q), .13), .03, .12);

// id: [name, group, loops, make]
export const SFX = {
  start: ['Normal start', 'Starting', 0, () => crank(.85, { end: 1 })],
  rapidclick: ['Fast clicking: weak battery', 'Starting', 0, () => { seed = 3; const o = buf(2.2); for (let i = 0; i < 26; i++) { mix(o, click(), rr(.75, 1), .05 + i * .078 + rr(-.004, .004)); mix(o, thud(150, .05, 90), .35, .055 + i * .078); } return top(o, .8); }],
  singleclick: ['One heavy click: starter', 'Starting', 0, () => { seed = 4; return top(seq(.9, [[0, click()], [.03, thud(95, .3, 22), 1.3], [.03, ping(.3, [310, 780, 1650], 24), .6], [.036, hit(.06, 1100, 60), .8]]), .9); }],
  dead: ['Key turns, nothing happens', 'Starting', 0, () => { seed = 6; return top(seq(1.2, [[0, click(), .5], [.09, click(), .35], [.75, click(), .45]]), .35); }],
  slowcrank: ['Slow cranking', 'Starting', 0, () => crank(2.6, { cps: 2.3, sag: .55 })],
  longcrank: ['Long crank, then starts', 'Starting', 0, () => crank(3.6, { cps: 5.2, end: 1 })],
  cranknostart: ['Cranks but never starts', 'Starting', 0, () => crank(3.2, { cps: 5.4 })],
  chainrattle: ['Cold start chain rattle', 'Starting', 0, () => { seed = 9; const e = engine('i4'), n = 2.9 * R, o = buf(2.9), x = buf(2.9); for (let i = 0; i < n; i++) o[i] = e[i % e.length]; for (let t = 0; t < 2.2; t += rr(.008, .02)) mix(x, ping(.04, [rr(1100, 1700), rr(2300, 3300), rr(3800, 5200)], 130), rr(.2, 1) * (1 - t / 2.3), t); mix(o, level(x, .15, 2)); return fade(level(o, .17), .01, .25); }],
  pop: ['Pipe pops off', 'Leaks and fluids', 0, () => { seed = 2; return top(seq(1.4, [[0, thud(120, .2, 26), 1.6], [0, hit(.12, 900, 40, .6), 2], [.03, map(filt(noise(1.3), 'bp', 1400, .5), (v, t) => v * Math.exp(-t * 3)), .7]]), .9); }],
  steam: ['Steam escaping', 'Leaks and fluids', 1, () => { seed = 21; const a = filt(filt(noise(2.4), 'hp', 2500, .7, true), 'lp', 9000, .7, true); return level(map(a, (v, t) => v * (.8 + .2 * Math.sin(PI2 * t / 2.4 * 5))), .12); }],
  boil: ['Coolant bubbling', 'Leaks and fluids', 0, () => { seed = 22; return fade(level(mix(bubbles(2.6, 26, 170, 520, 24), filt(noise(2.6), 'bp', 500, .7), .12), .15), .05, .3); }],
  drip: ['Dripping leak', 'Leaks and fluids', 0, () => { seed = 23; const d = f => map(wave(.14, t => f * (1 + t * 7)), (v, t) => v * Math.exp(-t * 34) * Math.min(1, t * 500)); return top(seq(2.4, [[.1, d(900)], [.85, d(1010), .8], [1.02, d(1500), .25], [1.7, d(870)]]), .7); }],
  sizzle: ['Oil sizzling on hot metal', 'Leaks and fluids', 0, () => { seed = 24; const o = filt(noise(2.2), 'hp', 3500); map(o, v => v * .25); for (let i = 0; i < 150; i++) mix(o, hit(.012, rr(3000, 8000), 500), rr(.2, 1.4), rr(0, 2.1)); return fade(level(o, .1), .15, .4); }],
  thump: ['Flat tire thumping', 'Driving', 1, () => { seed = 31; const o = road(2, .035); for (let i = 0; i < 8; i++) { mix(o, thud(68, .2, 24), i % 1 ? .5 : .62, i * .25, true); mix(o, filt(hit(.09, 260, 40), 'lp', 900), .9, i * .25 + .01, true); } return level(o, .15); }],
  brakesqueal: ['Brakes squealing', 'Driving', 0, () => { seed = 32; const x = map(wave(2, t => 2350 + 60 * Math.sin(PI2 * 5.5 * t) - 260 * (t / 2) ** 3, [1, .45, .3, .12]), (v, t) => v * (.8 + .2 * Math.sin(PI2 * 23 * t)) * Math.min(1, t * 6)); return fade(level(mix(x, filt(noise(2), 'bp', 2600, 1.5), .5), .12), .05, .25); }],
  brakegrind: ['Brakes grinding', 'Driving', 0, () => { seed = 33; const a = filt(noise(2.1), 'bp', 780, 1.6), b = filt(noise(2.1), 'bp', 1900, 2.5), c = filt(noise(2.1), 'lp', 220); return fade(level(map(a, (v, t, i) => (v + .8 * b[i] + .7 * c[i]) * (.55 + .45 * Math.sin(PI2 * (9 * t - 1.9 * t * t)))), .17), .03, .2); }],
  bearinghum: ['Wheel bearing hum', 'Driving', 1, () => { seed = 34; const o = road(2, .03), x = loopy(2, t => (Math.sin(PI2 * 142 * t) + .7 * Math.sin(PI2 * 284 * t) + .45 * Math.sin(PI2 * 426 * t) + .25 * Math.sin(PI2 * 710 * t)) * (.7 + .3 * Math.sin(PI2 * 6 * t))); return level(mix(o, level(x, .12, 2)), .14); }],
  shimmy: ['Wheel shaking at speed', 'Driving', 1, () => { seed = 35; const o = road(2, .05); for (let i = 0; i < 26; i++) { mix(o, thud(58, .07, 45), .28, i / 13, true); mix(o, hit(.02, 1500, 200), .22, i / 13 + .012, true); } return level(o, .13); }],
  bumpclunk: ['Clunk over bumps', 'Driving', 0, () => { seed = 36; const k = g => seq(.4, [[0, thud(82, .3, 20), 1.2 * g], [.012, ping(.25, [240, 610, 1370], 28), .7 * g], [.02, hit(.05, 900, 70), .8 * g], [.13, thud(95, .2, 28), .5 * g], [.135, ping(.15, [260, 690], 40), .35 * g]]); return top(mix(seq(2.2, [[.15, k(1)], [1.1, k(.85)], [1.5, k(.5)]]), road(2.2, .05)), .9); }],
  cvclick: ['Clicking in a turn', 'Driving', 1, () => { seed = 37; const o = road(1.98, .025); for (let i = 0; i < 9; i++) mix(o, mix(hit(.03, 1900, 180, 2), ping(.06, [780, 1720], 90), .8), rr(.8, 1), i * .22, true); return top(o, .7); }],
  pipebang: ['Exhaust banging', 'Driving', 0, () => { seed = 38; const k = () => seq(.5, [[0, ping(.45, [175, 415, 930, 1720], 13), 1], [0, thud(105, .2, 28), .8], [.09, ping(.3, [180, 430, 960], 18), .45]]); return top(mix(seq(2.4, [[.1, k()], [.75, k(), .7], [1.0, k(), .5], [1.7, k(), .9]]), road(2.4, .05)), .85); }],
  driveclunk: ['Driveshaft clunk', 'Driving', 0, () => { seed = 39; const o = road(2.4, .05), k = seq(.35, [[0, thud(120, .2, 26), 1.2], [0, ping(.25, [520, 1240, 2210], 30), .6]]); mix(o, k, .8, .15); mix(o, k, .7, 1.2); for (let i = 0; i < 24; i++) mix(o, thud(74, .05, 60), .16, i / 10); return top(o, .85); }],
  roadnoise: ['Rough tire noise', 'Driving', 1, () => { seed = 40; const o = road(2, .06), x = filt(noise(2), 'bp', 520, 1.2, true); mix(o, map(x, (v, t) => v * (.55 + .45 * Math.sin(PI2 * 14 * t))), .5); return level(o, .14); }],
  shift: ['Gear shift', 'Body and lights', 0, () => { seed = 46; return top(seq(.4, [[0, hit(.08, 600, 40), .5], [.1, thud(160, .1, 45), 1], [.1, click(), .7], [.11, ping(.12, [420, 1150], 50), .4]]), .65); }],
  blower: ['Cabin fan', 'Body and lights', 1, () => { seed = 47; const a = filt(noise(2.4), 'bp', 480, .5, true), b = loopy(2.4, t => Math.sin(PI2 * 210 * t) * .05); return level(mix(a, b), .075); }],
  washerhum: ['Washer pump humming', 'Body and lights', 0, () => { seed = 41; return fade(level(filt(map(wave(1.6, t => 205 + 25 * Math.min(1, t * 4), [1, .7, .5, .35, .25]), v => v + .25 * nz()), 'bp', 700, .5), .11), .02, .06); }],
  lightswitch: ['Light switch', 'Body and lights', 0, () => { seed = 42; return top(seq(.16, [[0, click()], [.05, relay(), .6]]), .55); }],
  blinker: ['Turn signal', 'Body and lights', 1, () => { seed = 43; return top(seq(.72, [[.02, click()], [.38, mix(hit(.03, 1700, 280, 1.5), ping(.05, [650, 1500], 160), .7), .8]]), .5); }],
  horn: ['Horn', 'Body and lights', 0, () => fade(level(mix(wave(.7, 415, [1, .8, .7, .5, .4, .25]), wave(.7, 522, [1, .8, .7, .5, .4, .25])), .17), .012, .05)],
  hoodopen: ['Hood opens', 'Body and lights', 0, () => { seed = 44; const cr = map(filt(wave(.7, t => 210 + 90 * t + 14 * Math.sin(PI2 * 17 * t), [1, .8, .7, .6, .5]), 'bp', 900, 1.5), (v, t) => v * (.4 + .6 * (Math.sin(PI2 * 31 * t) > .1)) * Math.sin(Math.PI * t / .7)); return top(seq(1.35, [[0, click()], [.02, ping(.2, [340, 900], 30), .7], [.2, cr, .35], [.35, map(filt(noise(.9), 'bp', 2600, .7), (v, t) => v * Math.sin(Math.PI * t / .9)), .35], [1.2, thud(130, .1, 40), .4]]), .75); }],
  hoodclose: ['Hood closes', 'Body and lights', 0, () => { seed = 45; return top(seq(.8, [[0, map(filt(noise(.25), 'bp', 700, .6), (v, t) => v * t * 4), .4], [.25, thud(70, .4, 15), 1.7], [.25, hit(.1, 500, 35, .7), 1.5], [.262, ping(.3, [230, 520, 1180], 26), .5], [.3, click(), .8]]), .9); }],
  ratchet: ['Ratchet', 'Tools', 0, () => { seed = 51; const o = buf(1.5); for (let k = 0; k < 3; k++) { for (let i = 0; i < 9; i++) mix(o, mix(hit(.014, 3300, 420, 2), ping(.03, [2100, 3700], 230), .6), rr(.7, 1), k * .5 + i * .024); mix(o, filt(hit(.16, 480, 14), 'lp', 900), .45, k * .5 + .26); } return top(o, .6); }],
  impact: ['Impact wrench', 'Tools', 0, () => { seed = 52; const o = buf(1.3); for (let t = .16; t < 1.12; t += .031) { mix(o, ping(.05, [720, 1680, 3100], 75), rr(.8, 1), t); mix(o, hit(.02, 2300, 190), .9, t); } mix(o, fade(filt(wave(1.2, t => 190 + 420 * Math.min(1, t * 7), [1, .6, .5, .4, .3]), 'lp', 2600), .02, .1), .22); mix(o, fade(filt(noise(1.2), 'hp', 3000), .03, .15), .16); return top(o, .8); }],
  torque: ['Torque wrench click', 'Tools', 0, () => { seed = 53; return top(seq(.62, [[0, filt(wave(.38, t => 118 + 60 * t, [1, .8, .6, .5]), 'bp', 420, 1), .14], [.4, click(), 1.4], [.405, ping(.16, [1250, 2650, 4200], 42), .9], [.41, thud(210, .08, 60), .6]]), .8); }],
  screw: ['Screwdriver', 'Tools', 0, () => { seed = 54; const o = buf(1); for (let k = 0; k < 3; k++) mix(o, map(filt(noise(.24), 'bp', 1500 + k * 180, 2.2), (v, t) => v * Math.sin(Math.PI * t / .24) * (.6 + .4 * Math.sin(PI2 * 48 * t))), 1, k * .32); return top(o, .5); }],
  boltdrop: ['Bolt into tray', 'Tools', 0, () => { seed = 55; const b = f => ping(.28, [f, f * 1.62, f * 2.71, f * 3.9], 19); return top(seq(.7, [[0, b(2150)], [.11, b(2350), .5], [.175, b(2250), .28], [.215, b(2420), .15]]), .55); }],
  unplug: ['Connector unclips', 'Tools', 0, () => { seed = 56; return top(seq(.3, [[0, click(.5), .6], [.1, hit(.05, 1300, 70), .8], [.14, hit(.04, 2700, 160, 2), 1]]), .55); }],
  plugin: ['Connector clicks in', 'Tools', 0, () => { seed = 57; return top(seq(.28, [[0, hit(.09, 800, 40), .35], [.12, mix(hit(.03, 3000, 260, 3), ping(.05, [1500, 3200], 150), .8), 1.3], [.125, thud(230, .05, 90), .5]]), .7); }],
  partoff: ['Part comes off', 'Tools', 0, () => { seed = 58; return top(seq(.62, [[0, map(filt(noise(.3), 'bp', 900, 1), (v, t) => v * Math.sin(Math.PI * t / .3)), .7], [.27, ping(.3, [430, 1010, 2100], 22), .7], [.27, hit(.05, 1400, 80), .7]]), .6); }],
  parton: ['Part goes in', 'Tools', 0, () => { seed = 59; return top(seq(.55, [[0, map(filt(noise(.18), 'bp', 800, 1), (v, t) => v * t * 5), .5], [.18, thud(125, .2, 28), 1.1], [.18, ping(.3, [390, 940, 1900], 26), .7], [.185, hit(.05, 1200, 80), .8]]), .7); }],
  hosetwist: ['Hose twists off', 'Tools', 0, () => { seed = 60; return top(seq(.85, [[0, map(wave(.3, t => 330 + 260 * Math.sin(t * 13), [1, .7, .5, .3]), (v, t) => v * Math.sin(Math.PI * t / .3)), .4], [.36, map(wave(.22, t => 420 + 500 * t, [1, .7, .5, .3]), (v, t) => v * Math.sin(Math.PI * t / .22)), .4], [.6, map(wave(.12, t => 260 + 1900 * t), (v, t) => v * Math.exp(-t * 26)), 1.3], [.6, hit(.05, 700, 60), .7]]), .6); }],
  brush: ['Wire brush', 'Tools', 0, () => { seed = 61; const o = buf(1.3); for (let k = 0; k < 6; k++) mix(o, map(filt(noise(.18), 'bp', k % 2 ? 4200 : 3300, .8), (v, t) => v * Math.sin(Math.PI * t / .18)), 1, k * .2); return top(o, .5); }],
  mallet: ['Rubber mallet', 'Tools', 0, () => { seed = 62; const k = () => mix(thud(150, .2, 30), hit(.05, 520, 60), 1); return top(seq(1.1, [[0, k()], [.38, k(), .9], [.76, k()]]), .8); }],
  lift: ['Car lift rising', 'Tools', 0, () => { seed = 63; const o = level(filt(map(wave(2.4, t => 96 + 14 * Math.min(1, t * 5), [1, .8, .6, .6, .4, .3]), v => v + .5 * nz()), 'lp', 1300), .1); for (let i = 0; i < 5; i++) mix(o, seq(.2, [[0, ping(.2, [520, 1320, 2500], 26)], [0, thud(110, .15, 30)]]), .42, .4 + i * .42); return top(fade(o, .06, .15), .85); }],
  drain: ['Oil draining', 'Tools', 0, () => { seed = 64; return fade(level(map(mix(bubbles(2.6, 42, 230, 640, 30), filt(noise(2.6), 'bp', 950, .8), .45), (v, t) => v * (1 - .55 * t / 2.6)), .13), .06, .3); }],
  pour: ['Pouring oil or coolant', 'Tools', 0, () => { seed = 65; const o = buf(2.2); for (let i = 0; i < 9; i++) mix(o, bubbles(.22, 28, 240 + i * 22, 420 + i * 30, 20), 1, .05 + i * .22); return fade(level(mix(o, filt(noise(2.2), 'bp', 1300, .7), .16), .13), .05, .2); }],
  spray: ['Cleaner spray', 'Tools', 0, () => { seed = 66; return mix(spray(1), click(), .15); }],
  water: ['Washer spray', 'Tools', 0, () => { seed = 67; return mix(spray(1.1, 2600, .5), bubbles(1.1, 30, 700, 1700, 40), .12); }],
  airfill: ['Air into the tire', 'Tools', 0, () => { seed = 68; return seq(2, [[0, spray(.8, 3000, .7)], [.95, spray(.7, 3300, .7)], [1.72, spray(.13, 5000), 1.1]]); }],
  compressor: ['Smoke machine', 'Tools', 1, () => { seed = 69; return level(mix(loopy(2, t => Math.sin(PI2 * 60 * t) * .7 + Math.sin(PI2 * 120 * t) * .5 + Math.sin(PI2 * 240 * t) * .3), filt(noise(2), 'bp', 900, .5, true), .5), .09); }],
  meter: ['Meter beep', 'Tools', 0, () => fade(wave(.28, 2050, [.3, .06]), .004, .01)],
  scan: ['Scan tool reads', 'Tools', 0, () => seq(1, [[0, fade(wave(.07, 1300, [.25, .08]))], [.13, fade(wave(.07, 1300, [.25, .08]))], [.26, fade(wave(.07, 1300, [.25, .08]))], [.6, fade(wave(.1, 1760, [.28, .08]))], [.72, fade(wave(.18, 2350, [.28, .08]))]])],
  tap: ['Button tap', 'Game', 0, () => { seed = 71; return top(mix(hit(.02, 1800, 300), map(wave(.05, 640), (v, t) => v * Math.exp(-t * 90)), .7), .32); }],
  hint: ['Hint appears', 'Game', 0, () => top(chord([880, 1175], .09, .5), .38)],
  right: ['Correct', 'Game', 0, () => top(chord([523, 659, 784], .085, .45), .5)],
  wrong: ['Try again', 'Game', 0, () => top(chord([262, 220], .16, .4, [1, .5, .3]), .4)],
  cash: ['Paid', 'Game', 0, () => { seed = 72; return top(seq(1.1, [[0, click(), .7], [.05, hit(.12, 700, 30), .5], [.16, ping(.8, [2093, 4190, 6280], 6), .9], [.24, ping(.8, [2637, 5270], 6), .8], ...[.4, .47, .52, .6].map(t => [t, ping(.2, [rr(3000, 4800), rr(5200, 7000)], 26), .35])]), .55); }],
  buy: ['Buy a part or tool', 'Game', 0, () => { seed = 73; return top(seq(.6, [[0, ping(.4, [2350, 4700], 12)], [.09, ping(.45, [3136, 6270], 11)]]), .4); }],
  done: ['Job complete', 'Game', 0, () => top(seq(1.9, [[0, chord([392, 523, 659, 784], .11, .5)], [.46, map(wave(1.3, 523, [1, .4, .15]), (v, t) => v * Math.exp(-t * 2.4)), .4], [.46, map(wave(1.3, 659, [1, .4, .15]), (v, t) => v * Math.exp(-t * 2.4)), .4], [.46, map(wave(1.3, 1047, [1, .3]), (v, t) => v * Math.exp(-t * 2.4)), .35]]), .55)],
  unlock: ['New tool unlocked', 'Game', 0, () => top(chord([659, 784, 988, 1319], .075, .8), .45)]
};
export const FAULTS = { normal: 'Healthy', loud: 'Roaring: hole in the exhaust', misfire: 'One dead cylinder', stumble: 'Random stumbles', hunt: 'Speed goes up and down, hiss', tick: 'Light tapping: low oil', exhtick: 'Exhaust leak ticking', catrattle: 'Converter rattle', squeal: 'Belt squeal', chirp: 'Belt chirp', altwhine: 'Alternator whine', growl: 'Water pump growl', boostleak: 'Loud whoosh: boost leak', turbowhine: 'Turbo siren' };

/* ---------- playback ---------- */
export class Sound {
  constructor() { this.cache = new Map(); this.loops = new Map(); this.muted = false; }
  wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } if (!this.ctx) { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createDynamicsCompressor(); this.out.threshold.value = -10; this.out.ratio.value = 4; this.master = this.ctx.createGain(); this.out.connect(this.master).connect(this.ctx.destination); this.master.gain.value = this.muted ? 0 : 1; } if (this.ctx.state !== 'running') this.ctx.resume(); return this.ctx; } // call from a tap
  mute(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 1; }
  get(id, eng) { const k = id.startsWith('eng:') ? `${id}:${eng}` : id; if (!this.cache.has(k)) { const d = id.startsWith('eng:') ? engine(eng, id.slice(4)) : SFX[id][3](), b = this.ctx.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); this.cache.set(k, b); } return this.cache.get(k); }
  play(id, { gain = 1, rate = 1, loop = false, eng = 'i6', at = 0, key } = {}) { const c = this.wake(), s = c.createBufferSource(), g = c.createGain(); s.buffer = this.get(id, eng); s.loop = loop; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(this.out); s.start(c.currentTime + at); if (key) { this.stop(key); this.loops.set(key, { s, g }); } return { s, g, len: s.buffer.duration }; }
  stop(key, t = .12) { const l = this.loops.get(key); if (!l) return; this.loops.delete(key); const n = this.ctx.currentTime; l.g.gain.setTargetAtTime(0, n, t / 3); l.s.stop(n + t * 2 + .05); }
  startEngine(eng, fault = 'normal') { this.wake(); this.play('start', { gain: .9 }); const l = this.play('eng:' + fault, { eng, loop: true, key: 'engine', at: .72 }), n = this.ctx.currentTime + .72; l.g.gain.setValueAtTime(.0, n); l.g.gain.linearRampToValueAtTime(1, n + .08); const r = l.s.playbackRate; r.setValueAtTime(1, n); r.linearRampToValueAtTime(1.75, n + .22); r.setTargetAtTime(1, n + .3, .35); }
  rev(x) { const l = this.loops.get('engine'); if (l) l.s.playbackRate.setTargetAtTime(x, this.ctx.currentTime, x > 1 ? .22 : .4); }
  stopEngine() { const l = this.loops.get('engine'); if (!l) return; l.s.playbackRate.setTargetAtTime(.35, this.ctx.currentTime, .22); this.stop('engine', .55); }
  symptom(id, eng, done) { // plays a job's sound once, as the player hears it
    this.stop('sym'); const e = id.startsWith('eng:'), loop = e || SFX[id][2]; const p = this.play(id, { eng, loop, key: 'sym' }), t = loop ? 4.5 : p.len; clearTimeout(this.tm); this.tm = setTimeout(() => { this.stop('sym'); done?.(); }, t * 1000);
  }
}
// Recorded speech. It plays through a normal media element, because phones silence web audio when the ring switch is off.
// say.json: p = pack files, c = { key: [pack, offset, length] }. Keys are "#id" for titles and customers, or a hash of the words.
const HUSH = (() => { const n = 2400, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0)); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b)); })();
export class Voice {
  constructor(snd) { this.snd = snd; this.clips = new Map(); this.packs = {}; const u = () => this.unlock(); for (const t of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(t, u, { capture: true, passive: true }); }
  unlock() { // runs inside a tap: from then on the phone lets this one player start by itself
    if (this.open) return; const a = this.el ??= Object.assign(new Audio(), { preload: 'auto' }); if (this.busy) return; a.src = HUSH; const p = a.play(); p?.then(() => { this.open = true; }).catch(() => { });
    if (!navigator.audioSession && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && !this.keep) { this.keep = Object.assign(new Audio(HUSH), { loop: true }); this.keep.play().catch(() => { this.keep = null; }); } // older iPhones: keeps sound effects audible with the ring switch off
  }
  index() { return this.idx ??= fetch('say.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { this.idx = null; return null; }); }
  pack(p) { return this.packs[p] ??= fetch(p + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete this.packs[p]; return null; }); }
  load(...names) { return this.index().then(x => x && Promise.all((names.length ? names : ['say-said', 'say-game', 'say-names']).filter(n => x.p.includes(n)).map(n => this.pack(n)))); }
  static key(t) { let h = 0x811c9dc5; for (const c of new TextEncoder().encode(t)) { h ^= c; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
  say(...ids) { return this.run(ids.map(i => ['#' + i, ''])); }
  read(...texts) { return this.run(texts.map(t => [Voice.key(t), t])); }
  async run(list) { // resolves true if everything asked for was heard; a new call cuts off the old one
    this.hush(); if (this.snd.muted) return false; this.snd.wake(); this.unlock(); const me = this.turn = {}, live = () => this.turn === me; let ok = true;
    for (const [k, words] of list) { const x = await this.index(); if (!live()) return true; const e = x?.c[k]; let done = false;
      if (e) { if (!this.clips.has(k)) { const b = await this.pack(x.p[e[0]]); if (!live()) return true; if (b) { const raw = b.slice(e[1], e[1] + e[2]); this.clips.set(k, { raw, url: URL.createObjectURL(new Blob([raw], { type: 'audio/mpeg' })) }); } } const c = this.clips.get(k); if (c) { done = await this.viaPlayer(c, live); if (!live()) return true; if (!done) done = await this.viaWebAudio(c, live); if (!live()) return true; } }
      if (!done && words) done = await this.viaDevice(words); if (!live()) return true; ok &&= done; }
    return ok; }
  viaPlayer(c, live) { return new Promise(res => { const a = this.el; let started = false, over = false, tm; const end = v => { if (over) return; over = true; clearTimeout(tm); a.onplaying = a.onended = a.onerror = null; this.busy = false; res(v); }; this.busy = true; this.cut = () => { a.pause(); end(true); }; a.onplaying = () => { if (started) return; started = true; this.onstart?.(); clearTimeout(tm); tm = setTimeout(() => { a.pause(); end(true); }, ((a.duration || 25) + 3) * 1000); }; a.onended = () => end(started); a.onerror = () => end(false); a.src = c.url; const p = a.play(); p?.then(() => { this.open = true; }).catch(() => { if (live()) end(false); }); tm = setTimeout(() => { a.pause(); end(false); }, 3500); }); }
  async viaWebAudio(c, live) { try { const x = this.snd.wake(); await Promise.race([x.resume(), new Promise(r => setTimeout(r, 700))]); if (x.state !== 'running') return false; const b = await new Promise((ok, no) => x.decodeAudioData(c.raw.slice(0), ok, no)); if (!live()) return true; return await new Promise(res => { const s = x.createBufferSource(); s.buffer = b; s.connect(this.snd.master); const tm = setTimeout(() => res(true), (b.duration + 1) * 1000); s.onended = () => { clearTimeout(tm); res(true); }; this.cut = () => { try { s.stop(); } catch { } }; s.start(); this.onstart?.(); }); } catch { return false; } }
  viaDevice(t) { return new Promise(res => { if (!window.speechSynthesis) return res(false); let on = false; const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.onstart = () => { on = true; this.onstart?.(); }; u.onend = () => res(on); u.onerror = () => res(false); this.cut = () => { speechSynthesis.cancel(); res(true); }; speechSynthesis.speak(u); setTimeout(() => { if (!on) { speechSynthesis.cancel(); res(false); } }, 3000); }); }
  hush() { this.turn = {}; const c = this.cut; this.cut = null; c?.(); }
}
