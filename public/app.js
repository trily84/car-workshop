import { THREE, V, hose, twin, DIRT, LITE } from './kit.js';
import { goLite } from './lite.js';
import { OrbitControls } from './lib/addons/controls/OrbitControls.js';
import { RoomEnvironment } from './lib/addons/environments/RoomEnvironment.js';
import { SPECS, buildBay } from './bay.js';
import { TAIL } from './rear.js';
import { buildGarage } from './garage.js';
import { drawDash } from './cabin.js';
import { LED, BEAM } from './body.js';
import { Sound, Voice, FAULTS } from './sound.js';
import { makeGame, spk, para, LINES, CARCOLOR } from './game.js';
import { makeBook, jobsFor } from './book.js';
import { ico } from './icons.js';
import { makeHands } from './hands.js';
import { MAKES, badgeSvg } from './badge.js';
import { onReturn } from './resume.js';
import { picOf } from './players.js';
import { INFO, SYS, base, CIRCUIT_PARTS } from './data.js';
const $ = q => document.querySelector(q), stage = $('#stage'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1 : 2));
if (LITE) renderer.capabilities.getMaxAnisotropy = () => 1; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; stage.prepend(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .5, 320), ctl = new OrbitControls(cam, renderer.domElement);
ctl.enableDamping = true; ctl.minDistance = 4; ctl.maxDistance = 135; ctl.maxPolarAngle = 2.5;
if (!LITE) { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .85; }
const sky = LITE ? new THREE.HemisphereLight(0xf2f6ff, 0x8a8078, 2.4) : null; if (sky) scene.add(sky); // the light version has no measured room light
const sun = new THREE.DirectionalLight(0xfff4e4, 3.1); sun.position.set(-9, 20, 9); sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1024 : innerWidth > 900 && navigator.maxTouchPoints < 2 ? 4096 : 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 17, bottom: -13, near: 2, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 5; scene.add(sun);
const rim = new THREE.DirectionalLight(0xbcd3ff, 1.1); rim.position.set(12, 9, -8); scene.add(rim);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .28 })); floor.rotation.x = -Math.PI / 2;  floor.receiveShadow = true; scene.add(floor);
const garage = buildGarage(); scene.add(garage.root);
const ghost = new THREE.MeshStandardMaterial({ color: 0x6d8490, transparent: true, opacity: .075, depthWrite: false, roughness: .4 });
const hi = new Map(), glow = m => { if (!hi.has(m)) { const k = twin(m); k.emissive = new THREE.Color(0xff4a1c); k.emissiveIntensity = .38; hi.set(m, k); } return hi.get(m); };

const snd = new Sound(), voice = new Voice(snd); let focus = null, fault = 'normal', revving = 1, revGoal = 1;
const offTool = id => /^(wheel|crankpulley)/.test(id) ? 'impact' : /^(hose|duct|charge|reservoir)/.test(id) ? 'hosetwist' : /^(coil|injector|maf|ecu|harness|headlight|camsensor|cranksensor)/.test(id) ? 'unplug' : /^(airbox|grille|front|undertray|washer)/.test(id) ? 'screw' : /^(oilcap|dipstick)/.test(id) ? 'tap' : id === 'pan' ? 'drain' : id === 'hood' ? 'hoodopen' : 'ratchet';
const onTool = id => /^(coil|injector|ecu|harness|headlight|camsensor|cranksensor)/.test(id) ? 'plugin' : /^(oilcap|dipstick)/.test(id) ? 'tap' : id === 'hood' ? 'hoodclose' : 'torque';
const soundOff = p => { snd.play(offTool(p.id)); snd.play('partoff', { at: /ratchet|impact/.test(offTool(p.id)) ? 1.2 : .3 }); }, soundOn = p => { snd.play('parton'); snd.play(onTool(p.id), { at: .45 }); };
const SEALED = /^(crank|pistons|cams\d?|valves|chain)$/; const bays = {}; let keep = []; let hot1 = null, buriedPart = false; const NOTES = { free: 'Tap any part to see what it does, how it fails and how it comes off.', wire: "Tap a line to trace that wire. Colors show each wire's job. Real cars use their own color codes, printed in the service manual." };
let trace = null, hoodUp = true, lights = false, bay, key, mode = 'real', sys = null, circuit = 'start', sel = null, spread = 0, theta = 40, labels = (() => { try { const v = localStorage.getItem('cw:names'); return v ? v === '1' : innerWidth > 900; } catch { return innerWidth > 900; } })(), wires = new THREE.Group(), pulses = []; scene.add(wires);
const nm = p => { const b = base(p.id), t = INFO[b][0], num = p.id.slice(b.length); return !num ? t : /coil|plug|injector/.test(b) ? `${t} ${num}` : /light|wheel|disc|strut|rearsusp|window/.test(b) ? `${t}, ${/wheel|disc|window/.test(b) ? ['front left', 'front right', 'rear left', 'rear right'][num - 1] : num === '1' ? 'left' : 'right'}` : `${t}, second bank`; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function look() { // decide which parts are solid, ghosted or highlighted
  const inner = /^(crank|pistons|cams\d?$|valves|chain|plug|coil|injector|rail|starter|waterpump|crankpulley|belt|tensioner|alternator|ac$|turbo)/, cp = mode === 'wire' ? CIRCUIT_PARTS[circuit].split(' ') : null;
  for (const p of bay.parts.values()) {
    let g = false; const hotp = hot1 === p && !p.off;
    if (mode === 'cut') g = !inner.test(p.id); else if (mode === 'wire') g = !cp.includes(base(p.id)); else if (sys) g = p.sys !== sys && !(sys === 'charge' && p.sys === 'start');
    if (spread > .15 && /^(body|fenders|undertray|rearbody|glass|trunk|floor)$/.test(p.id)) g = true; if (inside && p.id === 'glass' && mode === 'real') g = true; if (sys === 'body') g = !/body|lamp/.test(p.sys);
    if (sel && focus === sel) g = true; // shown from the manual: everything else goes see-through
    if (sel && !sel.off && /^(plug|pistons|crank|cams|valves|chain)/.test(sel.id) && !/sensor|pulley/.test(sel.id) && p.shell) g = true; // open the castings to show a buried part
    if (buriedPart && hot1 && p !== hot1 && mode === 'real') g = true; p.ghost = g && p !== sel && !hotp; if (mode === 'wire' && p.id === 'harness') p.hide = true; else p.hide = p.id === 'hood' && (inside || spread > .15 || mode !== 'real' || (!hoodUp && !!(sys || sel && sel !== p)));
    p.g.traverse(o => { if (!o.isMesh || o.material.isMeshBasicMaterial) return; o.userData.m ??= o.material; o.material = p.ghost ? ghost : p === sel || hotp ? glow(o.userData.m) : o.userData.m; o.castShadow = !p.ghost && !o.userData.m.transparent; });
  }
  garage.root.visible = mode === 'real' && !sys && !(focus && focus === sel) && !(buriedPart && hot1); floor.visible = mode === 'real' && !garage.root.visible; drawWires(); poke();
}
function drawWires() {
  wires.traverse(o => o.geometry?.dispose()); wires.clear(); pulses = []; if (mode !== 'wire') return;
  const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark') && isDark();
  const big = !!bay.circuits[circuit].view, all = bay.circuits[circuit].wires;
  all.forEach(([a, b, col, r, txt], i) => {
    const dim = trace && txt !== trace, c = bay.route(a, b, i, big ? 1.9 : 1), len = c.getLength(), m = new THREE.MeshStandardMaterial({ color: col === '#2b2b2b' && dark ? '#9a9a9a' : col, roughness: .45, transparent: dim, opacity: dim ? .13 : 1, depthWrite: !dim }); if (trace && !dim) r *= 1.5; wires.add(new THREE.Mesh(new THREE.TubeGeometry(c, Math.min(420, Math.max(160, Math.round(len * 6))), r * 1.25, big ? 6 : 8), m));
    for (const t of [a, b]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 2.1, 12, 8), m); s.position.copy(bay.term[t].w); wires.add(s); }
    if (dim) return; const k = Math.min(big ? 9 : 40, Math.max(2, Math.round(len / 2.6))), pm = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (let j = 0; j < k; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 1.7, 10, 6), pm); s.position.copy(c.getPointAt(j / k)); wires.add(s); pulses.push([s, c, j / k, c.getLength()]); }
  });
}
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };

