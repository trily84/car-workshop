// The first screen: every player's name and avatar. Tap a name to carry on, or make a new player with an avatar.
import { avatar, AV, randomAv } from './faces.js';
import { ico } from './icons.js';
import { keyOf, tidy } from './cloud.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CAP = ['#d8452e', '#1c74c4', '#2a9d54', '#d98a12', '#8a45b0', '#0f8d90', '#c03b78', '#5a6b2a'];
const initial = n => { const c = CAP[[...keyOf(n)].reduce((a, x) => a + x.codePointAt(0), 0) % CAP.length]; return `<svg class="face" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${c}"/><path d="M13 35c0-12 8.500-19 19-19s19 7 19 19z" fill="#fff" opacity=".95"/><path d="M9 35h41c5 0 7 2.500 7 5H9z" fill="#fff" opacity=".78"/><text x="32" y="33" text-anchor="middle" font-size="17" font-weight="700" fill="${c}" font-family="Barlow,Arial">${esc([...n.trim()][0]?.toUpperCase() || '?')}</text></svg>`; };
export const picOf = (name, av) => av ? avatar(av) : initial(name || '?');
const ago = t => { const m = (Date.now() - t) / 6e4; return !t ? '' : m < 2 ? 'just now' : m < 60 ? `${Math.round(m)} minutes ago` : m < 1440 ? `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hour' : 'hours'} ago` : m < 2880 ? 'yesterday' : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

export function makePlayers({ el, cloud, snd, spk, lines, money, rankName, waitingFor, enter, solo, saveAvatar, myAvatar, done, mode }) {
  let list = [], av = randomAv(), edit = false, found = null, view = 'list', ok = true, typed = '';
  const head = k => `<h2 class="rd"><span>${lines[k]}</span>${spk(lines[k])}</h2>`, note = k => `<p class="rd"><span>${lines[k]}</span>${spk(lines[k])}</p>`;
  const go = v => { view = v; mode(v === 'make'); };
  function drawList() {
    if (!list.length && ok !== null) return make();
    go('list'); el.innerHTML = `${head('who')}${list.length ? note('pick') : '<p role="status">Finding the players…</p>'}<ul class="players">${list.map(p => { const w = p.job && waitingFor(p.job); return `<li><button data-pl="${esc(p.k)}" class="${p.k === cloud.key ? 'cur' : ''}">${picOf(p.name, p.av)}<span class="pn"><b>${esc(p.name)}</b><span>${w ? `Fixing ${w}'s car` : rankName(p.count)}</span><small>${p.waiting ? 'Not saved online yet' : p.at ? `Played ${ago(p.at)}` : ''}</small></span><span class="pm">${money(p.money)}</span></button></li>`; }).join('')}<li><button data-new class="new">${ico('add', 40)}<span class="pn"><b>New player</b><span>Make your own mechanic</span></span></button></li></ul>${ok === false ? '<p class="who">No internet, so only the players on this device are shown.</p>' : ''}${cloud.name ? '' : '<button class="link" data-solo>Play without a name, on this device only</button>'}`;
  }
  const at = i => +av.split('.')[i], set = (i, v) => av.split('.').map((x, j) => j === i ? v : x).join('.');
  const noCap = a => a.replace(/\d+$/, n => n & ~1);
  const row = (name, i, inner) => `<fieldset><legend>${name}</legend><div class="opts" data-row="${i}">${inner}</div></fieldset>`, sw = (name, i, cols) => row(name, i, cols.map((c, j) => `<button type="button" class="sw" data-v="${j}" aria-label="${name} ${j + 1}" aria-pressed="${at(i) === j}" style="--s:${c}"></button>`).join('')), pics = (name, i, names) => row(name, i, names.map((n, j) => `<button type="button" class="mini" data-v="${j}" aria-label="${n}" aria-pressed="${at(i) === j}">${avatar(i === 1 ? noCap(set(1, j)) : set(i, j))}</button>`).join(''));
  const opts = () => `${pics('Hair', 1, AV.hair)}${sw('Hair color', 2, AV.hairColor.map(c => c[1]))}${sw('Skin', 0, AV.skin.map(c => c[0]))}${sw('Eyes', 3, AV.eyes)}${row('Extras', 6, AV.extras.map((n, j) => `<button type="button" class="chip" data-bit="${1 << j}" aria-pressed="${!!(at(6) & 1 << j)}">${n}</button>`).join(''))}${pics('Clothes', 5, AV.clothes)}${sw('Color', 4, AV.shirt.map(c => c[0]))}`;
  function paint() { const s = el.querySelector('.opts2'), y = [...s.querySelectorAll('.opts')].map(o => o.scrollLeft), f = document.activeElement, r = f?.closest?.('[data-row]')?.dataset.row, v = f?.dataset?.v ?? f?.dataset?.bit; el.querySelector('.big').innerHTML = avatar(av, true); s.innerHTML = opts(); s.querySelectorAll('.opts').forEach((o, i) => o.scrollLeft = y[i]); if (r) s.querySelector(`[data-row="${r}"] [data-${v !== undefined && r === '6' ? 'bit' : 'v'}="${v}"]`)?.focus({ preventScroll: true }); }
  function make(mine = false) {
    edit = mine; go('make'); el.innerHTML = `${head('make')}<form class="maker"><div class="me1"><div class="big"></div><button type="button" class="dice" data-dice>Surprise me</button></div><div class="who2">${mine ? `<p class="nm1">${esc(cloud.name)}</p>` : `<label for="nm">Your first name</label><input id="nm" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" value="${esc(typed)}">${note('type')}`}<p id="signmsg" role="status"></p><div class="row"><button class="go">${mine ? 'Save my avatar' : 'Open my garage'}</button>${mine || list.length || ok === null ? '<button type="button" data-back>Go back</button>' : ''}</div>${!mine && !list.length && !cloud.name ? '<button type="button" class="link" data-solo>Play without a name, on this device only</button>' : ''}</div><div class="opts2"></div></form>`; paint();
  }
  async function refresh() { const a = await cloud.players(); ok = a.ok; list = a.players; if (view === 'list') drawList(); }
  el.addEventListener('submit', async e => {
    e.preventDefault(); snd.play('tap'); if (edit) { saveAvatar(av); return done(); }
    const f = el.querySelector('#nm'), name = f.value.trim(), b = el.querySelector('.go'), m = el.querySelector('#signmsg'); typed = name; if (!name) { m.textContent = 'Type your name first.'; f.focus(); return; }
    let them = null; if (!cloud.known(keyOf(name))) { b.disabled = true; m.textContent = 'Looking for your garage…'; try { them = await cloud.find(name); } catch { } if (!b.isConnected) return; if (!them) { typed = ''; return enter(name, null, av); } }
    const p = list.find(p => p.k === keyOf(name)), t = them ? tidy(them.data) : p || { av: '', count: 0, money: 0 }; found = [them?.name || p?.name || name, them, t.av]; go('found');
    el.innerHTML = `<div class="who1">${picOf(found[0], t.av)}<h2>${esc(found[0])}</h2>${note('isyou')}<p>${rankName(t.count)}, ${money(t.money)}, ${t.count} ${t.count === 1 ? 'job' : 'jobs'} finished.</p><button class="go" data-mine>Yes, open it</button><button data-new>No, use another name</button></div>`;
  });
  el.addEventListener('input', e => { if (e.target.id === 'nm') typed = e.target.value; });
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('spk') || b.type === 'submit' && b.form) return; e.stopPropagation(); snd.play('tap'); const d = b.dataset;
    if ('new' in d) { if (view === 'list') { av = randomAv(); typed = ''; } make(); if (view === 'make') el.querySelector('#nm').focus({ preventScroll: true }); }
    else if ('back' in d) { if (edit) done(); else { typed = ''; go('list'); drawList(); } } else if ('dice' in d) { av = randomAv(); paint(); } else if ('solo' in d) solo();
    else if ('mine' in d) { typed = ''; enter(found[0], found[1], found[2] ? null : av); }
    else if (d.bit) { av = set(6, at(6) ^ +d.bit); paint(); } else if (d.v !== undefined) { av = set(+b.closest('[data-row]').dataset.row, +d.v); paint(); }
    else if (d.pl) { const p = list.find(p => p.k === d.pl); if (!p) return; if (p.k === cloud.key || cloud.known(p.k)) return enter(p.name); b.classList.add('busy'); try { const them = await cloud.find(p.name); if (b.isConnected) enter(p.name, them); } catch { b.classList.remove('busy'); ok = false; drawList(); } }
  });
  return { show() { ok = null; list = cloud.local(); drawList(); refresh(); }, edit() { av = myAvatar() || randomAv(); make(true); } };
}
