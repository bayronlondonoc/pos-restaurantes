/* Mise POS: prototipo funcional para restaurantes a la mesa.
   Todo corre en el navegador con datos de ejemplo; el estado se guarda en este navegador
   y se sincroniza entre pestañas abiertas (mesero en una, cocina en otra). */
{
'use strict';
const DATA = window.MISE_DATA;
const { CATS, MODS, PRODUCTS, ING, TABLES, GUESTS, SERVERS, CH_TPL, DAY, HIST } = DATA;
const PM = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
const IM = Object.fromEntries(ING.map(i => [i.id, i]));
const GM = Object.fromEntries(GUESTS.map(g => [g.id, g]));
const SM = Object.fromEntries(SERVERS.map(s => [s.id, s]));
const CM = Object.fromEntries(CATS.map(c => [c.id, c]));
const STN = { cal: 'Caliente', fri: 'Fría', bar: 'Bar' };
const SRC = { wa: { n: 'WhatsApp', c: 'var(--mint)' }, rappi: { n: 'Rappi', c: 'var(--tomato)' }, didi: { n: 'DiDi Food', c: 'var(--saffron)' }, web: { n: 'Para llevar', c: 'var(--orchid)' } };
const ZONES = [{ id: 'salon', n: 'Salón' }, { id: 'terraza', n: 'Terraza' }, { id: 'barra', n: 'Barra' }];
const VIEWS = [{ id: 'salon', n: 'Salón' }, { id: 'kds', n: 'Cocina' }, { id: 'pedidos', n: 'Pedidos' }, { id: 'clientes', n: 'Clientes' }, { id: 'inv', n: 'Inventario' }, { id: 'pulso', n: 'Pulso' }, { id: 'ajustes', n: 'Ajustes' }];
const SH = { r2: { k: 'c', r: 34, seats: 2 }, r4: { k: 'c', r: 46, seats: 4 }, q4: { k: 'q', w: 96, h: 96, seats: 4 }, l6: { k: 'q', w: 190, h: 88, seats: 6 }, l8: { k: 'q', w: 244, h: 88, seats: 8 }, st: { k: 'c', r: 27, seats: 1 } };
const CH_ST = [['new', 'Nuevos'], ['kitchen', 'En cocina'], ['ready', 'Listos para entregar'], ['out', 'En camino']];
const GROUPS = [['Entradas', ['ent']], ['Platos fuertes', ['casa', 'fue', 'mar']], ['Bebidas', ['beb', 'coc', 'caf']], ['Postres', ['pos']]];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const EXAMPLES = ['dos bandejas paisas y tres limonadas de coco', 'un churrasco término medio con patacón para el puesto 2', 'tres polas, unas empanadas y una hamburguesa tres cuartos sin cebolla'];
const NUMW = { un: 1, una: 1, uno: 1, unos: 1, unas: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
const TONE = { bad: 'var(--tomato)', warn: 'var(--saffron)', ok: 'var(--mint)', info: 'var(--orchid)' };
const VER = 8, KEY = 'mise-pos-demo', MIN = 60000, CLOSE = 23 * 60, START = 19 * 60 + 42;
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
const uid = () => Math.random().toString(36).slice(2, 9);
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const sum = (a, f = x => x) => a.reduce((s, x) => s + f(x), 0);
const r100 = n => Math.round(n / 100) * 100;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mins = ts => Math.max(0, Math.floor((now() - ts) / MIN));
const mmss = ts => { const s = Math.max(0, Math.floor((now() - ts) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const plural = (n, a, b) => (n === 1 ? a : b);
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
const fq = n => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','));
const ini = n => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const zoneName = z => (ZONES.find(x => x.id === z) || {}).n || '';
const kItem = i => ({ uid: i.uid, pid: i.pid, qty: i.qty, mods: i.mods, note: i.note, st: PM[i.pid].s, done: false });
const liveItems = o => (o ? o.items.filter(i => i.state !== 'void') : []);
const orderSum = o => sum(liveItems(o), i => i.price * i.qty);
const stat = (l, v, s = '', c = '') => `<div class="stat"><span>${l}</span><b>${v}</b>${s ? `<em class="${c}">${s}</em>` : ''}</div>`;
const mtx = m => (m === 'Bre-B' ? m : m.toLowerCase());
const paySummary = pays => [...new Set(pays.map(p => mtx(p.method)))].join(' y ') + (pays.length > 1 ? `, en ${pays.length} pagos` : '');
const det = (l, v) => `<div class="det"><span>${l}</span><b>${v}</b></div>`;
const bar = (l, v, f, c) => `<li style="--c:${c || 'var(--mint)'}"><span>${esc(l)}</span><span class="bv">${v}</span><span class="bt"><i style="width:${Math.max(2, Math.round(f * 100))}%"></i></span></li>`;

/* ---------- estado ---------- */
function shift(o, dl) {
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'number' && v > 1e12 && (k === 'at' || k === 'clock0' || /At$/.test(k))) o[k] = v + dl;
    else if (v && typeof v === 'object') shift(v, dl);
  }
}
function load() {
  let d = null;
  try { const h = window.claude && window.claude.hot && window.claude.hot.data; if (h && h.v === VER) d = h; } catch (e) {}
  if (!d) { try { const raw = localStorage.getItem(KEY); if (raw) { const x = JSON.parse(raw); if (x && x.v === VER) d = x; } } catch (e) {} }
  if (d) { const dl = now() - (d.savedAt || now()); if (dl > 0) shift(d, dl); return d; }
  return seed();
}
function seed() {
  const t = now(), ago = m => t - m * MIN;
  const d = { v: VER, clock0: t, savedAt: t, settings: { tax: 'inc', tip: 10, doc: 'pos', offline: false, sound: true }, queue: 0, stock: {}, used: {}, tables: [], orders: {}, tickets: [], channel: [], res: [], sales: [], feed: [], audit: [], flags: {}, day: JSON.parse(JSON.stringify(DAY)), hist: JSON.parse(JSON.stringify(HIST)), seq: { pos: 427, fe: 2290, ord: 8830 } };
  ING.forEach(i => { d.stock[i.id] = i.stock; d.used[i.id] = i.used; });
  d.tables = TABLES.map(x => ({ ...x, st: 'free', g: 0, sv: null, guest: null, seatedAt: null, billAt: null }));
  const T = id => d.tables.find(x => x.id === id);
  const seat = (id, g, sv, m, guest = null) => Object.assign(T(id), { st: 'seated', g, sv, seatedAt: ago(m), guest });
  seat('T1', 2, 'ju', 34); seat('T3', 4, 'an', 22); seat('T5', 5, 'ca', 51, 'g4'); seat('T7', 2, 'ju', 9, 'g3');
  seat('T9', 2, 'ma', 64, 'g7'); seat('T11', 4, 'ca', 16); seat('T14', 2, 'ma', 41); seat('B2', 1, 'an', 12);
  Object.assign(T('T5'), { st: 'bill', billAt: ago(4) });
  T('T6').st = 'dirty'; T('T4').st = 'res'; T('T12').st = 'res';
  d.res = [
    { id: 'r1', guest: 'g1', name: 'Laura Méndez', people: 4, at: t + 20 * MIN, table: 'T4' },
    { id: 'r2', guest: 'g6', name: 'Sebastián Mejía', people: 6, at: t + 58 * MIN, table: 'T12' },
    { id: 'r3', guest: null, name: 'Mariana Cano', people: 2, at: t + 95 * MIN, table: null },
  ];
  const it = (pid, qty, o = {}) => ({ uid: uid(), pid, qty, seat: o.seat || 0, mods: o.mods || [], note: o.note || '', state: o.state || 'served', sentAt: o.sentAt || null, price: o.price ?? PM[pid].p });
  const sent = m => ({ state: 'sent', sentAt: ago(m) });
  const t3 = [it('ban', 2, sent(18)), it('moj', 1, { seat: 2, ...sent(18) }), it('ham', 1, { seat: 3, mods: ['Tres cuartos', 'Sin cebolla'], ...sent(18) }), it('lul', 2, { mods: ['En leche'] }), it('cer', 1)];
  const t7 = [it('pat', 1, sent(6)), it('qui', 1, { seat: 1, ...sent(6) }), it('pol', 1, { seat: 2, ...sent(6) }), it('lim', 2, sent(6))];
  const t9 = [it('arr', 1, { seat: 1 }), it('chu', 1, { seat: 2, mods: ['Tres cuartos', 'Papa francesa'] }), it('mji', 2), it('tre', 1, { seat: 1, ...sent(3) })];
  const t11 = [it('ban', 2, sent(12)), it('chi', 1, sent(12)), it('emp', 1, sent(12)), it('gin', 2)];
  d.orders = {
    T1: { items: [it('chu', 1, { seat: 1, mods: ['Medio', 'Papa criolla'] }), it('pon', 1, { seat: 2 }), it('lim', 2)] },
    T3: { items: t3 },
    T5: { items: [it('san', 1, { seat: 1 }), it('san', 1, { seat: 2 }), it('ban', 1, { seat: 3 }), it('ban', 1, { seat: 4 }), it('chu', 1, { seat: 5, mods: ['Tres cuartos', 'Papa criolla'] }), it('lim', 3), it('cer', 2), it('nat', 2)] },
    T7: { items: t7 }, T9: { items: t9 }, T11: { items: t11 },
    T14: { items: [it('ham', 2, { mods: ['Medio'] }), it('gas', 2)] },
    B2: { items: [it('gin', 1)] },
  };
  const tk = (tid, items, m) => ({ id: uid(), tid, label: `Mesa ${T(tid).n}`, src: 'mesa', at: ago(m), items: items.filter(x => x.state === 'sent').map(kItem) });
  d.tickets = [tk('T3', t3, 18), tk('T11', t11, 12), tk('T7', t7, 6), tk('T9', t9, 3)];
  const ci = (pid, qty, mods = []) => ({ uid: uid(), pid, qty, mods, note: '' });
  const c1 = [ci('ban', 1), ci('lim', 1)];
  d.channel = [
    { id: 'c1', src: 'wa', who: 'Camila Ortiz', guest: 'g5', items: c1, fee: 5000, pay: 'Pagado con Bre-B', addr: 'Laureles, circular 4', st: 'kitchen', at: ago(6), chat: [['c', 'Hola, ¿todavía tienen bandeja paisa para domicilio?'], ['a', '¡Hola, Camila! Sí, sale hasta las 10 p. m. ¿Te la mando con limonada de coco como la última vez?'], ['c', 'Sí, porfa, a la misma dirección'], ['a', 'Listo: bandeja paisa y limonada de coco, $61.000 con domicilio. Te comparto el QR de Bre-B para pagar.'], ['c', 'Ya pagué'], ['a', 'Pago recibido. Llega en unos 35 minutos.']] },
    { id: 'c2', src: 'rappi', who: 'Rappi #8821', items: [ci('ham', 2, ['Medio']), ci('gas', 2)], fee: 0, pay: 'Pagado en la app', addr: 'Recoge el domiciliario', st: 'new', at: ago(2) },
    { id: 'c3', src: 'didi', who: 'DiDi Food #4410', items: [ci('arr', 1), ci('lul', 1, ['En agua'])], fee: 0, pay: 'Pagado en la app', addr: 'Recoge el domiciliario', st: 'ready', at: ago(21) },
    { id: 'c4', src: 'web', who: 'Mateo Pérez', items: [ci('emp', 2), ci('tin', 2)], fee: 0, pay: 'Paga al recoger', addr: 'Recoge en el local', st: 'new', at: ago(1) },
    { id: 'c5', src: 'wa', kind: 'res', who: 'Daniela Toro', people: 3, zone: 'Terraza', resAt: t + 108 * MIN, items: [], fee: 0, pay: '', addr: '', st: 'new', at: ago(3), chat: [['c', 'Buenas, ¿tienen mesa para 3 hoy a las 9:30?'], ['a', '¡Hola, Daniela! Sí, hay espacio en terraza y en salón. ¿Cuál prefieres?'], ['c', 'Terraza, porfa'], ['a', 'Perfecto: Daniela Toro, 3 personas, 9:30 p. m. en terraza. ¿Te la confirmo?'], ['c', 'Sí, confirma']] },
  ];
  d.tickets.push({ id: uid(), tid: 'c1', label: 'WhatsApp, Camila', src: 'wa', at: ago(4), items: c1.map(kItem) });
  d.feed = [
    { at: ago(1), k: 'web', tx: 'Pedido para llevar de Mateo Pérez' },
    { at: ago(2), k: 'rappi', tx: 'Nuevo pedido de Rappi #8821' },
    { at: ago(3), k: 'wa', tx: 'El agente de WhatsApp recibió una solicitud de reserva de Daniela Toro' },
    { at: ago(4), k: 'bill', tx: 'Mesa 5 pidió la cuenta' },
    { at: ago(4), k: 'wa', tx: 'El agente de WhatsApp cerró un pedido de Camila Ortiz por $61.000' },
    { at: ago(6), k: 'kds', tx: 'Mesa 7: comanda enviada a cocina y la barra' },
    { at: ago(9), k: 'seat', tx: 'Mesa 7 abierta para 2 personas con Juli' },
  ];
  d.audit = [
    { at: ago(26), who: 'Andrés', tx: 'Anuló 1 Cerveza nacional en la mesa 3', why: 'Error de digitación' },
    { at: ago(73), who: 'Caro', tx: 'Dio una cortesía: 1 Tinto campesino en la mesa 9', why: 'Cliente frecuente' },
    { at: ago(131), who: 'Juli', tx: 'Reabrió la cuenta de la mesa 2', why: 'Cambio de medio de pago' },
  ];
  return d;
}

let D = load();
const U = { view: 'salon', zone: 'salon', table: null, cat: 'casa', seat: 0, pq: '', station: 'all', ch: null, guest: 'g1', gq: '', gseg: 'all', recipe: 'ban', edit: false, tkOpen: false, pendingGuest: null, ask: null, pop: null, fresh: null, newTk: new Set(), sync: false };
let CO = null, SS = null, MS = null, NS = null, CS = null, CMD = null, PEND = null, drag = null, AC = null, roC = null;

let bc = null;
try {
  bc = new BroadcastChannel('mise-pos');
  bc.onmessage = e => { const m = e.data; if (m && m.t === 'D' && m.d && m.d.v === VER) { D = m.d; if (CO && !CO.done && !D.orders[CO.tid]) { CO = null; $('#co').innerHTML = ''; } render(); } };
} catch (e) {}
function save() { D.savedAt = now(); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} try { if (bc) bc.postMessage({ t: 'D', d: D }); } catch (e) {} }
function commit() { save(); render(); }
function feed(k, tx) { D.feed.unshift({ at: now(), k, tx }); if (D.feed.length > 40) D.feed.length = 40; }

const tab = id => D.tables.find(t => t.id === id);
const chan = id => D.channel.find(c => c.id === id);
const clockMinOf = ts => START + (ts - D.clock0) / MIN;
function fmtMin(m) { m = ((Math.floor(m) % 1440) + 1440) % 1440; let h = Math.floor(m / 60); const mm = m % 60, ap = h >= 12 ? 'p. m.' : 'a. m.'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; }
const clockLabel = ts => fmtMin(clockMinOf(ts));
const hourIdx = ts => Math.floor(clockMinOf(ts) / 60) - 12;
const hourLbl = h => (h === 12 ? '12 m.' : h === 24 ? '12 a. m.' : h > 12 ? `${h - 12} p. m.` : `${h} a. m.`);
const taxRate = () => (D.settings.tax === 'inc' ? 0.08 : D.settings.tax === 'iva' ? 0.19 : 0);
const taxName = () => (D.settings.tax === 'inc' ? 'Impoconsumo 8%' : D.settings.tax === 'iva' ? 'IVA 19%' : '');
const recipeCost = pid => sum(Object.entries(PM[pid].r || {}), ([k, q]) => IM[k].cost * q);
function avail(pid) { const r = PM[pid].r || {}, ks = Object.keys(r); if (!ks.length) return 99; return Math.min(...ks.map(k => Math.floor((D.stock[k] + 1e-9) / r[k]))); }
const allergyHit = (pid, gid) => { const g = gid && GM[gid]; return g ? PM[pid].al.filter(a => g.al.includes(a)) : []; };
const stateName = t => ({ free: 'libre', seated: 'ocupada', bill: 'pidió la cuenta', res: 'reservada', dirty: 'por limpiar' }[t.st] || '');
function useStock(items) { items.forEach(i => { const r = PM[i.pid].r || {}; for (const k in r) { D.stock[k] = Math.max(0, +(D.stock[k] - r[k] * i.qty).toFixed(2)); D.used[k] = +(D.used[k] + r[k] * i.qty).toFixed(2); } }); }

