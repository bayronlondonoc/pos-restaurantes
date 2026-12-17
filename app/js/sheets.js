/* Mise POS: hojas (ventanas sobre la vista), cobro, comprobante, búsqueda, avisos y sonido. */
'use strict';

/* ---------- hojas ---------- */
let GF = null, RF = null, PF = null;
function openSheet(html, wide) {
  const host = $('#sheet'), was = !!host.firstElementChild;
  host.innerHTML = `<div class="sh${was ? ' stay' : ''}" data-a="shbg"><div class="card${wide ? ' wide' : ''}" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`;
  if (!was) { const c = $('#sheet .card'); if (c) c.focus({ preventScroll: true }); }
}
function closeSheet() {
  if (NS) { clearInterval(NS.timer); try { if (NS.rec) NS.rec.stop(); } catch (e) {} }
  $('#sheet').innerHTML = ''; SS = MS = NS = CS = PEND = GF = RF = PF = null; ED = null;
}
const fv = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };

/* ---------- sentar ---------- */
function seatGuestChips() {
  const q = norm(SS.q);
  const all = guestList();
  const pick = q ? all.filter(g => norm(g.n + ' ' + (g.ph || '')).includes(q)) : all.filter(g => g.lastAt).sort((a, b) => b.lastAt - a.lastAt).concat(all.filter(g => !g.lastAt)).slice(0, 6);
  const sel = SS.guest && guest(SS.guest) && !pick.some(g => g.id === SS.guest) ? [guest(SS.guest), ...pick] : pick;
  return `<button data-a="ssgu" data-id="" aria-pressed="${!SS.guest}">Sin registrar</button>` + sel.map(g => `<button data-a="ssgu" data-id="${g.id}" aria-pressed="${SS.guest === g.id}">${esc(g.n)}${(g.al || []).length ? ' <em>Alergia</em>' : ''}</button>`).join('') + '<button data-a="gnew" data-id="seat">+ Nuevo cliente</button>';
}
function seatSheet(id, pre = {}) {
  const t = tab(id), sv = staffList();
  SS = { tid: id, g: pre.g || Math.min(2, (SH[t.shape] || SH.q4).seats), sv: pre.sv || (sv.length === 1 ? sv[0].id : null), guest: pre.guest !== undefined ? pre.guest : U.pendingGuest || null, q: '' };
  renderSeat();
}
function renderSeat() {
  const t = tab(SS.tid); if (!t) { closeSheet(); return; }
  const sh = SH[t.shape] || SH.q4, max = Math.max(sh.seats + (t.shape === 'st' ? 0 : 2), SS.g), sv = staffList();
  openSheet(`<h2 class="shh">Mesa ${esc(t.n)}</h2><p class="shp">${esc((zone(t.zone) || {}).n || '')}, ${sh.seats} ${plural(sh.seats, 'puesto', 'puestos')}</p>
  <div class="fld"><span>Personas</span><div class="chips">${range(1, max).map(n => `<button data-a="ssg" data-id="${n}" aria-pressed="${SS.g === n}">${n}</button>`).join('')}</div></div>
  <div class="fld"><span>Mesero</span>${sv.length ? `<div class="chips">${sv.map(s => `<button data-a="sssv" data-id="${s.id}" aria-pressed="${SS.sv === s.id}">${esc(s.n)}</button>`).join('')}</div>` : '<p class="fine">Agrega a tu equipo en Ajustes para asignar meseros.</p>'}</div>
  <div class="fld"><span>Cliente</span><div class="chips" id="ssgl">${seatGuestChips()}</div>${guestList().length > 5 ? `<input id="ssq" type="search" placeholder="Buscar cliente por nombre o celular" autocomplete="off" value="${esc(SS.q)}" aria-label="Buscar cliente">` : ''}</div>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn" data-a="resnew" data-id="${t.id}">Reservar</button><button class="btn pri" data-a="ssgo">Abrir mesa</button></div>`);
}
function resSheet(id) {
  const t = tab(id), r = resOf(id), g = r && r.guest && guest(r.guest);
  openSheet(`<h2 class="shh">Mesa ${esc(t.n)} reservada</h2><p class="shp">${r ? `${esc(r.name)}, ${r.people} ${plural(r.people, 'persona', 'personas')}, ${clockLabel(r.at)}${r.ph ? `, ${esc(r.ph)}` : ''}` : 'Reserva sin datos'}</p>${g && (g.al || []).length ? `<p><span class="tape red">Alergia: ${esc(g.al.join(', '))}</span></p>` : ''}${r && r.note ? `<p class="sub">${esc(r.note)}</p>` : ''}${g && g.pref ? `<p class="sub">${esc(g.pref)}</p>` : ''}
  <div class="shact"><button class="btn gh" data-a="resfree" data-id="${id}">Cancelar la reserva</button><button class="btn pri" data-a="resseat" data-id="${id}">Llegaron, sentar ahora</button></div>`);
}
function resForm(tid) {
  const t = tab(tid), g = SS && SS.guest && guest(SS.guest), d = new Date(now() + 60 * MIN), m = d.getMinutes() < 30 ? 30 : 0; if (m === 0) d.setHours(d.getHours() + 1); d.setMinutes(m);
  RF = { tid, name: g ? g.n : '', people: SS ? SS.g : 2, time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`, ph: g ? g.ph || '' : '', note: '', guest: g ? g.id : null };
  renderRes();
}
function renderRes() {
  const t = tab(RF.tid);
  openSheet(`<h2 class="shh">Reservar la mesa ${esc(t.n)}</h2><p class="shp">Para hoy. La mesa queda apartada en el plano.</p>
  <label class="fld"><span>A nombre de</span><input id="rf-n" value="${esc(RF.name)}" autocomplete="off" placeholder="Nombre de quien reserva"></label>
  <div class="row2"><label class="fld"><span>Hora</span><input id="rf-t" type="time" value="${RF.time}"></label><div class="fld"><span>Personas</span><div class="stp"><button data-a="rfp" data-id="-1" aria-label="Menos">−</button><b class="num">${RF.people}</b><button data-a="rfp" data-id="1" aria-label="Más">+</button></div></div></div>
  <label class="fld"><span>Celular (opcional)</span><input id="rf-ph" type="tel" inputmode="tel" value="${esc(RF.ph)}" autocomplete="off"></label>
  <label class="fld"><span>Nota (opcional)</span><input id="rf-note" value="${esc(RF.note)}" maxlength="80" autocomplete="off" placeholder="Ej.: celebran un aniversario"></label>
  <div class="shact"><button class="btn gh" data-a="rfback">Volver</button><button class="btn pri" data-a="rfgo">Guardar reserva</button></div>`);
}
const rfSync = () => { if (!RF) return; RF.name = fv('rf-n'); RF.time = fv('rf-t') || RF.time; RF.ph = fv('rf-ph'); RF.note = fv('rf-note'); };

/* ---------- clientes: crear y editar ---------- */
function guestForm(id, from) {
  const g = id && guest(id);
  const [bm, bd] = g && g.bd ? g.bd.split('-').map(Number) : [0, 0];
  GF = { id: g ? g.id : null, from: from || 'none', n: g ? g.n : (from === 'seat' && SS && SS.q ? SS.q : ''), ph: g ? g.ph || '' : '', al: g ? [...(g.al || [])] : [], bm, bd, pref: g ? g.pref || '' : '' };
  renderGuestForm();
}
function gfSync() { if (!GF) return; GF.n = fv('gf-n'); GF.ph = fv('gf-ph'); GF.pref = fv('gf-pref'); GF.bm = +fv('gf-bm') || 0; GF.bd = +fv('gf-bd') || 0; }
function renderGuestForm() {
  openSheet(`<h2 class="shh">${GF.id ? 'Editar cliente' : 'Nuevo cliente'}</h2>
  <label class="fld"><span>Nombre</span><input id="gf-n" value="${esc(GF.n)}" autocomplete="off" placeholder="Nombre y apellido"></label>
  <label class="fld"><span>Celular</span><input id="gf-ph" type="tel" inputmode="tel" value="${esc(GF.ph)}" autocomplete="off" placeholder="300 000 0000"></label>
  <div class="fld"><span>Cumpleaños</span><div class="row3"><select id="gf-bd" aria-label="Día"><option value="0">Día</option>${range(1, 31).map(d => `<option value="${d}"${GF.bd === d ? ' selected' : ''}>${d}</option>`).join('')}</select><select id="gf-bm" aria-label="Mes"><option value="0">Mes</option>${MONTHS_L.map((m, i) => `<option value="${i + 1}"${GF.bm === i + 1 ? ' selected' : ''}>${cap(m)}</option>`).join('')}</select></div></div>
  <div class="fld"><span>Alergias</span><div class="chips">${ALERG.map(a => `<button data-a="gfal" data-id="${esc(a)}" aria-pressed="${GF.al.includes(a)}">${cap(a)}</button>`).join('')}</div></div>
  <label class="fld"><span>Preferencias (opcional)</span><input id="gf-pref" value="${esc(GF.pref)}" maxlength="120" autocomplete="off" placeholder="Ej.: prefiere terraza, vegetariana"></label>
  <div class="shact">${GF.id ? '<button class="btn gh bad-t" data-a="gfdel">Eliminar</button>' : ''}<button class="btn gh" data-a="gfcancel">Cancelar</button><button class="btn pri" data-a="gfsave">Guardar cliente</button></div>`);
  if (!GF.n) setTimeout(() => { const i = $('#gf-n'); if (i) i.focus(); }, 40);
}

/* ---------- opciones de un plato ---------- */
function modSheet(pid, rect) { MS = { pid, term: null, og: null, sin: [], note: '', qty: 1, seat: U.seat, rect }; renderMods(); }
function renderMods() {
  const p = prod(MS.pid), t = tab(U.table), hit = allergyHit(p.id, t.guest), og = p.og && (p.og.opts || []).length ? p.og : null;
  const missing = [p.term && !MS.term ? 'el término' : '', og && !MS.og ? (og.n || 'una opción').toLowerCase() : ''].filter(Boolean);
  const isPed = t.zone === '_ped';
  openSheet(`<h2 class="shh">${esc(p.n)}</h2><p class="shp">${cop(p.p)}${(p.al || []).length ? `. Contiene ${esc(p.al.join(', '))}` : ''}</p>${hit.length ? `<p><span class="tape red">Alergia en la mesa: ${esc(hit.join(', '))}</span></p>` : ''}
  ${p.term ? `<div class="fld"><span>${TERM.name}</span><div class="chips">${TERM.opts.map(o => `<button data-a="mterm" data-id="${esc(o)}" aria-pressed="${MS.term === o}">${o}</button>`).join('')}</div></div>` : ''}
  ${og ? `<div class="fld"><span>${esc(og.n || 'Opción')}</span><div class="chips">${og.opts.map(o => `<button data-a="mog" data-id="${esc(o)}" aria-pressed="${MS.og === o}">${esc(o)}</button>`).join('')}</div></div>` : ''}
  ${(p.sin || []).length ? `<div class="fld"><span>Quitar</span><div class="chips">${p.sin.map(o => `<button data-a="msin" data-id="${esc(o)}" aria-pressed="${MS.sin.includes(o)}">Sin ${esc(o.toLowerCase())}</button>`).join('')}</div></div>` : ''}
  <label class="fld"><span>Nota para cocina</span><input id="mnote" placeholder="Ej.: salsa aparte" maxlength="60" value="${esc(MS.note)}" autocomplete="off"></label>
  <div class="row2">${!isPed && t.g > 1 ? `<div class="fld"><span>Para</span><div class="chips">${[0, ...range(1, t.g)].map(s => `<button data-a="mseat" data-id="${s}" aria-pressed="${MS.seat === s}">${s || 'La mesa'}</button>`).join('')}</div></div>` : '<span></span>'}<div class="fld"><span>Cantidad</span><div class="stp"><button data-a="mq" data-id="-1" aria-label="Menos">−</button><b class="num">${MS.qty}</b><button data-a="mq" data-id="1" aria-label="Más">+</button></div></div></div>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="madd"${missing.length ? ' disabled' : ''}>${missing.length ? `Elige ${list(missing)}` : `Agregar ${cop(p.p * MS.qty)}`}</button></div>`);
}
function allergySheet(pid, opt, rect, hit) {
  const g = guest(tab(U.table).guest);
  PEND = { pid, opt, rect };
  openSheet(`<h2 class="shh">Alergia en la mesa</h2><p class="shp">${esc(g.n)} tiene registrada alergia a ${esc(list(hit))}, y ${esc(pname(pid).toLowerCase())} lo contiene.</p><p class="sub">Si lo agregas, la comanda sale a cocina marcada con la alergia.</p><div class="shact"><button class="btn gh" data-a="sclose">No agregar</button><button class="btn bad" data-a="alok">Agregar igual</button></div>`);
}
function voidSheet(u) {
  const o = D.orders[U.table], it = o && o.it[u]; if (!it) return;
  if ((prod(it.pid) || {}).sys) { delete o.it[u]; commit(); toast('Domicilio quitado de la cuenta', 'ok'); return; }
  openSheet(`<h2 class="shh">Anular ${it.qty} ${esc(pname(it.pid))}</h2><p class="shp">Ya salió a cocina. La anulación queda registrada con el nombre del mesero y la hora.</p><div class="fld"><span>Motivo</span><div class="chips col">${['Error de digitación', 'El cliente cambió de opinión', 'Se acabó el producto', 'Demora en cocina'].map(r => `<button data-a="vgo" data-id="${esc(r)}" data-u="${u}">${r}</button>`).join('')}</div></div><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button></div>`);
}
function moveSheet() {
  const t = tab(U.table), free = tableList().filter(x => x.st === 'free');
  openSheet(`<h2 class="shh">Mover la mesa ${esc(t.n)}</h2><p class="shp">La cuenta, las comandas y el tiempo pasan a la mesa nueva.</p><div class="chips">${free.length ? free.map(f => `<button data-a="mvgo" data-id="${f.id}">Mesa ${esc(f.n)}<em style="color:var(--ink2)">${esc((zone(f.zone) || {}).n || '')}</em></button>`).join('') : '<p class="sub">No hay mesas libres.</p>'}</div><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button></div>`);
}
function linkList(q) {
  const qq = norm(q), gs = guestList().filter(g => !qq || norm(g.n + ' ' + (g.ph || '')).includes(qq)).slice(0, 30);
  return gs.map(g => `<button data-a="linkgo" data-id="${g.id}">${esc(g.n)}${(g.al || []).length ? ` <em>Alergia: ${esc(g.al.join(', '))}</em>` : ''}</button>`).join('') || `<p class="sub">${guestList().length ? 'Nadie con ese nombre.' : 'Aún no hay clientes registrados.'}</p>`;
}
function linkSheet() {
  openSheet(`<h2 class="shh">Asociar cliente</h2><p class="shp">Así ves sus alergias y gustos, y la visita queda en su historial.</p>${guestList().length > 6 ? '<input id="lkq" type="search" placeholder="Buscar por nombre o celular" autocomplete="off" aria-label="Buscar cliente">' : ''}<div class="chips col" id="lkl">${linkList('')}</div><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="gnew" data-id="link">Nuevo cliente</button></div>`);
}
function precuenta() {
  const t = tab(U.table); if (!t) return;
  const b = billOf(t.id), tipSug = r100(b.base * D.settings.tip / 100);
  if (t.st === 'seated') { t.st = 'bill'; t.billAt = now(); feed('bill', `${tlabel(t)} pidió la cuenta`); }
  commit();
  openSheet(`<h2 class="shh">Pre-cuenta: ${esc(tlabel(t))}</h2><div class="mpaper">${b.items.map(i => `<div class="rr"><span>${i.qty} ${esc(pname(i.pid))}</span><span class="num">${i.price === 0 ? 'Cortesía' : cop(i.price * i.qty)}</span></div>`).join('')}${b.rate ? `<div class="rr s"><span>Base</span><span class="num">${cop(b.base)}</span></div><div class="rr s"><span>${taxName(b.rate)}</span><span class="num">${cop(b.tax)}</span></div>` : ''}<div class="rr t"><span>Consumo</span><span class="num">${cop(b.T)}</span></div>${D.settings.tip ? `<div class="rr s"><span>Propina voluntaria sugerida, ${D.settings.tip}%</span><span class="num">${cop(tipSug)}</span></div><p>La propina es voluntaria: el cliente decide si la incluye y cuánto.</p>` : ''}</div><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button><button class="btn sf" data-a="checkout">Cobrar</button></div>`);
}
function cierreSheet() { CS = { step: 1, counted: '' }; renderCierre(); }
const cashExpected = () => (D.settings.cashBase || 0) + dayStats(today()).cash;
function renderCierre() {
  const exp = cashExpected();
  if (CS.step === 1) { openSheet(`<h2 class="shh">Cierre de caja</h2><p class="shp">Cuenta el efectivo del cajón y escribe el total. Después te mostramos cuánto debería haber.</p><label class="fld"><span>Efectivo contado</span><input id="cnt" inputmode="numeric" placeholder="Ej.: 640000" value="${CS.counted ? grp(+CS.counted) : ''}" autocomplete="off"></label><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="cierre2">Comparar</button></div>`); setTimeout(() => { const i = $('#cnt'); if (i) i.focus(); }, 40); return; }
  const c = +CS.counted || 0, d = c - exp;
  openSheet(`<h2 class="shh">${d === 0 ? 'La caja cuadra' : d > 0 ? `Sobran ${cop(d)}` : `Faltan ${cop(-d)}`}</h2><div class="dets">${det('Esperado', cop(exp))}${det('Contado', cop(c))}${det('Diferencia', cop(d))}</div><p class="sub">El esperado suma la base de caja (${cop(D.settings.cashBase || 0)}, se cambia en Ajustes) y las ventas en efectivo de hoy.</p><div class="shact"><button class="btn gh" data-a="cierre1">Volver a contar</button><button class="btn pri" data-a="cierregu">Guardar cierre</button></div>`);
}
function copyText(tx, ok) {
  const fb = () => { openSheet(`<h2 class="shh">Copia el texto</h2><p class="shp">Selecciónalo y cópialo con ${isMac ? '⌘' : 'Ctrl'}+C.</p><textarea id="cpy" class="waq" rows="8">${esc(tx)}</textarea><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button></div>`); const ta = $('#cpy'); if (ta) { ta.focus(); ta.select(); } };
  try { if (!navigator.clipboard) { fb(); return; } navigator.clipboard.writeText(tx).then(() => toast(ok, 'ok'), fb); } catch (e) { fb(); }
}

/* ---------- pedidos para llevar y a domicilio ---------- */
function pedForm(kind) { PF = { kind: kind || 'llevar', who: '', ph: '', addr: '', fee: '', sv: staffList().length === 1 ? staffList()[0].id : null }; renderPed(); }
function pfSync() { if (!PF) return; PF.who = fv('pf-n'); PF.ph = fv('pf-ph'); PF.addr = fv('pf-a'); PF.fee = String(money(fv('pf-f')) || ''); }
function renderPed() {
  const sv = staffList();
  openSheet(`<h2 class="shh">Nuevo pedido</h2><div class="seg wide" role="group" aria-label="Tipo de pedido">${[['llevar', 'Para llevar'], ['dom', 'Domicilio']].map(([k, n]) => `<button data-a="pfk" data-id="${k}" aria-pressed="${PF.kind === k}">${n}</button>`).join('')}</div>
  <label class="fld"><span>Cliente</span><input id="pf-n" value="${esc(PF.who)}" autocomplete="off" placeholder="Nombre"></label>
  <label class="fld"><span>Celular${PF.kind === 'dom' ? '' : ' (opcional)'}</span><input id="pf-ph" type="tel" inputmode="tel" value="${esc(PF.ph)}" autocomplete="off" placeholder="300 000 0000"></label>
  ${PF.kind === 'dom' ? `<label class="fld"><span>Dirección</span><input id="pf-a" value="${esc(PF.addr)}" autocomplete="off" placeholder="Barrio, calle y número"></label><label class="fld"><span>Valor del domicilio (opcional)</span><input id="pf-f" inputmode="numeric" value="${PF.fee ? grp(+PF.fee) : ''}" autocomplete="off" placeholder="Ej.: 5.000"></label>` : ''}
  ${sv.length ? `<div class="fld"><span>Atiende</span><div class="chips">${sv.map(s => `<button data-a="pfsv" data-id="${s.id}" aria-pressed="${PF.sv === s.id}">${esc(s.n)}</button>`).join('')}</div></div>` : ''}
  <p class="fine">Si el celular coincide con un cliente, el pedido queda en su historial. Si es nuevo, lo registramos.</p>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="pfgo">Crear y tomar el pedido</button></div>`);
  setTimeout(() => { const i = $('#pf-n'); if (i && !PF.who) i.focus(); }, 40);
}

/* ---------- comanda escrita ---------- */
const STOPW = new Set(['de', 'del', 'con', 'a', 'al', 'la', 'el', 'en', 'y', 'o', 'para', 'sin', 'los', 'las', 'un', 'una']);
const pluralW = w => (/[aeiou]$/.test(w) ? w + 's' : /z$/.test(w) ? w.slice(0, -1) + 'ces' : /s$/.test(w) ? w : w + 'es');
const cleanW = s => norm(s).replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(w => w && !/^\d+$/.test(w) && !/^(g|gr|ml|oz|cc|cm|lb)$/.test(w));
function aliasesOf(name) {
  const ws = cleanW(name); if (!ws.length) return [];
  return [...new Set([ws.join(' '), [pluralW(ws[0]), ...ws.slice(1)].join(' '), ws.map(w => (STOPW.has(w) ? w : pluralW(w))).join(' ')])];
}
function buildAlias() {
  const m = new Map(), put = (a, pid, pr) => { if (!a) return; const x = m.get(a); if (!x || x.pr < pr) m.set(a, { pid, pr }); else if (x.pr === pr && x.pid !== pid) m.set(a, { pid: null, pr }); };
  const ps = prodList(), firsts = {};
  ps.forEach(p => { const w = cleanW(p.n)[0]; if (w) firsts[w] = (firsts[w] || 0) + 1; });
  ps.forEach(p => {
    aliasesOf(p.n).forEach(a => put(a, p.id, 3));
    (p.a || []).forEach(x => aliasesOf(x).forEach(a => put(a, p.id, 3)));
    const w = cleanW(p.n)[0];
    if (w && w.length >= 4 && !STOPW.has(w) && firsts[w] === 1) { put(w, p.id, 1); put(pluralW(w), p.id, 1); }
  });
  return [...m].filter(([, v]) => v.pid).map(([a, v]) => ({ a, pid: v.pid })).sort((x, y) => y.a.length - x.a.length);
}
function applyAfter(item, after) {
  const sm = after.match(/ (?:puesto|silla|asiento) (\d+|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho) /);
  if (sm) item.seat = /^\d+$/.test(sm[1]) ? +sm[1] : NUMW[sm[1]];
  [...after.matchAll(/ sin ([a-zñ]+)/g)].map(m => 'Sin ' + m[1]).forEach(x => { if (!item.mods.includes(x)) item.mods.push(x); });
}
function parseOrder(text, AL) {
  const s = ' ' + norm(text).replace(/3\/4/g, 'tres cuartos').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const hits = [];
  for (const { pid, a } of AL) {
    let from = 0, i;
    while ((i = s.indexOf(' ' + a + ' ', from)) !== -1) { const st = i + 1, en = st + a.length; if (!hits.some(h => st < h.en && en > h.st)) hits.push({ pid, st, en }); from = i + 1; }
  }
  hits.sort((x, y) => x.st - y.st);
  const out = [];
  hits.forEach((h, k) => {
    const gap = s.slice(k ? hits[k - 1].en : 0, h.st), after = ' ' + s.slice(h.en, k < hits.length - 1 ? hits[k + 1].st : s.length) + ' ';
    const prev = out[out.length - 1], hp = prod(h.pid);
    if (prev && prev.needOg && /\bcon\s*$/.test(gap)) {
      const og = prod(prev.pid).og, opt = og.opts.find(o => cleanW(o)[0] === cleanW(hp.n)[0]);
      if (opt) { prev.mods.push(opt); prev.needOg = false; applyAfter(prev, after); return; }
    }
    const toks = gap.trim().split(' ').filter(Boolean), last = toks[toks.length - 1];
    const qty = last && /^\d+$/.test(last) ? +last : last && NUMW[last] ? NUMW[last] : 1;
    const item = { pid: h.pid, qty: clamp(qty, 1, 20), mods: [], seat: 0, warn: [], needOg: false };
    if (hp.term) { const t = TERM.opts.find(o => after.includes(' ' + norm(o) + ' ')) || (/ bien asad[oa] /.test(after) ? 'Bien asado' : null); if (t) item.mods.push(t); else item.warn.push('término'); }
    if (hp.og && (hp.og.opts || []).length) { const o = hp.og.opts.find(x => after.includes(' ' + norm(x) + ' ') || after.includes(' ' + cleanW(x)[0] + ' ')); if (o) item.mods.push(o); else item.needOg = true; }
    applyAfter(item, after);
    out.push(item);
  });
  out.forEach(it => { if (it.needOg) it.warn.push((prod(it.pid).og.n || 'opción').toLowerCase()); delete it.needOg; });
  return out;
}
function nlExamples() {
  const ps = prodList(); if (!ps.length) return [];
  const a = ps[0], b = ps[1] || ps[0], c = ps.find(p => p.term) || ps[2] || ps[0], d = ps.find(p => (p.sin || []).length);
  const ex = [`2 ${a.n.toLowerCase()} y 1 ${b.n.toLowerCase()}`, `1 ${c.n.toLowerCase()}${c.term ? ' término medio' : ''} para el puesto 2`];
  if (d) ex.push(`1 ${d.n.toLowerCase()} sin ${d.sin[0].toLowerCase()}`);
  return ex;
}
function nlPreview() {
  if (!NS.text.trim()) return '<p class="fine">Mise reconoce platos de tu carta, cantidades, términos, lo que va “sin…” y el puesto.</p>';
  if (!NS.parsed.length) return '<p class="fine">No reconocí platos de la carta. Escríbelos como aparecen en tu carta.</p>';
  const t = tab(U.table);
  return `<ul class="nlp">${NS.parsed.map(it => { const hit = allergyHit(it.pid, t && t.guest), av = avail(it.pid); return `<li><span class="q num">${it.qty}×</span><div><b>${esc(pname(it.pid))}</b>${it.seat ? ` <span class="chip">Puesto ${it.seat}</span>` : ''}<div class="notes">${hit.map(h => `<span class="tape red">Alergia: ${esc(h)}</span>`).join('')}${it.mods.map(m => `<span class="tape">${esc(m)}</span>`).join('')}${it.warn.map(w => `<span class="tape warn">Falta ${esc(w)}</span>`).join('')}${av < it.qty ? `<span class="tape red">Quedan ${av}</span>` : ''}</div></div></li>`; }).join('')}</ul>`;
}
function updNl() { const b = $('#nladd'); if (!b || !NS) return; const n = sum(NS.parsed, x => x.qty); b.disabled = !n; b.textContent = NS.ack ? 'Agregar con la alergia marcada' : n ? `Agregar ${n} a la cuenta` : 'Agregar a la cuenta'; }
function refreshNl() { if (!NS) return; NS.parsed = parseOrder(NS.text, NS.al); NS.ack = false; const p = $('#nlp'); if (p) p.innerHTML = nlPreview(); updNl(); }
function nlSheet() {
  const t = tab(U.table); if (!t) return;
  NS = { text: '', parsed: [], ack: false, rec: null, timer: null, al: buildAlias(), ex: nlExamples() };
  openSheet(`<h2 class="shh">Comanda: ${esc(tlabel(t))}</h2><p class="shp">Escríbela como la dirías en voz alta.</p>
  <div class="nlrow"><textarea id="nlt" rows="3" placeholder="${esc(NS.ex[0] ? 'Ej.: ' + NS.ex[0] : 'Escribe los platos y cantidades')}" aria-label="Comanda"></textarea>${SR ? '<button class="mic" id="micb" data-a="mic" aria-pressed="false" aria-label="Dictar con el micrófono"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>' : ''}</div>
  ${NS.ex.length ? `<div class="fld"><span>Prueba un ejemplo</span><div class="chips ex">${NS.ex.map((e, i) => `<button data-a="nlex" data-id="${i}">${esc(e)}</button>`).join('')}</div></div>` : ''}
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
  if (CO.tip == null || c.due <= 0) return false;
  if (CO.method === 'cash' && CO.cashIn && +CO.cashIn < c.due) return false;
  return true;
}
function payLabel(c) {
  if (CO.tip == null) return 'Primero pregunta por la propina';
  if (CO.mode === 'seat' && CO.seat == null) return 'Elige el puesto que paga';
  if (CO.method === 'cash' && CO.cashIn && +CO.cashIn < c.due) return 'El efectivo recibido no alcanza';
  return CO.method === 'cash' ? `Cobrar ${cop(c.due)} en efectivo` : `Confirmar pago de ${cop(c.due)} ${CO.method === 'card' ? 'con tarjeta' : 'con Bre-B'}`;
}
const IC = {
  cash: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6 15h4"/></svg>',
  qr: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3M14 21h1"/></svg>',
};
function methodPanel(c) {
  if (CO.method === 'cash') {
    const rec = +CO.cashIn || 0, ch = rec - c.due;
    const qs = [...new Set([Math.ceil(c.due / 10000) * 10000, 50000, 100000, 200000].filter(v => v > c.due))].sort((a, b) => a - b).slice(0, 3);
    return `<label class="fld2" style="margin:0"><span>Recibido en efectivo</span><input id="cash" inputmode="numeric" placeholder="${grp(c.due)}" value="${CO.cashIn ? grp(+CO.cashIn) : ''}" autocomplete="off"></label><div class="quick"><button data-a="cocash" data-id="exact">Exacto</button>${qs.map(v => `<button data-a="cocash" data-id="${v}">${cop(v)}</button>`).join('')}</div><div class="change"><span>Cambio</span><b data-co="change" class="num${rec && ch < 0 ? ' bad' : ''}">${rec ? (ch >= 0 ? cop(ch) : `Faltan ${cop(-ch)}`) : '$0'}</b></div>`;
  }
  const ref = `<label class="fld2" style="margin:0"><span>${CO.method === 'card' ? 'Número de aprobación o últimos 4 dígitos (opcional)' : 'Referencia del pago (opcional)'}</span><input id="coref" value="${esc(CO.ref)}" autocomplete="off" maxlength="24"></label>`;
  if (CO.method === 'card') return `<p class="sub">Cobra ${cop(c.due)} en tu datáfono y confirma aquí cuando salga aprobado.</p>${ref}`;
  return `<p class="sub">${D.settings.breb ? `El cliente paga ${cop(c.due)} a tu llave Bre-B <b class="llave">${esc(D.settings.breb)}</b> desde la app de su banco o billetera.` : `El cliente paga ${cop(c.due)} con Bre-B o transferencia. Configura tu llave Bre-B en Ajustes, Cobro, para mostrarla aquí.`} Confirma cuando veas el pago en tu cuenta.</p>${ref}`;
}
const buyerFields = () => `<div class="buyer"><input data-b="id" inputmode="numeric" placeholder="Cédula o NIT" value="${esc(CO.buyer.id)}" aria-label="Cédula o NIT" autocomplete="off"><input data-b="name" placeholder="Nombre o razón social" value="${esc(CO.buyer.name)}" aria-label="Nombre o razón social" autocomplete="off"><input class="w" data-b="mail" type="email" placeholder="Correo para la factura" value="${esc(CO.buyer.mail)}" aria-label="Correo" autocomplete="off"></div>`;
function renderCO(first) {
  const host = $('#co');
  if (!CO) { host.innerHTML = ''; return; }
  if (CO.done) { host.innerHTML = coDone(); return; }
  const t = tab(CO.tid);
  if (!t || !D.orders[t.id]) { CO = null; host.innerHTML = ''; return; }
  const c = coCalc(), seats = seatList(c.items), g = t.guest && guest(t.guest), lock = CO.payments.length > 0, isPed = t.zone === '_ped';
  host.innerHTML = `<div class="co${first ? '' : ' stay'}" data-a="cobg"><div class="cobox" role="dialog" aria-modal="true" aria-labelledby="coh">
  <section class="cocol bill"><div class="coh"><div><h2 id="coh">Cobrar: ${esc(tlabel(t))}</h2><p class="sub">${isPed ? esc(t.who || '') : `${t.g} ${plural(t.g, 'persona', 'personas')}`}${waiter(t.sv) ? `, atendió ${esc(waiter(t.sv).n)}` : ''}${g && !isPed ? `, ${esc(g.n)}` : ''}</p></div><button class="x" data-a="coclose" aria-label="Cerrar">×</button></div>
    <div class="seg wide" role="group" aria-label="Forma de dividir">${[['one', 'Una cuenta'], ['equal', 'Partes iguales'], ['seat', 'Por puesto']].map(([m, l]) => `<button data-a="comode" data-id="${m}" aria-pressed="${CO.mode === m}"${(m === 'seat' && !seats.length) || (lock && CO.mode !== m) ? ' disabled' : ''}>${l}</button>`).join('')}</div>
    ${CO.mode === 'equal' ? `<div class="parts"><span>Entre</span><div class="stp"><button data-a="coparts" data-id="-1"${lock ? ' disabled' : ''} aria-label="Menos personas">−</button><b class="num">${CO.parts}</b><button data-a="coparts" data-id="1"${lock ? ' disabled' : ''} aria-label="Más personas">+</button></div><span>personas, unos ${cop(Math.ceil(c.total / CO.parts / 100) * 100)} cada una</span>${CO.partsPaid ? `<span class="chip ok">${CO.partsPaid} de ${CO.parts} pagadas</span>` : ''}</div>` : ''}
    ${CO.mode === 'seat' ? `<div class="seatpay">${seats.map(s => { const paid = CO.seatsPaid.includes(s); return `<button data-a="coseat" data-id="${s}" aria-pressed="${CO.seat === s}"${paid ? ' disabled' : ''}><b>Puesto ${s}</b><span class="num">${paid ? 'Pagado' : cop(seatShare(c, s))}</span></button>`; }).join('')}</div>` : ''}
    <ul class="coit">${c.items.map(i => `<li><span class="num">${i.qty}</span><span>${esc(pname(i.pid))}${i.seat ? `<em>puesto ${i.seat}</em>` : ''}</span><span class="num">${i.price === 0 ? 'Cortesía' : cop(i.price * i.qty)}</span></li>`).join('')}</ul>
    <dl class="sum"><div><dt>Consumo</dt><dd>${cop(c.T)}</dd></div>${c.rate ? `<div class="s2"><dt>Base</dt><dd>${cop(c.base)}</dd></div><div class="s2"><dt>${taxName(c.rate)}</dt><dd>${cop(c.tax)}</dd></div>` : ''}<div><dt>Propina voluntaria</dt><dd data-co="tip">${CO.tip == null ? 'Por preguntar' : cop(c.tip)}</dd></div>${c.paid ? `<div class="s2"><dt>Ya pagado</dt><dd>${cop(c.paid)}</dd></div>` : ''}<div class="tot"><dt>Total</dt><dd data-co="total">${cop(c.total)}</dd></div></dl></section>
  <section class="cocol pay"><div class="tipq${CO.tip == null ? ' need' : ''}"><h3>¿El cliente quiere incluir la propina?</h3><p>${c.tipPct ? `Sugerida: ${c.tipPct}% de la base, ${cop(c.tipSug)}. ` : ''}Es voluntaria y su respuesta queda registrada.</p><div class="tipb">${c.tipPct ? `<button data-a="cotip" data-id="yes" aria-pressed="${CO.tip === 'yes'}"${lock ? ' disabled' : ''}>Sí, ${c.tipPct}%</button>` : ''}<button data-a="cotip" data-id="custom" aria-pressed="${CO.tip === 'custom'}"${lock ? ' disabled' : ''}>Otro valor</button><button data-a="cotip" data-id="no" aria-pressed="${CO.tip === 'no'}"${lock ? ' disabled' : ''}>No incluir</button></div>${CO.tip === 'custom' ? `<label class="fld2"><span>Valor de la propina</span><input id="tipc" inputmode="numeric" value="${esc(CO.tipCustom)}" placeholder="Ej.: 15000" autocomplete="off"${lock ? ' disabled' : ''}></label>` : ''}</div>
    <div class="due"><span>${CO.mode === 'one' ? 'Cobrar' : 'Cobrar ahora'}</span><b class="num" data-co="due">${cop(c.due)}</b></div>
    <div class="meth" role="group" aria-label="Medio de pago">${[['cash', 'Efectivo', IC.cash], ['card', 'Tarjeta', IC.card], ['breb', 'Bre-B', IC.qr]].map(([m, l, ic]) => `<button data-a="comethod" data-id="${m}" aria-pressed="${CO.method === m}">${ic}<span>${l}</span></button>`).join('')}</div>
    <div class="mp">${methodPanel(c)}</div>
    <div class="docsel"><label class="ck"><input type="checkbox" id="cofe"${CO.fe ? ' checked' : ''}> El cliente pide factura electrónica</label>${CO.fe ? `${buyerFields()}<p class="fine">Mise guarda sus datos. Emite la factura en tu sistema de facturación electrónica.</p>` : ''}</div>
    <div class="cofoot"><button class="btn pri copay" data-a="copay" data-co="paybtn"${payReady(c) ? '' : ' disabled'}>${payLabel(c)}</button></div></section></div></div>`;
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
  const t = tab(tid || U.table); if (!t || !liveItems(D.orders[t.id]).length) return;
  if (t.st === 'seated') { t.st = 'bill'; t.billAt = now(); feed('bill', `${tlabel(t)} pidió la cuenta`); save(); }
  const g = t.guest && guest(t.guest);
  CO = { tid: t.id, mode: 'one', parts: clamp(t.g || 2, 2, 6), partsPaid: 0, seatsPaid: [], seat: null, tip: null, tipCustom: '', method: 'cash', cashIn: '', ref: '', fe: false, buyer: { id: '', name: g ? g.n : t.who || '', mail: '' }, payments: [], done: null };
  closeSheet(); renderCO(true); render();
}
function closeCO() {
  if (!CO) return;
  if (CO.done) { A.codone(); return; }
  if (CO.payments.length) { toast('Ya hay pagos registrados en esta cuenta: termina de cobrar.', 'warn'); return; }
  CO = null; $('#co').innerHTML = '';
}
function pay() {
  const c = coCalc(); if (!payReady(c)) return;
  const amt = c.due, m = CO.method;
  if (m === 'cash') { const rec = +CO.cashIn || amt; registerPay({ method: 'Efectivo', amount: amt, change: Math.max(0, rec - amt) }); return; }
  registerPay({ method: m === 'card' ? 'Tarjeta' : 'Bre-B', amount: amt, ref: CO.ref.trim() });
}
function registerPay(p) {
  if (!CO) return;
  CO.payments.push(p);
  if (CO.mode === 'equal') CO.partsPaid++;
  if (CO.mode === 'seat' && CO.seat != null) { CO.seatsPaid.push(CO.seat); CO.seat = null; }
  CO.cashIn = ''; CO.ref = '';
  const c = coCalc();
  if (c.remaining <= 0) { finishSale(c); return; }
  beep('paid'); toast(`Pago registrado: ${cop(p.amount)} con ${mtx(p.method)}. Faltan ${cop(c.remaining)}`, 'ok');
  renderCO();
}
function finishSale(c) {
  const t = tab(CO.tid), d = today(), n = salesOf(d).length + 1, id = uid();
  const sale = { id, at: now(), day: d, num: `${d.slice(2).replace(/-/g, '')}-${String(n).padStart(3, '0')}`, tid: t.id, label: tlabel(t), ch: t.kind || 'salon', T: c.T, base: c.base, tax: c.tax, rate: c.rate, tip: c.tip, total: c.total, pays: CO.payments.slice(), sv: t.sv || null, g: t.kind ? 0 : t.g, guest: t.guest || null, ph: t.ph || '', tipAsk: CO.tip, items: c.items.map(i => ({ pid: i.pid, n: pname(i.pid), qty: i.qty, price: i.price })), fe: CO.fe ? { ...CO.buyer } : null };
  D.sales[id] = sale;
  const g = t.guest && guest(t.guest);
  if (g) { g.v = (g.v || 0) + 1; g.spent = (g.spent || 0) + c.T; g.lastAt = now(); g.fav = g.fav || {}; c.items.forEach(i => { if (!(prod(i.pid) || {}).sys) g.fav[i.pid] = (g.fav[i.pid] || 0) + i.qty; }); }
  delete D.orders[t.id];
  const isPed = t.zone === '_ped';
  if (isPed) delete D.tables[t.id];
  else { vals(D.tickets).forEach(k => { if (k.tid === t.id) delete D.tickets[k.id]; }); Object.assign(t, { st: 'dirty', g: 0, sv: null, guest: null, seatedAt: null, billAt: null }); }
  feed('paid', `${sale.label} pagó ${cop(c.total)} con ${paySummary(sale.pays)}`);
  CO.done = sale; U.view = isPed ? 'pedidos' : 'salon'; if (!isPed) U.zone = t.zone; U.table = null; U.tkOpen = false;
  commit(); renderCO(); beep('paid');
}
function receipt(s) {
  const r = D.rest, addr = [r.addr, r.city].filter(Boolean).join(', ');
  return `<div class="rcpt"><p class="rh">${esc((r.name || 'Restaurante').toUpperCase())}</p>${r.nit ? `<p class="rcn">NIT ${esc(r.nit)}</p>` : ''}${addr ? `<p class="rcn">${esc(addr)}</p>` : ''}${r.phone ? `<p class="rcn">Tel. ${esc(r.phone)}</p>` : ''}<p class="rcn">Comprobante de venta ${esc(s.num)}</p><p class="rcn">${dateLabel(s.at)}, ${clockLabel(s.at)}</p><p class="rcn">${esc(s.label)}${waiter(s.sv) ? `, atendió ${esc(waiter(s.sv).n)}` : ''}</p><hr>
  ${s.items.map(i => `<div class="rr"><span>${i.qty} ${esc(i.n)}</span><span>${i.price === 0 ? '0' : grp(i.price * i.qty)}</span></div>`).join('')}<hr>
  ${s.rate ? `<div class="rr"><span>Base</span><span>${grp(s.base)}</span></div><div class="rr"><span>${taxName(s.rate)}</span><span>${grp(s.tax)}</span></div>` : ''}<div class="rr"><span>Consumo</span><span>${grp(s.T)}</span></div>${s.tip ? `<div class="rr"><span>Propina voluntaria</span><span>${grp(s.tip)}</span></div>` : ''}
  <div class="rr big"><span>Total</span><span>$${grp(s.total)}</span></div>${s.pays.map(p => `<div class="rr"><span>${esc(p.method)}${p.ref ? ' ' + esc(p.ref) : ''}</span><span>${grp(p.amount)}</span></div>`).join('')}${sum(s.pays, p => p.change || 0) ? `<div class="rr"><span>Cambio</span><span>${grp(sum(s.pays, p => p.change || 0))}</span></div>` : ''}<hr>
  ${s.fe ? `<p class="rcn">Factura electrónica solicitada${s.fe.name ? ` por ${esc(s.fe.name)}` : ''}${s.fe.id ? `, ${esc(s.fe.id)}` : ''}</p>` : ''}<p class="rcn">Comprobante interno. No reemplaza la factura electrónica.</p><p class="rcn">Gracias por tu visita</p></div>`;
}
function receiptText(s) {
  const L = [`${D.rest.name || 'Restaurante'}`, `Comprobante ${s.num}, ${dateLabel(s.at)} ${clockLabel(s.at)}`, ''];
  s.items.forEach(i => L.push(`${i.qty} ${i.n}: ${i.price === 0 ? 'cortesía' : cop(i.price * i.qty)}`));
  L.push('', `Consumo: ${cop(s.T)}`); if (s.rate) L.push(`${taxName(s.rate)} incluido: ${cop(s.tax)}`); if (s.tip) L.push(`Propina voluntaria: ${cop(s.tip)}`);
  L.push(`Total: ${cop(s.total)}`, `Pago: ${paySummary(s.pays)}`, '', '¡Gracias por tu visita!');
  return L.join('\n');
}
function printReceipt(s) {
  const css = `@page{size:80mm auto;margin:4mm}body{margin:0;font:12px/1.35 "Courier New",ui-monospace,monospace;color:#000}.rcpt{width:72mm}.rh{font-weight:700;font-size:15px;text-align:center;margin:0 0 4px}.rcn{text-align:center;margin:2px 0}.rr{display:flex;justify-content:space-between;gap:8px;margin:2px 0}.rr span:last-child{white-space:nowrap}.big{font-weight:700;font-size:14px;margin:6px 0}hr{border:0;border-top:1px dashed #000;margin:6px 0}`;
  let f = $('#printf'); if (f) f.remove();
  f = document.createElement('iframe'); f.id = 'printf'; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(f);
  const doc = f.contentDocument; doc.open(); doc.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Comprobante ${esc(s.num)}</title><style>${css}</style></head><body>${receipt(s)}</body></html>`); doc.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('No se pudo abrir la impresión en este navegador.', 'warn'); } }, 120);
}
function coDone() {
  const s = CO.done, change = sum(s.pays, p => p.change || 0), g = s.guest && guest(s.guest), ph = (g && g.ph) || s.ph;
  return `<div class="co stay"><div class="cobox done" role="dialog" aria-modal="true" aria-labelledby="coh"><section class="cocol okc"><div class="okm"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h2 id="coh">${esc(s.label)} pagada</h2><p class="lead">${cop(s.total)} con ${paySummary(s.pays)}.</p>
  <ul class="facts"><li><span>Propina</span><b>${s.tip ? `${cop(s.tip)}, aceptada por el cliente` : s.tipAsk === 'no' ? 'El cliente prefirió no incluirla' : 'Sin propina'}</b></li><li><span>Comprobante</span><b>${esc(s.num)}, interno</b></li>${s.fe ? `<li><span>Factura electrónica</span><b>Pendiente: emítela en tu sistema de facturación</b></li>` : ''}${change ? `<li><span>Cambio</span><b>${cop(change)}</b></li>` : ''}</ul>
  <p class="fine">${s.ch === 'salon' ? 'La mesa queda marcada por limpiar en el plano.' : 'El pedido salió de la lista de pedidos activos.'}</p><div class="acts"><button class="btn pri" data-a="codone">${s.ch === 'salon' ? 'Volver al salón' : 'Volver a pedidos'}</button><button class="btn" data-a="coprint">Imprimir</button>${ph ? '<button class="btn" data-a="cowa">Enviar por WhatsApp</button>' : ''}</div></section>
  <section class="cocol printer" aria-label="Comprobante"><div class="slot"></div><div class="rcw">${receipt(s)}</div></section></div></div>`;
}

/* ---------- búsqueda ---------- */
function cmdItems(q) {
  const out = [], inOrder = U.view === 'order' && tab(U.table);
  VIEWS.forEach(v => out.push({ l: `Ir a ${v.n}`, h: 'Sección', k: v.n, run: () => go(v.id) }));
  tableList().forEach(t => out.push({ l: `Mesa ${t.n}`, h: `${(zone(t.zone) || {}).n || ''}, ${stateName(t)}`, k: `mesa ${t.n}`, run: () => openTable(t.id) }));
  pedList().forEach(t => out.push({ l: tlabel(t), h: t.who || 'Pedido', k: `${tlabel(t)} ${t.who || ''} pedido`, run: () => { U.ch = t.id; go('pedidos'); } }));
  guestList().forEach(g => out.push({ l: g.n, h: 'Cliente', k: g.n + ' ' + (g.ph || ''), run: () => { U.guest = g.id; go('clientes'); } }));
  prodList().forEach(p => out.push(inOrder ? { l: `Agregar ${p.n}`, h: cop(p.p), k: p.n + ' ' + (p.a || []).join(' '), run: () => tapProduct(p.id, null) } : { l: p.n, h: `Carta, ${cop(p.p)}`, k: p.n + ' ' + (p.a || []).join(' '), run: () => { closeCmd(); prodForm(p.id); } }));
  out.push({ l: 'Nuevo pedido', h: 'Pedidos', k: 'nuevo pedido llevar domicilio', run: () => { go('pedidos'); pedForm('llevar'); } });
  out.push({ l: 'Nuevo cliente', h: 'Clientes', k: 'nuevo cliente registrar', run: () => guestForm(null, 'none') });
  out.push({ l: 'Hacer cierre de caja', h: 'Caja', k: 'cierre caja arqueo', run: () => { go('pulso'); cierreSheet(); } });
  out.push({ l: 'Ver cómo se usa Mise', h: 'Ayuda', k: 'ayuda recorrido tutorial guia como se usa', run: () => setTimeout(tourStart, 60) });
  if (inOrder) out.push({ l: 'Escribir comanda', h: tlabel(tab(U.table)), k: 'comanda escribir dictar voz', run: nlSheet });
  const qq = norm(q.trim());
  if (!qq) return out.filter(x => x.h === 'Sección' || x.h === 'Ayuda' || (/^Mesa/.test(x.l) && /cuenta|ocupada/.test(x.h))).slice(0, 10);
  const sc = x => { const t = norm(x.l + ' ' + x.k), i = t.indexOf(qq); return i < 0 ? -1 : i === 0 ? 3 : t.includes(' ' + qq) ? 2 : 1; };
  return out.map(x => [x, sc(x)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([x]) => x);
}
function renderCmdList() {
  CMD.res = cmdItems(CMD.q);
  $('#cmdl').innerHTML = CMD.res.length ? CMD.res.map((r, i) => `<li role="option" aria-selected="${i === CMD.i}"><button data-a="cmdgo" data-id="${i}"><span>${esc(r.l)}</span><small>${esc(r.h)}</small></button></li>`).join('') : `<li class="none">Nada con “${esc(CMD.q)}”. Prueba con el número de una mesa, un plato o un cliente.</li>`;
}
function openCmd() {
  if (!D.setup.done) return;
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
