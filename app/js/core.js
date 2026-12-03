/* Mise POS: núcleo.
   Utilidades, datos del restaurante, guardado y cambios listos para sincronizar entre equipos.
   Las colecciones se guardan como objetos por id para que dos equipos puedan editar a la vez
   sin pisarse: cada cambio viaja como una ruta y un valor. */
'use strict';

const VER = 1, KEY = 'mise-pos', MIN = 60000, HOUR = 3600000, DAYCUT = 5;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const grp = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const cop = n => (n < 0 ? '-$' : '$') + grp(n);
const copM = n => (n >= 1e6 ? '$' + (n / 1e6).toFixed(2).replace('.', ',') + ' M' : cop(n));
const now = () => Date.now();
const uid = () => now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0);
const r100 = n => Math.round(n / 100) * 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mins = ts => Math.max(0, Math.floor((now() - ts) / MIN));
const mmss = ts => { const s = Math.max(0, Math.floor((now() - ts) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const plural = (n, a, b) => (n === 1 ? a : b);
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
const fq = n => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
const ini = n => String(n || '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const vals = o => Object.values(o || {});
const clone = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const cap = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const money = v => +String(v ?? '').replace(/[^\d]/g, '') || 0;
const pad2 = n => String(n).padStart(2, '0');
const LOWERW = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'van', 'von']);
const nameCase = v => String(v || '').trim().replace(/\s+/g, ' ').split(' ').map((w, i) => (i && LOWERW.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);

/* ---------- constantes ---------- */
const STN = { cal: 'Caliente', fri: 'Fría', bar: 'Bar' };
const STN_L = { cal: 'Cocina caliente', fri: 'Cocina fría', bar: 'Bar' };
const ALERG = ['gluten', 'lácteos', 'huevo', 'maní', 'frutos secos', 'mariscos', 'pescado', 'soya'];
const PAL = ['#7CE0A6', '#F5B83D', '#FF6B4E', '#79BFFF', '#6FD6CF', '#C8A8FF', '#F1E4CF', '#C99367'];
const TERM = { name: 'Término', opts: ['Azul', 'Medio', 'Tres cuartos', 'Bien asado'] };
const SH = { r2: { k: 'c', r: 34, seats: 2 }, r4: { k: 'c', r: 46, seats: 4 }, q4: { k: 'q', w: 96, h: 96, seats: 4 }, l6: { k: 'q', w: 190, h: 88, seats: 6 }, l8: { k: 'q', w: 244, h: 88, seats: 8 }, st: { k: 'c', r: 27, seats: 1 } };
const SHAPE_OF = { 1: 'st', 2: 'r2', 4: 'q4', 6: 'l6', 8: 'l8' };
const VIEWS = [{ id: 'salon', n: 'Salón' }, { id: 'kds', n: 'Cocina' }, { id: 'pedidos', n: 'Pedidos' }, { id: 'clientes', n: 'Clientes' }, { id: 'inv', n: 'Inventario' }, { id: 'pulso', n: 'Pulso' }, { id: 'ajustes', n: 'Ajustes' }];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NUMW = { un: 1, una: 1, uno: 1, unos: 1, unas: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
const TONE = { bad: 'var(--tomato)', warn: 'var(--saffron)', ok: 'var(--mint)', info: 'var(--orchid)' };
const TERRAZA = /terraza|patio|jardin|balcon|exterior|afuera|azotea/;
const CH_N = { salon: 'Salón', llevar: 'Para llevar', dom: 'Domicilio' };

/* ---------- estado ---------- */
function blank() {
  return {
    v: VER, createdAt: now(), setup: { done: false },
    rest: { name: '', nit: '', city: 'Medellín', addr: '', phone: '', owner: '', email: '' },
    settings: { tax: 'inc', tip: 10, sound: true, open: 11, close: 23, cashBase: 0, breb: '' },
    cats: {}, prods: { _dom: { id: '_dom', n: 'Domicilio', c: '', p: 0, s: 'none', al: [], sys: true } },
    ing: {}, moves: {}, zones: {}, tables: {}, staff: {}, guests: {},
    orders: {}, tickets: {}, res: {}, sales: {}, feed: {}, audit: {}, cierres: {}, days: {},
  };
}
function fill(d) {
  const b = blank();
  for (const k in b) if (d[k] == null) d[k] = b[k];
  for (const k in b.settings) if (d.settings[k] == null) d.settings[k] = b.settings[k];
  for (const k in b.rest) if (d.rest[k] == null) d.rest[k] = b.rest[k];
  if (!d.prods._dom) d.prods._dom = b.prods._dom;
  return d;
}
function load() {
  try { localStorage.removeItem('mise-pos-demo'); } catch (e) {}
  try { const raw = localStorage.getItem(KEY); if (raw) { const x = JSON.parse(raw); if (x && x.v === VER) return fill(x); } } catch (e) {}
  return blank();
}
let D = load(), S0 = clone(D), STK = null;
const U = { view: 'salon', zone: null, table: null, cat: null, seat: 0, pq: '', station: 'all', ch: null, guest: null, gq: '', gseg: 'all', recipe: null, edit: false, tkOpen: false, pendingGuest: null, ask: null, pop: null, fresh: null, newTk: new Set(), aj: 'rest' };
let CO = null, SS = null, MS = null, NS = null, CS = null, CMD = null, PEND = null, drag = null, AC = null, roC = null, WZ = null;

/* Cambios como rutas: lo que se manda a otros equipos. Las listas cortas (alérgenos, notas) viajan enteras. */
function diff(a, b, p = [], out = []) {
  if (isObj(a) && isObj(b)) {
    for (const k in a) if (!(k in b) || b[k] === undefined) out.push({ p: [...p, k], d: 1 });
    for (const k in b) { if (b[k] === undefined) continue; if (!(k in a)) out.push({ p: [...p, k], v: clone(b[k]) }); else diff(a[k], b[k], [...p, k], out); }
    return out;
  }
  if (a === b) return out;
  if (Array.isArray(a) && Array.isArray(b) && JSON.stringify(a) === JSON.stringify(b)) return out;
  out.push({ p, v: clone(b) ?? null });
  return out;
}
function applyOps(t, ops) {
  for (const op of ops) {
    if (!op || !Array.isArray(op.p) || !op.p.length) continue;
    let o = t;
    for (let i = 0; i < op.p.length - 1; i++) { const k = op.p[i]; if (!isObj(o[k])) o[k] = {}; o = o[k]; }
    const k = op.p[op.p.length - 1];
    if (op.d) delete o[k]; else o[k] = clone(op.v);
  }
  return t;
}
const TAB = uid();
const SYNC = { mode: 'local', push() {} };
let bc = null;
try { bc = new BroadcastChannel('mise-pos'); bc.onmessage = e => { const m = e.data; if (m && m.t === 'ops' && m.from !== TAB && Array.isArray(m.ops)) remoteOps(m.ops); }; } catch (e) {}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
function commit(noRender) {
  STK = null;
  const ops = diff(S0, D);
  if (ops.length) {
    S0 = clone(D); persist();
    try { if (bc) bc.postMessage({ t: 'ops', from: TAB, ops }); } catch (e) {}
    try { SYNC.push(ops); } catch (e) { console.error(e); }
  }
  if (!noRender) render();
}
const save = () => commit(true);
function remoteOps(ops) {
  applyOps(D, ops); applyOps(S0, ops); STK = null; persist();
  if (CO && !CO.done && !D.orders[CO.tid]) { CO = null; const h = $('#co'); if (h) h.innerHTML = ''; }
  render();
}

/* ---------- accesos ---------- */
const prod = id => D.prods[id], guest = id => D.guests[id], waiter = id => D.staff[id], ingr = id => D.ing[id], cat = id => D.cats[id], zone = id => D.zones[id], tab = id => D.tables[id];
const byO = (a, b) => (a.o ?? 0) - (b.o ?? 0) || String(a.n).localeCompare(String(b.n), 'es', { numeric: true });
const catList = () => vals(D.cats).filter(c => !c.off).sort(byO);
const prodList = c => vals(D.prods).filter(p => !p.off && !p.sys && (!c || p.c === c)).sort(byO);
const staffList = () => vals(D.staff).filter(s => !s.off).sort(byO);
const guestList = () => vals(D.guests).filter(g => !g.off).sort((a, b) => a.n.localeCompare(b.n, 'es'));
const zoneList = () => vals(D.zones).sort(byO);
const tableList = z => vals(D.tables).filter(t => (z ? t.zone === z : t.zone !== '_ped')).sort(byO);
const pedList = () => vals(D.tables).filter(t => t.zone === '_ped').sort((a, b) => a.seatedAt - b.seatedAt);
const ingList = () => vals(D.ing).filter(i => !i.off).sort(byO);
const nextO = coll => vals(coll).reduce((m, x) => Math.max(m, x.o ?? 0), 0) + 1;
const rname = () => D.rest.name || 'tu restaurante';
const waiterName = id => (waiter(id) ? waiter(id).n : '');

const live = t => !!t && (t.st === 'seated' || t.st === 'bill');
const tlabel = t => (!t ? '' : t.kind === 'dom' ? `Domicilio ${t.n}` : t.kind === 'llevar' ? `Para llevar ${t.n}` : `Mesa ${t.n}`);
const ord = tid => D.orders[tid] || (D.orders[tid] = { it: {} });
const oItems = o => (o && o.it ? vals(o.it).sort((a, b) => a.at - b.at || (a.uid < b.uid ? -1 : 1)) : []);
const liveItems = o => oItems(o).filter(i => i.state !== 'void');
const orderSum = o => sum(liveItems(o), i => i.price * i.qty);
const tkList = () => vals(D.tickets).sort((a, b) => a.at - b.at);
const tkItems = k => vals(k.it).sort((a, b) => a.o - b.o);
const kItem = (i, o) => ({ uid: i.uid, pid: i.pid, qty: i.qty, mods: i.mods, note: i.note, st: prod(i.pid).s, done: false, o });
const pname = pid => (prod(pid) ? prod(pid).n : 'Producto');
function feed(k, tx) { const id = uid(); D.feed[id] = { id, at: now(), k, tx }; }
function audit(who, tx, why) { const id = uid(); D.audit[id] = { id, at: now(), who: who || 'Caja', tx, why: why || '' }; }

/* ---------- reloj y días ---------- */
function fmtHM(h, m) { const ap = h >= 12 ? 'p. m.' : 'a. m.'; return `${h % 12 || 12}:${pad2(m)} ${ap}`; }
const clockLabel = ts => { const d = new Date(ts); return fmtHM(d.getHours(), d.getMinutes()); };
const hourLbl = h => { h = ((h % 24) + 24) % 24; return h === 12 ? '12 m.' : h === 0 ? '12 a. m.' : h > 12 ? `${h - 12} p. m.` : `${h} a. m.`; };
const dayKey = ts => { const d = new Date(ts - DAYCUT * HOUR); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const today = () => dayKey(now());
function dayStart(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, DAYCUT).getTime(); }
const hourTs = (key, h) => dayStart(key) + (((h - DAYCUT) % 24) + 24) % 24 * HOUR;
const openAt = () => hourTs(today(), D.settings.open);
const closeAt = () => { const o = openAt(); let c = hourTs(today(), D.settings.close); if (c <= o) c += 24 * HOUR; return c; };
const bizH = h => (h - DAYCUT + 24) % 24;
function dateLabel(ts) { const d = new Date(ts); return `${d.getDate()} de ${MONTHS_L[d.getMonth()]}`; }

/* ---------- impuestos, inventario y alergias ---------- */
const taxRate = () => (D.settings.tax === 'inc' ? 0.08 : D.settings.tax === 'iva' ? 0.19 : 0);
const taxName = r => (r === 0.08 ? 'Impoconsumo 8%' : r === 0.19 ? 'IVA 19%' : '');
function stocks() {
  if (STK) return STK;
  const m = {};
  for (const i of vals(D.ing)) m[i.id] = i.stock || 0;
  for (const mv of vals(D.moves)) for (const k in mv.q) { const i = D.ing[k]; if (i && mv.at > (i.countAt || 0)) m[k] += mv.q[k]; }
  for (const k in m) m[k] = +m[k].toFixed(3);
  return (STK = m);
}
function usedToday() { const m = {}, t0 = dayStart(today()); for (const mv of vals(D.moves)) if (mv.at >= t0) for (const k in mv.q) if (mv.q[k] < 0) m[k] = (m[k] || 0) - mv.q[k]; return m; }
const recipeOf = pid => { const r = (prod(pid) || {}).r || {}, o = {}; for (const k in r) if (D.ing[k] && !D.ing[k].off && r[k] > 0) o[k] = r[k]; return o; };
const hasRecipe = pid => Object.keys(recipeOf(pid)).length > 0;
const recipeCost = pid => sum(Object.entries(recipeOf(pid)), ([k, q]) => (D.ing[k].cost || 0) * q);
function avail(pid) { const r = recipeOf(pid), ks = Object.keys(r); if (!ks.length) return 999; const st = stocks(); return Math.max(0, Math.min(...ks.map(k => Math.floor((st[k] + 1e-9) / r[k])))); }
function useStock(items) {
  const q = {};
  items.forEach(i => { const r = recipeOf(i.pid); for (const k in r) q[k] = +((q[k] || 0) - r[k] * i.qty).toFixed(3); });
  if (Object.keys(q).length) { const id = uid(); D.moves[id] = { id, at: now(), q }; STK = null; }
}
const allergyHit = (pid, gid) => { const g = gid && guest(gid), p = prod(pid); return g && p ? (p.al || []).filter(a => (g.al || []).includes(a)) : []; };
const stateName = t => ({ free: 'libre', seated: 'ocupada', bill: 'pidió la cuenta', res: 'reservada', dirty: 'por limpiar' }[t.st] || '');
const bdToday = g => { if (!g || !g.bd) return false; const d = new Date(); return g.bd === `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const bdLabel = g => { if (!g || !g.bd) return ''; const [m, d] = g.bd.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };

/* ---------- cifras ---------- */
const salesOf = key => vals(D.sales).filter(s => s.day === key);
function dayStats(key) {
  const st = { T: 0, bills: 0, covers: 0, tips: 0, asked: 0, yes: 0, cash: 0, chan: {}, srv: {}, top: {}, hours: {} };
  salesOf(key).forEach(s => {
    st.T += s.T; st.bills++; st.covers += s.g || 0; st.tips += s.tip; if (s.tipAsk) st.asked++; if (s.tip > 0) st.yes++;
    s.pays.forEach(p => { if (p.method === 'Efectivo') st.cash += p.amount; });
    st.chan[s.ch] = (st.chan[s.ch] || 0) + s.T;
    const sv = st.srv[s.sv || '_'] || (st.srv[s.sv || '_'] = [0, 0]); sv[0] += s.T; sv[1] += s.tip;
    s.items.forEach(i => { if (i.pid !== '_dom') st.top[i.pid] = (st.top[i.pid] || 0) + i.qty; });
    const h = new Date(s.at).getHours(); st.hours[h] = (st.hours[h] || 0) + s.T;
  });
  return st;
}
const summarize = key => { const st = dayStats(key); return { T: st.T, bills: st.bills, covers: st.covers, tips: st.tips, hours: st.hours }; };
function lastWeek() { const d = new Date(dayStart(today())); d.setDate(d.getDate() - 7); const k = dayKey(d.getTime()); return salesOf(k).length ? summarize(k) : D.days[k] || null; }
function cumUntil(hours, ts) { const d = new Date(ts), ph = bizH(d.getHours()), fr = d.getMinutes() / 60; let s = 0; for (const h in hours) { const b = bizH(+h); if (b < ph) s += hours[h]; else if (b === ph) s += hours[h] * fr; } return s; }
function kpis() {
  const st = dayStats(today()), lw = lastWeek(), lwNow = lw ? cumUntil(lw.hours, now()) : 0;
  const ts = tableList(), lv = ts.filter(live);
  return { st, sales: st.T, lw, lwNow, vsLw: lwNow > 0 ? Math.round((st.T / lwNow - 1) * 100) : null, occ: ts.length ? Math.round(lv.length / ts.length * 100) : 0, seatedTables: lv.length, totalTables: ts.length, inHouse: sum(lv, t => t.g || 0), avg: st.bills ? Math.round(st.T / st.bills) : 0 };
}
function runRows() {
  const st = stocks(), used = usedToday(), t0 = Math.max(openAt(), dayStart(today())), hrs = Math.max(0.5, (now() - t0) / HOUR), cl = closeAt();
  return ingList().map(i => {
    const s = st[i.id] || 0, rate = (used[i.id] || 0) / hrs, left = rate > 0 ? s / rate : Infinity, at = now() + left * HOUR;
    return { ...i, st: s, pct: i.par ? clamp(s / i.par, 0, 1) : 1, at, before: rate > 0 && now() < cl && at < cl, low: i.par ? s < i.par * 0.5 : false };
  });
}
const runouts = () => runRows().filter(r => r.before).sort((a, b) => a.at - b.at);
function fcDay() {
  const top = dayStats(today()).top; let c = 0, r = 0;
  for (const [pid, q] of Object.entries(top)) { if (!prod(pid) || !hasRecipe(pid)) continue; c += recipeCost(pid) * q; r += prod(pid).p / (1 + taxRate()) * q; }
  return r ? Math.round(c / r * 100) : null;
}
function insights() {
  const out = [];
  tkList().forEach(k => { const m = mins(k.at); if (m >= 15) { const t = tab(k.tid); out.push({ k: 'late', p: 1, tone: 'bad', tx: `${k.label} lleva ${m} min esperando en cocina`, sub: t && waiter(t.sv) ? `Avísale a ${waiter(t.sv).n} y ofrece algo mientras sale.` : 'Avísale al cliente.', act: { a: 'go', id: 'kds', l: 'Ver cocina' } }); } });
  vals(D.tables).filter(t => t.st === 'bill').forEach(t => out.push({ k: 'bill', p: 2, tone: 'warn', tx: `${tlabel(t)} pidió la cuenta${t.billAt ? ` hace ${mins(t.billAt)} min` : ''}`, act: { a: 'cobrar', id: t.id, l: 'Cobrar' } }));
  vals(D.tables).forEach(t => { if (live(t) && liveItems(D.orders[t.id]).some(i => i.state === 'ready')) out.push({ k: 'ready', p: 2, tone: 'ok', tx: `${tlabel(t)}: platos listos para servir`, act: { a: 'table', id: t.id, l: 'Abrir' } }); });
  vals(D.tables).forEach(t => { const g = t.guest && guest(t.guest); if (g && bdToday(g) && live(t)) out.push({ k: 'bday', p: 3, tone: 'ok', tx: `${g.n} (${tlabel(t).toLowerCase()}) cumple años hoy`, sub: 'Un buen momento para un detalle de la casa.', act: { a: 'table', id: t.id, l: 'Abrir' } }); });
  runouts().slice(0, 2).forEach(r => out.push({ k: 'stock', p: 3, tone: 'warn', tx: `${r.n}: quedan ${fq(+r.st.toFixed(1))} ${r.u}`, sub: `A este ritmo se acaba hacia las ${clockLabel(r.at)}`, act: { a: 'go', id: 'inv', l: 'Ver inventario' } }));
  vals(D.res).filter(r => r.at > now() - 10 * MIN).forEach(r => { const g = r.guest && guest(r.guest); if (g && (g.al || []).length) out.push({ k: 'res', p: 4, tone: 'info', tx: `${r.name} llega a las ${clockLabel(r.at)}${r.table && tab(r.table) ? ` a la mesa ${tab(r.table).n}` : ''}`, sub: `Alergia: ${g.al.join(', ')}.`, act: { a: 'gopen', id: g.id, l: 'Ver cliente' } }); });
  return out.sort((a, b) => a.p - b.p);
}

/* ---------- mantenimiento: resume días pasados y poda lo viejo ---------- */
function archive() {
  const tk = today();
  [...new Set(vals(D.sales).map(s => s.day))].filter(k => k < tk).forEach(k => { D.days[k] = summarize(k); });
  const lim = dayKey(now() - 8 * 86400000);
  vals(D.sales).forEach(s => { if (s.day < lim) delete D.sales[s.id]; });
  vals(D.feed).sort((a, b) => b.at - a.at).slice(60).forEach(f => { delete D.feed[f.id]; });
  vals(D.audit).sort((a, b) => b.at - a.at).slice(300).forEach(a => { delete D.audit[a.id]; });
  vals(D.res).forEach(r => { if (r.at < now() - 6 * HOUR) delete D.res[r.id]; });
  const mlim = now() - 9 * 86400000, old = vals(D.moves).filter(m => m.at < mlim);
  if (old.length) {
    vals(D.ing).forEach(i => { let add = 0; old.forEach(m => { if (m.q[i.id] && m.at > (i.countAt || 0)) add += m.q[i.id]; }); if (add) i.stock = +((i.stock || 0) + add).toFixed(3); if ((i.countAt || 0) < mlim) i.countAt = mlim; });
    old.forEach(m => { delete D.moves[m.id]; });
  }
}

/* ---------- plano ---------- */
function foot(shape) { const s = SH[shape] || SH.q4; return s.k === 'c' ? { w: s.r * 2 + 70, h: s.r * 2 + 110 } : { w: s.w + 70, h: s.h + 110 }; }
function layoutZone(zid) {
  const ts = tableList(zid), zz = zone(zid), n = ts.length; if (!n || !zz) return;
  if (zz.kind === 'barra') {
    const per = Math.min(n, 7), gap = Math.min(116, 780 / per);
    ts.forEach((t, i) => { const r = Math.floor(i / per), c = i % per, cnt = Math.min(per, n - r * per); t.x = Math.round(480 + (c - (cnt - 1) / 2) * gap); t.y = Math.min(760, 250 + r * 140); });
    return;
  }
  const W = 800, H = 650, x0 = 80, y0 = 110;
  const fw = Math.max(...ts.map(t => foot(t.shape).w)), fh = Math.max(...ts.map(t => foot(t.shape).h));
  let cols = Math.max(1, Math.ceil(Math.sqrt(n * W / H)));
  cols = clamp(cols, 1, Math.max(1, Math.floor(W / fw)));
  let rows = Math.ceil(n / cols);
  if (rows * fh > H) { cols = Math.min(n, Math.ceil(n / Math.max(1, Math.floor(H / fh)))); rows = Math.ceil(n / cols); }
  ts.forEach((t, i) => { const r = Math.floor(i / cols), c = i % cols, cnt = Math.min(cols, n - r * cols); t.x = Math.round(clamp(x0 + W / 2 + (c - (cnt - 1) / 2) * (W / cols), 70, 890)); t.y = Math.round(clamp(y0 + (r + 0.5) * (H / rows), 80, 760)); });
}
function nextTableName(zid) {
  const zz = zone(zid);
  if (zz && zz.kind === 'barra') { const ns = tableList(zid).map(t => +String(t.n).replace(/\D/g, '') || 0); return 'B' + (Math.max(0, ...ns) + 1); }
  const ns = tableList().filter(t => !/^B\d/.test(t.n)).map(t => +t.n || 0);
  return String(Math.max(0, ...ns) + 1);
}
function addTable(zid, seats, name) {
  const zz = zone(zid); if (!zz) return null;
  const id = 'T' + uid(), shape = zz.kind === 'barra' ? 'st' : SHAPE_OF[seats] || 'q4';
  D.tables[id] = { id, n: name || nextTableName(zid), zone: zid, shape, x: 480, y: 410, o: nextO(D.tables), st: 'free', g: 0, sv: null, guest: null, seatedAt: null, billAt: null };
  return D.tables[id];
}