/* ---------- cifras ---------- */
function cumAt(a, h) { h = clamp(h, 0, a.length); const f = Math.floor(h); let s = 0; for (let i = 0; i < f; i++) s += a[i]; if (f < a.length) s += a[f] * (h - f); return s; }
function kpis() {
  const sales = sum(D.hist.today), lwNow = cumAt(D.hist.lw, clockMinOf(now()) / 60 - 12);
  const live = D.tables.filter(t => t.st === 'seated' || t.st === 'bill');
  return { sales, lwNow, vsLw: lwNow ? Math.round((sales / lwNow - 1) * 100) : 0, occ: Math.round(live.length / D.tables.length * 100), seatedTables: live.length, totalTables: D.tables.length, inHouse: sum(live, t => t.g), avg: Math.round(sales / Math.max(1, D.day.bills)) };
}
function runRows() {
  const cm = clockMinOf(now()), hrs = Math.max(1, cm / 60 - 12);
  return ING.map(i => { const st = D.stock[i.id], rate = D.used[i.id] / hrs, left = rate > 0 ? st / rate : 99, at = cm + left * 60; return { ...i, st, pct: clamp(st / i.par, 0, 1), at, before: at < CLOSE, low: st < i.par * 0.5 }; });
}
const runouts = () => runRows().filter(r => r.before).sort((a, b) => a.at - b.at);
function fcDay() { let c = 0, r = 0; for (const [pid, q] of Object.entries(D.day.top)) { if (!PM[pid]) continue; c += recipeCost(pid) * q; r += PM[pid].p / (1 + taxRate()) * q; } return r ? Math.round(c / r * 100) : 0; }
function insights() {
  const out = [];
  D.tickets.forEach(k => { const m = mins(k.at); if (m >= 15) { const t = k.src === 'mesa' && tab(k.tid); out.push({ k: 'late', p: 1, tone: 'bad', tx: `${k.label} lleva ${m} min esperando en cocina`, sub: t && t.sv ? `Avísale a ${SM[t.sv].n} y ofrece algo mientras sale.` : 'Avísale al cliente por el mismo canal.', act: { a: 'go', id: 'kds', l: 'Ver cocina' } }); } });
  D.tables.filter(t => t.st === 'bill').forEach(t => out.push({ k: 'bill', p: 2, tone: 'warn', tx: `Mesa ${t.n} pidió la cuenta${t.billAt ? ` hace ${mins(t.billAt)} min` : ''}`, act: { a: 'cobrar', id: t.id, l: 'Cobrar' } }));
  D.tables.forEach(t => { const o = D.orders[t.id]; if ((t.st === 'seated' || t.st === 'bill') && o && o.items.some(i => i.state === 'ready')) out.push({ k: 'ready', p: 2, tone: 'ok', tx: `Mesa ${t.n}: platos listos para servir`, act: { a: 'table', id: t.id, l: 'Abrir mesa' } }); });
  const nn = D.channel.filter(c => c.st === 'new').length;
  if (nn) out.push({ k: 'orders', p: 2, tone: 'info', tx: `${nn} ${plural(nn, 'pedido nuevo', 'pedidos nuevos')} por aceptar`, act: { a: 'go', id: 'pedidos', l: 'Ver pedidos' } });
  D.tables.forEach(t => { const g = t.guest && GM[t.guest]; if (g && g.bd === 'hoy' && (t.st === 'seated' || t.st === 'bill') && !D.flags['bday_' + t.id]) out.push({ k: 'bday', p: 3, tone: 'ok', tx: `${g.n} (mesa ${t.n}) cumple años hoy`, sub: 'Un postre con vela, registrado como cortesía.', act: { a: 'bday', id: t.id, l: 'Enviar postre' } }); });
  runouts().slice(0, 2).forEach(r => out.push({ k: 'stock', p: 3, tone: 'warn', tx: `${r.n}: quedan ${fq(+r.st.toFixed(1))} ${r.u}`, sub: `A este ritmo se acaba hacia las ${fmtMin(r.at)}`, act: { a: 'go', id: 'inv', l: 'Ver inventario' } }));
  D.res.filter(r => r.guest && GM[r.guest].al.length && r.at > now() - 10 * MIN).forEach(r => out.push({ k: 'res', p: 4, tone: 'info', tx: `${r.name} llega a las ${clockLabel(r.at)}${r.table ? ` a la mesa ${tab(r.table).n}` : ''}`, sub: `Alergia: ${GM[r.guest].al.join(', ')}.`, act: { a: 'gopen', id: r.guest, l: 'Ver cliente' } }));
  return out.sort((a, b) => a.p - b.p);
}
function attItem(x) { return `<li style="--c:${TONE[x.tone]}"><span class="d"></span><div><b>${esc(x.tx)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div>${x.act ? `<button class="btn" data-a="${x.act.a}" data-id="${x.act.id}">${esc(x.act.l)}</button>` : ''}</li>`; }

/* ---------- navegación ---------- */
function renderNav() {
  const kc = D.tickets.length, pc = D.channel.filter(c => c.st === 'new').length;
  $$('#nav .ni').forEach(b => {
    const id = b.dataset.id, cur = U.view === id || (id === 'salon' && U.view === 'order');
    b.setAttribute('aria-current', cur ? 'page' : 'false');
    const bd = b.querySelector('.bd');
    if (bd) { const n = id === 'kds' ? kc : id === 'pedidos' ? pc : 0; bd.textContent = n; bd.hidden = !n; }
  });
}
function bumpBadge(id) { const bd = $(`#nav .ni[data-id="${id}"] .bd`); if (!bd || reduced) return; bd.classList.remove('bdp'); void bd.offsetWidth; bd.classList.add('bdp'); }
function renderTop() {
  const v = U.view;
  let ctx;
  if (v === 'salon') ctx = `<h1>Salón</h1><div class="seg" role="group" aria-label="Zona">${ZONES.map(z => { const ts = D.tables.filter(t => t.zone === z.id), occ = ts.filter(t => t.st === 'seated' || t.st === 'bill').length; return `<button data-a="zone" data-id="${z.id}" aria-pressed="${U.zone === z.id}">${z.n}<span class="num">${occ}/${ts.length}</span></button>`; }).join('')}</div><button class="btn gh sm" data-a="edit" aria-pressed="${U.edit}">${U.edit ? 'Listo' : 'Editar plano'}</button>`;
  else if (v === 'order') { const t = tab(U.table); ctx = `<h1>Salón<span class="crumb"> / Mesa ${t ? t.n : ''}</span></h1>`; }
  else if (v === 'kds') ctx = `<h1>Cocina</h1><div class="seg" role="group" aria-label="Estación">${[['all', 'Todo'], ['cal', 'Caliente'], ['fri', 'Fría'], ['bar', 'Bar']].map(([s, n]) => { const c = D.tickets.filter(k => k.items.some(i => !i.done && (s === 'all' || i.st === s))).length; return `<button data-a="station" data-id="${s}" aria-pressed="${U.station === s}">${n}<span class="num">${c}</span></button>`; }).join('')}</div>`;
  else ctx = `<h1>${(VIEWS.find(x => x.id === v) || VIEWS[0]).n}</h1>`;
  const off = D.settings.offline;
  $('#top').innerHTML = `<div class="tctx">${ctx}</div><div class="tright"><button class="sbtn" data-a="cmd" aria-label="Buscar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>Buscar</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd></button><button class="conn${off ? ' off' : U.sync ? ' sync' : ''}" data-a="offline" title="${off ? 'Toca para simular que vuelve el internet' : 'Toca para simular que se cae el internet'}"><i></i><span>${off ? `Sin internet${D.queue ? `, ${D.queue} en cola` : ''}` : U.sync ? 'Sincronizando' : 'En línea'}</span></button><b class="clock num" data-clock>${clockLabel(now())}</b></div>`;
}
function render(anim) {
  renderNav(); renderTop();
  const m = $('#main');
  const keep = {};
  $$('[data-keep]', m).forEach(el => { if (el.id) keep[el.id] = [el.scrollLeft, el.scrollTop]; });
  const ae = document.activeElement;
  const aeId = ae && ae.id && m.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName) ? ae.id : null;
  const sel = aeId ? [ae.selectionStart, ae.selectionEnd] : null;
  let html;
  try { html = (V[U.view] || V.salon)(); } catch (err) { console.error(err); U.view = 'salon'; html = V.salon(); }
  m.innerHTML = html;
  m.classList.toggle('vin', !!anim);
  for (const id in keep) { const el = document.getElementById(id); if (el) { el.scrollLeft = keep[id][0]; el.scrollTop = keep[id][1]; } }
  if (aeId) { const el = document.getElementById(aeId); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
  const af = AFTER[U.view]; if (af) af();
  U.pop = null; U.fresh = null;
}
function go(v) {
  if (v === U.view && v !== 'order') { render(); return; }
  if (v !== 'order') U.tkOpen = false;
  U.edit = false;
  const run = () => { U.view = v; render(!document.startViewTransition || reduced); };
  if (document.startViewTransition && !reduced) { try { document.startViewTransition(run); return; } catch (e) {} }
  run();
}

/* ---------- salón ---------- */
const plant = (x, y, r) => `<g class="plant" aria-hidden="true"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r * 0.7}" cy="${y - r * 0.55}" r="${r * 0.72}"/><circle cx="${x - r * 0.6}" cy="${y - r * 0.5}" r="${r * 0.6}"/></g>`;
function decor(z) {
  if (z === 'terraza') return `<rect class="terr" x="16" y="16" width="928" height="788" rx="22"/><rect x="16" y="16" width="928" height="788" rx="22" fill="url(#deck)"/>
    <path class="wall" d="M16 804V38a22 22 0 0 1 22-22H944"/><path class="barand" d="M944 16V782a22 22 0 0 1-22 22H16"/>
    ${[110, 300, 490, 680, 860].map(x => `<g class="fx"><rect x="${x - 54}" y="30" width="108" height="26" rx="8"/></g>${plant(x - 22, 40, 11)}${plant(x + 24, 42, 10)}`).join('')}
    ${plant(720, 600, 22)}${plant(880, 640, 18)}${plant(70, 730, 20)}<text class="dl" x="820" y="776">Hacia la 70</text>`;
  if (z === 'barra') return `<rect class="room" x="16" y="16" width="928" height="788" rx="22"/><rect x="16" y="16" width="928" height="788" rx="22" fill="url(#tiles)"/>
    <g class="fx"><rect x="120" y="44" width="720" height="60" rx="10"/></g>${range(0, 22).map(i => `<circle class="bottle" cx="${150 + i * 30}" cy="74" r="${i % 3 ? 7 : 9}"/>`).join('')}
    <rect class="counter" x="150" y="220" width="660" height="78" rx="39"/><text class="dl" x="480" y="259">Barra</text>
    <g class="fx"><rect x="300" y="610" width="360" height="76" rx="22"/><text x="480" y="648">Sala de espera</text></g>${plant(70, 740, 22)}${plant(890, 740, 20)}`;
  return `<rect class="room" x="16" y="16" width="928" height="788" rx="22"/><rect x="16" y="16" width="928" height="788" rx="22" fill="url(#tiles)"/>
    <path class="win" d="M16 120V250M16 400V530"/><rect x="646" y="797" width="124" height="14" fill="var(--bg)"/><text class="dl" x="708" y="776">Entrada</text>
    <g class="fx"><rect x="782" y="36" width="142" height="70" rx="12"/><text x="853" y="71">Pase de cocina</text></g>
    <g class="fx"><rect x="806" y="660" width="112" height="56" rx="10"/><text x="862" y="688">Recepción</text></g>${plant(56, 768, 22)}${plant(906, 420, 18)}${plant(560, 776, 15)}${plant(906, 570, 13)}`;
}
function chairPos(sh) {
  if (sh.seats === 1) return [];
  if (sh.k === 'c') { const n = sh.seats, R = sh.r + 17, off = n === 2 ? 0 : Math.PI / 4; return range(0, n - 1).map(i => { const a = off + i / n * Math.PI * 2; return { x: Math.cos(a) * R, y: Math.sin(a) * R, rot: a * 180 / Math.PI + 90 }; }); }
  if (sh.seats === 4) return [{ x: 0, y: -sh.h / 2 - 16, rot: 0 }, { x: sh.w / 2 + 16, y: 0, rot: 90 }, { x: 0, y: sh.h / 2 + 16, rot: 180 }, { x: -sh.w / 2 - 16, y: 0, rot: 270 }];
  const per = sh.seats / 2, out = [];
  for (let i = 0; i < per; i++) out.push({ x: -sh.w / 2 + sh.w * (i + 0.5) / per, y: -sh.h / 2 - 16, rot: 0 });
  for (let i = 0; i < per; i++) out.push({ x: -sh.w / 2 + sh.w * (i + 0.5) / per, y: sh.h / 2 + 16, rot: 180 });
  return out;
}
function tableSvg(t) {
  const sh = SH[t.shape], o = D.orders[t.id], live = t.st === 'seated' || t.st === 'bill', small = t.shape === 'st';
  const amt = live ? orderSum(o) : 0;
  const lateM = D.tickets.filter(k => k.tid === t.id).reduce((m, k) => Math.max(m, mins(k.at)), 0);
  const ready = live && o && o.items.some(i => i.state === 'ready');
  const r = t.st === 'res' ? D.res.find(x => x.table === t.id) : null;
  const half = sh.k === 'c' ? sh.r : sh.h / 2;
  const chairs = chairPos(sh);
  const extent = chairs.length ? half + 24 : half;
  const box = sh.k === 'c' ? `r="${sh.r}"` : `x="${-sh.w / 2}" y="${-sh.h / 2}" width="${sh.w}" height="${sh.h}" rx="16"`;
  const tag = sh.k === 'c' ? 'circle' : 'rect';
  const m = live ? mins(t.seatedAt) : 0, prog = (clamp(m / 120, 0.02, 1) * 100).toFixed(1);
  const ring = live ? `<${tag} class="ring${m > 90 ? ' long' : ''}" ${box} pathLength="100" stroke-dasharray="${prog} 100"${sh.k === 'c' ? ' transform="rotate(-90)"' : ''}/>` : '';
  const ch = chairs.map((c, i) => `<rect class="ch${live && i < t.g ? ' on' : ''}" x="-15" y="-7" width="30" height="14" rx="6" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.rot.toFixed(1)})"/>`).join('');
  const tight = sh.k === 'c' && sh.r < 40;
  const sub = live ? `${m} min` : t.st === 'dirty' ? 'Limpiar' : t.st === 'res' ? 'Reserva' : small || tight ? '' : `${sh.seats} puestos`;
  const inner = small || !sub ? `<text class="n" y="0">${t.n}</text>` : `<text class="n" y="${tight ? -9 : -11}">${t.n}</text><text class="m" y="${tight ? 16 : 18}">${sub}</text>`;
  const below = small && sub ? `<text class="m" y="${half + 22}">${sub}</text>` : '';
  const amtY = half + (chairs.length ? 46 : 26) + (small && sub ? 22 : 0);
  const amtT = live && amt ? `<text class="amt" y="${amtY}">${cop(amt)}</text>` : '';
  const flag = t.st === 'bill' ? ['Cuenta', 'fb'] : ready ? ['Platos listos', 'fr'] : r ? [clockLabel(r.at), 'fv'] : null;
  const fw = flag ? flag[0].length * 8.8 + 28 : 0;
  const flagS = flag ? `<g class="flag ${flag[1]}" transform="translate(0 ${-extent - 22})"><rect x="${-fw / 2}" y="-14" width="${fw}" height="28" rx="14"/><text>${esc(flag[0])}</text></g>` : '';
  const lateS = lateM >= 15 ? `<g class="late" transform="translate(${(sh.k === 'c' ? sh.r : sh.w / 2) - 2} ${-half + 2})"><circle r="18"/><text>${lateM}'</text></g>` : '';
  const aria = `Mesa ${t.n}, ${stateName(t)}${live ? `, ${t.g} ${plural(t.g, 'persona', 'personas')}, ${m} minutos, ${cop(amt)}` : ''}`;
  return `<g class="tb st-${t.st}${small ? ' sh-st' : ''}${U.pop === t.id ? ' pop' : ''}" data-a="table" data-id="${t.id}" tabindex="0" role="button" aria-label="${esc(aria)}" transform="translate(${t.x} ${t.y})"><g class="tbi">${ch}<${tag} class="su" ${box}/>${ring}${inner}</g><${tag} class="rip" ${box}/>${below}${amtT}${flagS}${lateS}</g>`;
}
function floorSvg(z) {
  return `<svg class="fl${U.edit ? ' editing' : ''}" viewBox="0 0 960 820" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Plano de ${esc(zoneName(z))}"><defs>
    <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#173d30"/><line x1="0" y1="0" x2="0" y2="10" stroke="#2b5747" stroke-width="4"/></pattern>
    <pattern id="tiles" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="rgba(205,232,216,.05)" stroke-width="1.5"/></pattern>
    <pattern id="deck" width="60" height="22" patternUnits="userSpaceOnUse"><path d="M0 21H60" stroke="rgba(205,232,216,.07)" stroke-width="2"/></pattern></defs>
    ${decor(z)}${D.tables.filter(t => t.zone === z).map(tableSvg).join('')}</svg>`;
}
function tableCards(z) {
  return `<div class="tgrid">${D.tables.filter(t => t.zone === z).map(t => {
    const live = t.st === 'seated' || t.st === 'bill', o = D.orders[t.id], r = t.st === 'res' ? D.res.find(x => x.table === t.id) : null;
    const ready = live && o && o.items.some(i => i.state === 'ready'), lateM = D.tickets.filter(k => k.tid === t.id).reduce((m, k) => Math.max(m, mins(k.at)), 0);
    const info = live ? `${t.g} ${plural(t.g, 'persona', 'personas')}, ${mins(t.seatedAt)} min` : r ? `Reserva ${clockLabel(r.at)}` : t.st === 'dirty' ? 'Por limpiar' : `Libre, ${SH[t.shape].seats} ${plural(SH[t.shape].seats, 'puesto', 'puestos')}`;
    const chip = t.st === 'bill' ? '<span class="chip sf">Pidió la cuenta</span>' : ready ? '<span class="chip ok">Platos listos</span>' : lateM >= 15 ? `<span class="chip bad">Cocina, ${lateM} min</span>` : '';
    return `<button class="tcard st-${t.st}${U.pop === t.id ? ' pop' : ''}" data-a="table" data-id="${t.id}"><b>${t.n}</b><span>${info}</span>${live ? `<span class="num">${cop(orderSum(o))}</span>` : ''}${chip}</button>`;
  }).join('')}</div>`;
}
function sidePanel() {
  const k = kpis(), ins = insights().slice(0, 4);
  const res = D.res.filter(r => r.at > now() - 15 * MIN).sort((a, b) => a.at - b.at).slice(0, 4);
  return `<div class="sh2"><h2>Ahora</h2><span class="clock num" data-clock>${clockLabel(now())}</span></div>
  <div class="kpis">${stat('Ventas hoy', copM(k.sales), `${k.vsLw >= 0 ? '+' : ''}${k.vsLw}% vs. semana pasada`, k.vsLw >= 0 ? 'up' : 'dn')}${stat('Ocupación', k.occ + '%', `${k.seatedTables} de ${k.totalTables} mesas`)}${stat('En el salón', k.inHouse, `${plural(k.inHouse, 'persona', 'personas')} ahora`)}${stat('Ticket promedio', cop(k.avg), `${D.day.bills} cuentas hoy`)}</div>
  <section><h3>Necesita atención</h3>${ins.length ? `<ul class="att">${ins.map(attItem).join('')}</ul>` : '<p class="sub">Todo en orden por ahora.</p>'}</section>
  <section><h3>Próximas reservas</h3>${res.length ? `<ul class="resl">${res.map(r => `<li><time>${clockLabel(r.at)}</time><div><b>${esc(r.name)}</b><small>${r.people} personas${r.table ? `, mesa ${tab(r.table).n}` : ', sin mesa asignada'}${r.guest && GM[r.guest].al.length ? `, alergia: ${esc(GM[r.guest].al.join(', '))}` : ''}</small></div></li>`).join('')}</ul>` : '<p class="sub">No hay reservas pendientes.</p>'}</section>
  <section><h3>Actividad</h3><ul class="feed">${D.feed.slice(0, 7).map(f => `<li><time>${clockLabel(f.at)}</time><span>${esc(f.tx)}</span></li>`).join('')}</ul></section>`;
}
function vSalon() {
  const cnt = st => D.tables.filter(t => t.zone === U.zone && t.st === st).length;
  const pg = U.pendingGuest && GM[U.pendingGuest];
  return `<section class="salon"><div class="fwrap">
    ${pg ? `<div class="banner">Elige una mesa libre para ${esc(pg.n)}.<button class="btn gh sm" data-a="pgcancel">Cancelar</button></div>` : ''}
    ${U.edit ? `<div class="banner ok">Arrastra las mesas para acomodar el plano de ${esc(zoneName(U.zone).toLowerCase())}.<button class="btn sm" data-a="edit">Listo</button></div>` : ''}
    <div class="legend"><span><i style="--c:var(--line2)"></i>Libres ${cnt('free')}</span><span><i style="--c:var(--mint);--f:#1D4A3A"></i>Ocupadas ${cnt('seated')}</span><span><i style="--c:var(--saffron);--f:#4A4422"></i>Pidieron la cuenta ${cnt('bill')}</span><span><i style="--c:var(--orchid)"></i>Reservadas ${cnt('res')}</span><span><i style="--c:#3E6656;--f:#173d30"></i>Por limpiar ${cnt('dirty')}</span></div>
    <div class="floor" id="floor">${floorSvg(U.zone)}${tableCards(U.zone)}</div></div><aside class="side" id="side">${sidePanel()}</aside></section>`;
}
function openTable(id) {
  const t = tab(id); if (!t || U.edit) return;
  U.zone = t.zone;
  if (t.st === 'free') { seatSheet(id); return; }
  if (U.pendingGuest) { toast(`La mesa ${t.n} no está libre. Elige otra.`, 'warn'); return; }
  if (t.st === 'res') { resSheet(id); return; }
  if (t.st === 'dirty') { t.st = 'free'; U.pop = id; feed('clean', `Mesa ${t.n} limpia y lista`); commit(); toast(`Mesa ${t.n} lista para sentar`, 'ok'); return; }
  U.table = id; U.seat = 0; U.pq = ''; U.tkOpen = false;
  go('order');
}

