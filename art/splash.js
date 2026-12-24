// Draws the landing page picture from the game's own garage and cars. Run `python3 art/splash.py`.
import { THREE, V, box, cyl, M, Y } from '/kit.js';
import { buildBay } from '/bay.js';
import { buildGarage } from '/garage.js';
import { LED, BEAM } from '/body.js';
import { TAIL } from '/rear.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(R.domElement);
const scene = new THREE.Scene(), world = new THREE.Group(); scene.add(world); scene.background = new THREE.Color(0x0b1016); scene.fog = new THREE.Fog(0x141a20, 70, 230); scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .3;
const put = (k, x, y, z, ry, hood) => { const b = buildBay(k), g = new THREE.Group(); g.add(b.root); b.root.position.y = -b.ground; g.position.set(x, y, z); g.rotation.y = ry; world.add(g); for (const [o, fn] of b.movers) fn(o, 40); const h = b.parts.get('hood'); if (h) h.g.visible = hood; b.lift.visible = false; return b; };
globalThis.noSign = 1; const gar = buildGarage(); world.add(gar.root); gar.sides.z1.g.visible = false; gar.sides.p0.g.visible = gar.sides.p1.g.visible = gar.sides.e0.g.visible = false;
const hero = put('i6', 0, 0, 0, 0, true); put('i4', 33, 9.5, -40, .5, true); put('v8', -37, 0, -40, .5, true);
for (const [x, z] of [[24, -44], [42, -34]]) { const k = new THREE.Group(); k.position.set(x, 0, z); world.add(k); box(k, M.yellow, 2, 34, 2.2, [0, 17, 0], Y, .1); box(k, M.black, 4, .5, 5, [0, .25, 0], Y, .1); }
world.traverse(o => { if (o.isMesh) { if (!o.geometry.attributes.color) o.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 3).fill(1), 3)); o.receiveShadow = true; o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial; if (o.material.isMeshBasicMaterial && o.material.color.getHex() === 0xbfd6e6) o.material.color.set(0x5d86b8); } });
LED.emissiveIntensity = 3.2; BEAM.emissiveIntensity = 3; TAIL.emissiveIntensity = 2;
const L = new THREE.Group(); world.add(L); const spot = (c, i, p, t, a = .6, sh = 0) => { const s = new THREE.SpotLight(c, i, 0, a, .7, 1.1); s.position.set(...p); s.target.position.set(...t); L.add(s, s.target); if (sh) { s.castShadow = true; s.shadow.mapSize.setScalar(4096); s.shadow.bias = -.0004; s.shadow.normalBias = .05; s.shadow.camera.near = 5; s.shadow.camera.far = 140; } return s; };
spot(0xffd9a0, 210, [-16, 40, 26], [0, 0, -8], .62, 1); spot(0xffc27a, 120, [24, 34, 18], [6, 2, -10], .6); spot(0x7fb0ff, 150, [30, 30, -46], [0, 3, -6], .7); spot(0xffd9a0, 220, [-34, 40, -30], [-34, 0, -48], .7); spot(0xffe0b0, 150, [30, 44, -20], [33, 6, -42], .7); spot(0xffb870, 170, [-20, 40, -50], [0, 14, -84], .9); spot(0xffd9a0, 70, [-10, 6, 52], [0, 3, 4], .5);
const cam = new THREE.PerspectiveCamera(30, 1, .5, 400), black = new THREE.MeshBasicMaterial({ color: 0 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
const flat = o => { if (!o.isMesh) return false; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); return b.max.y < .2; };
window.shot = (w, h, p, t, fov, pass) => { R.setPixelRatio(1); R.setSize(w, h); cam.aspect = w / h; cam.fov = fov; cam.position.set(...p); cam.lookAt(...t); cam.updateProjectionMatrix(); R.toneMappingExposure = 1.25; world.scale.y = 1; world.updateMatrixWorld(true); const floors = []; world.traverse(o => { if (flat(o)) floors.push(o); });
  const saved = new Map(), bg = scene.background, fog = scene.fog; if (pass === 'mirror') { floors.forEach(o => o.visible = false); world.scale.y = -1; } if (pass === 'mask') { scene.background = new THREE.Color(0); scene.fog = null; world.traverse(o => { if (o.isMesh) { saved.set(o, o.material); o.material = floors.includes(o) ? white : black; if (saved.get(o).transparent && !floors.includes(o)) o.visible = false; } }); }
  R.render(scene, cam); const u = R.domElement.toDataURL('image/png'); floors.forEach(o => o.visible = true); saved.forEach((m, o) => { o.material = m; o.visible = true; }); hero.parts.get('hood').g.visible = true; world.scale.y = 1; scene.background = bg; scene.fog = fog; return u; };
window.ready = 1;
