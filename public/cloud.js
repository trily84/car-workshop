// Online saves. A player signs in with a name; the save lives in Supabase (carworkshop_players) and a copy stays on the device for offline play.
const API = 'https://pztjuavctfjvpcwisofa.supabase.co/rest/v1/rpc/', ROUTES = location.hostname.endsWith('netlify.app') ? ['/db/rpc/', API] : [API], // through this site first (netlify.toml): some kids' tablets block supabase.co
  KEY = 'sb_publishable_F5zNLiEqhukVIwV0KAQxtg_FqTu4E1s'; // this key is meant to be public
const TEST = location.hostname === 'car-workshop-game.netlify.app' ? '' : 't~'; // previews and local copies never touch the real players
const num = (v, d = 0) => Number.isFinite(+v) ? Math.round(+v) : d, copy = o => JSON.parse(JSON.stringify(o)), obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
export const keyOf = n => n.trim().replace(/\s+/g, ' ').toLowerCase(), FRESH = () => ({ money: 300, tools: [], done: {}, count: 0, seen: 0, job: null, fin: {}, av: '' });
const avOf = v => /^\d{1,2}(\.\d{1,2}){6}$/.test(v) ? v : ''; // the player's avatar, see faces.js
export const tidy = s => { s = obj(s); const j = obj(s.job); return { money: num(s.money, 300), tools: [...new Set((Array.isArray(s.tools) ? s.tools : []).map(String))], done: Object.fromEntries(Object.entries(obj(s.done)).map(([k, v]) => [k, Math.min(3, Math.max(1, num(v, 1)))])), count: Math.max(0, num(s.count)), seen: s.seen ? 1 : 0, job: j.jid ? { ...j, jid: String(j.jid), t: num(j.t), net: num(j.net) } : null, fin: Object.fromEntries(Object.entries(obj(s.fin)).filter(e => Array.isArray(e[1])).slice(-30).map(([k, v]) => [k, [num(v[0]), v[1] ? 1 : 0]])), av: avOf(s.av) }; };

/* Two devices changed the same save. base is what both started from. Earnings add up; a job done on both counts once.
   fin = { job id: [money it cost or earned, 1 if repaired] } for jobs that ended. */
export function merge(base, mine, theirs, price = () => 0) {
  base = tidy(base); mine = tidy(mine); theirs = tidy(theirs); let money = theirs.money + mine.money - base.money, count = theirs.count + mine.count - base.count;
  const net = (s, id) => s.fin[id]?.[0] ?? (s.job?.jid === id ? s.job.net : 0), has = (s, id) => !!s.fin[id] || s.job?.jid === id, fin = { ...mine.fin, ...theirs.fin };
  for (const t of mine.tools) if (theirs.tools.includes(t) && !base.tools.includes(t)) money += price(t); // bought twice, pay once
  let a = mine.job, b = theirs.job;
  for (const id of new Set([...Object.keys(fin), a?.jid, b?.jid].filter(Boolean))) if (has(mine, id) && has(theirs, id)) {
    const m = mine.fin[id], t = theirs.fin[id], mineWins = m && t ? m[1] > t[1] : m ? true : t ? false : a.t > b.t; money -= net(mineWins ? theirs : mine, id) - net(base, id);
    if (m && t) { fin[id] = mineWins ? m : t; if (m[1] && t[1] && !base.fin[id]) count--; } if (mineWins) b = b?.jid === id ? null : b; else a = a?.jid === id ? null : a; }
  let job = a || b; if (a && b) { const mineWins = a.t > b.t, lose = mineWins ? theirs : mine; job = mineWins ? a : b; money -= net(lose, lose.job.jid) - net(base, lose.job.jid); } // two different open jobs: keep the newer, refund the other
  if (job && fin[job.jid]) job = null;
  const done = { ...theirs.done }; for (const k in mine.done) done[k] = Math.max(done[k] || 0, mine.done[k]);
  return tidy({ money, tools: [...theirs.tools, ...mine.tools], done, count, seen: mine.seen || theirs.seen, job, fin, av: mine.av !== base.av ? mine.av : theirs.av });
}