/* ---------- comanda ---------- */
function productCards() {
  const q = norm(U.pq.trim());
  const list = q ? PRODUCTS.filter(p => norm(p.n).includes(q) || p.a.some(a => a.includes(q))) : PRODUCTS.filter(p => p.c === U.cat);
  if (!list.length) return `<p class="pempty">No hay platos con “${esc(U.pq)}”. Prueba con “bandeja” o “limonada”.</p>`;
  const t = tab(U.table), gid = t && t.guest;
  return list.map(p => {
    const av = avail(p.id), out = av < 1, low = !out && av <= 8, hit = allergyHit(p.id, gid);
    return `<button class="pc${out ? ' out' : ''}" data-a="prod" data-id="${p.id}" style="--c:${CM[p.c].c}"${out ? ' aria-disabled="true"' : ''}><span class="pct"><i class="cd"></i>${hit.length ? '<span class="alg">Alergia en la mesa</span>' : p.m || p.sin ? '<span class="opt">Con opciones</span>' : ''}</span><span class="nm">${esc(p.n)}</span>${p.al.length ? `<span class="al">Contiene ${esc(p.al.join(', '))}</span>` : ''}<span class="pb"><span class="pr num">${cop(p.p)}</span>${out ? '<span class="lw o">Agotado</span>' : low ? `<span class="lw">Quedan ${av}</span>` : ''}</span></button>`;
  }).join('');
}
function line(i, t) {
  const p = PM[i.pid], hit = allergyHit(i.pid, t.guest);
  const st = { new: '<span class="ls nw">Nuevo</span>', sent: '<span class="ls">En cocina</span>', ready: '<span class="ls rd">Listo</span>' }[i.state] || '';
  const notes = [...hit.map(h => `<span class="tape red">Alergia: ${esc(h)}</span>`), ...i.mods.map(m => `<span class="tape">${esc(m)}</span>`), ...(i.note ? [`<span class="tape">${esc(i.note)}</span>`] : [])].join('');
  return `<div class="ln ${i.state}${U.fresh && U.fresh.includes(i.uid) ? ' fresh' : ''}"><span class="q num">${i.qty}</span><div><span class="nm">${esc(p.n)}</span>${i.seat ? `<span class="sb" title="Puesto ${i.seat}">${i.seat}</span>` : ''}${st}${notes ? `<div class="notes">${notes}</div>` : ''}</div><div class="lr"><span class="p">${i.price === 0 ? 'Cortesía' : cop(i.price * i.qty)}</span><div class="lc">${i.state === 'new' ? `<button data-a="qty" data-id="${i.uid}" data-d="-1" aria-label="Quitar uno">−</button><button data-a="qty" data-id="${i.uid}" data-d="1" aria-label="Agregar uno">+</button>` : `<button class="vd" data-a="void" data-id="${i.uid}">Anular</button>`}</div></div></div>`;
}
function ticketPanel(t, o) {
  const items = liveItems(o), pend = items.filter(i => i.state === 'new'), total = orderSum(o), np = sum(pend, i => i.qty);
  const body = items.length ? GROUPS.map(([gn, cs]) => { const gi = items.filter(i => cs.includes(PM[i.pid].c)); return gi.length ? `<div class="grp"><h4>${gn}</h4>${gi.map(i => line(i, t)).join('')}</div>` : ''; }).join('') : '<p class="empty">Toca un plato o escribe la comanda para empezar.</p>';
  return `<div class="tkh"><h3>Cuenta de la mesa ${t.n}</h3><button class="btn gh sm tkx" data-a="tkclose">Seguir pidiendo</button></div>
  <div class="paper" id="paper" data-keep><div class="ph"><b>Mesa ${t.n}</b><span>Abierta a las ${clockLabel(t.seatedAt)}</span></div>${body}<div class="ptot"><span>Total</span><b>${cop(total)}</b></div></div>
  <div class="tka"><button class="btn pri send" data-a="send"${np ? '' : ' disabled'}><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>${np ? `Enviar a cocina (${np})` : 'Nada pendiente por enviar'}</button><button class="btn" data-a="precuenta"${items.length ? '' : ' disabled'}>Pre-cuenta</button><button class="btn sf" data-a="checkout"${items.length ? '' : ' disabled'}>Cobrar</button><div class="more"><button class="btn gh sm" data-a="move">Mover de mesa</button></div></div>`;
}
function vOrder() {
  const t = tab(U.table);
  if (!t || !(t.st === 'seated' || t.st === 'bill')) { U.view = 'salon'; U.table = null; return vSalon(); }
  const o = D.orders[t.id] || (D.orders[t.id] = { items: [] });
  const g = t.guest && GM[t.guest], items = liveItems(o), ready = items.filter(i => i.state === 'ready'), n = sum(items, i => i.qty);
  return `<section class="order${U.tkOpen ? ' tk-open' : ''}"><div class="menu">
    <div class="ohead"><button class="back" data-a="go" data-id="salon"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>Salón</button>
      <div class="otitle"><h2>Mesa ${t.n}</h2><div class="meta"><span>${t.g} ${plural(t.g, 'persona', 'personas')}</span><span>${esc(SM[t.sv] ? SM[t.sv].n : '')}</span><span><span data-since="${t.seatedAt}" data-f="min">${mins(t.seatedAt)} min</span> en la mesa</span>${t.st === 'bill' ? '<span class="chip sf">Pidió la cuenta</span>' : ''}</div></div>
      ${g ? `<button class="gchip" data-a="gopen" data-id="${g.id}"><span class="av">${ini(g.n)}</span><span><b>${esc(g.n)}</b><small>${g.v} visitas, le gusta ${esc(g.fav.map(f => PM[f].n.toLowerCase()).join(' y '))}</small>${g.al.length ? `<span class="tape red">Alergia: ${esc(g.al.join(', '))}</span> ` : ''}${g.bd === 'hoy' ? '<span class="tape">Cumple hoy</span>' : ''}</span></button>` : '<button class="btn gh sm" data-a="linkguest">Asociar cliente</button>'}</div>
    ${ready.length ? `<div class="ready">Listo para servir: ${esc(ready.map(i => `${i.qty} ${PM[i.pid].n}`).join(', '))}<button class="btn pri sm" data-a="served">Marcar servido</button></div>` : ''}
    <div class="tools"><div class="cats" id="cats" data-keep>${CATS.map(c => `<button data-a="cat" data-id="${c.id}" aria-pressed="${!U.pq && U.cat === c.id}" style="--c:${c.c}"><i></i>${c.n}</button>`).join('')}</div>
      <div class="trow"><label class="srch"><span class="sr">Buscar plato</span><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="psearch" type="search" placeholder="Buscar en la carta" autocomplete="off" value="${esc(U.pq)}"></label><button class="btn" data-a="nl"><svg viewBox="0 0 24 24"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/></svg>Escribir comanda</button></div>
      <div class="seats"><span>Para</span>${[0, ...range(1, t.g)].map(s => `<button data-a="seat" data-id="${s}" aria-pressed="${U.seat === s}">${s ? `Puesto ${s}` : 'La mesa'}</button>`).join('')}</div></div>
    <div class="pgrid" id="pgrid" data-keep>${productCards()}</div></div>
    <aside class="tk" aria-label="Cuenta de la mesa">${ticketPanel(t, o)}</aside>
    <button class="tkbar" data-a="tkopen"><span>Ver la cuenta, ${n} ${plural(n, 'ítem', 'ítems')}</span><b class="num">${cop(orderSum(o))}</b></button></section>`;
}
function tapProduct(pid, rect) {
  const p = PM[pid];
  if (!tab(U.table)) return;
  if (avail(pid) < 1) { toast(`${p.n} está agotado`, 'bad'); return; }
  if ((p.m && p.m.length) || (p.sin && p.sin.length)) { modSheet(pid, rect); return; }
  addItem(pid, { qty: 1, mods: [], note: '', seat: U.seat }, rect);
}
function addItem(pid, opt, rect, force) {
  const t = tab(U.table); if (!t) return;
  const p = PM[pid], hit = allergyHit(pid, t.guest);
  if (hit.length && !force) { allergySheet(pid, opt, rect, hit); return; }
  const o = D.orders[t.id] || (D.orders[t.id] = { items: [] });
  const av = avail(pid), pend = sum(o.items.filter(i => i.state === 'new' && i.pid === pid), i => i.qty);
  if (pend + opt.qty > av) { if (av - pend < 1) { toast(`No quedan más ${p.n}`, 'warn'); return; } toast(`Solo quedan ${av} de ${p.n}`, 'warn'); opt.qty = av - pend; }
  const price = opt.price ?? p.p, key = JSON.stringify([opt.mods || [], opt.note || '', opt.seat || 0, price]);
  let it = o.items.find(i => i.state === 'new' && i.pid === pid && JSON.stringify([i.mods, i.note, i.seat, i.price]) === key);
  if (it) it.qty += opt.qty; else { it = { uid: uid(), pid, qty: opt.qty, seat: opt.seat || 0, mods: opt.mods || [], note: opt.note || '', state: 'new', sentAt: null, price }; o.items.push(it); }
  U.fresh = [it.uid];
  commit();
  fly(rect, p.n);
}
function fly(rect, label) {
  if (!rect || reduced) return;
  const mob = matchMedia('(max-width:760px)').matches;
  const target = mob ? $('.tkbar') : $('#paper .ln.fresh') || $('#paper .ptot');
  if (!target) return;
  const tr = target.getBoundingClientRect();
  const el = document.createElement('div'); el.className = 'flyer'; el.textContent = label; document.body.appendChild(el);
  const x0 = rect.left + rect.width / 2, y0 = rect.top + rect.height / 2, x1 = tr.left + Math.min(tr.width / 2, 150), y1 = tr.top + Math.min(tr.height / 2, 24);
  const a = el.animate([
    { transform: `translate(${x0}px,${y0}px) translate(-50%,-50%) scale(1)`, opacity: 1 },
    { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 70}px) translate(-50%,-50%) scale(.92)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${x1}px,${y1}px) translate(-50%,-50%) scale(.5)`, opacity: 0.1 },
  ], { duration: 640, easing: 'cubic-bezier(.3,.7,.3,1)' });
  a.onfinish = () => el.remove();
}
function sendKitchen() {
  const t = tab(U.table), o = t && D.orders[t.id]; if (!o) return;
  const pend = o.items.filter(i => i.state === 'new'); if (!pend.length) return;
  useStock(pend);
  pend.forEach(i => { i.state = 'sent'; i.sentAt = now(); });
  const k = { id: uid(), tid: t.id, label: `Mesa ${t.n}`, src: 'mesa', at: now(), items: pend.map(kItem) };
  D.tickets.push(k); U.newTk.add(k.id);
  const st = [...new Set(pend.map(i => (PM[i.pid].s === 'bar' ? 'la barra' : 'cocina')))].sort();
  const n = sum(pend, i => i.qty);
  feed('kds', `Mesa ${t.n}: comanda enviada a ${st.join(' y ')} (${n} ${plural(n, 'ítem', 'ítems')})`);
  commit();
  toast(`Enviado a ${st.join(' y ')}${D.settings.offline ? ' por la red local' : ''}`, 'ok');
  bumpBadge('kds'); beep('send');
}

/* ---------- cocina ---------- */
function ticketCard(k) {
  const items = k.items.map((i, ix) => ({ i, ix })).filter(x => U.station === 'all' || x.i.st === U.station);
  const m = mins(k.at), cls = m >= 15 ? ' late' : m >= 8 ? ' warn' : '';
  const t = k.src === 'mesa' ? tab(k.tid) : null, c = k.src !== 'mesa' ? chan(k.tid) : null;
  const sub = t ? [t.sv && SM[t.sv] ? SM[t.sv].n : '', zoneName(t.zone), t.g ? `${t.g} pers.` : ''] : ['Domicilio', c ? SRC[c.src].n : ''];
  const gal = t && t.guest ? GM[t.guest].al : [];
  const otherLeft = U.station !== 'all' && k.items.some(i => i.st !== U.station && !i.done);
  return `<article class="tkw${cls}${U.newTk.has(k.id) ? ' drop' : ''}" data-id="${k.id}" data-late="${k.at}"><span class="clip" aria-hidden="true"></span><div class="tkt">
    <header class="hd"><div><b class="tl">${esc(k.label)}</b><div class="ts">${sub.filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('')}</div></div><b class="tm" data-since="${k.at}" data-f="mmss">${mmss(k.at)}</b></header>
    <div class="its">${items.map(({ i, ix }) => { const al = PM[i.pid].al.filter(a => gal.includes(a)); const notes = [...al.map(a => `<span class="tape red">Alergia: ${esc(a)}</span>`), ...i.mods.map(x => `<span class="tape">${esc(x)}</span>`), ...(i.note ? [`<span class="tape">${esc(i.note)}</span>`] : [])].join(''); return `<button class="ki${i.done ? ' done' : ''}" data-a="ki" data-id="${k.id}" data-ix="${ix}" aria-pressed="${i.done}"><span class="kq">${i.qty}</span><span class="kn">${esc(PM[i.pid].n)}${notes ? `<span class="notes">${notes}</span>` : ''}</span>${U.station === 'all' ? `<span class="kst">${STN[i.st]}</span>` : ''}</button>`; }).join('')}</div>
    <button class="bump" data-a="bump" data-id="${k.id}">${otherLeft ? `Listo en ${STN[U.station].toLowerCase()}` : 'Listo'}</button></div></article>`;
}
function vKds() {
  const tks = D.tickets.slice().sort((a, b) => a.at - b.at).filter(k => U.station === 'all' || k.items.some(i => i.st === U.station && !i.done));
  const agg = {};
  D.tickets.forEach(k => k.items.forEach(i => { if (!i.done && (U.station === 'all' || i.st === U.station)) agg[i.pid] = (agg[i.pid] || 0) + i.qty; }));
  const aggL = Object.entries(agg).sort((a, b) => b[1] - a[1]);
  return `<section class="kds"><div class="kmain"><div class="ktools"><div class="kleg"><span><i style="--c:var(--paper)"></i>A tiempo</span><span><i style="--c:var(--saffron)"></i>Más de 8 min</span><span><i style="--c:var(--tomato)"></i>Más de 15 min</span></div><p class="sub">Toca un plato para tacharlo. Con Listo, el mesero recibe el aviso.</p>
    <div class="karr"><button data-a="krail" data-id="-1" aria-label="Comandas anteriores"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-a="krail" data-id="1" aria-label="Comandas siguientes"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
    <div class="rail" id="rail" data-keep tabindex="0" aria-label="Riel de comandas"><div class="rtrack">${tks.length ? tks.map(ticketCard).join('') : '<div class="kempty"><b>Riel vacío</b><span>Las comandas cuelgan aquí apenas un mesero o un canal las envía.</span></div>'}</div></div></div>
    <aside class="allday"><h3>Todo el día</h3><p>Platos pendientes ${U.station === 'all' ? 'en todas las estaciones' : 'en esta estación'}, sumados.</p>${aggL.length ? `<ul>${aggL.map(([pid, q]) => `<li><span>${esc(PM[pid].n)}</span><b>${q}</b></li>`).join('')}</ul>` : '<p>Nada pendiente.</p>'}</aside></section>`;
}
function bumpTicket(id) {
  const k = D.tickets.find(x => x.id === id); if (!k) return;
  k.items.forEach(i => { if (U.station === 'all' || i.st === U.station) i.done = true; });
  if (!k.items.every(i => i.done)) { commit(); toast(`${k.label}: listo en ${STN[U.station].toLowerCase()}`, 'ok'); return; }
  const el = $(`.tkw[data-id="${id}"]`);
  const fin = () => { D.tickets = D.tickets.filter(x => x.id !== id); markReady(k); commit(); };
  if (el && !reduced) { el.classList.add('out'); setTimeout(fin, 380); } else fin();
}
function markReady(k) {
  if (k.src === 'mesa') {
    const o = D.orders[k.tid], t = tab(k.tid);
    if (o) k.items.forEach(ki => { const it = o.items.find(i => i.uid === ki.uid); if (it && it.state === 'sent') it.state = 'ready'; });
    feed('ready', `${k.label}: platos listos para servir`);
    toast(`${k.label}: listo para servir${t && t.sv ? `. Avisamos a ${SM[t.sv].n}` : ''}`, 'ok');
  } else {
    const c = chan(k.tid);
    if (c) { c.st = 'ready'; feed('ready', `Pedido de ${c.who} listo para entregar`); toast(`Pedido de ${c.who} listo para entregar`, 'ok'); }
  }
  beep('ready');
}

/* ---------- pedidos ---------- */
const chSub = c => sum(c.items, i => PM[i.pid].p * i.qty);
function chCard(c, sel) {
  const what = c.kind === 'res' ? `Reserva para ${c.people}, ${clockLabel(c.resAt)}` : c.items.map(i => `${i.qty} ${PM[i.pid].n}`).join(', ');
  return `<button class="cc${c.st === 'new' ? ' nw' : ''}" data-a="ch" data-id="${c.id}" aria-current="${!!sel && sel.id === c.id}"><span class="src" style="--c:${SRC[c.src].c}"><i></i>${SRC[c.src].n}${c.src === 'wa' ? ', agente' : ''}</span><span class="amt num">${c.kind === 'res' ? '' : cop(chSub(c) + (c.fee || 0))}</span><b>${esc(c.who)}</b><small>${esc(what)}</small><small data-since="${c.at}" data-f="ago">Hace ${mins(c.at)} min</small></button>`;
}
function chDetail(c) {
  const sub = chSub(c), fee = c.fee || 0;
  const chat = c.chat ? `<div class="chat"><span>Conversación del agente de WhatsApp</span>${c.chat.map(([w, tx]) => `<div class="bub ${w}">${w === 'a' ? '<small>Agente de Fogón</small>' : ''}${esc(tx)}</div>`).join('')}</div>` : '';
  let acts = '';
  if (c.kind === 'res') acts = c.st === 'new' ? `<button class="btn pri" data-a="resok" data-id="${c.id}">Confirmar reserva</button><button class="btn gh" data-a="chrej" data-id="${c.id}">No hay mesa</button>` : '';
  else if (c.st === 'new') acts = `<button class="btn pri" data-a="chacc" data-id="${c.id}">Aceptar y enviar a cocina</button><button class="btn gh" data-a="chrej" data-id="${c.id}">Rechazar</button>`;
  else if (c.st === 'kitchen') acts = '<button class="btn" data-a="go" data-id="kds">Ver en cocina</button>';
  else if (c.st === 'ready') acts = `<button class="btn pri" data-a="chout" data-id="${c.id}">${c.src === 'web' ? 'Entregar al cliente' : 'Entregar al domiciliario'}</button>`;
  else if (c.st === 'out') acts = `<button class="btn pri" data-a="chdone" data-id="${c.id}">Marcar entregado</button>`;
  const stn = c.kind === 'res' ? 'Reserva por confirmar' : { new: 'Por aceptar', kitchen: 'En preparación', ready: 'Listo para entregar', out: 'En camino' }[c.st];
  return `<header class="pdh"><span class="src" style="--c:${SRC[c.src].c}"><i></i>${SRC[c.src].n}${c.src === 'wa' ? ', atendido por el agente' : ''}</span><h2>${esc(c.who)}</h2><p class="sub">Llegó a las ${clockLabel(c.at)}, ${stn.toLowerCase()}.</p></header>${chat}
  ${c.kind === 'res' ? `<div class="dets">${det('Personas', c.people)}${det('Hora', clockLabel(c.resAt))}${det('Zona', esc(c.zone || 'Sin preferencia'))}</div>` : `<ul class="olist">${c.items.map(i => `<li><span class="num">${i.qty}</span><div>${esc(PM[i.pid].n)}${i.mods.length ? `<div class="notes">${i.mods.map(m => `<span class="tape">${esc(m)}</span>`).join('')}</div>` : ''}</div><span class="num">${cop(PM[i.pid].p * i.qty)}</span></li>`).join('')}</ul>
  <div class="dets">${fee ? det('Subtotal', cop(sub)) + det('Domicilio', cop(fee)) : ''}${det('Total', cop(sub + fee))}${det('Pago', esc(c.pay))}${det('Entrega', esc(c.addr))}</div>`}<div class="acts">${acts}</div>`;
}
function vPedidos() {
  const act = CH_ST.flatMap(([s]) => D.channel.filter(c => c.st === s).sort((a, b) => b.at - a.at));
  const cur = chan(U.ch);
  const sel = cur && act.includes(cur) ? cur : act[0];
  U.ch = sel ? sel.id : null;
  return `<section class="ped"><div class="plist" id="plist" data-keep>${act.length ? CH_ST.map(([s, n]) => { const cs = act.filter(c => c.st === s).sort((a, b) => b.at - a.at); return cs.length ? `<h3>${n}<span class="num">${cs.length}</span></h3>${cs.map(c => chCard(c, sel)).join('')}` : ''; }).join('') : '<p class="sub">No hay pedidos activos.</p>'}</div>
  <div class="pdet">${sel ? chDetail(sel) : '<div class="kempty"><b>Sin pedidos por ahora</b><span>Los pedidos de WhatsApp, Rappi, DiDi Food y para llevar llegan a esta bandeja.</span></div>'}</div></section>`;
}
function addSale(ch, amount, items) { const hi = clamp(hourIdx(now()), 0, 11); D.hist.today[hi] += amount; D.day.chan[ch] = (D.day.chan[ch] || 0) + amount; D.day.bills++; items.forEach(i => { D.day.top[i.pid] = (D.day.top[i.pid] || 0) + i.qty; }); }
function genOrder() {
  try {
    if (!D.settings.offline && D.channel.filter(c => CH_ST.some(([s]) => s === c.st)).length < 7) {
      const tp = CH_TPL[Math.floor(Math.random() * CH_TPL.length)];
      const who = tp.src === 'rappi' ? `Rappi #${++D.seq.ord}` : tp.src === 'didi' ? `DiDi Food #${++D.seq.ord}` : tp.who;
      const c = { id: uid(), src: tp.src, who, items: tp.items.map(([pid, q, mods]) => ({ uid: uid(), pid, qty: q, mods: mods || [], note: '' })), fee: tp.fee || 0, pay: tp.pay, addr: tp.addr, st: 'new', at: now(), chat: tp.chat ? tp.chat.map(x => x.slice()) : null };
      D.channel.unshift(c);
      feed(c.src, `Nuevo pedido: ${who}`);
      commit(); bumpBadge('pedidos'); beep('order');
      toast(`Nuevo pedido por ${SRC[c.src].n}: ${who}`, 'info', { a: 'ch', id: c.id, l: 'Ver pedido' });
    }
  } catch (e) { console.error(e); }
  setTimeout(genOrder, 65000 + Math.random() * 45000);
}
function simBill() {
  try {
    const cand = D.tables.filter(t => t.st === 'seated' && mins(t.seatedAt) > 35 && !(D.orders[t.id] && D.orders[t.id].items.some(i => i.state === 'new' || i.state === 'sent')) && !(CO && CO.tid === t.id));
    if (cand.length) {
      const t = cand[Math.floor(Math.random() * cand.length)];
      t.st = 'bill'; t.billAt = now(); U.pop = t.id;
      feed('bill', `Mesa ${t.n} pidió la cuenta`);
      commit(); beep('alert');
      toast(`Mesa ${t.n} pidió la cuenta`, 'warn', { a: 'cobrar', id: t.id, l: 'Cobrar' });
    }
  } catch (e) { console.error(e); }
  setTimeout(simBill, 80000 + Math.random() * 50000);
}

