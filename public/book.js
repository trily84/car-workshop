// The in-game repair manual: he searches by symptom, sound, part or code. Hints stay closed until tapped.
import { JOBS, GROUPS, fixOf } from './jobs.js';
import { spk, para, pic } from './game.js';
import { ico } from './icons.js';
const LV = ['', 'Easy', 'Medium', 'Expert'], E = { i4: 'I4', i6: 'I6', v6: 'V6', v8: 'V8', v12: 'V12', s8: 'GT8', s12: 'GT12', p8: 'T8', p6: 'T6', m4: 'MV4', m6: 'MV6', x12: 'X12', b4: 'SB4', b2: 'CR2', b1: 'DB1', r15: 'BR15', r13: 'BR13' }, on = (j, k) => j.cars.split(' ').includes(k);
const text = Object.fromEntries(JOBS.map(j => [j.id, [j.name, j.says, j.group, j.cause, j.fix, j.tools, j.clues, j.tests, j.parts].flat(3).join(' ').toLowerCase()]));
export const jobsFor = (part, key) => JOBS.filter(j => on(j, key) && fixOf(j, key).some(f => f.replace(/\d+$/, '') === part));
export function makeBook({ snd, voice, engine, showPart, onOpen }) {
  const d = document.querySelector('#book'), $ = q => d.querySelector(q); let cur = null, playing = 0;
  $('#bg').innerHTML = '<option value="">All systems</option>' + GROUPS.map(g => `<option>${g}</option>`).join('');
  const quiet = () => { playing++; snd.stop('sym'); clearTimeout(snd.tm); voice.hush(); const b = $('#bplay'); if (b) b.textContent = 'Play the sound'; };
  function list() {
    const q = $('#bq').value.trim().toLowerCase().split(/\s+/).filter(Boolean), g = $('#bg').value, k = $('#be').checked ? engine() : null, hits = JOBS.filter(j => q.every(w => text[j.id].includes(w)) && (!g || j.group === g) && (!k || on(j, k)));
    $('#blist').innerHTML = GROUPS.map(n => { const h = hits.filter(j => j.group === n); return h.length ? `<h3 class="chap">${ico('g' + GROUPS.indexOf(n), 30)}${n}</h3>${h.map(j => `<button data-j="${j.id}" aria-current="${j.id === cur}">${ico('g' + GROUPS.indexOf(n), 26)}<b>${j.name}</b><span>${j.says}</span></button>`).join('')}` : ''; }).join('') || '<p class="none">Nothing found. Try one word, like “squeal”, “hot” or “P0301”.</p>';
    $('#bel').textContent = `Only my ${E[engine()]}`;
  }
  function page(id) {
    quiet(); cur = id; const j = JOBS.find(j => j.id === id), dl = a => a.map(([x, y]) => `<li class="rd"><span><b>${x}:</b> ${y}</span>${spk(`${x}: ${y}`)}</li>`).join('');
    $('#bpage').innerHTML = `<button id="bback">Back to the list</button><p class="lv">${ico('g' + GROUPS.indexOf(j.group), 30)}${j.group}, ${LV[j.level].toLowerCase()}</p><h2 class="rd"><span>${j.name}</span>${spk('', 'j_' + id)}</h2>${j.moto ? `<p class="fits">Fits: ${j.cars.split(' ').map(c => ({ b4: 'sport bike (SB4)', b2: 'cruiser (CR2)', b1: 'dirt bike (DB1)' })[c]).join(', ')}</p>` : j.rig ? `<p class="fits">Fits: ${j.cars.split(' ').map(c => ({ r15: 'long-hood truck (BR15)', r13: 'aero truck (BR13)' })[c]).join(', ')}</p>` : ''}<p class="says rd"><span>“${j.says}”</span>${spk('', 's_' + id)}</p><div class="acts"><button id="bplay">Play the sound</button><button id="bshow">${ico('look', 20)}Show me the part</button></div>
<h3 class="sec">${ico('look', 26)}What to look for</h3><ul>${dl(j.clues)}</ul><h3 class="sec">${ico('test', 26)}Tests that prove it</h3><ul>${dl(j.tests)}</ul><h3 class="sec">${ico('warn', 26)}A wrong guess to avoid</h3>${para(j.trap)}<h3 class="sec">${ico('bulb', 26)}What went wrong</h3>${para(j.cause)}<h3 class="sec">${ico('store', 26)}Tools</h3><div class="kit">${j.tools.filter(t => pic(t)).map(t => `<figure>${pic(t)}<figcaption>${t}</figcaption></figure>`).join('')}</div><p>${j.tools.filter(t => !pic(t)).join(', ')}</p><h3 class="sec">${ico('parts', 26)}Parts</h3><p>${j.parts.map(p => `${p[0]} $${p[1]}`).join(', ')}</p>
<h3 class="sec">${ico('list', 26)}How to fix it</h3><ol>${j.steps.map(s => `<li><span class="rd"><span>${s[0]}</span>${spk(s[0])}</span><details><summary>Hint</summary>${para(s[1])}</details></li>`).join('')}</ol><p class="safe">On a real ${j.moto ? 'bike' : j.rig ? 'truck' : 'car'}, always work with an adult.</p>`;
    $('#bpage').scrollTop = 0; d.classList.add('open1'); d.querySelectorAll('#blist button').forEach(b => b.setAttribute('aria-current', b.dataset.j === id));
  }
  d.addEventListener('click', e => {
    const s = e.target.closest('summary'); if (s && !s.parentNode.open) snd.play('hint'); const b = e.target.closest('button'); if (!b || b.classList.contains('spk')) return;
    if (b.dataset.j) { snd.play('tap'); page(b.dataset.j); return; } const j = JOBS.find(j => j.id === cur), k = j && (on(j, engine()) ? engine() : j.cars.split(' ')[0]);
    if (b.id === 'bclose') d.close(); else if (b.id === 'bback') { quiet(); d.classList.remove('open1'); }
    else if (b.id === 'bplay') { const was = b.textContent === 'Stop'; quiet(); if (was) return; b.textContent = 'Stop'; const me = playing, next = i => { if (me !== playing) return; i < j.sounds.length ? snd.symptom(j.sounds[i], k, () => next(i + 1)) : quiet(); }; next(0); }
    else if (b.id === 'bshow') { d.close(); showPart(fixOf(j, k).at(-1), k); }
  });
  for (const i of ['bq', 'bg', 'be']) $('#' + i).addEventListener('input', () => { d.classList.remove('open1'); list(); });
  d.addEventListener('close', quiet);
  return { open(id) { onOpen(); $('#bclose').textContent = document.body.classList.contains('job') ? 'Back to the job' : 'Close'; if (id && !on(JOBS.find(j => j.id === id), engine())) $('#be').checked = false; if (!JOBS.some(j => on(j, engine()))) $('#be').checked = false; if (id) { $('#bq').value = ''; $('#bg').value = ''; } list(); if (id) page(id); else if (!cur) { page((JOBS.find(j => on(j, engine())) || JOBS[0]).id); d.classList.remove('open1'); } if (!d.open) d.showModal(); $('#blist [aria-current=true]')?.scrollIntoView({ block: 'nearest' }); } };
}