const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { } };
async function rpc(fn, body, keepalive) { let err; for (let i = 0; i < ROUTES.length; i++) { try { return await rpc1(ROUTES[0], fn, body, keepalive); } catch (e) { err = e; ROUTES.push(ROUTES.shift()); } } throw err; }
async function rpc1(base, fn, body, keepalive = false) { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(base + fn, { method: 'POST', keepalive, signal: c.signal, headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw Error('save server ' + r.status); return await r.json(); } finally { clearTimeout(t); } }

export function makeCloud({ price, apply, status }) {
  let R = null, timer = 0, busy = false, wait = 4000, state = ''; // R = { k, name, S, base, rev, log, sent, dirty }
  const list = () => (get('cw:players') || []).filter(p => p?.k && p.name), store = () => R ? put('cw:p:' + R.k, R) : 0, show = s => { if (s !== state) { state = s; status(s); } };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), later = ms => { clearTimeout(timer); timer = setTimeout(push, ms); };
  // their copy may already hold a save of ours whose answer got lost: then that save is the common start
  const take = them => { const log = Array.isArray(them.data.log) ? them.data.log.map(String) : [], hit = R.sent.filter(s => log.includes(s.id)).pop(), base = hit ? hit.S : R.base, now = tidy(them.data), next = R.dirty ? merge(base, R.S, now, price) : now; R.name = them.name || R.name; R.rev = them.rev; R.log = log; R.sent = []; R.base = now; R.dirty = JSON.stringify(next) !== JSON.stringify(now); const changed = JSON.stringify(next) !== JSON.stringify(R.S); R.S = next; store(); if (changed) apply(copy(next)); };
  async function push(leaving = false) {
    clearTimeout(timer); if (!R?.dirty || (busy && leaving !== true)) return; const r = R, s = { id: id(), S: copy(r.S) }, log = [...r.log, s.id].slice(-40); r.sent = [...r.sent, s].slice(-6); store(); busy = true; show('saving'); let again = 0;
    try { const a = await rpc('carworkshop_save', { p_name: TEST + r.k, p_display: r.name, p_data: { ...s.S, log }, p_base: r.rev }, leaving === true); wait = 4000; if (r !== R) return; if (a.stale) { take(a); again = R.dirty; } else if (a.rev > r.rev) { r.rev = a.rev; r.log = log; r.base = s.S; r.sent = r.sent.slice(r.sent.indexOf(s) + 1); r.dirty = JSON.stringify(r.S) !== JSON.stringify(s.S); store(); again = r.dirty; } show(R.dirty ? 'saving' : 'saved'); }
    catch { if (r === R) { show('waiting'); wait = Math.min(60000, wait * 1.7); later(wait); } } finally { busy = false; if (again) later(300); }
  }
  async function pull() { const r = R; if (!r || busy) return; try { const a = await rpc('carworkshop_load', { p_name: TEST + r.k }); if (r !== R || busy) return; if (a && a.rev !== r.rev) take(a); if (!a) r.dirty = true; show(R.dirty ? 'saving' : 'saved'); if (R.dirty) push(); } catch { if (r === R) show('waiting'); } }
  const use = rec => { R = rec; R.S = tidy(R.S); put('cw:players', [{ k: R.k, name: R.name }, ...list().filter(p => p.k !== R.k)].slice(0, 8)); put('cw:cur', R.k); store(); state = ''; show(R.dirty ? 'saving' : 'saved'); return copy(R.S); };
  addEventListener('online', () => R?.dirty ? push() : pull()); addEventListener('pagehide', () => push(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) push(true); }); // coming back: resume.js
  return {
    get name() { return R?.name; }, get key() { return R?.k; }, get state() { return state; }, list, pull,
    open() { const k = get('cw:cur'), r = k && get('cw:p:' + k); return r?.k ? use({ log: [], sent: [], ...r }) : null; }, // last player on this device
    find: name => rpc('carworkshop_load', { p_name: TEST + keyOf(name) }), // null when the name is new; throws when offline
    local: () => list().map(p => { const r = get('cw:p:' + p.k), S = tidy(r?.S); return { k: p.k, name: p.name, money: S.money, count: S.count, tools: S.tools.length, av: S.av, job: S.job?.id, at: r?.at || 0, here: 1, waiting: !!r?.dirty }; }), // the players this device knows
    async players() { // everyone who has a garage: newest save first, with this device's own copies filled in
      const mine = this.local(); let all = [], ok = true;
      try { all = (await rpc('carworkshop_list', { p_test: !!TEST })).map(p => ({ k: keyOf(String(p.name)), name: String(p.name), money: num(p.money, 300), count: num(p.count), tools: num(p.tools), av: avOf(p.av), job: p.job, at: Date.parse(p.at) || 0 })); } catch { ok = false; }
      const out = new Map(all.map(p => [p.k, p])); for (const m of mine) if (!out.has(m.k) || m.waiting) out.set(m.k, { ...m, at: Math.max(m.at, out.get(m.k)?.at || 0) }); return { ok, players: [...out.values()].sort((a, b) => b.at - a.at) }; },
    known: k => !!get('cw:p:' + k),
    signIn(name, them) { // progress made on this device before signing in moves to this player
      const k = keyOf(name), old = get('cw:p:' + k), solo = get('carworkshop'), had = solo && (solo.count || solo.tools?.length || solo.job || num(solo.money, 300) !== 300); let r = old ? { log: [], sent: [], ...old } : { k, name: name.trim().replace(/\s+/g, ' '), S: FRESH(), base: FRESH(), rev: 0, log: [], sent: [], dirty: !them };
      if (them && !old) { const s = tidy(them.data); r = { ...r, name: them.name, S: s, base: s, rev: them.rev, log: Array.isArray(them.data.log) ? them.data.log : [], dirty: false }; }
      if (had) { r.S = merge(FRESH(), solo, r.S, price); r.dirty = true; } put('carworkshop', null); const S = use(r); old && !r.dirty ? pull() : push(); return S; },
    leave() { push(true); R = null; put('cw:cur', null); state = ''; },
    commit(S) { S = tidy(S); if (!R) return put('carworkshop', S); if (JSON.stringify(S) === JSON.stringify(R.S)) return; R.S = S; R.dirty = true; R.at = Date.now(); store(); show('saving'); later(1200); },
    solo: () => { const s = get('carworkshop'); return s ? tidy(s) : null; },
    get skipped() { return !!get('cw:skip'); }, skip() { put('cw:skip', 1); } };
}
