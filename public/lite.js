// Light version of the 3D for weak tablets (older Kindle Fires and cheap Android tablets). Same cars and parts, same game:
// rounder shapes get fewer sides, plain colors and shine are painted into the shapes so nearly everything shares one simple
// material, and shiny materials use one small fixed reflection. kit.js hands the replaced THREE to every model file, so those need no changes.
// Open the game with ?lite=1 or ?lite=0 to see either version on any device.
export const LITE = (() => {
  try { const q = new URLSearchParams(location.search).get('lite'); if (q) return q === '1'; } catch { }
  const ua = globalThis.navigator?.userAgent || ''; if (/\bSilk\b|\bKF[A-Z0-9]{2,}\b/.test(ua)) return true; if (!/Android/.test(ua)) return false;
  try { if (localStorage.getItem('cw:lite') === '1') return true; } catch { } return (navigator.deviceMemory || 8) <= 2;
})();
export const goLite = () => { if (!LITE && /Android/.test(navigator.userAgent)) try { localStorage.setItem('cw:lite', '1'); } catch { } }; // too slow even at the lowest setting: light version from the next start

const sides = (n, r) => n <= 8 ? n : Math.max(r < .12 ? 6 : 8, Math.round(n * (r > 2 ? .7 : r > .8 ? .5 : .34)));
export function lighten(T) {
  const shine = (() => { // a bright ceiling with lamps, grey walls, a dark floor
    const face = f => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); if (f === 2) { x.fillStyle = '#aab0b4'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; for (const p of [8, 28, 48]) x.fillRect(p, 4, 9, 56); } else if (f === 3) { x.fillStyle = '#34322f'; x.fillRect(0, 0, 64, 64); } else { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#c3c8cb'); g.addColorStop(.42, '#8b9093'); g.addColorStop(.52, '#4a4a49'); g.addColorStop(1, '#2c2a28'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = '#f4f7f8'; x.fillRect(12, 6, 40, 13); } return c; };
    const t = new T.CubeTexture([0, 1, 2, 3, 4, 5].map(face)); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
  })();
  const KEEP = ['color', 'map', 'transparent', 'opacity', 'side', 'depthWrite', 'emissive', 'emissiveIntensity', 'emissiveMap', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'vertexColors'];
  function Mat(o = {}) { // chrome and metal, gloss, or matte
    const p = {}; for (const k of KEEP) if (o[k] !== undefined) p[k] = o[k]; const metal = o.metalness || 0, rough = o.roughness ?? 1, kind = metal > .6 ? rough < .3 ? 'chrome' : 'metal' : (o.clearcoat || rough < .3) ? 'gloss' : 'matte';
    const m = kind === 'matte' ? new T.MeshLambertMaterial(p) : new T.MeshPhongMaterial({ ...p, ...{ chrome: { envMap: shine, combine: T.MixOperation, reflectivity: .5, shininess: 70, specular: 0x666666 }, metal: { envMap: shine, combine: T.MixOperation, reflectivity: .2, shininess: 40, specular: 0x444444 }, gloss: { envMap: shine, combine: T.AddOperation, reflectivity: .07, shininess: 90, specular: 0x444444 } }[kind] });
    m.userData.kind = kind; lighten.shine = shine; return m;
  }
  const less = (C, f) => function (...a) { return new C(...f(a)); };
  return { ...T, MeshPhysicalMaterial: Mat, MeshStandardMaterial: Mat,
    CylinderGeometry: less(T.CylinderGeometry, a => (a[3] = sides(a[3] ?? 32, Math.max(a[0], a[1])), a)),
    SphereGeometry: less(T.SphereGeometry, a => (a[1] = sides(a[1] ?? 32, a[0]), a[2] = Math.max(5, Math.round((a[2] ?? 16) * .5)), a)),
    TorusGeometry: less(T.TorusGeometry, a => (a[2] = a[1] > .3 ? 8 : a[1] > .08 ? 5 : 4, a[3] = sides(a[3] ?? 48, a[0]), a)),
    LatheGeometry: less(T.LatheGeometry, a => (a[1] = sides(a[1] ?? 12, Math.max(...a[0].map(p => p.x))), a)),
    TubeGeometry: less(T.TubeGeometry, a => (a[1] = Math.max(12, Math.round(a[1] * .4)), a[3] = Math.min(5, a[3] ?? 8), a)),
    ExtrudeGeometry: less(T.ExtrudeGeometry, a => (a[1] = { ...a[1], bevelSegments: 1, curveSegments: 8 }, a)) };
}

/* Parts in plain colors: color and shine go into the shape (the fourth color value is the shine), and all of them share one material. */
const pool = new Map(), GLOSS = { chrome: 1, metal: .42, gloss: .16, matte: 0 };
export function share(m, T) {
  if (!LITE || !m.userData.kind || !m.vertexColors || m.transparent || m.map || m.emissiveMap || m.emissive.getHex() || m.userData.paint !== undefined || m.userData.shared) return m;
  if (!pool.has(m.side)) {
    const s = new T.MeshPhongMaterial({ side: m.side, vertexColors: true, envMap: lighten.shine, combine: T.MixOperation, reflectivity: .5, shininess: 45, specular: 0x666666 }); s.userData = { shared: 1, grime: 1 };
    s.customProgramCacheKey = () => 'share'; s.onBeforeCompile = p => { p.fragmentShader = p.fragmentShader.replace('#include <specularmap_fragment>', '#ifdef USE_COLOR_ALPHA\nfloat specularStrength = vColor.a;\n#else\nfloat specularStrength = 0.;\n#endif'); }; pool.set(m.side, s);
  } return pool.get(m.side);
}
export const paintOf = m => [m.color.r, m.color.g, m.color.b, GLOSS[m.userData.kind]];