/* ---------- panel ---------- */
const btn = (id, txt, cls = '') => `<button id="${id}" class="${cls}">${txt}</button>`;
function panel() {
  const c = bay.spec, off = [...bay.parts.values()].filter(p => p.off), P = $('#panel'); let h = '';
  if (sel) {
    const i = INFO[base(sel.id)], need = sel.needs.map(n => bay.parts.get(n)).filter(p => p && !p.off);
    h = `<div class="top"><span class="sys" style="--c:${SYS[sel.sys][1]}">${SYS[sel.sys][0]}</span>${game?.active ? '' : btn('close', 'Close', 'link')}</div>${game?.active ? btn('close', ico('back') + 'Back to the job', 'go') : ''}<h2 class="rd"><span>${nm(sel)}</span>${spk('', 'n_' + base(sel.id))}</h2>${para(i[1])}<dl><dt>When it fails</dt>${para(i[2], 'dd')}<dt>How to test it</dt>${para(i[3], 'dd')}<dt>Taking it off</dt>${para(i[4], 'dd')}</dl>`;
    { const js = jobsFor(base(sel.id), key); if (js.length) h += `<p class="need">In the repair manual</p><div class="chips">${js.map(j => `<button data-j="${j.id}">${j.name}</button>`).join('')}</div>`; }
    if (game?.active) { } else if (!sel.off && ACT[sel.id]) h += btn('act', ACT[sel.id](), 'read');
    if (game?.active) { } else if (sel.off) h += btn('put', 'Put it back', 'go'); else if (/^(body|block|fenders)$/.test(sel.id)) h += ''; else if (need.length) h += `<p class="need">Take off first:</p><div class="chips">${need.map(p => `<button data-p="${p.id}">${nm(p)}</button>`).join('')}</div>${btn('takeall', `Remove all ${need.length + 1 > 2 || need.some(p => p.needs.length) ? 'in order' : 'of these'}`, 'go')}`; else h += btn('take', 'Remove this part', 'go');
  } else if (game?.active && mode === 'real') h = game.html();
  else if (mode === 'wire') {
    const w = bay.circuits[circuit], seen = new Map(); w.wires.forEach(x => seen.set(x[4], [x[2], (seen.get(x[4])?.[1] || 0) + 1]));
    h = `<h2 class="rd"><span>${w.name}</span>${spk('', 'k_' + circuit)}</h2><div class="chips">${Object.entries(bay.circuits).map(([k, v]) => `<button data-c="${k}" aria-pressed="${k === circuit}">${v.name}</button>`).join('')}</div><ul class="wires">${[...seen].map(([t, [col, n]]) => `<li style="--c:${col}"><button data-t="${esc(t)}" aria-pressed="${t === trace}">${t}${n > 1 ? ` <b>${n} wires</b>` : ''}</button>${spk(t)}</li>`).join('')}</ul><dl><dt>How to test it</dt>${para(w.test, 'dd')}</dl>${para(NOTES.wire, 'p', 'note')}`;
  } else {
    const w = game?.info().wait, SI = Object.entries(SYS).filter(([k]) => !['start', 'lamp'].includes(k));
    h = `${w ? `<div class="wait"><b>${w} is waiting for this repair.</b><button class="go" data-g="board">${ico('fix')}Back to the job</button></div>` : ''}<p class="make">${badgeSvg(key, 40)}${MAKES[key]}</p><h2 class="rd"><span>${c.full}</span>${spk('', key)}</h2>${para(NOTES.free, 'p', 'say')}${para(`${c.style} layout. ${c.angle}. ${c.inj}.`)}<h3>Show one system</h3><div class="chips sys2">${SI.map(([k, v]) => `<button data-s="${k}" style="--c:${v[1]}" aria-pressed="${k === sys}">${v[0]}</button>`).join('')}</div><h3>Hear a problem</h3><div class="chips">${Object.entries(FAULTS).filter(([k]) => !/boost|turbo/.test(k) || c.turbo).map(([k, v]) => `<button data-x="${k}" aria-pressed="${bay.running && k === fault}">${v}</button>`).join('')}</div><h3>Firing order</h3><div class="order">${c.order.map((n, i) => `<i data-f="${i}">${n}</i>`).join('')}</div>`;
  }
  if (off.length && !(game?.active && !sel)) h += `<div class="off"><span>${off.length} ${off.length === 1 ? 'part' : 'parts'} off</span>${btn('restore', 'Put everything back', 'link')}</div>`;
  const top = P.scrollTop, same = P.dataset.v === (sel ? sel.id : game?.active ? 'g' + game.job.at : mode); P.innerHTML = h; P.dataset.v = sel ? sel.id : game?.active ? 'g' + game.job.at : mode; P.scrollTop = same ? top : 0; document.body.classList.toggle('picked', !!sel); game?.mount();
}
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.classList.contains('spk')) return; const d = b.dataset; if (!sel && b.closest('#work')) return; if (game.click(b)) return;
  const strip = p => { p.needs.forEach(n => { const q = bay.parts.get(n); if (q && !q.off) strip(q); }); p.off = true; };
  if (d.j) { book.open(d.j); return; }
  if (d.x) { fault = d.x; bay.running = true; snd.stopEngine(); snd.startEngine(key, fault); press(); panel(); return; } if (b.id === 'act') { const d = bay.dash, man = key === 'i6', G = man ? ['N', '1', '2', '3', '4', '5', '6', 'R'] : ['P', 'R', 'N', 'D', 'S']; if (sel.id === 'glovebox') { d.glove = d.glove ? 0 : 1; snd.play(d.glove ? 'unplug' : 'parton'); } else if (sel.id === 'shifter') { d.gear = G[(G.indexOf(d.gear) + 1) % G.length]; snd.play('shift'); } else if (sel.id === 'steering') snd.play('horn'); else { d.ac = !d.ac; d.ac ? snd.play('blower', { loop: true, key: 'ac', gain: .7 }) : snd.stop('ac', .4); } settle = 1.5; dashT = 0; panel(); return; }
  if (d.p) { sel = bay.parts.get(d.p); voice.say('n_' + base(sel.id)); } else if (d.c) { circuit = d.c; trace = null; voice.say('k_' + d.c); fly(bay.circuits[circuit].view || 'over'); } else if (d.t) trace = trace === d.t ? null : d.t; else if (d.s) sys = sys === d.s ? null : d.s;
  else if (b.id === 'close') { sel = null; voice.hush(); } else if (b.id === 'take') { sel.off = true; soundOff(sel); } else if (b.id === 'takeall') { strip(sel); soundOff(sel); } else if (b.id === 'put') { sel.off = false; soundOn(sel); } else if (b.id === 'restore') { bay.parts.forEach(p => p.off = false); snd.play('parton'); }
  if (d.s || d.p) snd.play('tap');
  look(); panel();
});