/* ---------- clientes ---------- */
function guestOk(g) {
  const mo = MONTHS[new Date().getMonth()];
  if (U.gseg === 'freq' && g.v < 6) return false;
  if (U.gseg === 'bday' && !(g.bd === 'hoy' || g.bd.endsWith(mo))) return false;
  if (U.gseg === 'risk' && g.last < 45) return false;
  if (U.gseg === 'al' && !g.al.length) return false;
  return !U.gq || norm(g.n).includes(norm(U.gq));
}
function guestRows() {
  const gs = GUESTS.filter(guestOk);
  return gs.length ? gs.map(g => `<button class="gr" data-a="gsel" data-id="${g.id}" aria-current="${U.guest === g.id}"><span class="av">${ini(g.n)}</span><span><b>${esc(g.n)}</b><small>${g.v} visitas, última hace ${g.last} días</small></span>${g.tags[0] ? `<span class="chip${g.tags[0] === 'En riesgo' ? ' bad' : g.tags[0] === 'Cumple hoy' ? ' sf' : ''}">${esc(g.tags[0])}</span>` : ''}</button>`).join('') : '<p class="sub" style="padding:12px">Nadie con ese filtro.</p>';
}
function profile(g) {
  const seated = D.tables.find(t => t.guest === g.id && (t.st === 'seated' || t.st === 'bill'));
  const res = D.res.find(r => r.guest === g.id && r.at > now() - 15 * MIN);
  return `<div class="prof"><div class="ph2"><span class="av">${ini(g.n)}</span><div><h2>${esc(g.n)}</h2><p class="sub"><span>${esc(g.ph)}</span>${g.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</p></div></div>
  ${seated ? `<div class="banner ok">Está en la mesa ${seated.n} ahora mismo.<button class="btn sm" data-a="table" data-id="${seated.id}">Abrir mesa</button></div>` : res ? `<div class="banner">Tiene reserva a las ${clockLabel(res.at)} para ${res.people} personas${res.table ? `, mesa ${tab(res.table).n}` : ''}.</div>` : ''}
  <div class="stats">${stat('Visitas', g.v)}${stat('Ticket promedio', cop(g.avg))}${stat('Última visita', `Hace ${g.last} días`)}${stat('Cumpleaños', g.bd === 'hoy' ? 'Hoy' : esc(g.bd))}</div>
  <dl class="kv"><dt>Alergias</dt><dd>${g.al.length ? g.al.map(a => `<span class="tape red">${esc(a)}</span>`).join('') : '<span class="sub">Ninguna registrada</span>'}</dd><dt>Preferencias</dt><dd>${esc(g.pref)}</dd><dt>Sus favoritos</dt><dd>${g.fav.map(f => `<span class="chip">${esc(PM[f].n)}</span>`).join('')}</dd></dl>
  <div class="acts">${seated ? '' : `<button class="btn pri" data-a="gseat" data-id="${g.id}">Sentar en una mesa</button>`}<button class="btn" data-a="gwa" data-id="${g.id}">Escribirle por WhatsApp</button></div></div>`;
}
function vClientes() {
  const g = GM[U.guest] || GUESTS[0];
  const segs = [['all', 'Todos'], ['freq', 'Frecuentes'], ['bday', 'Cumpleaños del mes'], ['risk', 'Hace rato no vienen'], ['al', 'Con alergias']];
  return `<section class="cli"><div class="clist"><div class="clh"><label class="srch"><span class="sr">Buscar cliente</span><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="gq" type="search" placeholder="Buscar por nombre" value="${esc(U.gq)}" autocomplete="off"></label><div class="gsegs">${segs.map(([id, n]) => `<button data-a="gseg" data-id="${id}" aria-pressed="${U.gseg === id}">${n}</button>`).join('')}</div></div><div class="gl" id="gl" data-keep>${guestRows()}</div></div>${profile(g)}</section>`;
}
function waMsg(g) {
  const f = g.n.split(' ')[0];
  if (g.bd === 'hoy') return `¡Feliz cumpleaños, ${f}! Hoy el postre corre por cuenta de Fogón. Te esperamos.`;
  if (g.last >= 45) return `Hola, ${f}. Hace rato no te vemos por Fogón. Esta semana tu ${PM[g.fav[0]].n.toLowerCase()} va por la casa.`;
  return `Hola, ${f}. Gracias por visitarnos. Cuando quieras volver, te guardamos tu mesa.`;
}

/* ---------- inventario ---------- */
function recipeCard(pid) {
  const p = PM[pid] || PM.ban;
  const rows = Object.entries(p.r || {}).map(([k, q]) => ({ n: IM[k].n, q, u: IM[k].u, c: IM[k].cost * q }));
  const cost = sum(rows, r => r.c), base = p.p / (1 + taxRate()), fc = base ? cost / base : 0;
  const withR = PRODUCTS.filter(x => Object.keys(x.r || {}).length);
  return `<h3>Receta y costo</h3><div class="rsel" id="rsel" data-keep>${withR.map(x => `<button data-a="recipe" data-id="${x.id}" aria-pressed="${x.id === p.id}">${esc(x.n)}</button>`).join('')}</div>
  <ul class="rlist">${rows.map(r => `<li><span>${esc(r.n)}</span><span class="num">${fq(r.q)} ${r.u}, ${cop(r.c)}</span></li>`).join('')}</ul>
  <div class="fcm"><p><span>Food cost de ${esc(p.n.toLowerCase())}</span><b class="num">${Math.round(fc * 100)}%</b></p><div class="meter" style="--c:${fc <= 0.3 ? 'var(--mint)' : fc <= 0.38 ? 'var(--saffron)' : 'var(--tomato)'}"><i style="width:${Math.min(100, Math.round(fc * 100))}%"></i></div><p class="sub">Cuesta ${cop(cost)} y deja ${cop(base - cost)} por plato antes de nómina y arriendo. Precio en carta ${cop(p.p)}.</p></div>`;
}
function vInv() {
  const rows = runRows().sort((a, b) => (a.before === b.before ? a.at - b.at : a.before ? -1 : 1));
  const ro = rows.filter(r => r.before), low = rows.filter(r => r.low), outP = PRODUCTS.filter(p => avail(p.id) < 1), sup = rows.filter(r => r.st < r.par);
  const title = ro.length ? `${ro.length} ${plural(ro.length, 'insumo se acaba', 'insumos se acaban')} antes del cierre de cocina` : 'El inventario alcanza para todo el servicio';
  return `<section class="inv"><header class="ihead"><div><h2>${title}</h2><p class="sub">Calculado con el ritmo de venta desde el mediodía. Cierre de cocina: 11:00 p. m.</p></div>
  <div class="mini">${stat('Food cost de hoy', fcDay() + '%', 'Insumos sobre ventas sin impuesto')}${stat('Bajo la mitad del nivel ideal', low.length, `de ${rows.length} insumos`)}${stat('Platos agotados', outP.length, outP.length ? esc(outP.map(p => p.n).join(', ')) : 'Ninguno por ahora')}</div></header>
  <div class="igrid"><div class="panel"><h3>Insumos</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>Insumo</th><th>Disponible</th><th class="r">Se acaba</th><th class="r">Costo unidad</th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Insumo"><b>${esc(r.n)}</b></td><td data-l="Disponible"><div class="avl"><div class="meter" style="--c:${r.before ? 'var(--tomato)' : r.low ? 'var(--saffron)' : 'var(--mint)'}"><i style="width:${Math.round(r.pct * 100)}%"></i></div><span class="num">${fq(+r.st.toFixed(1))} ${r.u}</span></div></td><td data-l="Se acaba" class="r${r.before ? ' bad' : ''}">${r.before ? 'Hacia las ' + fmtMin(r.at) : 'Alcanza'}</td><td data-l="Costo unidad" class="r num">${cop(r.cost)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="icol"><div class="panel">${recipeCard(U.recipe)}</div><div class="panel"><h3>Pedido sugerido al proveedor</h3><p class="sub" style="margin-bottom:10px">Lo que falta para volver al nivel ideal de cada insumo.</p><ul class="sup">${sup.slice(0, 8).map(r => `<li><span>${esc(r.n)}</span><b class="num">${fq(+(r.par - r.st).toFixed(1))} ${r.u}</b></li>`).join('')}</ul><button class="btn" data-a="supplier">Copiar pedido</button></div></div></div></section>`;
}

