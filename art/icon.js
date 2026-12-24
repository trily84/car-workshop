// Photographs the game's own GT12 in a dark studio for the app icon. Run `python3 art/icon.py`.
import { THREE, DIRT } from '/kit.js';
import { buildBay } from '/bay.js';
import { LED, BEAM } from '/body.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }); R.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(R.domElement);
if (DIRT.car?.value !== undefined) DIRT.car.value = 0; else DIRT.car = 0;
const studio = new THREE.Scene(); studio.background = new THREE.Color(0x05070a); // long soft lights to reflect in the paint
const strip = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.lookAt(0, 0, 0); studio.add(m); };
strip(0xffffff, 16, 5, 26, [-7, 13, 2]); strip(0xffffff, 9, 3, 26, [6, 14, 3]); strip(0xffa040, 12, 3, 12, [-18, 4, -4]); strip(0x5a9bff, 16, 3, 14, [18, 5, -4]); strip(0xffffff, 3.5, 24, 1.6, [0, 1.8, 20]);
const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(R).fromScene(studio, .012).texture; scene.environmentIntensity = 1;
const b = buildBay('s12'), g = new THREE.Group(); g.add(b.root); b.root.position.y = -b.ground; scene.add(g); for (const [o, fn] of b.movers) fn(o, 40); b.lift.visible = false;
b.parts.get('hood').g.visible = b.latch.visible = b.cowl.visible = b.hood.rods.visible = false; b.hood.lid.visible = true;
const white = o => { if (o.isMesh && !o.geometry.attributes.color) o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 3).fill(1), 3)); }; scene.traverse(white);
g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh) return; o.geometry.computeBoundingBox(); const q = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), h = o.material.color?.getHexString(); if (q.max.y < .6 || (o.material.isMeshBasicMaterial && o.material.transparent)) o.visible = false; }); // no pools of light on the floor
LED.emissiveIntensity = 7; BEAM.emissiveIntensity = 7;
const light = (c, i, p) => { const s = new THREE.DirectionalLight(c, i); s.position.set(...p); scene.add(s); }; light(0xfff2e0, .9, [-10, 18, 22]); light(0x6aa5ff, 1.4, [20, 8, -14]); light(0xff9a4a, 1.2, [-20, 7, -10]);
const gear = new THREE.Group(); { // a machined steel gear standing behind the car
  const N = 14, ro = 15.6, ri = 12.9, sh = new THREE.Shape(), P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]; for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2 + Math.PI / 2, w = Math.PI / N; for (const [r, d] of [[ri, -.62], [ro, -.36], [ro, .36], [ri, .62]]) { const q = P(r, a + d * w); i || d > -.62 ? sh.lineTo(...q) : sh.moveTo(...q); } } sh.closePath();
  const hole = (r, x = 0, y = 0) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); return h; }; sh.holes.push(hole(9.3));
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc9d0d6, metalness: 1, roughness: .3, clearcoat: .4 }), dark = new THREE.MeshPhysicalMaterial({ color: 0x3a4046, metalness: 1, roughness: .42 }), ex = (s, d, m, z, b) => { const k = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 90 }), m); k.position.z = z; gear.add(k); };
  ex(sh, 2.4, steel, 0, .32); const rim = new THREE.Shape(); rim.absarc(0, 0, 11.9, 0, Math.PI * 2); rim.holes.push(hole(10.4)); ex(rim, .3, dark, 2.75, .12); gear.position.set(0, 6.6, -46); gear.rotation.x = -.1; scene.add(gear);
  for (const [c, i, x, y] of [[0xfff0dc, 900, -16, 26], [0xffffff, 700, 12, 28], [0xff8a40, 700, -30, 8], [0x6aa5ff, 700, 30, 8]]) { const l = new THREE.PointLight(c, i, 60); l.position.set(x, y, -34); scene.add(l); } }
const cam = new THREE.PerspectiveCamera(24, 1, .5, 400);
window.shot = (n, p, t, fov, color, mirror) => { R.setPixelRatio(1); R.setSize(n, n); cam.fov = fov; cam.position.set(...p); cam.lookAt(...t); cam.updateProjectionMatrix(); R.toneMappingExposure = 1.05; g.traverse(o => { if (o.isMesh && o.material.userData?.paint) o.material.color.set(color); }); g.scale.y = mirror ? -1 : 1; gear.visible = !mirror; R.setClearColor(0, 0); R.render(scene, cam); return R.domElement.toDataURL('image/png'); };
window.mats = () => { const s = new Set(); g.traverse(o => { if (o.isMesh) s.add(o.material.color?.getHexString() + ' ' + JSON.stringify(o.material.userData).slice(0, 60)); }); return [...s]; };
window.ready = 1;