/* ---------- picking ---------- */
let game = null, pickNext = null; const ray = new THREE.Raycaster(); const shown = o => { for (; o && o !== bay.root; o = o.parent) if (!o.visible) return false; return true; }, partAt = () => { for (const h of ray.intersectObject(bay.root, true)) { if (!shown(h.object)) continue; let o = h.object; while (o && !o.userData.part) o = o.parent; const p = o?.userData.part; if (p && !p.ghost) return p; } return null; }; // the first part under the finger that is really on screen (hidden ones, like the shut hood, don't count)
let down = null;
renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return; const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
  const hit = partAt(); if (pickNext) { const f = pickNext; if (hit && (hit === focus || hit === sel || hit === game.target)) f(); return; }
  sel = hit && hit !== sel ? hit : null; if (game.active && game.job.at === 'fix') { sel = null; return; } if (sel) { snd.play('tap'); voice.say('n_' + base(sel.id)); } look(); panel();
});

/* ---------- controls ---------- */
$('#engines').innerHTML = Object.entries(SPECS).map(([k, c]) => `<button data-k="${k}">${c.name}</button>`).join('');
document.querySelectorAll('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', ico(e.dataset.i)));
$('#engines').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k && !game.active) { voice.say(k); load(k); } };
$('#modes').onclick = e => { const m = e.target.closest('button')?.dataset.m; if (!m) return; mode = m; sel = null; sys = null; snd.play('tap'); trace = null; if (m === 'wire') fly(bay.circuits[circuit].view || 'over'); if (m !== 'real') voice.say(m === 'cut' ? 'cut' : 'k_' + circuit); press(); look(); panel(); };
$('#spread').oninput = e => { const was = spread > .15; spread = +e.target.value / 100; if (was !== spread > .15) look(); poke(); };
$('#run').onclick = () => { bay.running = !bay.running; fault = 'normal'; bay.running ? snd.startEngine(key) : snd.stopEngine(); press(); if (!sel && mode !== 'wire') panel(); };
{ const r = $('#rev'), up = () => { revGoal = 1; snd.rev(1); }; r.onpointerdown = e => { r.setPointerCapture(e.pointerId); if (!bay.running) $('#run').click(); revGoal = 2.6; setTimeout(() => revGoal > 1 && snd.rev(2.6), snd.loops.get('engine') && snd.ctx.currentTime > 1 ? 0 : 900); }; r.onpointerup = r.onpointercancel = up; r.onkeydown = e => { if (e.key === ' ' && !e.repeat) { if (!bay.running) $('#run').click(); revGoal = 2.6; snd.rev(2.6); } }; r.onkeyup = up; r.oncontextmenu = e => e.preventDefault(); }
$('#mute').onclick = () => { snd.wake(); snd.mute(!snd.muted); if (snd.muted) voice.hush(); press(); }; $('#lift').onclick = () => setLift(!lifted); $('#hood').onclick = () => { hoodUp = !hoodUp; snd.play(hoodUp ? 'hoodopen' : 'hoodclose'); press(); look(); }; $('#lights').onclick = () => { lights = !lights; snd.play('lightswitch'); press(); poke(); }; $('#labels').onclick = $('#tagbtn').onclick = () => { labels = !labels; snd.play('tap'); try { localStorage.setItem('cw:names', labels ? '1' : '0'); } catch { } press(); poke(); };
let liftHand = null, settle = 0; const ACT = { glovebox: () => bay.dash.glove ? 'Close the glove box' : 'Open the glove box', shifter: () => `Move the shifter (now ${bay.dash.gear})`, vents: () => bay.dash.ac ? 'Turn the fan off' : 'Turn the fan on', centerstack: () => bay.dash.ac ? 'Turn the A/C off' : 'Turn the A/C on', steering: () => 'Honk the horn' };
let lifted = false, inside = false, dashT = 0; const WARN = { misfire: ['engine'], stumble: ['engine'], hunt: ['engine'], tick: ['oil'], catrattle: ['engine'], altwhine: ['battery'], growl: ['temp'], boostleak: ['engine'], turbowhine: ['engine'] };
const VIEWS = { wires: [-21, 27, 20], cabin: [-2, 13, -11], nose: [-9, 16, 17], all: [-17, 11, 37], back: [-20, 11, -45], dash: 1, car: [-13, 8.4, 25.6], face: [0, 2.6, 31], over: [0, 13.5, 11.5], top: [0, 24, .6], left: [47, 6, 0], right: [-47, 6, 0], under: [-18, -11.2, 19] };
$('#views').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) { snd.play('tap'); if (game.active && mode === 'real') { hot1 = null; buriedPart = false; look(); } fly(v); } };
function setLift(b) { lifted = b; snd.ctx && b && snd.play('lift'); press(); poke(); }
let flyTo = null; let view = 'all'; const showView = () => document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
function fly(v, now) { view = v; showView(); inside = v === 'dash'; if (v === 'under' && !lifted) { setLift(true); lifted = 'auto'; } const fv = inside ? 62 : 30; if (cam.fov !== fv) { cam.fov = fv; cam.updateProjectionMatrix(); } ctl.minDistance = inside ? 2 : 4; if (v !== 'under' && lifted === 'auto') setLift(false); if (inside) { const [p, t] = bay.eye; cam.position.copy(p); ctl.target.copy(t); ctl.update(); flyTo = null; if (bay) look(); poke(); return; } if (bay && mode === 'real') look(); const r = stage.clientWidth / stage.clientHeight, k = Math.max(1, 1.28 / r) * 1.38, t = v === 'wires' ? V(0, 0, -15) : v === 'cabin' ? V(1, 1.5, -7) : v === 'nose' ? V(0, 2, -1) : v === 'all' || v === 'back' ? V(0, v === 'back' ? 1 : 2.5, bay ? (bay.len[0] + bay.len[1]) / 2 + 2 : -14) : v === 'under' ? V(0, -1, -14) : v === 'left' || v === 'right' ? V(0, 2, -15) : v === 'car' ? V(0, 4.9, 0) : v === 'face' ? V(0, 4.9, 0) : V(0, 1.2, .5), p = VIEWS[v] === 1 ? V() : V(...VIEWS[v]).multiplyScalar(k * (bay?.spec.ry ? .96 : 1)).add(t); if (now || calm) { cam.position.copy(p); ctl.target.copy(t); ctl.update(); } else flyTo = [p, t]; poke(); }
function press() { document.querySelectorAll('#engines button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === key)); document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === mode)); $('#run').setAttribute('aria-pressed', !!bay?.running); $('#run span').textContent = bay?.running ? 'Stop' : 'Run'; for (const b of ['#labels', '#tagbtn']) $(b).setAttribute('aria-pressed', labels); $('#mute').innerHTML = ico(snd.muted ? 'mute' : 'sound'); $('#mute').setAttribute('aria-label', snd.muted ? 'Sound is off' : 'Sound is on'); $('#hood').setAttribute('aria-pressed', hoodUp); $('#lift').setAttribute('aria-pressed', !!lifted); TAIL.emissiveIntensity = lights ? 2.2 : .12; $('#lights').setAttribute('aria-pressed', lights); LED.emissiveIntensity = lights ? 2.6 : .25; BEAM.emissiveIntensity = lights ? 1.9 : 0; }
function load(k, then) {
  $('#wait').hidden = false; $('#wait').textContent = `Building the ${SPECS[k].name}…`;
  setTimeout(() => { const run = bay?.running; snd.stop('ac'); if (run) { fault = 'normal'; snd.stopEngine(); snd.startEngine(k); } if (bay) { bay.running = false; scene.remove(bay.root); } bay = bays[k] ??= buildBay(k); key = k; keep = [k, ...keep.filter(x => x !== k)]; for (const x of keep.splice(LITE ? 1 : 3)) { bays[x].root.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); }); delete bays[x]; } bay.running = !!run; scene.add(bay.root); floor.position.y = bay.ground - (lifted ? bay.liftDrop : 0); if (inside) setTimeout(() => fly('dash'), 0); sel = null; tags(); press(); look(); panel(); $('#wait').hidden = true; poke(); then?.(); try { location.hash !== '#' + k && history.replaceState(null, '', '#' + k); } catch { } if (window.__still) step(0); }, 30);
}
let tag = []; function tags() { $('#tags').innerHTML = ''; tag = [...bay.parts.values()].filter(p => p.lab).map(p => { const e = document.createElement('span'); e.textContent = nm(p); $('#tags').append(e); return [p, e, e.offsetWidth]; }); }
function placeTags() {
  const w = stage.clientWidth, h = stage.clientHeight, used = [], v = V(), show = labels && mode !== 'wire', low = cam.position.y < -3, far = cam.position.distanceTo(ctl.target) > 36 || inside || ctl.target.z < -10, plain = !spread && mode === 'real' && !sys; $('#tags').style.display = show ? '' : 'none'; if (!show) return;
  for (const [p, e, tw] of tag) { v.copy(p.mid).add(p.g.parent.localToWorld(p.g.position.clone()).sub(p.g.parent.localToWorld(V()))); v.y = v.y + (p.box.max.y - p.mid.y) * .8; v.project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, W = (tw || 90) / 2 + 5;
    const ok = !hands?.on && !(game?.active && game.job.at === 'fix' && p !== hot1) && !(plain && (low ? !/^(midpipe|muffler|fueltank|fuelfilter|fuelline|driveshaft|diff|cat|pan|trans|wheel\d)$/.test(p.id) : inside ? !/^(dash|vents|cluster|centerstack|glovebox|steering|shifter)$/.test(p.id) : far ? !/^(hood|rearbody|trunk|headlight\d|taillight\d|grille|wheel\d)$/.test(p.id) : /^(dash|vents|cluster|centerstack|glovebox|steering|shifter)$/.test(p.id) || /^(block|cat|starter|trans|alternator|exhaust|waterpump|thermostat|radiator|belt|fenders|midpipe|muffler|fueltank|fuelfilter|fuelline|driveshaft|diff|battery)$/.test(p.id) && !(p.id === 'battery' && bay.key[0] !== 'i' && bay.key !== 'v12'))) && !p.ghost && p.g.visible && x > W && x < w - W && y > (document.body.classList.contains('job') ? 20 : 66) && y < h - 70 && !used.some(u => Math.abs(u[0] - x) < u[2] + W && Math.abs(u[1] - y) < 27); e.style.visibility = ok ? '' : 'hidden'; if (ok) { used.push([x, y, W]); e.style.transform = `translate(${x}px,${y - (p === hot1 ? 52 : 0)}px) translate(-50%,-50%)`; } }
}