/* ---------- pulso ---------- */
function niceStep(v) { return [250000, 500000, 1000000, 2000000, 2500000, 5000000].find(s => s >= v) || 5000000; }
const axisM = v => '$' + (v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M';
function drawChart() {
  const host = $('#chart'); if (!host) return;
  const W = host.clientWidth, H = host.clientHeight; if (W < 40 || H < 40) return;
  const sm = W < 520, L = sm ? 52 : 64, R = sm ? 16 : 92, T = 24, B = 30, iw = W - L - R, ih = H - T - B;
  const cumT = [0], cumL = [0];
  for (let i = 0; i < 12; i++) { cumT.push(cumT[i] + D.hist.today[i]); cumL.push(cumL[i] + D.hist.lw[i]); }
  const hNow = clamp(clockMinOf(now()) / 60 - 12, 0, 12), todayNow = sum(D.hist.today), top = Math.max(cumL[12], todayNow);
  const step = niceStep(top / 4), maxV = Math.ceil(top * 1.05 / step) * step;
  const X = h => L + h / 12 * iw, Y = v => T + ih - v / maxV * ih;
  let s = '';
  for (let v = 0; v <= maxV + 1; v += step) s += `<line class="gl" x1="${L}" x2="${L + iw}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ya" x="${L - 8}" y="${Y(v)}">${v ? axisM(v) : '$0'}</text>`;
  for (let h = 0; h <= 12; h += sm ? 4 : 2) s += `<text class="xa" x="${X(h)}" y="${T + ih + 20}">${hourLbl(12 + h)}</text>`;
  const fh = Math.floor(hNow), pts = [];
  for (let i = 0; i <= fh; i++) pts.push([X(i), Y(cumT[i])]);
  pts.push([X(hNow), Y(todayNow)]);
  const ln = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const lx = X(hNow), ly = Y(todayNow), right = lx + 150 < W;
  s += `<polyline class="lwk" points="${cumL.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/><path class="tda" d="${ln} L${lx.toFixed(1)},${Y(0)} L${X(0)},${Y(0)} Z"/><path class="tdl" d="${ln}"/><line class="nowl" x1="${lx}" x2="${lx}" y1="${T}" y2="${T + ih}"/><circle class="nowd" cx="${lx}" cy="${ly}" r="6"/>`;
  s += `<text class="lab a" x="${right ? lx + 12 : lx - 12}" y="${ly - 14}" text-anchor="${right ? 'start' : 'end'}">Hoy ${copM(todayNow)}</text>`;
  if (!sm) s += `<text class="lab b" x="${X(12) + 8}" y="${Y(cumL[12])}" dominant-baseline="central">${copM(cumL[12])}</text>`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}
function answer(q) {
  const n = norm(q), k = kpis();
  if (/margen|ganancia|rentab|food|costo|deja/.test(n)) {
    const arr = PRODUCTS.filter(p => Object.keys(p.r || {}).length).map(p => { const b = p.p / (1 + taxRate()), c = recipeCost(p.id); return { p, m: b - c, fc: c / b }; });
    const best = arr.slice().sort((a, b) => b.m - a.m)[0], worst = arr.slice().sort((a, b) => b.fc - a.fc)[0];
    return `${best.p.n} es el que más deja: ${cop(best.m)} por plato antes de gastos fijos, con food cost de ${Math.round(best.fc * 100)}%. El food cost más alto es el de ${worst.p.n.toLowerCase()}, con ${Math.round(worst.fc * 100)}%.`;
  }
  if (/propina/.test(n)) return `Hoy se registraron ${cop(D.day.tips)} en propinas. ${Math.round(D.day.yes / Math.max(1, D.day.asked) * 100)}% de las mesas a las que se les preguntó aceptó la propina sugerida.`;
  if (/meser|equipo|quien vend/.test(n)) { const s = Object.entries(D.day.srv).sort((a, b) => b[1][0] - a[1][0])[0]; return `${SM[s[0]].n} va adelante con ${copM(s[1][0])} en ventas y ${cop(s[1][1])} en propinas.`; }
  if (/agot|inventar|queda|stock|insumo|proveedor/.test(n)) { const r = runouts(); return r.length ? `Ojo con ${r.map(x => `${x.n.toLowerCase()} (hacia las ${fmtMin(x.at)})`).join(', ')}. Lo demás alcanza hasta el cierre.` : 'Todo alcanza hasta el cierre de cocina.'; }
  if (/cocina|demora|tard|espera/.test(n)) { const late = D.tickets.filter(t => mins(t.at) >= 15); return late.length ? `${late.map(t => t.label).join(', ')} ${plural(late.length, 'lleva', 'llevan')} más de 15 minutos en cocina.` : 'Ninguna comanda pasa de 15 minutos.'; }
  if (/plato|mas vendid|top|pide/.test(n)) { const top = Object.entries(D.day.top).filter(([p]) => PM[p]).sort((a, b) => b[1] - a[1]).slice(0, 3); return `Lo más vendido hoy: ${top.map(([p, q]) => `${PM[p].n.toLowerCase()} (${q})`).join(', ')}.`; }
  if (/vend|venta|cuanto|llevamos|vamos|plata/.test(n)) return `Llevas ${copM(k.sales)} en ${D.day.bills} cuentas, con ticket promedio de ${cop(k.avg)}. Vas ${k.vsLw >= 0 ? `${k.vsLw}% arriba` : `${-k.vsLw}% abajo`} de la semana pasada a esta hora.`;
  return 'Puedo responder sobre ventas, lo más vendido, márgenes, propinas, meseros, inventario y tiempos de cocina.';
}
const ansHtml = () => `<div class="ans"><b>${esc(U.ask.q)}</b>${esc(U.ask.a)}</div>`;
function vPulso() {
  const k = kpis(), tipRate = Math.round(D.day.yes / Math.max(1, D.day.asked) * 100), up = k.vsLw >= 0;
  const top = Object.entries(D.day.top).filter(([p]) => PM[p]).sort((a, b) => b[1] - a[1]).slice(0, 6), tmax = top.length ? top[0][1] : 1;
  const chName = { salon: 'Salón', wa: 'WhatsApp', rappi: 'Rappi', didi: 'DiDi Food', web: 'Para llevar' };
  const chs = Object.entries(D.day.chan).sort((a, b) => b[1] - a[1]), cmax = chs[0][1] || 1;
  const srv = Object.entries(D.day.srv).sort((a, b) => b[1][0] - a[1][0]), smax = srv[0][1][0] || 1;
  const cop3 = insights().filter(x => ['late', 'bday', 'stock', 'res'].includes(x.k)).slice(0, 4);
  return `<section class="pulso"><header class="phead"><h2>${up ? `Vas ${k.vsLw}% arriba de la semana pasada a esta hora` : `Vas ${-k.vsLw}% abajo de la semana pasada a esta hora`}</h2><p class="sub">Ventas acumuladas desde el mediodía, comparadas con el mismo día de la semana pasada.</p></header>
  <div class="krow">${stat('Ventas hoy', copM(k.sales), `${up ? '+' : ''}${k.vsLw}% vs. semana pasada`, up ? 'up' : 'dn')}${stat('Cuentas', D.day.bills, `${D.day.covers} personas atendidas`)}${stat('Ticket promedio', cop(k.avg), 'Por cuenta')}${stat('Propinas registradas', cop(D.day.tips), `${tipRate}% de las mesas la aceptó`)}${stat('Food cost', fcDay() + '%', 'Insumos sobre ventas')}</div>
  <div class="pg1"><div class="panel"><div class="ph3"><h3>Ventas acumuladas de hoy</h3><div class="lgd"><span><i></i>Hoy</span><span><i class="b"></i>Semana pasada</span></div></div><div class="fig" id="chart" role="img" aria-label="Ventas acumuladas: hoy ${copM(k.sales)}; la semana pasada a esta hora ${copM(k.lwNow)}"></div></div>
  <div class="panel copi"><h3>Copiloto</h3><ul class="att">${cop3.length ? cop3.map(attItem).join('') : '<li style="--c:var(--mint)"><span class="d"></span><div><b>Todo en orden</b></div></li>'}</ul><form class="ask" id="askf" autocomplete="off"><label class="sr" for="askq">Pregúntale al copiloto</label><input id="askq" placeholder="Ej.: ¿qué plato deja más margen?"><button class="btn pri sm" type="submit">Preguntar</button></form><div id="ans">${U.ask ? ansHtml() : ''}</div><p class="fine">Responde con los datos de este servicio.</p></div></div>
  <div class="pg2"><div class="panel"><h3>Lo más vendido</h3><ul class="bars">${top.map(([p, q]) => bar(PM[p].n, String(q), q / tmax, CM[PM[p].c].c)).join('')}</ul></div><div class="panel"><h3>Ventas por canal</h3><ul class="bars">${chs.map(([c, v]) => bar(chName[c] || c, copM(v), v / cmax)).join('')}</ul></div><div class="panel"><h3>Meseros</h3><ul class="bars">${srv.map(([s, [v, tp]]) => bar(SM[s] ? SM[s].n : s, `${copM(v)}<small>Propinas ${cop(tp)}</small>`, v / smax, 'var(--saffron)')).join('')}</ul></div></div>
  <div class="pg3"><div class="panel"><h3>Movimientos sensibles</h3><p class="sub" style="margin-bottom:8px">Anulaciones, cortesías, reaperturas y cierres, con quién y a qué hora.</p><ul class="aud">${D.audit.slice(0, 6).map(a => `<li><time>${clockLabel(a.at)}</time><div><b>${esc(a.who)}</b> ${esc(a.tx.charAt(0).toLowerCase() + a.tx.slice(1))}<small>${esc(a.why)}</small></div></li>`).join('')}</ul></div>
  <div class="panel cier"><h3>Cierre de caja</h3><p>Cuentas el efectivo sin ver el valor esperado. Después Mise te muestra la diferencia.</p><button class="btn sf" data-a="cierre">Hacer cierre de caja</button></div></div></section>`;
}

/* ---------- ajustes ---------- */
const rc = (name, val, cur, t, s) => `<label class="rc"><input type="radio" name="${name}" value="${val}"${cur === val ? ' checked' : ''}><b>${t}</b><small>${s}</small></label>`;
const sw = (name, on, t, s) => `<label class="sw"><span><b>${t}</b><small>${s}</small></span><input type="checkbox" name="${name}"${on ? ' checked' : ''}></label>`;
function vAjustes() {
  const s = D.settings;
  return `<section class="aj"><form class="ajf" id="ajf" autocomplete="off"><header><h2>Ajustes del restaurante</h2><p class="sub" style="margin-top:8px">Fogón Laureles es un restaurante de ejemplo para esta demo.</p></header>
  <fieldset class="fs"><legend>Impuesto en la cuenta</legend>${rc('tax', 'inc', s.tax, 'Impoconsumo 8%', 'Restaurantes y bares. El precio de la carta lo incluye y la cuenta lo muestra aparte.')}${rc('tax', 'iva', s.tax, 'IVA 19%', 'Franquicias de restaurantes.')}${rc('tax', 'none', s.tax, 'No responsable', 'Negocios por debajo del tope de ingresos que fija la ley.')}</fieldset>
  <fieldset class="fs"><legend>Propina sugerida</legend><div class="range"><input type="range" id="tipr" min="0" max="10" step="1" value="${s.tip}" aria-label="Porcentaje de propina sugerida"><b class="num" id="tipv">${s.tip}%</b></div><p class="sub">La ley permite sugerir hasta el 10% y el cliente decide si la paga. Mise pregunta antes de cobrar y guarda la respuesta.</p></fieldset>
  <fieldset class="fs"><legend>Documento por defecto</legend>${rc('doc', 'pos', s.doc, 'Tiquete POS electrónico', 'Documento equivalente electrónico. Si el cliente pide factura, se cambia al cobrar.')}${rc('doc', 'fe', s.doc, 'Factura electrónica', 'Para negocios que facturan todas sus ventas.')}</fieldset>
  <fieldset class="fs"><legend>Operación</legend>${sw('offline', s.offline, 'Simular que se cae el internet', 'Sigues cobrando: las ventas y los documentos quedan en cola hasta que vuelva la conexión.')}${sw('sound', s.sound, 'Sonidos', 'Aviso cuando llegan comandas, pedidos y pagos.')}</fieldset>
  <fieldset class="fs"><legend>Demo</legend><div class="sw"><span><b>Reiniciar la demo</b><small>Vuelve al servicio de las 7:42 p. m. con las mesas de ejemplo.</small></span><button class="btn gh sm" type="button" data-a="reset">Reiniciar</button></div></fieldset></form></section>`;
}
function toggleOffline() {
  D.settings.offline = !D.settings.offline;
  if (D.settings.offline) { commit(); toast('Sin internet: sigues vendiendo. Las ventas y los documentos quedan en cola.', 'warn'); return; }
  const n = D.queue;
  if (!n) { commit(); toast('De vuelta en línea', 'ok'); return; }
  U.sync = true; commit();
  setTimeout(() => { D.queue = 0; U.sync = false; commit(); toast(`Conexión de vuelta: ${n} ${plural(n, 'documento enviado', 'documentos enviados')} y ventas sincronizadas`, 'ok'); }, 1700);
}

/* ---------- hojas ---------- */
function openSheet(html) {
  const host = $('#sheet'), was = !!host.firstElementChild;
  host.innerHTML = `<div class="sh${was ? ' stay' : ''}" data-a="shbg"><div class="card" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`;
  if (!was) { const c = $('#sheet .card'); if (c) c.focus({ preventScroll: true }); }
}
function closeSheet() {
  if (NS) { clearInterval(NS.timer); try { if (NS.rec) NS.rec.stop(); } catch (e) {} }
  $('#sheet').innerHTML = ''; SS = MS = NS = CS = PEND = null;
}
function seatGuestChips() {
  const list = SS.q ? GUESTS.filter(g => norm(g.n).includes(norm(SS.q))) : GUESTS.slice(0, 5);
  const all = SS.guest && !list.some(g => g.id === SS.guest) ? [GM[SS.guest], ...list] : list;
  return `<button data-a="ssgu" data-id="" aria-pressed="${!SS.guest}">Sin registrar</button>` + all.map(g => `<button data-a="ssgu" data-id="${g.id}" aria-pressed="${SS.guest === g.id}">${esc(g.n)}${g.al.length ? ' <em>Alergia</em>' : ''}</button>`).join('');
}
function seatSheet(id, pre = {}) {
  const t = tab(id);
  SS = { tid: id, g: pre.g || Math.min(2, SH[t.shape].seats), sv: pre.sv || 'ju', guest: pre.guest !== undefined ? pre.guest : U.pendingGuest || null, q: '' };
  renderSeat();
}
function renderSeat() {
  const t = tab(SS.tid), sh = SH[t.shape], max = sh.seats + (t.shape === 'st' ? 0 : 2);
  openSheet(`<h2 class="shh">Sentar en la mesa ${t.n}</h2><p class="shp">${zoneName(t.zone)}, ${sh.seats} ${plural(sh.seats, 'puesto', 'puestos')}</p>
  <div class="fld"><span>Personas</span><div class="chips">${range(1, max).map(n => `<button data-a="ssg" data-id="${n}" aria-pressed="${SS.g === n}">${n}</button>`).join('')}</div></div>
  <div class="fld"><span>Mesero</span><div class="chips">${SERVERS.map(s => `<button data-a="sssv" data-id="${s.id}" aria-pressed="${SS.sv === s.id}">${s.n}</button>`).join('')}</div></div>
  <div class="fld"><span>Cliente</span><div class="chips" id="ssgl">${seatGuestChips()}</div><input id="ssq" type="search" placeholder="Buscar otro cliente" autocomplete="off" value="${esc(SS.q)}" aria-label="Buscar cliente"></div>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="ssgo">Abrir mesa</button></div>`);
}
function resSheet(id) {
  const t = tab(id), r = D.res.find(x => x.table === id), g = r && r.guest && GM[r.guest];
  openSheet(`<h2 class="shh">Mesa ${t.n} reservada</h2><p class="shp">${r ? `${esc(r.name)}, ${r.people} personas, ${clockLabel(r.at)}` : 'Reserva sin datos'}</p>${g && g.al.length ? `<p><span class="tape red">Alergia: ${esc(g.al.join(', '))}</span></p>` : ''}${g ? `<p class="sub">${esc(g.pref)}</p>` : ''}
  <div class="shact"><button class="btn gh" data-a="resfree" data-id="${id}">Liberar la mesa</button><button class="btn pri" data-a="resseat" data-id="${id}">Llegaron, sentar ahora</button></div>`);
}
function modSheet(pid, rect) { MS = { pid, sel: {}, sin: [], note: '', qty: 1, seat: U.seat, rect }; renderMods(); }
function renderMods() {
  const p = PM[MS.pid], t = tab(U.table), mods = p.m || [], ready = mods.every(k => MS.sel[k]), hit = allergyHit(p.id, t.guest);
  const missing = mods.filter(k => !MS.sel[k]).map(k => MODS[k].name.toLowerCase());
  openSheet(`<h2 class="shh">${esc(p.n)}</h2><p class="shp">${cop(p.p)}${p.al.length ? `. Contiene ${esc(p.al.join(', '))}` : ''}</p>${hit.length ? `<p><span class="tape red">Alergia en la mesa: ${esc(hit.join(', '))}</span></p>` : ''}
  ${mods.map(k => `<div class="fld"><span>${MODS[k].name}</span><div class="chips">${MODS[k].opts.map(o => `<button data-a="mopt" data-k="${k}" data-id="${esc(o)}" aria-pressed="${MS.sel[k] === o}">${o}</button>`).join('')}</div></div>`).join('')}
  ${p.sin ? `<div class="fld"><span>Quitar</span><div class="chips">${p.sin.map(o => `<button data-a="msin" data-id="${esc(o)}" aria-pressed="${MS.sin.includes(o)}">Sin ${o.toLowerCase()}</button>`).join('')}</div></div>` : ''}
  <label class="fld"><span>Nota para cocina</span><input id="mnote" placeholder="Ej.: salsa aparte" maxlength="60" value="${esc(MS.note)}" autocomplete="off"></label>
  <div class="row2"><div class="fld"><span>Para</span><div class="chips">${[0, ...range(1, t.g)].map(s => `<button data-a="mseat" data-id="${s}" aria-pressed="${MS.seat === s}">${s || 'La mesa'}</button>`).join('')}</div></div><div class="fld"><span>Cantidad</span><div class="stp"><button data-a="mq" data-id="-1" aria-label="Menos">−</button><b class="num">${MS.qty}</b><button data-a="mq" data-id="1" aria-label="Más">+</button></div></div></div>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="madd"${ready ? '' : ' disabled'}>${ready ? `Agregar ${cop(p.p * MS.qty)}` : `Elige ${missing.join(' y ')}`}</button></div>`);
}
function allergySheet(pid, opt, rect, hit) {
  const g = GM[tab(U.table).guest];
  PEND = { pid, opt, rect };
  openSheet(`<h2 class="shh">Alergia en la mesa</h2><p class="shp">${esc(g.n)} tiene registrada alergia a ${esc(hit.join(', '))}, y ${esc(PM[pid].n.toLowerCase())} lo contiene.</p><p class="sub">Si lo agregas, la comanda sale a cocina marcada con la alergia.</p><div class="shact"><button class="btn gh" data-a="sclose">No agregar</button><button class="btn bad" data-a="alok">Agregar igual</button></div>`);
}
function voidSheet(u) {
  const o = D.orders[U.table], it = o && o.items.find(i => i.uid === u); if (!it) return;
  openSheet(`<h2 class="shh">Anular ${it.qty} ${esc(PM[it.pid].n)}</h2><p class="shp">Ya salió a cocina. La anulación queda registrada con el nombre del mesero y la hora.</p><div class="fld"><span>Motivo</span><div class="chips col">${['Error de digitación', 'El cliente cambió de opinión', 'Se acabó el producto', 'Demora en cocina'].map(r => `<button data-a="vgo" data-id="${esc(r)}" data-u="${u}">${r}</button>`).join('')}</div></div><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button></div>`);
}
function moveSheet() {
  const t = tab(U.table), free = D.tables.filter(x => x.st === 'free');
  openSheet(`<h2 class="shh">Mover la mesa ${t.n}</h2><p class="shp">La cuenta, las comandas y el tiempo pasan a la mesa nueva.</p><div class="chips">${free.length ? free.map(f => `<button data-a="mvgo" data-id="${f.id}">Mesa ${f.n}<em style="color:var(--ink2)">${zoneName(f.zone)}</em></button>`).join('') : '<p class="sub">No hay mesas libres.</p>'}</div><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button></div>`);
}
function linkSheet() {
  const t = tab(U.table);
  openSheet(`<h2 class="shh">Asociar cliente a la mesa ${t.n}</h2><p class="shp">Así ves sus alergias y gustos, y la visita queda en su historial.</p><div class="chips col">${GUESTS.map(g => `<button data-a="linkgo" data-id="${g.id}">${esc(g.n)}${g.al.length ? ` <em>Alergia: ${esc(g.al.join(', '))}</em>` : ''}</button>`).join('')}</div><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button></div>`);
}
function precuenta() {
  const t = tab(U.table); if (!t) return;
  const b = billOf(t.id), tipSug = r100(b.base * D.settings.tip / 100);
  if (t.st === 'seated') { t.st = 'bill'; t.billAt = now(); feed('bill', `Mesa ${t.n} pidió la cuenta`); }
  commit();
  openSheet(`<h2 class="shh">Pre-cuenta de la mesa ${t.n}</h2><div class="mpaper">${b.items.map(i => `<div class="rr"><span>${i.qty} ${esc(PM[i.pid].n)}</span><span class="num">${i.price === 0 ? 'Cortesía' : cop(i.price * i.qty)}</span></div>`).join('')}${b.rate ? `<div class="rr s"><span>Base</span><span class="num">${cop(b.base)}</span></div><div class="rr s"><span>${taxName()}</span><span class="num">${cop(b.tax)}</span></div>` : ''}<div class="rr t"><span>Consumo</span><span class="num">${cop(b.T)}</span></div>${D.settings.tip ? `<div class="rr s"><span>Propina voluntaria sugerida, ${D.settings.tip}%</span><span class="num">${cop(tipSug)}</span></div><p>La propina es voluntaria: el cliente decide si la incluye y cuánto.</p>` : ''}</div><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button><button class="btn sf" data-a="checkout">Cobrar</button></div>`);
}
function cierreSheet() { CS = { step: 1, counted: '' }; renderCierre(); }
function renderCierre() {
  const exp = 200000 + D.day.cash;
  if (CS.step === 1) { openSheet(`<h2 class="shh">Cierre de caja</h2><p class="shp">Cuenta el efectivo del cajón y escribe el total. Después te mostramos cuánto debería haber.</p><label class="fld"><span>Efectivo contado</span><input id="cnt" inputmode="numeric" placeholder="Ej.: 1440000" value="${esc(CS.counted)}" autocomplete="off"></label><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="cierre2">Comparar</button></div>`); return; }
  const c = +CS.counted || 0, d = c - exp;
  openSheet(`<h2 class="shh">${d === 0 ? 'La caja cuadra' : d > 0 ? `Sobran ${cop(d)}` : `Faltan ${cop(-d)}`}</h2><div class="dets">${det('Esperado', cop(exp))}${det('Contado', cop(c))}${det('Diferencia', cop(d))}</div><p class="sub">El esperado suma la base de $200.000 y las ventas en efectivo de hoy.</p><div class="shact"><button class="btn gh" data-a="cierre1">Volver a contar</button><button class="btn pri" data-a="cierregu">Guardar cierre</button></div>`);
}
function copyText(tx, ok) {
  const fb = () => { openSheet(`<h2 class="shh">Copia el texto</h2><p class="shp">Selecciónalo y cópialo con ${isMac ? '⌘' : 'Ctrl'}+C.</p><textarea id="cpy" class="waq" rows="8">${esc(tx)}</textarea><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button></div>`); const ta = $('#cpy'); if (ta) { ta.focus(); ta.select(); } };
  try { if (!navigator.clipboard) { fb(); return; } navigator.clipboard.writeText(tx).then(() => toast(ok, 'ok'), fb); } catch (e) { fb(); }
}

/* ---------- comanda escrita ---------- */
const ALIAS = PRODUCTS.flatMap(p => p.a.map(a => ({ pid: p.id, a: norm(a) }))).sort((x, y) => y.a.length - x.a.length);
function applyAfter(item, after) {
  const sm = after.match(/ (?:puesto|silla|asiento) (\d+|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho) /);
  if (sm) item.seat = /^\d+$/.test(sm[1]) ? +sm[1] : NUMW[sm[1]];
  [...after.matchAll(/ sin ([a-zñ]+)/g)].map(m => 'Sin ' + m[1]).forEach(x => { if (!item.mods.includes(x)) item.mods.push(x); });
}
function parseOrder(text) {
  const s = ' ' + norm(text).replace(/3\/4/g, 'tres cuartos').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const hits = [];
  for (const { pid, a } of ALIAS) {
    let from = 0, i;
    while ((i = s.indexOf(' ' + a + ' ', from)) !== -1) { const st = i + 1, en = st + a.length; if (!hits.some(h => st < h.en && en > h.st)) hits.push({ pid, st, en }); from = i + 1; }
  }
  hits.sort((x, y) => x.st - y.st);
  const out = [];
  hits.forEach((h, k) => {
    const gap = s.slice(k ? hits[k - 1].en : 0, h.st), after = ' ' + s.slice(h.en, k < hits.length - 1 ? hits[k + 1].st : s.length) + ' ';
    const prev = out[out.length - 1];
    const side = MODS.side.opts.find(o => norm(o).split(' ')[0] === norm(PM[h.pid].n).split(' ')[0]);
    if (prev && prev.needSide && side && /\bcon\s*$/.test(gap)) { prev.mods.push(side); prev.needSide = false; applyAfter(prev, after); return; }
    const toks = gap.trim().split(' ').filter(Boolean), last = toks[toks.length - 1];
    const qty = last && /^\d+$/.test(last) ? +last : last && NUMW[last] ? NUMW[last] : 1;
    const p = PM[h.pid], item = { pid: h.pid, qty: clamp(qty, 1, 20), mods: [], seat: 0, warn: [], needSide: !!(p.m && p.m.includes('side')) };
    (p.m || []).forEach(key => { if (key === 'side') return; const opt = MODS[key].opts.find(o => after.includes(' ' + norm(o) + ' ')); if (opt) item.mods.push(opt); });
    if (item.needSide) { const opt = MODS.side.opts.find(o => after.includes(norm(o))) || (/ francesa | papas fritas /.test(after) ? 'Papa francesa' : / criolla /.test(after) ? 'Papa criolla' : null); if (opt) { item.mods.push(opt); item.needSide = false; } }
    applyAfter(item, after);
    out.push(item);
  });
  out.forEach(it => { (PM[it.pid].m || []).forEach(key => { if (!MODS[key].opts.some(o => it.mods.includes(o))) it.warn.push(MODS[key].name.toLowerCase()); }); delete it.needSide; });
  return out;
}
function nlPreview() {
  if (!NS.text.trim()) return '<p class="fine">Mise reconoce platos, cantidades, términos, lo que va “sin…” y el puesto.</p>';
  if (!NS.parsed.length) return '<p class="fine">No reconocí platos de la carta. Prueba con “dos bandejas y una limonada de coco”.</p>';
  const t = tab(U.table);
  return `<ul class="nlp">${NS.parsed.map(it => { const hit = allergyHit(it.pid, t && t.guest), av = avail(it.pid); return `<li><span class="q num">${it.qty}×</span><div><b>${esc(PM[it.pid].n)}</b>${it.seat ? ` <span class="chip">Puesto ${it.seat}</span>` : ''}<div class="notes">${hit.map(h => `<span class="tape red">Alergia: ${esc(h)}</span>`).join('')}${it.mods.map(m => `<span class="tape">${esc(m)}</span>`).join('')}${it.warn.map(w => `<span class="tape warn">Falta ${esc(w)}</span>`).join('')}${av < it.qty ? `<span class="tape red">Quedan ${av}</span>` : ''}</div></div></li>`; }).join('')}</ul>`;
}
function updNl() { const b = $('#nladd'); if (!b || !NS) return; const n = sum(NS.parsed, x => x.qty); b.disabled = !n; b.textContent = NS.ack ? 'Agregar con la alergia marcada' : n ? `Agregar ${n} a la cuenta` : 'Agregar a la cuenta'; }
function refreshNl() { if (!NS) return; NS.parsed = parseOrder(NS.text); NS.ack = false; const p = $('#nlp'); if (p) p.innerHTML = nlPreview(); updNl(); }
function nlSheet() {
  if (!tab(U.table)) return;
  NS = { text: '', parsed: [], ack: false, rec: null, timer: null };
  const t = tab(U.table);
  openSheet(`<h2 class="shh">Comanda para la mesa ${t.n}</h2><p class="shp">Escríbela como la dirías en voz alta.</p>
  <div class="nlrow"><textarea id="nlt" rows="3" placeholder="Ej.: dos bandejas paisas y un churrasco término medio con patacón para el puesto 2" aria-label="Comanda"></textarea>${SR ? '<button class="mic" id="micb" data-a="mic" aria-pressed="false" aria-label="Dictar con el micrófono"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>' : ''}</div>
  <div class="fld"><span>Prueba un ejemplo</span><div class="chips ex">${EXAMPLES.map((e, i) => `<button data-a="nlex" data-id="${i}">${esc(e)}</button>`).join('')}</div></div>
  <div id="nlp">${nlPreview()}</div>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" id="nladd" data-a="nladd" disabled>Agregar a la cuenta</button></div>`);
  setTimeout(() => { const ta = $('#nlt'); if (ta) ta.focus(); }, 60);
}

/* ---------- cobro ---------- */
function billOf(tid) { const items = liveItems(D.orders[tid]), T = sum(items, i => i.price * i.qty), rate = taxRate(), base = Math.round(T / (1 + rate)); return { items, T, rate, base, tax: T - base }; }
const seatList = items => [...new Set(items.filter(i => i.seat > 0).map(i => i.seat))].sort((a, b) => a - b);
function seatShare(c, s) {
  const seats = seatList(c.items); if (!seats.length) return c.remaining;
  const unpaid = seats.filter(x => !CO.seatsPaid.includes(x));
  if (unpaid.length === 1 && unpaid[0] === s) return c.remaining;
  const shared = sum(c.items.filter(i => !i.seat), i => i.price * i.qty), own = sum(c.items.filter(i => i.seat === s), i => i.price * i.qty);
  return Math.min(c.remaining, Math.round((own + shared / seats.length) / c.T * c.total / 100) * 100);
}
function coCalc() {
  const b = billOf(CO.tid), tipPct = D.settings.tip, tipSug = r100(b.base * tipPct / 100);
  const tip = CO.tip === 'yes' ? tipSug : CO.tip === 'custom' ? Math.max(0, Math.round(+CO.tipCustom || 0)) : 0;
  const total = b.T + tip, paid = sum(CO.payments, p => p.amount), remaining = Math.max(0, total - paid);
  const c = { ...b, tipPct, tipSug, tip, total, paid, remaining, due: remaining };
  if (CO.mode === 'equal') { const left = CO.parts - CO.partsPaid; c.due = left <= 1 ? remaining : Math.min(remaining, Math.ceil(total / CO.parts / 100) * 100); }
  if (CO.mode === 'seat') c.due = CO.seat == null ? 0 : seatShare(c, CO.seat);
  return c;
}
function payReady(c) {
  if (CO.tip == null || CO.busy || c.due <= 0) return false;
  if (CO.method === 'cash' && CO.cashIn && +CO.cashIn < c.due) return false;
  if (CO.doc === 'fe' && !(CO.buyer.id && CO.buyer.name && /\S+@\S+\.\S+/.test(CO.buyer.mail))) return false;
  return true;
}
function payLabel(c) {
  if (CO.tip == null) return 'Primero pregunta por la propina';
  if (CO.mode === 'seat' && CO.seat == null) return 'Elige el puesto que paga';
  if (CO.busy) return 'Esperando el pago…';
  if (CO.doc === 'fe' && !(CO.buyer.id && CO.buyer.name && /\S+@\S+\.\S+/.test(CO.buyer.mail))) return 'Completa los datos de la factura';
  if (CO.method === 'cash' && CO.cashIn && +CO.cashIn < c.due) return 'El efectivo recibido no alcanza';
  return `Cobrar ${cop(c.due)} ${{ cash: 'en efectivo', card: 'con tarjeta', breb: 'con Bre-B' }[CO.method]}`;
}
function hashHex(s, n) {
  let h = 2166136261, out = '';
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  let x = (h >>> 0) || 1;
  while (out.length < n) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; out += x.toString(16).padStart(8, '0'); }
  return out.slice(0, n);
}
function qrSvg(seedTx, n) {
  let s = (parseInt(hashHex(String(seedTx), 8), 16) % 2147483646) + 1;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const inF = (x, y) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inF(x, y) && rnd() < 0.47) d += `M${x} ${y}h1v1h-1z`;
  const f = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="currentColor"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="currentColor"/>`;
  return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Código QR de demostración"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="currentColor"/>${f(0, 0)}${f(n - 7, 0)}${f(0, n - 7)}</svg>`;
}
const IC = {
  cash: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6 15h4"/></svg>',
  qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3M14 21h1"/></svg>',
};
const buyerFields = () => `<div class="buyer"><input data-b="id" inputmode="numeric" placeholder="Cédula o NIT" value="${esc(CO.buyer.id)}" aria-label="Cédula o NIT" autocomplete="off"><input data-b="name" placeholder="Nombre o razón social" value="${esc(CO.buyer.name)}" aria-label="Nombre o razón social" autocomplete="off"><input class="w" data-b="mail" type="email" placeholder="Correo para la factura" value="${esc(CO.buyer.mail)}" aria-label="Correo" autocomplete="off"></div>`;
function methodPanel(c) {
  if (CO.method === 'cash') {
    const rec = +CO.cashIn || 0, ch = rec - c.due;
    const qs = [...new Set([Math.ceil(c.due / 10000) * 10000, 50000, 100000, 200000].filter(v => v > c.due))].sort((a, b) => a - b).slice(0, 3);
    return `<label class="fld2" style="margin:0"><span>Recibido en efectivo</span><input id="cash" inputmode="numeric" placeholder="${grp(c.due)}" value="${CO.cashIn ? grp(+CO.cashIn) : ''}" autocomplete="off"></label><div class="quick"><button data-a="cocash" data-id="exact">Exacto</button>${qs.map(v => `<button data-a="cocash" data-id="${v}">${cop(v)}</button>`).join('')}</div><div class="change"><span>Cambio</span><b data-co="change" class="num${rec && ch < 0 ? ' bad' : ''}">${rec ? (ch >= 0 ? cop(ch) : `Faltan ${cop(-ch)}`) : '$0'}</b></div>`;
  }
  if (CO.method === 'card') return CO.busy === 'card' ? '<div class="wait"><span class="spin"></span>Acerca, inserta o desliza la tarjeta en el datáfono.</div>' : '<p class="sub">El valor se envía al datáfono conectado. El pago queda conciliado en esta cuenta, sin digitar el monto.</p>';
  return `<div class="qrbox">${qrSvg('breb' + CO.tid + c.due, 25)}<div>${CO.busy === 'breb' ? '<p class="wait"><span class="spin"></span>Esperando el pago…</p>' : `<p><b>${cop(c.due)} con Bre-B</b>El cliente escanea con la app de su banco o billetera y el pago llega al instante.</p>`}<p class="fine">QR de demostración.</p></div></div>`;
}
function renderCO(first) {
  const host = $('#co');
  if (!CO) { host.innerHTML = ''; return; }
  if (CO.done) { host.innerHTML = coDone(); return; }
  const t = tab(CO.tid);
  if (!t || !D.orders[t.id]) { CO = null; host.innerHTML = ''; return; }
  const c = coCalc(), seats = seatList(c.items), g = t.guest && GM[t.guest], lock = CO.payments.length > 0;
  host.innerHTML = `<div class="co${first ? '' : ' stay'}" data-a="cobg"><div class="cobox" role="dialog" aria-modal="true" aria-labelledby="coh">
  <section class="cocol bill"><div class="coh"><div><h2 id="coh">Cobrar mesa ${t.n}</h2><p class="sub">${t.g} ${plural(t.g, 'persona', 'personas')}, atendió ${esc(SM[t.sv] ? SM[t.sv].n : 'caja')}${g ? `, ${esc(g.n)}` : ''}</p></div><button class="x" data-a="coclose" aria-label="Cerrar">×</button></div>
    <div class="seg wide" role="group" aria-label="Forma de dividir">${[['one', 'Una cuenta'], ['equal', 'Partes iguales'], ['seat', 'Por puesto']].map(([m, l]) => `<button data-a="comode" data-id="${m}" aria-pressed="${CO.mode === m}"${(m === 'seat' && !seats.length) || (lock && CO.mode !== m) ? ' disabled' : ''}>${l}</button>`).join('')}</div>
    ${CO.mode === 'equal' ? `<div class="parts"><span>Entre</span><div class="stp"><button data-a="coparts" data-id="-1"${lock ? ' disabled' : ''} aria-label="Menos personas">−</button><b class="num">${CO.parts}</b><button data-a="coparts" data-id="1"${lock ? ' disabled' : ''} aria-label="Más personas">+</button></div><span>personas, unos ${cop(Math.ceil(c.total / CO.parts / 100) * 100)} cada una</span>${CO.partsPaid ? `<span class="chip ok">${CO.partsPaid} de ${CO.parts} pagadas</span>` : ''}</div>` : ''}
    ${CO.mode === 'seat' ? `<div class="seatpay">${seats.map(s => { const paid = CO.seatsPaid.includes(s); return `<button data-a="coseat" data-id="${s}" aria-pressed="${CO.seat === s}"${paid ? ' disabled' : ''}><b>Puesto ${s}</b><span class="num">${paid ? 'Pagado' : cop(seatShare(c, s))}</span></button>`; }).join('')}</div>` : ''}
    <ul class="coit">${c.items.map(i => `<li><span class="num">${i.qty}</span><span>${esc(PM[i.pid].n)}${i.seat ? `<em>puesto ${i.seat}</em>` : ''}</span><span class="num">${i.price === 0 ? 'Cortesía' : cop(i.price * i.qty)}</span></li>`).join('')}</ul>
    <dl class="sum"><div><dt>Consumo</dt><dd>${cop(c.T)}</dd></div>${c.rate ? `<div class="s2"><dt>Base</dt><dd>${cop(c.base)}</dd></div><div class="s2"><dt>${taxName()}</dt><dd>${cop(c.tax)}</dd></div>` : ''}<div><dt>Propina voluntaria</dt><dd data-co="tip">${CO.tip == null ? 'Por preguntar' : cop(c.tip)}</dd></div>${c.paid ? `<div class="s2"><dt>Ya pagado</dt><dd>${cop(c.paid)}</dd></div>` : ''}<div class="tot"><dt>Total</dt><dd data-co="total">${cop(c.total)}</dd></div></dl></section>
  <section class="cocol pay"><div class="tipq${CO.tip == null ? ' need' : ''}"><h3>¿El cliente quiere incluir la propina?</h3><p>Sugerida: ${c.tipPct}% de la base, ${cop(c.tipSug)}. Es voluntaria y su respuesta queda registrada.</p><div class="tipb">${c.tipPct ? `<button data-a="cotip" data-id="yes" aria-pressed="${CO.tip === 'yes'}"${lock ? ' disabled' : ''}>Sí, ${c.tipPct}%</button>` : ''}<button data-a="cotip" data-id="custom" aria-pressed="${CO.tip === 'custom'}"${lock ? ' disabled' : ''}>Otro valor</button><button data-a="cotip" data-id="no" aria-pressed="${CO.tip === 'no'}"${lock ? ' disabled' : ''}>No incluir</button></div>${CO.tip === 'custom' ? `<label class="fld2"><span>Valor de la propina</span><input id="tipc" inputmode="numeric" value="${esc(CO.tipCustom)}" placeholder="Ej.: 15000" autocomplete="off"${lock ? ' disabled' : ''}></label>` : ''}</div>
    <div class="due"><span>${CO.mode === 'one' ? 'Cobrar' : 'Cobrar ahora'}</span><b class="num" data-co="due">${cop(c.due)}</b></div>
    <div class="meth" role="group" aria-label="Medio de pago">${[['cash', 'Efectivo', IC.cash], ['card', 'Tarjeta', IC.card], ['breb', 'Bre-B', IC.qr]].map(([m, l, ic]) => `<button data-a="comethod" data-id="${m}" aria-pressed="${CO.method === m}">${ic}<span>${l}</span></button>`).join('')}</div>
    <div class="mp">${methodPanel(c)}</div>
    <div class="docsel"><span class="lbl">Documento</span><div class="seg wide" role="group" aria-label="Documento">${[['pos', 'Tiquete POS electrónico'], ['fe', 'Factura electrónica']].map(([d, l]) => `<button data-a="codoc" data-id="${d}" aria-pressed="${CO.doc === d}">${l}</button>`).join('')}</div>${CO.doc === 'fe' ? buyerFields() : `<label class="ck"><input type="checkbox" id="coid"${CO.idBuyer ? ' checked' : ''}> Identificar al comprador, para que pueda soportar costos y deducciones</label>${CO.idBuyer ? buyerFields() : ''}`}</div>
    <div class="cofoot"><label class="ck"><input type="checkbox" id="cowa"${CO.wa ? ' checked' : ''}> Enviar el comprobante por WhatsApp${g ? ` al ${esc(g.ph)}` : ''}</label>
    <button class="btn pri copay" data-a="copay" data-co="paybtn"${payReady(c) ? '' : ' disabled'}>${payLabel(c)}</button></div></section></div></div>`;
}
function coRefresh() {
  if (!CO || CO.done) return;
  const c = coCalc(), set = (k, v) => { const el = $(`#co [data-co="${k}"]`); if (el) el.textContent = v; };
  set('tip', CO.tip == null ? 'Por preguntar' : cop(c.tip)); set('total', cop(c.total)); set('due', cop(c.due));
  const ch = $('#co [data-co="change"]');
  if (ch) { const rec = +CO.cashIn || 0, d = rec - c.due; ch.textContent = rec ? (d >= 0 ? cop(d) : `Faltan ${cop(-d)}`) : '$0'; ch.classList.toggle('bad', !!rec && d < 0); }
  const b = $('#co [data-co="paybtn"]'); if (b) { b.disabled = !payReady(c); b.textContent = payLabel(c); }
}
function openCheckout(tid) {
  const t = tab(tid || U.table); if (!t || !D.orders[t.id] || !liveItems(D.orders[t.id]).length) return;
  if (t.st === 'seated') { t.st = 'bill'; t.billAt = now(); feed('bill', `Mesa ${t.n} pidió la cuenta`); save(); }
  const g = t.guest && GM[t.guest];
  CO = { tid: t.id, mode: 'one', parts: clamp(t.g, 2, 6), partsPaid: 0, seatsPaid: [], seat: null, tip: null, tipCustom: '', method: 'cash', cashIn: '', doc: D.settings.doc, buyer: { id: '', name: g ? g.n : '', mail: '' }, idBuyer: false, wa: !!g, payments: [], busy: null, done: null };
  closeSheet(); renderCO(true); render();
}
function closeCO() {
  if (!CO) return;
  if (CO.done) { A.codone(); return; }
  if (CO.busy) return;
  if (CO.payments.length) { toast('Ya hay pagos registrados en esta cuenta: termina de cobrar.', 'warn'); return; }
  CO = null; $('#co').innerHTML = '';
}
function pay() {
  const c = coCalc(); if (!payReady(c)) return;
  const amt = c.due;
  if (CO.method === 'cash') { const rec = +CO.cashIn || amt; registerPay({ method: 'Efectivo', amount: amt, change: Math.max(0, rec - amt) }); return; }
  const m = CO.method; CO.busy = m; renderCO();
  setTimeout(() => { if (!CO || CO.busy !== m) return; CO.busy = null; registerPay(m === 'card' ? { method: 'Tarjeta', amount: amt, ref: '****4417' } : { method: 'Bre-B', amount: amt, ref: '' }); }, m === 'card' ? 1900 : 2700);
}
function registerPay(p) {
  if (!CO) return;
  CO.payments.push(p);
  if (CO.mode === 'equal') CO.partsPaid++;
  if (CO.mode === 'seat' && CO.seat != null) { CO.seatsPaid.push(CO.seat); CO.seat = null; }
  CO.cashIn = '';
  const c = coCalc();
  if (c.remaining <= 0) { finishSale(c); return; }
  beep('paid'); toast(`Pago registrado: ${cop(p.amount)} con ${mtx(p.method)}. Faltan ${cop(c.remaining)}`, 'ok');
  renderCO();
}
function finishSale(c) {
  const t = tab(CO.tid), type = CO.doc === 'fe' ? 'fe' : 'pos';
  const num = type === 'fe' ? `FE-${++D.seq.fe}` : `POS-${String(++D.seq.pos).padStart(5, '0')}`;
  const sale = { at: now(), tid: t.id, label: `Mesa ${t.n}`, T: c.T, base: c.base, tax: c.tax, rate: c.rate, tip: c.tip, total: c.total, pays: CO.payments.slice(), sv: t.sv, g: t.g, tipAsk: CO.tip, offline: D.settings.offline, wa: CO.wa, items: c.items.map(i => ({ pid: i.pid, qty: i.qty, price: i.price })), doc: { type, num, cude: hashHex(num + c.total + now(), 96), buyer: CO.doc === 'fe' || CO.idBuyer ? { ...CO.buyer } : null } };
  D.sales.unshift(sale); if (D.sales.length > 60) D.sales.length = 60;
  D.hist.today[clamp(hourIdx(now()), 0, 11)] += c.T;
  D.day.bills++; D.day.covers += t.g; D.day.asked++; if (c.tip > 0) D.day.yes++; D.day.tips += c.tip; D.day.chan.salon += c.T;
  const sv = D.day.srv[t.sv] || (D.day.srv[t.sv] = [0, 0]); sv[0] += c.T; sv[1] += c.tip;
  c.items.forEach(i => { D.day.top[i.pid] = (D.day.top[i.pid] || 0) + i.qty; });
  CO.payments.forEach(p => { if (p.method === 'Efectivo') D.day.cash += p.amount; });
  if (D.settings.offline) D.queue++;
  delete D.orders[t.id]; D.tickets = D.tickets.filter(k => k.tid !== t.id);
  Object.assign(t, { st: 'dirty', g: 0, sv: null, guest: null, seatedAt: null, billAt: null });
  feed('paid', `Mesa ${t.n} pagó ${cop(c.total)} con ${paySummary(sale.pays)}`);
  CO.done = sale; U.view = 'salon'; U.zone = t.zone; U.table = null; U.tkOpen = false;
  save(); render(); renderCO(); beep('paid');
}
function receipt(s) {
  const rn = s.rate === 0.08 ? 'Impoconsumo 8%' : s.rate === 0.19 ? 'IVA 19%' : '';
  return `<div class="rcpt"><p class="rh">FOGÓN LAURELES</p><p class="rcn">Restaurante de ejemplo, Medellín</p><p class="rcn">${s.doc.type === 'fe' ? 'Factura electrónica de venta' : 'Documento equivalente electrónico, tiquete POS'} ${s.doc.num}</p><p class="rcn">${clockLabel(s.at)}, ${esc(s.label)}, atendió ${esc(SM[s.sv] ? SM[s.sv].n : 'caja')}</p><hr>
  ${s.items.map(i => `<div class="rr"><span>${i.qty} ${esc(PM[i.pid].n)}</span><span>${i.price === 0 ? '0' : grp(i.price * i.qty)}</span></div>`).join('')}<hr>
  ${s.rate ? `<div class="rr"><span>Base</span><span>${grp(s.base)}</span></div><div class="rr"><span>${rn}</span><span>${grp(s.tax)}</span></div>` : ''}<div class="rr"><span>Consumo</span><span>${grp(s.T)}</span></div>${s.tip ? `<div class="rr"><span>Propina voluntaria</span><span>${grp(s.tip)}</span></div>` : ''}
  <div class="rr big"><span>Total</span><span>$${grp(s.total)}</span></div>${s.pays.map(p => `<div class="rr"><span>${esc(p.method)}${p.ref ? ' ' + esc(p.ref) : ''}</span><span>${grp(p.amount)}</span></div>`).join('')}<hr>
  <p class="rcn">Adquiriente: ${s.doc.buyer ? `${esc(s.doc.buyer.name || '')} ${esc(s.doc.buyer.id || '')}` : 'consumidor final'}</p><p class="rcn">${s.doc.type === 'fe' ? 'CUFE' : 'CUDE'} ${s.doc.cude.slice(0, 12)}…${s.doc.cude.slice(-8)}</p><div class="rq">${qrSvg(s.doc.cude, 21)}</div><p class="rcn">Demostración, sin validez ante la DIAN</p></div>`;
}
function coDone() {
  const s = CO.done, docName = s.doc.type === 'fe' ? 'Factura electrónica' : 'Tiquete POS electrónico';
  const change = sum(s.pays, p => p.change || 0);
  return `<div class="co stay"><div class="cobox done" role="dialog" aria-modal="true" aria-labelledby="coh"><section class="cocol okc"><div class="okm"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2 id="coh">${esc(s.label)} pagada</h2><p class="lead">${cop(s.total)} con ${paySummary(s.pays)}.</p>
  <ul class="facts"><li><span>Propina</span><b>${s.tip ? `${cop(s.tip)}, aceptada por el cliente` : s.tipAsk === 'no' ? 'El cliente prefirió no incluirla' : 'Sin propina'}</b></li><li><span>Documento</span><b>${docName} ${s.doc.num}</b></li><li><span>Estado</span><b>${s.offline ? 'En cola: se envía cuando vuelva la conexión' : 'Enviado para validación (simulado)'}</b></li>${s.wa ? '<li><span>Comprobante</span><b>Listo para enviar por WhatsApp</b></li>' : ''}${change ? `<li><span>Cambio</span><b>${cop(change)}</b></li>` : ''}</ul>
  <p class="fine">La mesa queda marcada por limpiar en el plano.</p><div class="acts"><button class="btn pri" data-a="codone">Volver al salón</button></div></section>
  <section class="cocol printer" aria-label="Comprobante impreso"><div class="slot"></div><div class="rcw">${receipt(s)}</div></section></div></div>`;
}

