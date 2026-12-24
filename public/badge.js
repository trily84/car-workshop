// The two car makes invented for this game, and their badges. Used on the cars and next to their names on screen.
import { THREE, V, extr } from './kit.js';
export const MAKES = { i4: 'Kitsuro', v6: 'Kitsuro', v8: 'Kitsuro', i6: 'Nordhawk', v12: 'Nordhawk' };
const mir = p => [...p, ...p.slice().reverse().filter(q => q[0]).map(q => [-q[0], q[1]])]; // right half, top to bottom, then mirrored
const ART = {
  Nordhawk: { rim: mir([[0, 1.06], [.5, .96], [.96, .98], [.94, .1], [.7, -.55], [0, -1.12]]), enamel: 0x7c1f24, css: '#8f2329',
    marks: [mir([[0, .3], [.12, .42], [.2, .22], [.8, .72], [.74, .34], [.62, .16], [.5, -.02], [.36, -.16], [.2, -.24], [.26, -.62], [0, -.84]])] }, // a hawk rising, wings up
  Kitsuro: { rim: Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3 + Math.PI / 6) * 1.06, Math.cos(i * Math.PI / 3 + Math.PI / 6) * 1.06]), enamel: 0x0e5a52, css: '#0f6a60',
    marks: [mir([[0, .2], [.24, .26], [.6, .68], [.64, .12], [.52, -.12], [.18, -.5], [0, -.66]])], holes: [[[.16, .02], [.4, .12], [.34, -.06]], [[-.16, .02], [-.34, -.06], [-.4, .12]]] } // a fox face
};
const met = (color, metalness, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, vertexColors: true, ...o }), CHROME = met(0xf2f4f6, 1, .1), ENAMEL = Object.fromEntries(Object.entries(ART).map(([k, a]) => [k, met(a.enamel, .3, .2, { clearcoat: 1, clearcoatRoughness: .05 })]));
export function badge(g, key, r, p, rot = [0, 0, 0]) { // raised metal badge facing +Z, r = half its size
  const n = MAKES[key], a = ART[n], k = new THREE.Group(); k.position.set(...p); k.rotation.set(...rot); g.add(k); const s = (q, f = 1) => q.map(v => [v[0] * r * f, v[1] * r * f]);
  extr(k, CHROME, s(a.rim), r * .14, [0, 0, 0], [0, 0, 0], r * .05); extr(k, ENAMEL[n], s(a.rim, .87), r * .05, [0, 0, r * .17], [0, 0, 0], r * .02);
  const holes = (a.holes || []).map(h => s(h)); for (const m of a.marks) extr(k, CHROME, s(m), r * .07, [0, 0, r * .23], [0, 0, 0], r * .015, holes); return k;
}
export const badgeSvg = (key, size = 26) => { const a = ART[MAKES[key]], d = q => 'M' + q.map(p => `${p[0].toFixed(2)} ${(-p[1]).toFixed(2)}`).join('L') + 'z'; return `<svg class="mk" viewBox="-1.25 -1.25 2.5 2.5" width="${size}" height="${size}" role="img" aria-label="${MAKES[key]}"><path d="${d(a.rim)}" fill="${a.css}" stroke="#e4e8eb" stroke-width=".14" stroke-linejoin="round"/><path d="${a.marks.map(d).join('')}${(a.holes || []).map(d).join('')}" fill="#f4f6f7" fill-rule="evenodd"/></svg>`; };