/* ---------- exhaust smoke ---------- */
const PUFF = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, d = Math.random() * 30, r = 16 + Math.random() * 20, q = 64 + Math.cos(a) * d, w = 64 + Math.sin(a) * d, g = x.createRadialGradient(q, w, 0, q, w, r); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();
const smoke = Array.from({ length: LITE ? 26 : 70 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PUFF, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.userData = { life: 0 }; scene.add(s); return s; }); let puffT = 0;
function smokeStep(dt) { // a thin haze at idle; more, bigger and darker puffs as the revs rise
  const r = Math.max(0, revving - 1) / 1.6, on = bay.running && mode === 'real' && bay.tips && garage.root.visible; let any = false; if (on && dt) { puffT += dt * (11 + 29 * r); while (puffT > 1) { puffT--; const s = smoke.find(q => !q.visible); if (!s) break; const t = bay.tips[Math.random() * bay.tips.length | 0], u = s.userData; s.position.set(t[0], t[1], t[2]); u.life = 0; u.max = 1.5 + Math.random() * .9 + r * 1.1; u.v = V((Math.random() - .5) * 1.6, 1.1 + Math.random() * 1.2 + r * 1.6, -(3 + 9 * r + Math.random() * 2)); u.s = .8 + Math.random() * .4; u.g = 2 + 4.2 * r; u.o = .5 + .22 * r; s.material.rotation = Math.random() * 6; const blue = fault === 'turbowhine', k = .93 - .3 * r; s.material.color.setRGB(blue ? k * .72 : k, blue ? k * .82 : k, blue ? 1 : k); s.visible = true; } }
  for (const s of smoke) if (s.visible) { any = true; const u = s.userData; u.life += dt; const f = u.life / u.max; if (f >= 1 || !garage.root.visible) { s.visible = false; continue; } s.position.addScaledVector(u.v, dt); u.v.z *= 1 - dt * 1.5; u.v.x *= 1 - dt; s.scale.setScalar(u.s + u.g * u.life); s.material.opacity = u.o * Math.min(1, f * 6) * (1 - f) ** 1.3; s.material.rotation += dt * .25; } return any; }