/* ---------- búsqueda ---------- */
function cmdItems(q) {
  const out = [], inOrder = U.view === 'order' && tab(U.table);
  VIEWS.forEach(v => out.push({ l: `Ir a ${v.n}`, h: 'Sección', k: v.n, run: () => go(v.id) }));
  D.tables.forEach(t => out.push({ l: `Mesa ${t.n}`, h: `${zoneName(t.zone)}, ${stateName(t)}`, k: `mesa ${t.n}`, run: () => openTable(t.id) }));
  GUESTS.forEach(g => out.push({ l: g.n, h: 'Cliente', k: g.n, run: () => { U.guest = g.id; go('clientes'); } }));
  PRODUCTS.forEach(p => out.push(inOrder ? { l: `Agregar ${p.n}`, h: cop(p.p), k: p.n + ' ' + p.a.join(' '), run: () => tapProduct(p.id, null) } : { l: `Receta de ${p.n}`, h: 'Inventario', k: p.n + ' ' + p.a.join(' '), run: () => { U.recipe = p.id; go('inv'); } }));
  out.push({ l: 'Hacer cierre de caja', h: 'Caja', k: 'cierre caja arqueo', run: () => { go('pulso'); cierreSheet(); } });
  out.push({ l: D.settings.offline ? 'Volver a estar en línea' : 'Simular que se cae el internet', h: 'Conexión', k: 'internet conexion offline red', run: toggleOffline });
  if (inOrder) out.push({ l: 'Escribir comanda', h: `Mesa ${tab(U.table).n}`, k: 'comanda escribir dictar voz', run: nlSheet });
  const qq = norm(q.trim());
  if (!qq) return out.filter(x => x.h === 'Sección' || (/^Mesa/.test(x.l) && /cuenta|ocupada/.test(x.h))).slice(0, 9);
  const sc = x => { const t = norm(x.l + ' ' + x.k), i = t.indexOf(qq); return i < 0 ? -1 : i === 0 ? 3 : t.includes(' ' + qq) ? 2 : 1; };
  return out.map(x => [x, sc(x)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([x]) => x);
}
function renderCmdList() {
  CMD.res = cmdItems(CMD.q);
  $('#cmdl').innerHTML = CMD.res.length ? CMD.res.map((r, i) => `<li role="option" aria-selected="${i === CMD.i}"><button data-a="cmdgo" data-id="${i}"><span>${esc(r.l)}</span><small>${esc(r.h)}</small></button></li>`).join('') : `<li class="none">Nada con “${esc(CMD.q)}”. Prueba con “mesa 4”, “bandeja” o “Laura”.</li>`;
}
function openCmd() {
  CMD = { q: '', i: 0, res: [] };
  $('#cmd').innerHTML = `<div class="cmdw" data-a="cmdbg"><div class="cmdb" role="dialog" aria-modal="true" aria-label="Buscar en Mise"><input id="cmdq" placeholder="Busca una mesa, un plato, un cliente o una acción" autocomplete="off" aria-label="Buscar"><ul class="cmdl" id="cmdl" role="listbox"></ul><p class="cmdf">Enter abre, las flechas mueven, Esc cierra</p></div></div>`;
  renderCmdList(); $('#cmdq').focus();
}
function closeCmd() { CMD = null; $('#cmd').innerHTML = ''; }
function runCmd(i) { const r = CMD && CMD.res[i]; closeCmd(); if (r) r.run(); }

/* ---------- avisos y sonido ---------- */
function toast(msg, tone = 'info', act) {
  const host = $('#toasts'), el = document.createElement('div');
  el.className = 'toast ' + tone;
  el.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-a="${act.a}" data-id="${act.id}">${esc(act.l)}</button>` : ''}`;
  host.appendChild(el);
  while (host.children.length > 3) host.firstElementChild.remove();
  setTimeout(() => { el.classList.add('bye'); setTimeout(() => el.remove(), 320); }, act ? 6500 : 4200);
}
function unlockAudio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
function beep(kind) {
  if (!D.settings.sound || !AC || AC.state !== 'running') return;
  try {
    const seq = { send: [660, 880], ready: [880, 1175], order: [740, 988, 740], paid: [523, 659, 784], alert: [587, 440] }[kind] || [660];
    seq.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + i * 0.12; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.1, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + 0.25); });
  } catch (e) {}
}

