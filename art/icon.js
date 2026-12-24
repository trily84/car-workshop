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
const cam = new THREE.PerspectiveCamera(24, 1, .5, 400);
window.shot = (n, p, t, fov, color, mirror) => { R.setPixelRatio(1); R.setSize(n, n); cam.fov = fov; cam.position.set(...p); cam.lookAt(...t); cam.updateProjectionMatrix(); R.toneMappingExposure = 1.05; g.traverse(o => { if (o.isMesh && o.material.userData?.paint) o.material.color.set(color); }); g.scale.y = mirror ? -1 : 1; R.setClearColor(0, 0); R.render(scene, cam); return R.domElement.toDataURL('image/png'); };
window.mats = () => { const s = new Set(); g.traverse(o => { if (o.isMesh) s.add(o.material.color?.getHexString() + ' ' + JSON.stringify(o.material.userData).slice(0, 60)); }); return [...s]; };
window.ready = 1;