/* ---------- loop ---------- */
let shLate = false, shWide = null, dirty = true, last = 0, lit = -1, wasOn = false, sawLast = '', level = 2, touchT = 0, camT = 0, awake = false, still = 0, nap = 0; renderer.shadowMap.autoUpdate = false;
function poke() { dirty = true; wake(); }
function step(dt) {
  if (!bay) return; let mv = false, amb = false, sh = dirty || !dt; // mv: something is moving, amb: only gentle motion (engine, smoke, sparks), sh: shadows changed
  if (bay.running !== wasOn) { wasOn = bay.running; settle = Math.max(settle, 2); }
  if (bay.running) { revving += (revGoal - revving) * Math.min(1, dt * 4); theta = (theta + dt * 300 * revving) % (720 * 60); amb = true; const n = bay.spec.order.length, f = Math.floor(theta % 720 / (720 / n)); if (f !== lit) { lit = f; document.querySelectorAll('.order i').forEach((e, i) => e.classList.toggle('on', i === f)); } }
  if (smokeStep(dt)) amb = true;
  if (settle > 0) { settle -= dt; mv = sh = true; } else if (inside && bay.dash?.ac) amb = true;
  for (const [o, fn] of bay.movers) fn(o, theta);
  for (const p of bay.parts.values()) { const goal = p.hand ?? (p.off ? 1 : 0), d = goal - p.t; if (p.hand != null) { if (d) mv = sh = true; p.t = goal; } else if (Math.abs(d) > .001) { p.t = calm || !dt ? goal : p.t + Math.sign(d) * Math.min(Math.abs(d), dt * 1.8); mv = sh = true; } const e = p.t * p.t * (3 - 2 * p.t); p.g.position.copy(p.ex).multiplyScalar(spread * 1.25 + e * 1.1); p.g.visible = p.t < .995 && !p.hide; }
  if (LITE && mode === 'real' && !sys && !sel && !hot1 && spread < .02) { let open = false; for (const p of bay.parts.values()) if (p.shell && (p.t > 0 || p.ghost)) open = true; if (!open) for (const p of bay.parts.values()) if (SEALED.test(p.id)) p.g.visible = false; } // sealed inside the closed engine: nobody can see them, so don't draw them
  { const h = bay.parts.get('hood'), q = bay.hood, goal = hoodUp ? 0 : 1; if (q.shut !== goal) { mv = sh = true; q.shut = calm || !dt ? goal : hoodUp ? Math.max(0, q.shut - dt * 1.6) : Math.min(1, q.shut + dt * 1.6); } // the hood swings on its hinge
    const a = q.shut * q.shut * (3 - 2 * q.shut) * (q.ang - .012), c = Math.cos(a), s = Math.sin(a); h.g.rotation.x = a; h.g.position.y += q.p.y - (q.p.y * c - q.p.z * s) - .06 * q.shut; h.g.position.z += q.p.z - (q.p.y * s + q.p.z * c); q.rods.visible = !q.shut && !h.hide && h.t < .01 && spread < .02;
    q.lid.userData.part = h; q.lid.visible = q.shut > .985 && !h.hide && h.t < .01; bay.latch.visible = !q.lid.visible; { const f = bay.parts.get('front'); bay.cowl.visible = !q.lid.visible && f.g.visible; bay.cowl.position.copy(f.g.position); } if (!h.hide && h.t < .995) h.g.visible = !q.lid.visible && (q.shut > .3 || cam.position.clone().sub(q.p).dot(q.n) < 0 || cam.position.y < 9 || cam.position.distanceTo(ctl.target) > 40); q.rods.visible &&= h.g.visible; } // step aside when it would block the view from above
  if (pulses.length && !calm) { amb = true; for (const a of pulses) { a[2] = (a[2] + dt * 1.5 / a[3]) % 1; a[0].position.copy(a[1].getPointAt(a[2])); } }
  { const d = liftHand !== null ? bay.liftDrop * liftHand : lifted ? bay.liftDrop : 0, y = bay.ground - d; if (Math.abs(floor.position.y - y) > .02) { floor.position.y = calm || !dt || liftHand !== null ? y : floor.position.y + Math.sign(y - floor.position.y) * Math.min(Math.abs(y - floor.position.y), dt * 7); mv = sh = true; } garage.root.position.y = floor.position.y; bay.lift.visible = !!(lifted || liftHand) && mode === 'real'; const wide = cam.position.distanceTo(ctl.target) > 42 || ctl.target.z < -9; if (wide !== shWide) { shWide = wide; const s = sun.shadow.camera, z = wide ? -16 : 0; Object.assign(s, wide ? { left: -32, right: 32, top: 30, bottom: -36, far: 110 } : { left: -15, right: 15, top: 17, bottom: -13, far: 60 }); s.updateProjectionMatrix(); sun.position.set(-9, wide ? 40 : 20, 9 + z + (wide ? 8 : 0)); sun.target.position.set(0, 0, z); sun.target.updateMatrixWorld(); mv = sh = true; } }
  if ((dashT -= dt) <= 0 && (inside || !dt)) { const on = bay.running; dashT = .1; drawDash(bay, { on: true, rpm: bay.running ? 750 * revving + (Math.random() - .5) * (fault === 'normal' ? 20 : 160) : 0, temp: bay.running && fault === 'growl' ? .9 : .5, warn: game?.active && game.job.at !== 'drive' ? game.warn() : bay.running ? WARN[fault] || [] : ['engine', 'battery', 'oil'] }); if (on || bay.dash.fresh) { amb = true; bay.dash.fresh = false; } }
  if (flyTo) { cam.position.lerp(flyTo[0], Math.min(1, dt * 6)); ctl.target.lerp(flyTo[1], Math.min(1, dt * 6)); mv = true; if (cam.position.distanceTo(flyTo[0]) < .05) flyTo = null; }
  if (hands.step(dt)) amb = true;
  const turn = ctl.update(); if (turn) camT = performance.now(); level = mv || turn || dirty ? 2 : amb ? 1 : 0; if (LITE && shLate && !mv && !turn) level ||= 1;
  if (level) { const q = cam.position.clone(); q.y -= garage.root.position.y; for (const [k, s] of Object.entries(garage.sides)) s.g.visible = !s.out(q) && !(hot1 && /^[pe][01]$/.test(k)); if (garage.root.visible) garage.root.visible = q.y > .3; else if (mode === 'real' && !sys && !(focus && focus === sel) && !(buriedPart && hot1) && q.y > .3) garage.root.visible = true; floor.visible = false; let saw = garage.root.visible + '' + sun.castShadow; for (const g of Object.values(garage.sides)) saw += +g.g.visible; saw += bay.parts.get('hood').g.visible; if (saw !== sawLast) { sawLast = saw; sh = true; } if (LITE) { shLate ||= sh; if (shLate && (!dt || !mv && !turn)) { shLate = false; if (tier < 2) renderer.shadowMap.needsUpdate = true; } } else if (sh && tier < 2) renderer.shadowMap.needsUpdate = true; /* light version: shadows catch up once things stand still */ renderer.render(scene, cam); hands.render(renderer); placeTags(); dirty = false; }
}
ctl.addEventListener('start', () => { flyTo = null; view = null; showView(); });
const ro = new ResizeObserver(() => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); poke(); }); ro.observe(stage);
new MutationObserver(() => { drawWires(); poke(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
renderer.setSize(stage.clientWidth, stage.clientHeight); cam.aspect = stage.clientWidth / stage.clientHeight; cam.updateProjectionMatrix(); fly('all', true);
const start = d => { const k = SPECS[location.hash.slice(1)] ? location.hash.slice(1) : SPECS[d?.key] ? d.key : 'i6'; load(k); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ key })); hot?.ready ? hot.ready(start) : start(hot?.data);
const book = makeBook({ snd, voice, engine: () => key, onOpen() { voice.hush(); if (bay.running) { bay.running = false; snd.stopEngine(); press(); if (!sel && mode !== 'wire') panel(); } },
  showPart(id, k) { if (game.active) k = key; const go = () => { if (/^(dash|vents|cluster|centerstack|glovebox|steering|console|shifter|pedals|obd|interior)$/.test(id)) { mode = 'real'; sys = null; focus = null; sel = bay.parts.get(id); voice.say('n_' + id); press(); look(); panel(); fly('dash'); if (id === 'glovebox') { ctl.target.copy(sel.mid); ctl.update(); } return; } const p = bay.parts.get(id) || bay.parts.get(id + '1') || [...bay.parts.values()].find(p => base(p.id) === id); if (!p) return; mode = 'real'; sys = null; sel = p; inside = false; cam.fov = 30; cam.updateProjectionMatrix(); ctl.minDistance = 4; focus = /^(coil|cover|battery|fusebox|headlight|wheel|washer|airbox|duct|hoseup|throttle|intake|charge|turbo|hpfp|camsensor|taillight|gascap)$/.test(id) ? null : p; voice.say('n_' + id); press(); look(); panel(); const out = /^(wheel|disc|strut|headlight|front|grille|washer|taillight|gascap)$/.test(id), m = p.mid, dir = out ? V(m.x > 0 ? 1.1 : -1.1, .45, m.z < -20 ? -.8 : .8) : /^(starter|cat|pan|oilfilter|cranksensor|o2|muffler|midpipe|hanger|fueltank|fuelfilter|fuelline|driveshaft|diff|rearsusp)/.test(id) ? V(m.x > 0 ? .8 : -.8, .9, .8) : V(m.x * .08, 1, .75); flyTo = [m.clone().add(dir.normalize().multiplyScalar(/^(muffler|midpipe|fueltank|driveshaft|interior)$/.test(id) ? 34 : out ? 24 : 15)), m.clone()]; if (calm) { cam.position.copy(flyTo[0]); ctl.target.copy(flyTo[1]); flyTo = null; } poke(); }; k === key ? go() : load(k, go); } });
const lookAt = (p, wide) => { view = null; showView(); mode = 'real'; sys = null; sel = null; inside = false; game.target = p; cam.fov = 30; cam.updateProjectionMatrix(); ctl.minDistance = 4; const id = base(p.id), cab = /^(dash|vents|cluster|centerstack|glovebox|steering|console|shifter|pedals|obd)$/.test(id); focus = null; hot1 = wide ? null : p; if (cab) { fly('dash'); look(); return; }
  buriedPart = !wide && (id === 'battery' && /^(i6|v12)$/.test(key) || !/^(oilcap|reservoir|dipstick|coil|cover|battery|fusebox|headlight|wheel|washer|airbox|duct|hoseup|throttle|intake|charge|turbo|hpfp|camsensor|taillight|gascap|interior)$/.test(id)); const out = /^(wheel|disc|strut|headlight|front|grille|washer|taillight|gascap)$/.test(id), m = p.mid, dir = out ? V(m.x > 0 ? 1.1 : -1.1, .4, m.z < -20 ? -.8 : .8) : V(m.x * .06, 1, .75); flyTo = [m.clone().add(dir.normalize().multiplyScalar(out ? 23 : /^(muffler|midpipe|fueltank|driveshaft|interior|cat|exhaust|trans)$/.test(id) ? 26 : 13)), m.clone()]; if (calm) { cam.position.copy(flyTo[0]); ctl.target.copy(flyTo[1]); flyTo = null; } look(); };
const hands = makeHands({ stage, cam, scene, snd, api: { mark: () => poke(), lift: f => { liftHand = f; poke(); if (f >= .98) { liftHand = null; lifted = true; press(); } } } });
const picking = on => { $('#splash').classList.toggle('pick', on); if (!on) $('#splash').classList.remove('making'); $('#splash').scrollTop = 0; place(); };
/* the garage sign carries the player's name: on the opening picture and on the wall in the 3D garage */
const SIGN = { wide: [[.35159, .17326], [.64789, .20134], [.64857, .29123], [.35086, .26876]], tall: [[.11348, .23523], [.72608, .26932], [.7265, .3345], [.11267, .30858]] }; let signOn = '';
function signs(name) { const t = name ? `${name}'s Garage` : 'Car Mechanic Garage'; if (t === signOn) return; signOn = t; garage.sign(t); poke(); const e = $('#sign3 b'); e.textContent = t; place(); }
function place() { // lays the words over the blank sign in the picture, in its perspective
  const im = $('#splash img'), e = $('#sign3'), W = im.naturalWidth, H = im.naturalHeight; if (!W) return; const w = im.clientWidth, h = im.clientHeight, k = Math.max(w / W, h / H), o = getComputedStyle(im).objectPosition.split(' ').map(v => parseFloat(v) / 100), dx = (w - W * k) * o[0], dy = (h - H * k) * o[1] + im.offsetTop, P = SIGN[W > H ? 'wide' : 'tall'].map(([x, y]) => [x * W * k + dx, y * H * k + dy]); if (!P.length) return;
  const SW = 1000, SH = 175, b = e.firstChild; b.style.fontSize = '116px'; const f = Math.min(1, 900 / b.offsetWidth); b.style.fontSize = 116 * f + 'px';
  const [a, c, d, g] = P, sx = a[0] - c[0] + d[0] - g[0], sy = a[1] - c[1] + d[1] - g[1], x1 = c[0] - d[0], x2 = g[0] - d[0], y1 = c[1] - d[1], y2 = g[1] - d[1], q = x1 * y2 - x2 * y1, m = (sx * y2 - x2 * sy) / q, n = (x1 * sy - sx * y1) / q; // unit square to four corners
  const A = (c[0] - a[0] + m * c[0]) / SW, B = (g[0] - a[0] + n * g[0]) / SH, D = (c[1] - a[1] + m * c[1]) / SW, E = (g[1] - a[1] + n * g[1]) / SH; e.style.transform = `matrix3d(${A},${D},0,${m / SW},${B},${E},0,${n / SH},0,0,1,0,${a[0]},${a[1]},0,1)`; }
$('#splash img').addEventListener('load', place); addEventListener('resize', place); document.fonts?.ready.then(place);
let testT = 0; game = makeGame({ snd, voice, hands, lift: f => { liftHand = null; lifted = f > 0; press(); poke(); }, fly: v => { hot1 = null; buriedPart = false; focus = null; fly(v); look(); }, lookAt, panel: () => panel(), quiet: () => { voice.hush(); if (bay?.running) { bay.running = false; snd.stopEngine(); press(); } },
  hud: m => { $('#hud').innerHTML = `<b>${m}</b>`; splash(); }, home: pick => { goHome(); if (pick) picking(true); }, picked: () => picking(false), making: m => $('#splash').classList.toggle('making', m), part: id => bay.parts.get(id) || bay.parts.get(id + '1') || bay.parts.get(id + '3') || [...bay.parts.values()].find(p => base(p.id) === id), off: (p, on) => { p.off = on; if (on) snd.play('partoff', { at: .1 }); else snd.play('parton', { at: .1 }); poke(); }, restore: () => bay.parts.forEach(p => p.off = false), clear: () => { hot1 = null; buriedPart = false; look(); }, pickNext: f => pickNext = f, book: () => book.open(),
  ready: () => !!bay && $('#wait').hidden, arrive: (k, who, then) => { let same = k === key; mode = 'real'; sys = null; sel = null; hot1 = null; sys = null; spread = 0; $('#spread').value = 0; hoodUp = true; $('#splash').hidden = true; if ($('#book').open) $('#book').close(); document.body.classList.add('job'); mood(true); $('#ticket').innerHTML = game.ticket(); if (bay) bay.parts.forEach(p => p.off = false); snd.play('blinker', { gain: .6 }); const go = () => { bay.parts.forEach(p => p.off = false); recolor(CARCOLOR[who], MUCK[who]); press(); look(); panel(); then(); }; same ? go() : load(k, go); },
  leave: () => { hot1 = null; buriedPart = false; pickNext = null; clearTimeout(testT); snd.rev?.(1); revGoal = 1; document.body.classList.remove('job'); mood(false); recolor(); liftHand = null; if (lifted) setLift(false); bay.parts.forEach(p => p.off = false); if (bay.running) { bay.running = false; snd.stopEngine(); } fault = 'normal'; snd.stop('sym'); press(); look(); panel(); fly('all'); },
  symptom: list => { const e = list.find(s => s.startsWith('eng:')); if (e) { fault = e.slice(4); snd.stopEngine(); bay.running = true; snd.startEngine(key, fault); press(); clearTimeout(testT); testT = setTimeout(() => { bay.running = false; snd.stopEngine(); press(); }, 7000); } const o = list.filter(s => !s.startsWith('eng:')); const nx = i => i < o.length && snd.symptom(o[i], key, () => nx(i + 1)); nx(0); },
  testDrive: done => { fault = 'normal'; clearTimeout(testT); snd.stop('sym'); snd.stopEngine(); bay.running = true; snd.startEngine(key); press(); setTimeout(() => { revGoal = 2.2; snd.rev(2.2); }, 1900); setTimeout(() => { revGoal = 1; snd.rev(1); }, 3100); testT = setTimeout(done, 4600); } }); game.hud();
document.addEventListener('click', e => { const b = e.target.closest('.spk'); if (!b) return; e.preventDefault(); e.stopPropagation(); const was = b.classList.contains('on') || b.classList.contains('wait1'), clear = () => document.querySelectorAll('.spk').forEach(x => x.classList.remove('on', 'wait1')); clear(); voice.hush(); if (was) return;
  if (snd.muted) { snd.mute(false); press(); } document.querySelectorAll('.nosound').forEach(x => x.remove()); b.classList.add('wait1'); const mine = () => b.classList.contains('on') || b.classList.contains('wait1'); voice.onstart = () => { if (b.classList.contains('wait1')) { b.classList.remove('wait1'); b.classList.add('on'); } };
  (b.dataset.id ? voice.say(...b.dataset.id.split(',')) : voice.read(b.dataset.say)).catch(() => false).then(ok => { if (!mine()) return; clear(); if (!ok) (b.closest('.rd') || b).insertAdjacentHTML('afterend', '<p class="nosound" role="status">The voice could not play. Check the volume and connection, then tap again.</p>'); }); }, true);
$('#jobs').onclick = () => { snd.play('tap'); game.begin(); }; $('#manual').onclick = () => { snd.play('tap'); book.open(); };
/* ---------- landing page ---------- */
const MUCK = { Rosa: .85, 'Mr. Chen': .45, Dana: .7, Walt: .5, Priya: .8, Marcus: 1, Kim: .6, Tomas: .95 };
function recolor(hex, muck = .7) { DIRT.car.value = muck; for (const m of paints(bay)) m.color.set(hex ?? m.userData.paint); for (const [m, k] of hi) if (m.userData.paint !== undefined) k.color.copy(m.color); poke(); }
const paints = b => b.paints ??= (() => { const s = new Set(); b.root.traverse(o => { const m = o.userData.m || o.material; if (m?.userData.paint !== undefined) s.add(m); }); return [...s]; })();
function mood(job) { sun.intensity = job ? 2.5 : 3.1; sun.color.set(job ? 0xffdfb0 : 0xfff4e4); rim.intensity = job ? 2.2 : 1.1; scene.environmentIntensity = job ? .5 : .85; if (sky) sky.intensity = job ? 1.7 : 2.4; renderer.toneMappingExposure = job ? 1.06 : 1.12; poke(); }
function splash() { if (!game) return; const g = game.info(); $('#sjob').textContent = g.wait ? `${g.wait}'s car is waiting` : 'Customers are waiting'; $('#sfix b').textContent = g.wait ? 'Keep fixing' : 'Fix cars'; $('#sme').innerHTML = `${g.name ? picOf(g.name, g.av) : ico('person', 22)}<span><b></b><small>${g.money}, ${g.rank}</small></span><i>${g.name ? 'Change player' : 'Pick a player'}</i>`; $('#sme b').textContent = g.name || 'Who is playing?'; $('#sav').hidden = !g.name; $('#sav').lastChild.textContent = g.av ? 'Change my avatar' : 'Make my avatar'; signs(g.name); }
function goHome() { game.pause(); voice.hush(); if (bay?.running) { bay.running = false; snd.stopEngine(); press(); } splash(); $('#splash').hidden = false; }
$('#home').onclick = () => { snd.play('tap'); goHome(); };
$('#splash').onclick = e => { const b = e.target.closest('button'); if (!b) return; snd.play('tap'); if (b.id === 'sfix') game.begin(); else if (b.id === 'sfree') { $('#splash').hidden = true; panel(); poke(); } else if (b.id === 'sstore') game.store(); else if (b.id === 'sbook') book.open(); else if (b.id === 'sav') game.dress(); else if (b.id === 'sme') game.who(); };
const opened = setInterval(() => { if (!bay || !$('#wait').hidden) return; clearInterval(opened); $('#splash').classList.add('ready'); $('#splash').querySelectorAll('.sbox>.sbtn button,#sme,#sav').forEach(b => b.disabled = false); splash(); }, 100);
/* coming back to the game picks up the newest save and goes on where the player was (resume.js) */
onReturn(() => game.cloud.pull());
game.who();
setTimeout(() => voice.load(), 300);
document.addEventListener('visibilitychange', () => { if (snd.ctx) document.hidden ? snd.ctx.suspend() : snd.loops.size && snd.wake(); });
addEventListener('hashchange', () => { const k = location.hash.slice(1); if (SPECS[k] && k !== key) load(k); });
window.app = { get sel() { return sel?.id; }, snd, INFO, hands, get game() { return game; }, smokeStep, set rev(v) { revving = revGoal = v; }, LINES, NOTES, get bay() { return bay; }, step, cam, ctl, fly, look, panel, set: o => { if (o.mode) mode = o.mode; if (o.circuit) circuit = o.circuit; if ('sel' in o) sel = bay.parts.get(o.sel); if ('spread' in o) spread = o.spread; if ('labels' in o) labels = o.labels; if (o.off) o.off.forEach(i => bay.parts.get(i).off = true); press(); look(); panel(); step(0); poke(); step(0); }, renderer };
let slow = 0, tier = 0; // on a slow tablet, first lower the sharpness, then drop shadows
/* The loop saves battery: 60 pictures a second only while something is touched or moving, 30 for gentle motion, and when the
   picture stands still (or a page covers it) the loop stops and only looks again four times a second until something changes. */
const covered = () => !$('#splash').hidden || !!document.querySelector('dialog[open]');
function wake() { still = 0; if (awake || window.__still || document.hidden) return; awake = true; clearInterval(nap); last = performance.now(); requestAnimationFrame(frame); }
function sleep() { awake = false; clearInterval(nap); nap = setInterval(() => { if (document.hidden || covered()) return; last = performance.now(); step(.016); if (level) wake(); }, 250); }
function frame(t) { tick(t); if (awake) requestAnimationFrame(frame); }
function tick(t) {
  if (covered()) { last = t; if (++still > 20) sleep(); return; }
  const raw = t - last, gentle = level === 1 && t - touchT > 1200 && t - camT > 300; if (raw < (gentle || LITE ? 29 : 13)) return;
  const drew = renderer.info.render.frame; last = t; step(Math.min(.05, raw / 1000)); if (level) still = 0; else if (++still > 40) return sleep();
  if (renderer.info.render.frame !== drew && raw < 1000) slow = slow * .95 + (gentle ? raw - 14 : raw) * .05;
  if (slow > 42 && tier < 2 && !document.hidden) { tier++; slow = 0; if (tier === 1) renderer.setPixelRatio(LITE ? .75 : 1); else { sun.castShadow = false; goLite(); } poke(); }
}
for (const e of ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'keydown']) addEventListener(e, () => { touchT = performance.now(); wake(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); wake();