/* ---------- acciones ---------- */
const A = {
  go: id => go(id),
  zone: id => { U.zone = id; render(); },
  edit: () => { U.edit = !U.edit; render(); },
  table: id => openTable(id),
  cobrar: id => { const t = tab(id); if (!t) return; U.table = id; U.zone = t.zone; U.view = 'order'; render(); openCheckout(id); },
  pgcancel: () => { U.pendingGuest = null; render(); },
  bday: id => {
    const t = tab(id); if (!t || !t.guest) return;
    const o = D.orders[id] || (D.orders[id] = { items: [] });
    const it = { uid: uid(), pid: 'bre', qty: 1, seat: 0, mods: [], note: 'Con vela, cumpleaños', state: 'sent', sentAt: now(), price: 0 };
    o.items.push(it); useStock([it]);
    const k = { id: uid(), tid: id, label: `Mesa ${t.n}`, src: 'mesa', at: now(), items: [kItem(it)] };
    D.tickets.push(k); U.newTk.add(k.id); D.flags['bday_' + id] = 1;
    D.audit.unshift({ at: now(), who: 'Caja', tx: `Dio una cortesía: 1 Brevas con arequipe en la mesa ${t.n}`, why: `Cumpleaños de ${GM[t.guest].n}, sugerido por el copiloto` });
    feed('kds', `Mesa ${t.n}: postre de cumpleaños enviado a cocina`);
    commit(); toast('Postre de cumpleaños enviado a cocina, con vela', 'ok'); bumpBadge('kds'); beep('send');
  },
  cat: id => { U.cat = id; U.pq = ''; render(); const g = $('#pgrid'); if (g) g.scrollTop = 0; },
  seat: s => { U.seat = +s; render(); },
  prod: (id, el) => tapProduct(id, el.getBoundingClientRect()),
  qty: (id, el) => {
    const o = D.orders[U.table], it = o && o.items.find(i => i.uid === id); if (!it) return;
    const d = +el.dataset.d;
    if (d > 0 && avail(it.pid) < sum(o.items.filter(i => i.state === 'new' && i.pid === it.pid), i => i.qty) + 1) { toast(`No quedan más ${PM[it.pid].n}`, 'warn'); return; }
    it.qty += d; if (it.qty <= 0) o.items = o.items.filter(i => i !== it);
    commit();
  },
  void: id => voidSheet(id),
  vgo: (why, el) => {
    const o = D.orders[U.table], it = o && o.items.find(i => i.uid === el.dataset.u), t = tab(U.table); if (!it || !t) return;
    it.state = 'void';
    D.tickets.forEach(k => { k.items = k.items.filter(x => x.uid !== it.uid); });
    D.tickets = D.tickets.filter(k => k.items.length);
    D.audit.unshift({ at: now(), who: SM[t.sv] ? SM[t.sv].n : 'Caja', tx: `Anuló ${it.qty} ${PM[it.pid].n} en la mesa ${t.n}`, why });
    closeSheet(); commit(); toast('Anulación registrada en movimientos sensibles', 'ok');
  },
  send: () => sendKitchen(),
  precuenta: () => precuenta(),
  checkout: () => openCheckout(U.table),
  move: () => moveSheet(),
  mvgo: id => {
    const a = tab(U.table), b = tab(id); if (!a || !b || b.st !== 'free') return;
    Object.assign(b, { st: a.st, g: a.g, sv: a.sv, guest: a.guest, seatedAt: a.seatedAt, billAt: a.billAt });
    D.orders[b.id] = D.orders[a.id]; delete D.orders[a.id];
    D.tickets.forEach(k => { if (k.tid === a.id) { k.tid = b.id; k.label = `Mesa ${b.n}`; } });
    Object.assign(a, { st: 'dirty', g: 0, sv: null, guest: null, seatedAt: null, billAt: null });
    feed('seat', `La mesa ${a.n} pasó a la mesa ${b.n}`);
    U.table = b.id; U.zone = b.zone; U.pop = b.id;
    closeSheet(); commit(); toast(`Ahora es la mesa ${b.n}`, 'ok');
  },
  linkguest: () => linkSheet(),
  linkgo: id => { const t = tab(U.table); if (!t) return; t.guest = id; closeSheet(); commit(); const g = GM[id]; toast(g.al.length ? `Cliente asociado. Alergia: ${g.al.join(', ')}` : 'Cliente asociado a la mesa', g.al.length ? 'warn' : 'ok'); },
  tkopen: () => { U.tkOpen = true; const o = $('.order'); if (o) o.classList.add('tk-open'); },
  tkclose: () => { U.tkOpen = false; const o = $('.order'); if (o) o.classList.remove('tk-open'); },
  served: () => { const o = D.orders[U.table]; if (!o) return; o.items.forEach(i => { if (i.state === 'ready') i.state = 'served'; }); commit(); toast('Marcado como servido', 'ok'); },
  nl: () => nlSheet(),
  nlex: i => {
    if (!NS) return;
    const tx = EXAMPLES[+i], ta = $('#nlt'); if (!ta) return;
    clearInterval(NS.timer);
    let k = 0;
    const tm = setInterval(() => { if (!NS || NS.timer !== tm || !$('#nlt')) { clearInterval(tm); return; } k += 2; ta.value = tx.slice(0, k); NS.text = ta.value; refreshNl(); if (k >= tx.length) clearInterval(tm); }, reduced ? 1 : 24);
    NS.timer = tm;
  },
  nladd: () => {
    if (!NS || !NS.parsed.length) return;
    const t = tab(U.table); if (!t) return;
    if (!NS.ack && NS.parsed.some(it => allergyHit(it.pid, t.guest).length)) { NS.ack = true; updNl(); toast('Hay un plato con alergia de la mesa. Toca otra vez para agregarlo marcado.', 'warn'); return; }
    const o = D.orders[t.id] || (D.orders[t.id] = { items: [] }), fresh = [];
    let n = 0;
    NS.parsed.forEach(it => {
      const q = Math.min(it.qty, avail(it.pid) - sum(o.items.filter(i => i.state === 'new' && i.pid === it.pid), i => i.qty)); if (q < 1) return;
      const x = { uid: uid(), pid: it.pid, qty: q, seat: it.seat <= t.g ? it.seat : 0, mods: it.mods, note: it.warn.length ? `Confirmar ${it.warn.join(' y ')}` : '', state: 'new', sentAt: null, price: PM[it.pid].p };
      o.items.push(x); fresh.push(x.uid); n += q;
    });
    closeSheet(); U.fresh = fresh; commit();
    toast(n ? `${n} ${plural(n, 'ítem agregado', 'ítems agregados')} a la mesa ${t.n}` : 'No se agregó nada: revisa el inventario', n ? 'ok' : 'warn');
  },
  mic: () => {
    if (!NS) return;
    if (NS.rec) { try { NS.rec.stop(); } catch (e) {} return; }
    try {
      const r = new SR(); r.lang = 'es-CO'; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = e => { if (!NS) return; NS.text = [...e.results].map(x => x[0].transcript).join(' '); const ta = $('#nlt'); if (ta) ta.value = NS.text; refreshNl(); };
      r.onerror = e => { toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'El micrófono está bloqueado en esta vista. Escribe la comanda.' : 'No se pudo dictar. Escribe la comanda.', 'warn'); };
      r.onend = () => { if (NS) NS.rec = null; const b = $('#micb'); if (b) b.setAttribute('aria-pressed', 'false'); };
      r.start(); NS.rec = r; const b = $('#micb'); if (b) b.setAttribute('aria-pressed', 'true');
    } catch (e) { toast('No se pudo usar el micrófono aquí. Escribe la comanda.', 'warn'); }
  },
  sclose: () => closeSheet(),
  shbg: (id, el, e) => { if (e.target === el) closeSheet(); },
  alok: () => { const x = PEND; if (!x) return; closeSheet(); addItem(x.pid, x.opt, x.rect, true); },
  ssg: n => { SS.g = +n; renderSeat(); },
  sssv: s => { SS.sv = s; renderSeat(); },
  ssgu: g => { SS.guest = g || null; const l = $('#ssgl'); if (l) l.innerHTML = seatGuestChips(); },
  ssgo: () => {
    const t = tab(SS.tid); if (!t) return;
    const wasRes = t.st === 'res', gid = SS.guest || null;
    Object.assign(t, { st: 'seated', g: SS.g, sv: SS.sv, guest: gid, seatedAt: now(), billAt: null });
    D.orders[t.id] = { items: [] };
    D.res = D.res.filter(r => !(wasRes && r.table === t.id) && !(gid && r.guest === gid));
    feed('seat', `Mesa ${t.n} abierta para ${SS.g} ${plural(SS.g, 'persona', 'personas')} con ${SM[SS.sv].n}`);
    U.pendingGuest = null; U.pop = t.id; U.table = t.id; U.seat = 0; U.pq = ''; U.cat = 'casa';
    closeSheet(); save(); go('order');
    const g = gid && GM[gid];
    if (g && g.al.length) toast(`${g.n} tiene alergia a ${g.al.join(', ')}. Mise te avisa si pides algo que lo contenga.`, 'warn');
  },
  resseat: id => { const r = D.res.find(x => x.table === id); closeSheet(); seatSheet(id, { g: r ? r.people : 2, guest: r ? r.guest : null }); },
  resfree: id => { const t = tab(id); t.st = 'free'; D.res.forEach(r => { if (r.table === id) r.table = null; }); U.pop = id; closeSheet(); commit(); toast(`Mesa ${t.n} libre. La reserva queda sin mesa asignada.`, 'ok'); },
  mopt: (id, el) => { MS.sel[el.dataset.k] = id; renderMods(); },
  msin: id => { MS.sin = MS.sin.includes(id) ? MS.sin.filter(x => x !== id) : [...MS.sin, id]; renderMods(); },
  mseat: s => { MS.seat = +s; renderMods(); },
  mq: d => { MS.qty = clamp(MS.qty + +d, 1, 20); renderMods(); },
  madd: () => { const p = PM[MS.pid], mods = [...(p.m || []).map(k => MS.sel[k]), ...MS.sin.map(x => 'Sin ' + x.toLowerCase())], x = { pid: MS.pid, opt: { qty: MS.qty, mods, note: MS.note.trim(), seat: MS.seat }, rect: MS.rect }; closeSheet(); addItem(x.pid, x.opt, x.rect, false); },
  station: s => { U.station = s; render(); },
  ki: (id, el) => { const k = D.tickets.find(x => x.id === id); if (!k) return; const i = k.items[+el.dataset.ix]; if (!i) return; i.done = !i.done; if (k.items.every(x => x.done)) bumpTicket(id); else commit(); },
  bump: id => bumpTicket(id),
  krail: d => { const r = $('#rail'); if (r) r.scrollBy({ left: +d * 284, behavior: reduced ? 'auto' : 'smooth' }); },
  ch: id => { U.ch = id; if (U.view !== 'pedidos') go('pedidos'); else render(); },
  chacc: id => {
    const c = chan(id); if (!c || c.st !== 'new') return;
    const short = c.items.find(i => avail(i.pid) < i.qty);
    if (short) { toast(`No alcanza: ${PM[short.pid].n}. Ofrécele un cambio al cliente.`, 'bad'); return; }
    useStock(c.items);
    const k = { id: uid(), tid: c.id, label: c.src === 'wa' || c.src === 'web' ? `${SRC[c.src].n}, ${c.who.split(' ')[0]}` : c.who, src: c.src, at: now(), items: c.items.map(kItem) };
    D.tickets.push(k); U.newTk.add(k.id); c.st = 'kitchen';
    addSale(c.src, chSub(c), c.items);
    feed(c.src, `Pedido de ${c.who} aceptado y enviado a cocina`);
    commit(); toast('Pedido enviado a cocina', 'ok'); bumpBadge('kds'); beep('send');
  },
  chrej: id => { const c = chan(id); if (!c) return; c.st = 'rejected'; feed(c.src, `${c.kind === 'res' ? 'Reserva' : 'Pedido'} de ${c.who} rechazado`); U.ch = null; commit(); toast(c.kind === 'res' ? 'Reserva rechazada' : 'Pedido rechazado', 'ok'); },
  chout: id => { const c = chan(id); if (!c) return; c.st = c.src === 'web' ? 'done' : 'out'; feed(c.src, `Pedido de ${c.who} ${c.src === 'web' ? 'entregado' : 'salió con el domiciliario'}`); if (c.st === 'done') U.ch = null; commit(); toast(c.src === 'web' ? 'Pedido entregado' : 'Pedido en camino', 'ok'); },
  chdone: id => { const c = chan(id); if (!c) return; c.st = 'done'; U.ch = null; commit(); toast('Pedido entregado', 'ok'); },
  resok: id => {
    const c = chan(id); if (!c) return;
    c.st = 'done';
    D.res.push({ id: uid(), guest: null, name: c.who, people: c.people, at: c.resAt, table: null });
    c.chat.push(['a', `Confirmado, ${c.who.split(' ')[0]}: mesa para ${c.people} a las ${clockLabel(c.resAt)}. ¡Te esperamos!`]);
    feed('wa', `Reserva confirmada: ${c.who}, ${c.people} personas, ${clockLabel(c.resAt)}`);
    U.ch = null; commit(); toast('Reserva confirmada y agregada a la lista', 'ok');
  },
  gsel: id => { U.guest = id; render(); },
  gseg: id => { U.gseg = id; render(); },
  gopen: id => { U.guest = id; go('clientes'); },
  gseat: id => { U.pendingGuest = id; U.zone = 'salon'; go('salon'); toast(`Elige una mesa libre para ${GM[id].n}`, 'info'); },
  gwa: id => { const g = GM[id]; openSheet(`<h2 class="shh">Mensaje para ${esc(g.n)}</h2><p class="shp">${esc(g.ph)}. Revisa el texto y cópialo para enviarlo desde el WhatsApp del restaurante.</p><label class="fld"><span>Mensaje</span><textarea id="waq" class="waq">${esc(waMsg(g))}</textarea></label><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button><button class="btn pri" data-a="copywa">Copiar mensaje</button></div>`); },
  copywa: () => { const ta = $('#waq'); if (ta) copyText(ta.value, 'Mensaje copiado'); },
  recipe: id => { U.recipe = id; render(); },
  supplier: () => { const rows = runRows().filter(r => r.st < r.par); copyText('Pedido para Fogón Laureles:\n' + rows.map(r => `- ${r.n}: ${fq(+(r.par - r.st).toFixed(1))} ${r.u}`).join('\n'), 'Pedido copiado para enviarlo al proveedor'); },
  cierre: () => cierreSheet(),
  cierre1: () => { CS.step = 1; renderCierre(); },
  cierre2: () => { if (!CS.counted) { toast('Escribe cuánto efectivo contaste', 'warn'); return; } CS.step = 2; renderCierre(); },
  cierregu: () => { const d = (+CS.counted || 0) - (200000 + D.day.cash); D.audit.unshift({ at: now(), who: 'Caja', tx: `Hizo el cierre de caja con diferencia de ${cop(d)}`, why: d === 0 ? 'La caja cuadró' : 'Diferencia por revisar' }); closeSheet(); commit(); toast('Cierre de caja guardado', 'ok'); },
  offline: () => toggleOffline(),
  reset: () => openSheet(`<h2 class="shh">¿Reiniciar la demo?</h2><p class="shp">Se borran las ventas y cambios que hiciste y vuelve el servicio de las 7:42 p. m.</p><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn bad" data-a="resetgo">Reiniciar</button></div>`),
  resetgo: () => { D = seed(); Object.assign(U, { view: 'ajustes', zone: 'salon', table: null, cat: 'casa', seat: 0, pq: '', station: 'all', ch: null, guest: 'g1', gq: '', gseg: 'all', recipe: 'ban', edit: false, tkOpen: false, pendingGuest: null, ask: null }); CO = null; $('#co').innerHTML = ''; closeSheet(); save(); go('salon'); toast('Demo reiniciada', 'ok'); },
  cmd: () => openCmd(),
  cmdgo: i => runCmd(+i),
  cmdbg: (id, el, e) => { if (e.target === el) closeCmd(); },
  coclose: () => closeCO(),
  cobg: (id, el, e) => { if (e.target === el) closeCO(); },
  comode: m => { if (!CO || CO.payments.length) return; CO.mode = m; CO.seat = null; renderCO(); },
  coparts: d => { CO.parts = clamp(CO.parts + +d, 2, 12); renderCO(); },
  coseat: s => { CO.seat = +s; renderCO(); },
  cotip: v => { if (CO.payments.length) return; CO.tip = v; renderCO(); if (v === 'custom') setTimeout(() => { const i = $('#tipc'); if (i) i.focus(); }, 30); },
  comethod: m => { if (CO.busy) return; CO.method = m; renderCO(); },
  cocash: v => { CO.cashIn = v === 'exact' ? String(coCalc().due) : String(v); renderCO(); },
  codoc: d => { CO.doc = d; renderCO(); },
  copay: () => pay(),
  codone: () => { const tid = CO && CO.done ? CO.done.tid : null; CO = null; $('#co').innerHTML = ''; U.table = null; U.pop = tid; if (U.view === 'salon') render(); else go('salon'); },
};

