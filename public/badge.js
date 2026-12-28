// The car makes invented for this game, and their badges. Used on the cars and next to their names on screen.
import { THREE, V, extr } from './kit.js';
export const MAKES = { i4: 'Kitsuro', v6: 'Kitsuro', v8: 'Kitsuro', i6: 'Nordhawk', v12: 'Nordhawk', s8: 'Stormridge', s12: 'Velastro', p8: 'Ironvale', p6: 'Kitsuro', m4: 'Kitsuro', m6: 'Haneul', x12: 'Velastro', b4: 'Tombori', b2: 'Broadhorn', b1: 'Velastro', r15: 'Pinecrest', r13: 'Norrvik' };
const mir = p => [...p, ...p.slice().reverse().filter(q => q[0]).map(q => [-q[0], q[1]])]; // right half, top to bottom, then mirrored
const ART = {
  Nordhawk: { rim: mir([[0, 1.06], [.5, .96], [.96, .98], [.94, .1], [.7, -.55], [0, -1.12]]), enamel: 0x7c1f24, css: '#8f2329',
    marks: [mir([[0, .3], [.12, .42], [.2, .22], [.8, .72], [.74, .34], [.62, .16], [.5, -.02], [.36, -.16], [.2, -.24], [.26, -.62], [0, -.84]])] }, // a hawk rising, wings up
  Kitsuro: { rim: Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3 + Math.PI / 6) * 1.06, Math.cos(i * Math.PI / 3 + Math.PI / 6) * 1.06]), enamel: 0x0e5a52, css: '#0f6a60',
    marks: [mir([[0, .2], [.24, .26], [.6, .68], [.64, .12], [.52, -.12], [.18, -.5], [0, -.66]])], holes: [[[.16, .02], [.4, .12], [.34, -.06]], [[-.16, .02], [-.34, -.06], [-.4, .12]]] }, // a fox face
  Stormridge: { rim: Array.from({ length: 28 }, (_, i) => [Math.sin(i * Math.PI / 14) * 1.05, Math.cos(i * Math.PI / 14) * 1.05]), enamel: 0x4a3a7d, css: '#55438f',
    marks: [[[-.82, -.4], [-.34, .3], [-.12, .02], [.2, .62], [.82, -.4], [.4, -.4], [.16, .05], [-.06, -.4]]] }, // mountain peaks
  Ironvale: { rim: mir([[0, .8], [.9, .8], [1.22, .5], [1.22, -.5], [.9, -.8], [0, -.8]]), enamel: 0x2b2f36, css: '#343a43',
    marks: [[[-.95, .34], [-.5, .42], [.82, .42], [.82, .2], [.4, .08], [.26, -.16], [.52, -.36], [.52, -.52], [-.5, -.52], [-.5, -.36], [-.24, -.16], [-.3, .06], [-.6, .16]]] }, // an anvil
  Haneul: { rim: mir([[0, 1.0], [.55, .92], [1.0, .55], [1.15, 0], [1.0, -.55], [.55, -.92], [0, -1.0]]), enamel: 0x7a2f45, css: '#8a3650',
    marks: [mir([[0, .76], [.52, .22], [0, -.36]]), [[-.08, -.36], [.08, -.36], [.3, -.6], [.16, -.78], [.02, -.62], [-.14, -.8], [-.28, -.66]]], holes: [Array.from({ length: 14 }, (_, i) => [Math.sin(i * Math.PI / 7) * .17, .2 + Math.cos(i * Math.PI / 7) * .17])] }, // a kite
  Tombori: { rim: mir([[0, 1.1], [.78, .78], [1.1, 0], [.78, -.78], [0, -1.1]]), enamel: 0x141618, css: '#1a1d20',
    marks: [mir([[0, .72], [.1, .62], [.12, .44], [.06, .3], [.09, -.1], [.04, -.78], [0, -.82]]), [[.14, .3], [.9, .5], [.94, .32], [.7, .16], [.14, .12]], [[-.14, .3], [-.14, .12], [-.7, .16], [-.94, .32], [-.9, .5]], [[.14, .04], [.72, -.06], [.7, -.26], [.44, -.34], [.14, -.1]], [[-.14, .04], [-.14, -.1], [-.44, -.34], [-.7, -.26], [-.72, -.06]]] }, // a dragonfly
  Broadhorn: { rim: Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4 + Math.PI / 8) * 1.12, Math.cos(i * Math.PI / 4 + Math.PI / 8) * 1.12]), enamel: 0x5a2a12, css: '#6b3416',
    marks: [mir([[0, .3], [.2, .32], [.5, .3], [.78, .5], [.86, .74], [.96, .42], [.8, .12], [.42, .04], [.3, -.02], [.24, -.44], [.12, -.72], [0, -.76]])] }, // a longhorn's head
  Pinecrest: { rim: Array.from({ length: 32 }, (_, i) => [Math.sin(i * Math.PI / 16) * 1.3, Math.cos(i * Math.PI / 16) * .95]), enamel: 0x14432c, css: '#175036',
    marks: [mir([[0, .74], [.3, .3], [.16, .3], [.44, -.08], [.24, -.08], [.6, -.48], [.12, -.48], [.12, -.72], [0, -.72]])] }, // a pine tree
  Norrvik: { rim: Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3) * 1.12, Math.cos(i * Math.PI / 3) * 1.12]), enamel: 0x123a5c, css: '#164a75',
    marks: [Array.from({ length: 16 }, (_, i) => { const r = i % 4 === 0 ? .86 : i % 2 ? .24 : .46; return [Math.sin(i * Math.PI / 8) * r, Math.cos(i * Math.PI / 8) * r]; })] }, // the north star
  Velastro: { rim: [[0, 1.12], [1.3, .3], [.82, -.92], [-.82, -.92], [-1.3, .3]], enamel: 0x1b6f8e, css: '#1f7a9b',
    marks: [[[.42, .62], [.52, .24], [.88, .16], [.54, -.02], [.5, -.4], [.28, -.1], [-.86, -.62], [.02, .1], [.0, .14], [.3, .26]]] } // a comet
};
const met = (color, metalness, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, vertexColors: true, ...o }), CHROME = met(0xf2f4f6, 1, .1), ENAMEL = Object.fromEntries(Object.entries(ART).map(([k, a]) => [k, met(a.enamel, .3, .2, { clearcoat: 1, clearcoatRoughness: .05 })]));
export function badge(g, key, r, p, rot = [0, 0, 0]) { // raised metal badge facing +Z, r = half its size
  const n = MAKES[key], a = ART[n], k = new THREE.Group(); k.position.set(...p); k.rotation.set(...rot); g.add(k); const s = (q, f = 1) => q.map(v => [v[0] * r * f, v[1] * r * f]);
  extr(k, CHROME, s(a.rim), r * .14, [0, 0, 0], [0, 0, 0], r * .05); extr(k, ENAMEL[n], s(a.rim, .87), r * .05, [0, 0, r * .17], [0, 0, 0], r * .02);
  const holes = (a.holes || []).map(h => s(h)); for (const m of a.marks) extr(k, CHROME, s(m), r * .07, [0, 0, r * .23], [0, 0, 0], r * .015, holes); return k;
}
export const badgeSvg = (key, size = 26) => { const a = ART[MAKES[key]], d = q => 'M' + q.map(p => `${p[0].toFixed(2)} ${(-p[1]).toFixed(2)}`).join('L') + 'z'; return `<svg class="mk" viewBox="-1.25 -1.25 2.5 2.5" width="${size}" height="${size}" role="img" aria-label="${MAKES[key]}"><path d="${d(a.rim)}" fill="${a.css}" stroke="#e4e8eb" stroke-width=".14" stroke-linejoin="round"/><path d="${a.marks.map(d).join('')}${(a.holes || []).map(d).join('')}" fill="#f4f6f7" fill-rule="evenodd"/></svg>`; };