/* ---------- eventos ---------- */
document.addEventListener('click', e => {
  unlockAudio();
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a;
  if (el.getAttribute('aria-disabled') === 'true') { if (a === 'prod') toast(`${PM[el.dataset.id].n} está agotado`, 'bad'); return; }
  if (U.edit && a === 'table') return;
  const f = A[a]; if (!f) return;
  try { f(el.dataset.id, el, e); } catch (err) { console.error(err); toast('Algo falló en la demo. Intenta de nuevo.', 'bad'); }
});
document.addEventListener('keydown', e => {
  const tg = e.target, typing = /INPUT|TEXTAREA/.test(tg && tg.tagName || '');
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (CMD) closeCmd(); else openCmd(); return; }
  if (CMD) {
    if (e.key === 'Escape') { closeCmd(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); CMD.i = clamp(CMD.i + (e.key === 'ArrowDown' ? 1 : -1), 0, Math.max(0, CMD.res.length - 1)); renderCmdList(); return; }
    if (e.key === 'Enter') { e.preventDefault(); runCmd(CMD.i); }
    return;
  }
  if (e.key === 'Escape') {
    if ($('#sheet').firstElementChild) closeSheet();
    else if (CO) closeCO();
    else if (U.view === 'order' && U.tkOpen) A.tkclose();
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && tg && tg.getAttribute && tg.getAttribute('role') === 'button' && tg.tagName !== 'BUTTON' && tg.dataset && tg.dataset.a) { e.preventDefault(); tg.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (typing) return;
  if (U.view === 'kds' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) A.krail(e.key === 'ArrowRight' ? 1 : -1);
  if (e.key === '/') { e.preventDefault(); openCmd(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'tipr') { const v = $('#tipv'); if (v) v.textContent = t.value + '%'; }
  else if (t.id === 'psearch') { U.pq = t.value; const g = $('#pgrid'); if (g) g.innerHTML = productCards(); $$('#cats button').forEach(b => b.setAttribute('aria-pressed', String(!U.pq && U.cat === b.dataset.id))); }
  else if (t.id === 'gq') { U.gq = t.value; const g = $('#gl'); if (g) g.innerHTML = guestRows(); }
  else if (t.id === 'ssq' && SS) { SS.q = t.value; const l = $('#ssgl'); if (l) l.innerHTML = seatGuestChips(); }
  else if (t.id === 'mnote' && MS) MS.note = t.value;
  else if (t.id === 'nlt' && NS) { clearInterval(NS.timer); NS.text = t.value; refreshNl(); }
  else if (t.id === 'cmdq' && CMD) { CMD.q = t.value; CMD.i = 0; renderCmdList(); }
  else if (t.id === 'cash' && CO) { CO.cashIn = t.value.replace(/\D/g, ''); coRefresh(); }
  else if (t.id === 'tipc' && CO) { CO.tipCustom = t.value.replace(/\D/g, ''); coRefresh(); }
  else if (t.dataset && t.dataset.b && CO) { CO.buyer[t.dataset.b] = t.value; coRefresh(); }
  else if (t.id === 'cnt' && CS) CS.counted = t.value.replace(/\D/g, '');
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'tax' || t.name === 'doc') { D.settings[t.name] = t.value; commit(); toast('Ajuste guardado', 'ok'); }
  else if (t.id === 'tipr') { D.settings.tip = clamp(+t.value, 0, 10); commit(); toast(`Propina sugerida: ${D.settings.tip}%`, 'ok'); }
  else if (t.name === 'offline') toggleOffline();
  else if (t.name === 'sound') { D.settings.sound = t.checked; commit(); }
  else if (t.id === 'cowa' && CO) CO.wa = t.checked;
  else if (t.id === 'coid' && CO) { CO.idBuyer = t.checked; renderCO(); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'askf') { e.preventDefault(); const i = $('#askq'), q = i ? i.value.trim() : ''; if (!q) return; U.ask = { q, a: answer(q) }; const a = $('#ans'); if (a) a.innerHTML = ansHtml(); i.value = ''; }
  else e.preventDefault();
});
const svgPt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
document.addEventListener('pointerdown', e => {
  unlockAudio();
  if (!U.edit) return;
  const g = e.target.closest && e.target.closest('.fl .tb'); if (!g) return;
  const svg = g.ownerSVGElement, t = tab(g.dataset.id); if (!svg || !t) return;
  const pt = svgPt(svg, e);
  drag = { g, svg, t, dx: pt.x - t.x, dy: pt.y - t.y };
  g.classList.add('drag');
  try { g.setPointerCapture(e.pointerId); } catch (err) {}
  e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const pt = svgPt(drag.svg, e);
  drag.t.x = Math.round(clamp(pt.x - drag.dx, 70, 890)); drag.t.y = Math.round(clamp(pt.y - drag.dy, 70, 760));
  drag.g.setAttribute('transform', `translate(${drag.t.x} ${drag.t.y})`);
});
const endDrag = () => { if (!drag) return; drag.g.classList.remove('drag'); drag = null; save(); };
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

/* ---------- arranque ---------- */
const V = { salon: vSalon, order: vOrder, kds: vKds, pedidos: vPedidos, clientes: vClientes, inv: vInv, pulso: vPulso, ajustes: vAjustes };
const AFTER = {
  kds: () => U.newTk.clear(),
  inv: () => { const r = $('#rsel'), b = $('#rsel [aria-pressed="true"]'); if (r && b) r.scrollLeft = b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2; },
  order: () => { const f = $('#paper .ln.fresh'); if (f) f.scrollIntoView({ block: 'nearest' }); },
  pulso: () => { if (roC) roC.disconnect(); const ch = $('#chart'); if (!ch) return; if ('ResizeObserver' in window) { roC = new ResizeObserver(() => drawChart()); roC.observe(ch); } else drawChart(); },
};
let tickN = 0;
setInterval(() => {
  tickN++;
  $$('[data-since]').forEach(el => { const ts = +el.dataset.since, f = el.dataset.f; el.textContent = f === 'mmss' ? mmss(ts) : f === 'ago' ? `Hace ${mins(ts)} min` : `${mins(ts)} min`; });
  $$('.tkw[data-late]').forEach(el => { const m = mins(+el.dataset.late); el.classList.toggle('late', m >= 15); el.classList.toggle('warn', m >= 8 && m < 15); });
  $$('[data-clock]').forEach(el => { el.textContent = clockLabel(now()); });
  if (tickN % 30 === 0 && U.view === 'salon' && !U.edit && !drag) {
    const f = $('#floor'); if (f) f.innerHTML = floorSvg(U.zone) + tableCards(U.zone);
    const s = $('#side'); if (s) { const st = s.scrollTop; s.innerHTML = sidePanel(); s.scrollTop = st; }
  }
}, 1000);
render();
save();
setTimeout(() => { const b = $('.boot'); if (b) b.remove(); }, 1700);
setTimeout(genOrder, 40000);
setTimeout(simBill, 75000);
try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => D); } catch (e) {}
}
