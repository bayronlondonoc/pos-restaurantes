/* Mise POS: acciones, eventos y arranque. */
'use strict';

function freeSpot(z, ex) {
  const ts = tableList(z).filter(t => t.id !== ex), y0 = (zone(z) || {}).kind === 'barra' ? 250 : 150;
  let best = { x: 480, y: 410, d: -1 };
  for (let y = y0; y <= 740; y += 110) for (let x = 120; x <= 840; x += 120) {
    const d = ts.length ? Math.min(...ts.map(t => Math.hypot(t.x - x, t.y - y))) : 9999;
    if (d > 170) return { x, y };
    if (d > best.d) best = { x, y, d };
  }
  return best;
}
const confirmSheet = (title, tx, act, id, label) => openSheet(`<h2 class="shh">${title}</h2><p class="shp">${tx}</p><div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn bad" data-a="${act}" data-id="${id || ''}">${label}</button></div>`);

const A = {
  /* navegación */
  go: id => go(id),
  ajgo: id => { U.aj = id || 'rest'; go('ajustes'); },
  ajtab: id => { U.aj = id; render(); },
  zone: id => { U.zone = id; render(); },
  edit: () => { U.edit = !U.edit; render(); },
  tbladd: () => { const t = addTable(U.zone, 4); if (!t) return; const p = freeSpot(U.zone, t.id); t.x = p.x; t.y = p.y; U.pop = t.id; commit(); toast(`Mesa ${t.n} agregada. Arrástrala a su lugar.`, 'ok'); },
  syncinfo: () => openSheet(SYNC.mode === 'local' ? `<h2 class="shh">Datos en este equipo</h2><p class="shp">Por ahora Mise guarda todo en este navegador. Si abres Mise en dos pestañas de este mismo equipo, se mantienen al día entre ellas.</p><p class="sub">Para usarlo en varios equipos a la vez (salón, cocina y caja) falta conectar la base de datos en línea. Mientras tanto, descarga una copia en Ajustes, en Datos.</p><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button><button class="btn" data-a="ajgo" data-id="datos">Ir a Datos</button></div>` : `<h2 class="shh">${SYNC.online ? 'Sincronizado' : 'Sin conexión'}</h2><p class="shp">${SYNC.online ? 'Los cambios llegan a todos los equipos del restaurante.' : 'Sigues trabajando: los cambios se guardan aquí y se envían cuando vuelva la conexión.'}</p><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button></div>`),

  /* salón y mesas */
  table: id => openTable(id),
  cobrar: id => { const t = tab(id); if (!t) return; U.table = id; if (t.zone !== '_ped') U.zone = t.zone; U.view = 'order'; render(); openCheckout(id); },
  pgcancel: () => { U.pendingGuest = null; render(); },
  ssg: n => { SS.g = +n; renderSeat(); },
  sssv: s => { SS.sv = SS.sv === s ? null : s; renderSeat(); },
  ssgu: g => { SS.guest = g || null; const l = $('#ssgl'); if (l) l.innerHTML = seatGuestChips(); },
  ssgo: () => {
    const t = tab(SS.tid); if (!t) return;
    if (!(t.st === 'free' || t.st === 'res')) { toast(`La mesa ${t.n} ya no está libre`, 'warn'); closeSheet(); render(); return; }
    const wasRes = t.st === 'res', gid = SS.guest || null;
    Object.assign(t, { st: 'seated', g: SS.g, sv: SS.sv, guest: gid, seatedAt: now(), billAt: null });
    D.orders[t.id] = { it: {} };
    vals(D.res).forEach(r => { if ((wasRes && r.table === t.id) || (gid && r.guest === gid)) delete D.res[r.id]; });
    feed('seat', `Mesa ${t.n} abierta para ${SS.g} ${plural(SS.g, 'persona', 'personas')}${waiter(SS.sv) ? ` con ${waiter(SS.sv).n}` : ''}`);
    U.pendingGuest = null; U.pop = t.id; U.table = t.id; U.seat = 0; U.pq = '';
    closeSheet(); save(); go('order');
    const g = gid && guest(gid);
    if (g && (g.al || []).length) toast(`${g.n} tiene alergia a ${list(g.al)}. Mise te avisa si pides algo que lo contenga.`, 'warn');
  },
  resnew: id => resForm(id),
  rfp: d => { rfSync(); RF.people = clamp(RF.people + +d, 1, 40); renderRes(); },
  rfback: () => { rfSync(); RF = null; if (SS) renderSeat(); else closeSheet(); },
  rfgo: () => {
    rfSync();
    if (!RF.name) { toast('Escribe a nombre de quién es la reserva', 'warn'); return; }
    const t = tab(RF.tid); if (!t || t.st !== 'free') { toast('La mesa ya no está libre', 'warn'); closeSheet(); render(); return; }
    const [hh, mm] = RF.time.split(':').map(Number), d = new Date(); d.setHours(hh || 0, mm || 0, 0, 0);
    let at = d.getTime(); if (at < now() - 30 * MIN) at += 24 * HOUR;
    const id = uid(), gid = RF.guest || (SS && SS.guest) || null;
    D.res[id] = { id, guest: gid, name: nameCase(RF.name), people: RF.people, at, table: t.id, ph: RF.ph, note: RF.note };
    t.st = 'res';
    feed('res', `Reserva de ${nameCase(RF.name)} para ${RF.people} a las ${clockLabel(at)}, mesa ${t.n}`);
    U.pop = t.id; closeSheet(); commit(); toast('Reserva guardada', 'ok');
  },
  resseat: id => { const r = resOf(id); closeSheet(); seatSheet(id, { g: r ? r.people : 2, guest: r ? r.guest : null }); },
  resfree: id => { const t = tab(id); if (!t) return; t.st = 'free'; vals(D.res).forEach(r => { if (r.table === id) { feed('res', `Reserva de ${r.name} cancelada`); delete D.res[r.id]; } }); U.pop = id; closeSheet(); commit(); toast(`Mesa ${t.n} libre`, 'ok'); },

  /* comanda */
  cat: id => { U.cat = id; U.pq = ''; render(); const g = $('#pgrid'); if (g) g.scrollTop = 0; },
  seat: s => { U.seat = +s; render(); },
  prod: (id, el) => tapProduct(id, el.getBoundingClientRect()),
  qty: (id, el) => {
    const o = D.orders[U.table], it = o && o.it[id]; if (!it) return;
    const d = +el.dataset.d;
    if (d > 0 && avail(it.pid) < sum(liveItems(o).filter(i => i.state === 'new' && i.pid === it.pid), i => i.qty) + 1) { toast(`No quedan más ${pname(it.pid)}`, 'warn'); return; }
    it.qty += d; if (it.qty <= 0) delete o.it[id];
    commit();
  },
  void: id => voidSheet(id),
  vgo: (why, el) => {
    const o = D.orders[U.table], it = o && o.it[el.dataset.u], t = tab(U.table); if (!it || !t) return;
    it.state = 'void';
    vals(D.tickets).forEach(k => { if (k.it[it.uid]) { delete k.it[it.uid]; if (!vals(k.it).length) delete D.tickets[k.id]; } });
    audit(waiterName(t.sv) || 'Caja', `Anuló ${it.qty} ${pname(it.pid)} en ${tlabel(t).toLowerCase()}`, why);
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
    vals(D.tickets).forEach(k => { if (k.tid === a.id) { k.tid = b.id; k.label = tlabel(b); } });
    Object.assign(a, { st: 'dirty', g: 0, sv: null, guest: null, seatedAt: null, billAt: null });
    feed('seat', `La mesa ${a.n} pasó a la mesa ${b.n}`);
    U.table = b.id; U.zone = b.zone; U.pop = b.id;
    closeSheet(); commit(); toast(`Ahora es la mesa ${b.n}`, 'ok');
  },
  linkguest: () => linkSheet(),
  linkgo: id => { const t = tab(U.table), g = guest(id); if (!t || !g) return; t.guest = id; closeSheet(); commit(); toast((g.al || []).length ? `Cliente asociado. Alergia: ${list(g.al)}` : 'Cliente asociado', (g.al || []).length ? 'warn' : 'ok'); },
  tkopen: () => { U.tkOpen = true; const o = $('.order'); if (o) o.classList.add('tk-open'); },
  tkclose: () => { U.tkOpen = false; const o = $('.order'); if (o) o.classList.remove('tk-open'); },
  served: () => { const o = D.orders[U.table]; if (!o) return; liveItems(o).forEach(i => { if (i.state === 'ready') i.state = 'served'; }); commit(); toast('Marcado como servido', 'ok'); },
  nl: () => nlSheet(),
  nlex: i => {
    if (!NS) return;
    const tx = NS.ex[+i], ta = $('#nlt'); if (!ta || !tx) return;
    clearInterval(NS.timer);
    let k = 0;
    const tm = setInterval(() => { if (!NS || NS.timer !== tm || !$('#nlt')) { clearInterval(tm); return; } k += 2; ta.value = tx.slice(0, k); NS.text = ta.value; refreshNl(); if (k >= tx.length) clearInterval(tm); }, reduced ? 1 : 24);
    NS.timer = tm;
  },
  nladd: () => {
    if (!NS || !NS.parsed.length) return;
    const t = tab(U.table); if (!t) return;
    if (!NS.ack && NS.parsed.some(it => allergyHit(it.pid, t.guest).length)) { NS.ack = true; updNl(); toast('Hay un plato con alergia de la mesa. Toca otra vez para agregarlo marcado.', 'warn'); return; }
    const o = ord(t.id), fresh = [], t0 = now();
    let n = 0;
    NS.parsed.forEach((it, ix) => {
      const q = Math.min(it.qty, avail(it.pid) - sum(liveItems(o).filter(i => i.state === 'new' && i.pid === it.pid), i => i.qty)); if (q < 1) return;
      const x = { uid: uid(), pid: it.pid, qty: q, seat: it.seat <= (t.g || 0) ? it.seat : 0, mods: it.mods, note: it.warn.length ? `Confirmar ${list(it.warn)}` : '', state: 'new', sentAt: null, price: prod(it.pid).p, at: t0 + ix };
      o.it[x.uid] = x; fresh.push(x.uid); n += q;
    });
    closeSheet(); U.fresh = fresh; commit();
    toast(n ? `${n} ${plural(n, 'ítem agregado', 'ítems agregados')} a ${tlabel(t).toLowerCase()}` : 'No se agregó nada: revisa el inventario', n ? 'ok' : 'warn');
  },
  mic: () => {
    if (!NS) return;
    if (NS.rec) { try { NS.rec.stop(); } catch (e) {} return; }
    try {
      const r = new SR(); r.lang = 'es-CO'; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = e => { if (!NS) return; NS.text = [...e.results].map(x => x[0].transcript).join(' '); const ta = $('#nlt'); if (ta) ta.value = NS.text; refreshNl(); };
      r.onerror = e => { toast(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'El micrófono está bloqueado. Dale permiso al navegador o escribe la comanda.' : 'No se pudo dictar. Escribe la comanda.', 'warn'); };
      r.onend = () => { if (NS) NS.rec = null; const b = $('#micb'); if (b) b.setAttribute('aria-pressed', 'false'); };
      r.start(); NS.rec = r; const b = $('#micb'); if (b) b.setAttribute('aria-pressed', 'true');
    } catch (e) { toast('No se pudo usar el micrófono aquí. Escribe la comanda.', 'warn'); }
  },
  sclose: () => closeSheet(),
  shbg: (id, el, e) => { if (e.target === el) closeSheet(); },
  alok: () => { const x = PEND; if (!x) return; closeSheet(); addItem(x.pid, x.opt, x.rect, true); },
  mterm: o => { MS.term = o; renderMods(); },
  mog: o => { MS.og = o; renderMods(); },
  msin: id => { MS.sin = MS.sin.includes(id) ? MS.sin.filter(x => x !== id) : [...MS.sin, id]; renderMods(); },
  mseat: s => { MS.seat = +s; renderMods(); },
  mq: d => { MS.qty = clamp(MS.qty + +d, 1, 20); renderMods(); },
  madd: () => { const mods = [...(MS.term ? [MS.term] : []), ...(MS.og ? [MS.og] : []), ...MS.sin.map(x => 'Sin ' + x.toLowerCase())], x = { pid: MS.pid, opt: { qty: MS.qty, mods, note: MS.note.trim(), seat: MS.seat }, rect: MS.rect }; closeSheet(); addItem(x.pid, x.opt, x.rect, false); },

  /* cocina */
  station: s => { U.station = s; render(); },
  ki: (id, el) => { const k = D.tickets[id]; if (!k) return; const i = k.it[el.dataset.u]; if (!i) return; i.done = !i.done; if (vals(k.it).every(x => x.done)) bumpTicket(id); else commit(); },
  bump: id => bumpTicket(id),
  krail: d => { const r = $('#rail'); if (r) r.scrollBy({ left: +d * 284, behavior: reduced ? 'auto' : 'smooth' }); },

  /* pedidos */
  ch: id => { U.ch = id; if (U.view !== 'pedidos') go('pedidos'); else render(); },
  pednew: () => pedForm('llevar'),
  pfk: k => { pfSync(); PF.kind = k; renderPed(); },
  pfsv: s => { pfSync(); PF.sv = PF.sv === s ? null : s; renderPed(); },
  pfgo: () => {
    pfSync();
    if (!PF.who) { toast('Escribe el nombre del cliente', 'warn'); return; }
    if (PF.kind === 'dom' && !PF.addr) { toast('Escribe la dirección del domicilio', 'warn'); return; }
    let gid = null; const phd = PF.ph.replace(/\D/g, '');
    if (phd.length >= 7) { const g = guestList().find(x => (x.ph || '').replace(/\D/g, '') === phd); if (g) gid = g.id; else { gid = 'g' + uid(); D.guests[gid] = { id: gid, n: nameCase(PF.who), ph: PF.ph, al: [], bd: '', pref: '', at: now(), v: 0, spent: 0, lastAt: null, fav: {} }; } }
    const n = 1 + pedList().length + salesOf(today()).filter(s => s.ch !== 'salon').length, id = 'P' + uid();
    D.tables[id] = { id, n: String(n), zone: '_ped', kind: PF.kind, shape: 'r2', x: 0, y: 0, o: 0, st: 'seated', g: 1, sv: PF.sv, guest: gid, seatedAt: now(), billAt: null, who: nameCase(PF.who), ph: PF.ph, addr: PF.addr };
    D.orders[id] = { it: {} };
    const fee = +PF.fee || 0;
    if (PF.kind === 'dom' && fee > 0) { const u = uid(); D.orders[id].it[u] = { uid: u, pid: '_dom', qty: 1, seat: 0, mods: [], note: '', state: 'served', sentAt: now(), price: fee, at: now() }; }
    feed(PF.kind, `${tlabel(D.tables[id])} de ${nameCase(PF.who)}`);
    U.table = id; U.ch = id; U.pq = ''; U.seat = 0;
    closeSheet(); save(); go('order');
  },
  pedout: id => { const o = D.orders[id], t = tab(id); if (!o || !t) return; liveItems(o).forEach(i => { if (i.state === 'ready') i.state = 'served'; }); feed(t.kind, `${tlabel(t)} entregado`); commit(); toast('Pedido entregado. Falta cobrarlo.', 'ok'); },
  pedcancel: id => { const t = tab(id); if (!t) return; confirmSheet(`¿Cancelar ${esc(tlabel(t).toLowerCase())}?`, `El pedido de ${esc(t.who || 'este cliente')} se elimina y queda registrado en movimientos sensibles.`, 'pedcgo', id, 'Cancelar pedido'); },
  pedcgo: id => { const t = tab(id); if (!t) return; delete D.orders[id]; vals(D.tickets).forEach(k => { if (k.tid === id) delete D.tickets[k.id]; }); delete D.tables[id]; audit('Caja', `Canceló ${tlabel(t).toLowerCase()} de ${t.who || 'un cliente'}`, 'Pedido cancelado antes de cocina'); U.ch = null; closeSheet(); commit(); toast('Pedido cancelado', 'ok'); },

  /* clientes */
  gsel: id => { U.guest = id; render(); },
  gseg: id => { U.gseg = id; render(); },
  gopen: id => { U.guest = id; go('clientes'); },
  gseat: id => { const g = guest(id); if (!g) return; U.pendingGuest = id; go('salon'); toast(`Elige una mesa libre para ${g.n}`, 'info'); },
  gnew: from => guestForm(null, from === 'seat' && SS ? 'seat' : from === 'link' ? 'link' : 'none'),
  gedit: id => guestForm(id, 'none'),
  gfal: a => { gfSync(); GF.al = GF.al.includes(a) ? GF.al.filter(x => x !== a) : [...GF.al, a]; renderGuestForm(); },
  gfcancel: () => { const from = GF && GF.from; GF = null; if (from === 'seat' && SS) renderSeat(); else if (from === 'link') linkSheet(); else closeSheet(); },
  gfsave: () => {
    gfSync();
    if (!GF.n) { toast('Escribe el nombre del cliente', 'warn'); return; }
    const phd = GF.ph.replace(/\D/g, '');
    if (phd) { const dup = guestList().find(g => g.id !== GF.id && (g.ph || '').replace(/\D/g, '') === phd); if (dup) { toast(`Ese celular ya es de ${dup.n}`, 'warn'); return; } }
    const isNew = !GF.id, id = GF.id || 'g' + uid();
    const g = D.guests[id] || (D.guests[id] = { id, at: now(), v: 0, spent: 0, lastAt: null, fav: {} });
    Object.assign(g, { n: nameCase(GF.n), ph: GF.ph, al: GF.al, bd: GF.bm && GF.bd ? `${pad2(GF.bm)}-${pad2(GF.bd)}` : '', pref: GF.pref });
    const from = GF.from; GF = null;
    if (from === 'seat' && SS) { SS.guest = id; SS.q = ''; save(); renderSeat(); toast(`${g.n} quedó registrado`, 'ok'); return; }
    if (from === 'link') { const t = tab(U.table); if (t) t.guest = id; closeSheet(); commit(); toast(`${g.n} quedó registrado y asociado`, 'ok'); return; }
    U.guest = id; closeSheet(); commit(); toast(isNew ? `${g.n} quedó registrado` : 'Cliente actualizado', 'ok');
  },
  gfdel: () => { if (!GF || !GF.id) return; confirmSheet('¿Eliminar este cliente?', 'Se borran sus datos, su historial de visitas y sus gustos. Las ventas quedan registradas.', 'gfdelgo', GF.id, 'Eliminar cliente'); },
  gfdelgo: id => { const g = guest(id); if (!g) return; vals(D.tables).forEach(t => { if (t.guest === id) t.guest = null; }); vals(D.res).forEach(r => { if (r.guest === id) r.guest = null; }); delete D.guests[id]; U.guest = null; closeSheet(); commit(); toast('Cliente eliminado', 'ok'); },
  gwa: id => { const g = guest(id); if (!g || !g.ph) return; openSheet(`<h2 class="shh">Mensaje para ${esc(g.n)}</h2><p class="shp">${esc(g.ph)}. Revisa el texto: se abre WhatsApp con el mensaje listo para enviar.</p><label class="fld"><span>Mensaje</span><textarea id="waq" class="waq">${esc(waMsg(g))}</textarea></label><div class="shact"><button class="btn gh" data-a="sclose">Cerrar</button><button class="btn" data-a="copywa">Copiar</button><button class="btn pri" data-a="openwa" data-id="${g.id}">Abrir WhatsApp</button></div>`); },
  copywa: () => { const ta = $('#waq'); if (ta) copyText(ta.value, 'Mensaje copiado'); },
  openwa: id => { const g = guest(id), ta = $('#waq'), link = g && waLink(g.ph, ta ? ta.value : waMsg(g)); if (!link) { toast('Revisa el celular del cliente: debe tener 10 dígitos', 'warn'); return; } window.open(link, '_blank', 'noopener'); closeSheet(); },

  /* inventario */
  ingnew: () => ingForm(null),
  inged: id => ingForm(id),
  ingin: id => ingInForm(id),
  eiu: u => { ingSync(); ED.u = u; renderIngForm(); },
  eisave: () => {
    ingSync();
    if (!ED.n) { toast('Escribe el nombre del insumo', 'warn'); return; }
    const id = ED.id || 'i' + uid(), was = D.ing[id], st = decimal(ED.st), cur = stocks()[id] || 0;
    const i = was || (D.ing[id] = { id, o: nextO(D.ing), stock: 0, countAt: 0 });
    Object.assign(i, { n: cap(ED.n), u: ED.u, par: decimal(ED.par), cost: +ED.cost || 0, off: false });
    if (!was || Math.abs(st - cur) > 1e-9) { i.stock = st; i.countAt = now(); }
    closeSheet(); commit(); toast(was ? 'Insumo actualizado' : 'Insumo agregado', 'ok');
  },
  eidel: () => { const i = ED && ingr(ED.id); if (!i) return; i.off = true; closeSheet(); commit(); toast('Insumo eliminado', 'ok'); },
  iigo: () => {
    const q = decimal(fv('ii-q')), c = money(fv('ii-c')), i = ED && ingr(ED.id); if (!i) return;
    if (q <= 0) { toast('Escribe la cantidad que entra', 'warn'); return; }
    const id = uid(); D.moves[id] = { id, at: now(), q: { [i.id]: q } }; if (c) i.cost = c;
    closeSheet(); commit(); toast(`Entrada registrada: ${fq(q)} ${i.u} de ${i.n.toLowerCase()}`, 'ok');
  },
  recipe: id => { U.recipe = id; render(); },
  supplier: () => { const rows = runRows().filter(r => r.par && r.st < r.par); copyText(`Pedido para ${D.rest.name || 'el restaurante'}:\n` + rows.map(r => `- ${r.n}: ${fq(+(r.par - r.st).toFixed(1))} ${r.u}`).join('\n'), 'Pedido copiado para enviarlo al proveedor'); },

  /* pulso y caja */
  cierre: () => cierreSheet(),
  cierre1: () => { CS.step = 1; renderCierre(); },
  cierre2: () => { if (!CS.counted) { toast('Escribe cuánto efectivo contaste', 'warn'); return; } CS.step = 2; renderCierre(); },
  cierregu: () => { const exp = cashExpected(), c = +CS.counted || 0, d = c - exp, id = uid(); D.cierres[id] = { id, at: now(), day: today(), exp, counted: c, d }; audit('Caja', `Hizo el cierre de caja con diferencia de ${cop(d)}`, d === 0 ? 'La caja cuadró' : 'Diferencia por revisar'); closeSheet(); commit(); toast('Cierre de caja guardado', 'ok'); },

  /* ajustes: restaurante, carta, salón, equipo y datos */
  ajrest: () => { if (!D.rest.name.trim()) { toast('El restaurante necesita un nombre', 'warn'); return; } D.rest.name = D.rest.name.trim(); commit(); toast('Datos del restaurante guardados', 'ok'); },
  catsug: n => { const id = 'c' + uid(); D.cats[id] = { id, n, c: PAL[catList().length % PAL.length], o: nextO(D.cats) }; PASTE = { c: id, s: stnFor(n), t: PASTE ? PASTE.t : '' }; commit(); },
  catnew: () => catForm(null),
  catedit: id => catForm(id),
  eccol: c => { ED.n = fv('ec-n'); ED.c = c; renderCatForm(); },
  ecsave: () => {
    ED.n = fv('ec-n'); if (!ED.n) { toast('Escribe el nombre de la categoría', 'warn'); return; }
    const isNew = !ED.id, id = ED.id || 'c' + uid(), c = D.cats[id] || (D.cats[id] = { id, o: nextO(D.cats) });
    c.n = cap(ED.n); c.c = ED.c;
    if (isNew) PASTE = { c: id, s: stnFor(c.n), t: PASTE ? PASTE.t : '' };
    closeSheet(); commit(); toast('Categoría guardada', 'ok');
  },
  ecdel: () => { if (!ED || !ED.id || prodList(ED.id).length) return; delete D.cats[ED.id]; closeSheet(); commit(); toast('Categoría eliminada', 'ok'); },
  pladd: () => {
    if (!PASTE || !cat(PASTE.c)) return;
    const pr = parseMenu(PASTE.t); if (!pr.ok.length) return;
    let o = nextO(D.prods);
    pr.ok.forEach(x => { const id = 'p' + uid(); D.prods[id] = { id, n: x.n, c: PASTE.c, p: x.p, s: PASTE.s, al: [], term: false, sin: [], og: null, a: [], r: {}, o: o++ }; });
    const n = pr.ok.length; PASTE.t = pr.bad.join('\n');
    commit(); toast(`${n} ${plural(n, 'plato agregado', 'platos agregados')}${pr.bad.length ? `. Revisa ${pr.bad.length} sin precio` : ''}`, 'ok');
  },
  prodnew: () => prodForm(null),
  prodedit: id => prodForm(id),
  edcat: id => { edSync(); ED.c = id; renderProdForm(); },
  edstn: s => { edSync(); ED.s = s; renderProdForm(); },
  edal: a => { edSync(); ED.al = ED.al.includes(a) ? ED.al.filter(x => x !== a) : [...ED.al, a]; renderProdForm(); },
  edradd: () => { edSync(); const ig = ingList(); if (!ig.length) return; ED.r.push({ k: (ig.find(x => !ED.r.some(r => r.k === x.id)) || ig[0]).id, q: '1' }); renderProdForm(); },
  edrdel: i => { edSync(); ED.r.splice(+i, 1); renderProdForm(); },
  edpsave: () => {
    edSync();
    if (!ED.n) { toast('Escribe el nombre del plato', 'warn'); return; }
    if (!(+ED.price > 0)) { toast('Escribe el precio del plato', 'warn'); return; }
    if (!cat(ED.c)) { toast('Elige una categoría', 'warn'); return; }
    const isNew = !ED.id, id = ED.id || 'p' + uid(), p = D.prods[id] || (D.prods[id] = { id, o: nextO(D.prods) });
    const lst = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
    const r = {}; ED.r.forEach(x => { const q = decimal(x.q); if (x.k && ingr(x.k) && q > 0) r[x.k] = q; });
    Object.assign(p, { n: cap(ED.n), c: ED.c, p: +ED.price, s: ED.s, al: ED.al, term: ED.term, sin: lst(ED.sin).map(cap), og: lst(ED.ogO).length ? { n: cap(ED.ogN) || 'Opción', opts: lst(ED.ogO).map(cap) } : null, a: lst(ED.a), r, off: false });
    closeSheet(); commit(); toast(isNew ? 'Plato agregado' : 'Plato actualizado', 'ok');
  },
  edpdel: () => { const p = ED && prod(ED.id); if (!p) return; p.off = true; closeSheet(); commit(); toast('Plato quitado de la carta', 'ok'); },
  zonenew: () => zoneForm(null),
  zoneedit: id => zoneForm(id),
  zonelay: id => { layoutZone(id); commit(); toast('Plano reacomodado', 'ok'); },
  ezk: k => { ED.n = fv('ez-n'); ED.zk = k; renderZoneForm(); },
  ezc: d => { ED.n = fv('ez-n'); ED.cnt = clamp(ED.cnt + +d, 1, 60); renderZoneForm(); },
  ezs: s => { ED.n = fv('ez-n'); ED.seats = +s; renderZoneForm(); },
  ezsave: () => {
    ED.n = fv('ez-n'); if (!ED.n) { toast('Escribe el nombre de la zona', 'warn'); return; }
    if (ED.id) zone(ED.id).n = cap(ED.n);
    else { const id = 'z' + uid(); D.zones[id] = { id, n: cap(ED.n), kind: ED.zk, o: nextO(D.zones) }; for (let k = 0; k < ED.cnt; k++) addTable(id, ED.zk === 'barra' ? 1 : ED.seats); layoutZone(id); U.zone = id; }
    const isNew = !ED.id; closeSheet(); commit(); toast(isNew ? 'Zona creada' : 'Zona guardada', 'ok');
  },
  ezdel: () => { const id = ED && ED.id; if (!id) return; tableList(id).forEach(t => { delete D.tables[t.id]; delete D.orders[t.id]; }); delete D.zones[id]; if (U.zone === id) U.zone = null; closeSheet(); commit(); toast('Zona eliminada', 'ok'); },
  tbledit: id => tableForm(id),
  tbladdz: zid => { const t = addTable(zid, 4); if (!t) return; const p = freeSpot(zid, t.id); t.x = p.x; t.y = p.y; commit(); toast(`${(zone(zid) || {}).kind === 'barra' ? 'Puesto' : 'Mesa'} ${t.n} agregado`, 'ok'); },
  ets: s => { ED.n = fv('et-n'); ED.seats = +s; renderTableForm(); },
  etsave: () => {
    const t = tab(ED.id); if (!t) return;
    const n = fv('et-n'); if (!n) { toast('Escribe el nombre o número de la mesa', 'warn'); return; }
    const dup = tableList().find(x => x.id !== t.id && norm(x.n) === norm(n)); if (dup) { toast(`Ya hay una mesa ${n}`, 'warn'); return; }
    t.n = n; if ((zone(t.zone) || {}).kind !== 'barra') t.shape = SHAPE_OF[ED.seats] || 'q4';
    closeSheet(); commit(); toast('Mesa guardada', 'ok');
  },
  etdel: () => {
    const t = ED && tab(ED.id); if (!t || live(t) || t.st === 'res') return;
    const bar = (zone(t.zone) || {}).kind === 'barra';
    confirmSheet(`¿Quitar ${bar ? 'el puesto' : 'la mesa'} ${esc(t.n)}?`, 'Sale del plano y de la lista de mesas. Las ventas que ya tuvo se quedan en el historial.', 'etdelgo', t.id, bar ? 'Quitar puesto' : 'Quitar mesa');
  },
  etdelgo: id => {
    const t = tab(id); if (!t || live(t) || t.st === 'res') { closeSheet(); return; }
    const bar = (zone(t.zone) || {}).kind === 'barra', what = `${bar ? 'Puesto' : 'Mesa'} ${t.n} ${bar ? 'quitado' : 'quitada'}`;
    delete D.tables[t.id]; delete D.orders[t.id]; vals(D.res).forEach(r => { if (r.table === t.id) r.table = null; });
    feed('setup', `${what} del salón`); closeSheet(); commit(); toast(what, 'ok');
  },
  stdel: id => { const s = waiter(id); if (!s) return; s.off = true; commit(); toast(`${s.n} salió del equipo`, 'ok'); },
  expgo: () => exportData(),
  impgo: () => { const i = $('#impf'); if (i) { i.value = ''; i.click(); } },
  wipe: () => confirmSheet('¿Borrar todo?', `Se elimina ${esc(D.rest.name || 'el restaurante')} con su carta, mesas, equipo, clientes y ventas de este equipo. Descarga una copia antes si la necesitas.`, 'wipego', '', 'Sí, borrar todo'),
  wipego: () => { D = blank(); WZ = null; CO = null; PASTE = null; $('#co').innerHTML = ''; closeSheet(); Object.assign(U, { view: 'salon', zone: null, table: null, guest: null, ch: null, aj: 'rest' }); commit(); toast('Se borró todo. Puedes registrar el restaurante de nuevo.', 'ok'); },

  /* registro */
  wznext: () => {
    if (WZ.step === 1) {
      D.rest.name = D.rest.name.trim(); D.rest.owner = nameCase(D.rest.owner); D.rest.phone = D.rest.phone.trim();
      const miss = [!D.rest.name && 'el nombre del restaurante', !D.rest.owner && 'tu nombre', !D.rest.phone && 'tu celular'].filter(Boolean);
      if (miss.length) { toast(`Falta ${list(miss)}`, 'warn'); const f = !D.rest.name ? 'r-name' : !D.rest.owner ? 'r-owner' : 'r-phone', el = document.getElementById(f); if (el) el.focus(); return; }
    }
    if (WZ.step === 3 && !planned()) { if (!sum(WZ.zs, z => z.cnt)) { toast('Agrega al menos una mesa', 'warn'); return; } buildSalon(WZ.zs.map((z, i) => ({ ...z, n: fv('zs-n-' + i) || z.n }))); WZ.zs = null; }
    save(); wzGo(WZ.step + 1);
  },
  plan: () => planSheet(),
  planed: () => openPlanEditor(),
  tour: () => tourStart(),
  pifile: () => { const i = $('#plf'); if (i) { i.value = ''; i.click(); } },
  pigo: () => {
    if (!PI || !PI.pl || planBusy()) return;
    const pl = PI.pl; PI = null; closeSheet(); usePlan(pl);
  },
  planoff: () => { zoneList().forEach(z => { delete z.els; }); if (WZ) WZ.zs = zsFromState(); commit(); },
  wzback: () => { save(); wzGo(WZ.step - 1); },
  wzdone: () => { D.setup = { done: true, at: now() }; feed('setup', `${D.rest.name} empezó a usar Mise`); WZ = null; U.view = 'salon'; U.zone = null; commit(); toast(`Listo${D.rest.owner ? ', ' + D.rest.owner.split(' ')[0] : ''}. Toca una mesa libre para sentar a tus primeros clientes.`, 'ok');  if (!tourSeen()) setTimeout(tourStart, 1300); },
  zskind: (i, el) => { const z = WZ.zs[+i]; z.kind = el.dataset.k; z.seats = z.kind === 'barra' ? 1 : z.seats === 1 ? 4 : z.seats; renderWizard(); },
  zscnt: (i, el) => { const z = WZ.zs[+i]; z.cnt = clamp(z.cnt + +el.dataset.d, 0, 60); renderWizard(); },
  zsseat: (i, el) => { WZ.zs[+i].seats = +el.dataset.s; renderWizard(); },
  zsdel: i => { WZ.zs.splice(+i, 1); renderWizard(); },
  zsadd: () => { const has = n => WZ.zs.some(z => norm(z.n) === norm(n)); WZ.zs.push({ n: !has('Terraza') ? 'Terraza' : !has('Barra') ? 'Barra' : `Zona ${WZ.zs.length + 1}`, kind: !has('Terraza') ? 'mesas' : !has('Barra') ? 'barra' : 'mesas', cnt: 4, seats: has('Terraza') && !has('Barra') ? 1 : 4 }); renderWizard(); },

  /* cobro */
  cmd: () => openCmd(),
  cmdgo: i => runCmd(+i),
  cmdbg: (id, el, e) => { if (e.target === el) closeCmd(); },
  coclose: () => closeCO(),
  cobg: (id, el, e) => { if (e.target === el) closeCO(); },
  comode: m => { if (!CO || CO.payments.length) return; CO.mode = m; CO.seat = null; renderCO(); },
  coparts: d => { CO.parts = clamp(CO.parts + +d, 2, 12); renderCO(); },
  coseat: s => { CO.seat = +s; renderCO(); },
  cotip: v => { if (CO.payments.length) return; CO.tip = v; renderCO(); if (v === 'custom') setTimeout(() => { const i = $('#tipc'); if (i) i.focus(); }, 30); },
  comethod: m => { CO.method = m; renderCO(); },
  cocash: v => { CO.cashIn = v === 'exact' ? String(coCalc().due) : String(v); renderCO(); },
  copay: () => pay(),
  coprint: () => { if (CO && CO.done) printReceipt(CO.done); },
  cowa: () => { const s = CO && CO.done; if (!s) return; const g = s.guest && guest(s.guest), link = waLink((g && g.ph) || s.ph, receiptText(s)); if (!link) { toast('Ese celular no parece válido', 'warn'); return; } window.open(link, '_blank', 'noopener'); },
  codone: () => { const s = CO && CO.done; CO = null; $('#co').innerHTML = ''; U.table = null; if (s && s.ch === 'salon') { U.pop = s.tid; if (U.view === 'salon') render(); else go('salon'); } else if (U.view === 'pedidos') render(); else go('pedidos'); },
};

/* ---------- eventos ---------- */
document.addEventListener('click', e => {
  unlockAudio();
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a;
  if (el.getAttribute('aria-disabled') === 'true') { if (a === 'prod') toast(`${pname(el.dataset.id)} está agotado`, 'bad'); return; }
  const f = A[a]; if (!f) return;
  try { f(el.dataset.id, el, e); } catch (err) { console.error(err); toast('Algo falló. Intenta de nuevo.', 'bad'); }
});
document.addEventListener('keydown', e => {
  const tg = e.target, typing = /INPUT|TEXTAREA|SELECT/.test(tg && tg.tagName || '');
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
  if (e.key === 'Enter' && tg && tg.id === 'cnt' && CS) { e.preventDefault(); A.cierre2(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && tg && tg.getAttribute && tg.getAttribute('role') === 'button' && tg.tagName !== 'BUTTON' && tg.dataset && tg.dataset.a) { e.preventDefault(); tg.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (typing || !D.setup.done) return;
  if (U.view === 'kds' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) A.krail(e.key === 'ArrowRight' ? 1 : -1);
  if (e.key === '/') { e.preventDefault(); openCmd(); }
});
document.addEventListener('input', e => {
  const t = e.target, id = t.id || '';
  if (id === 'tipr') { const v = $('#tipv'); if (v) v.textContent = t.value + '%'; }
  else if (id === 'psearch') { U.pq = t.value; const g = $('#pgrid'); if (g) g.innerHTML = productCards(); $$('#cats button').forEach(b => b.setAttribute('aria-pressed', String(!U.pq && U.cat === b.dataset.id))); }
  else if (id === 'gq') { U.gq = t.value; const g = $('#gl'); if (g) g.innerHTML = guestRows(); }
  else if (id === 'ssq' && SS) { SS.q = t.value; const l = $('#ssgl'); if (l) l.innerHTML = seatGuestChips(); }
  else if (id === 'lkq') { const l = $('#lkl'); if (l) l.innerHTML = linkList(t.value); }
  else if (id === 'mnote' && MS) MS.note = t.value;
  else if (id === 'nlt' && NS) { clearInterval(NS.timer); NS.text = t.value; refreshNl(); }
  else if (id === 'cmdq' && CMD) { CMD.q = t.value; CMD.i = 0; renderCmdList(); }
  else if (id === 'cash' && CO) { CO.cashIn = t.value.replace(/\D/g, ''); coRefresh(); }
  else if (id === 'tipc' && CO) { CO.tipCustom = t.value.replace(/\D/g, ''); coRefresh(); }
  else if (id === 'coref' && CO) CO.ref = t.value;
  else if (t.dataset && t.dataset.b && CO) CO.buyer[t.dataset.b] = t.value;
  else if (id === 'cnt' && CS) CS.counted = t.value.replace(/\D/g, '');
  else if (id.startsWith('r-')) { const k = id.slice(2); if (k in D.rest) D.rest[k] = t.value; }
  else if (t.dataset && t.dataset.zs != null && WZ && WZ.zs && WZ.zs[+t.dataset.zs]) WZ.zs[+t.dataset.zs].n = t.value;
  else if (id === 'pi-t' && PI) { PI.t = t.value; PI.pl = planOf(t.value); const pv = $('#pi-prev'), b = $('#pigo'); if (pv) pv.innerHTML = planPreview(); if (b) b.disabled = !PI.pl || planBusy(); }
  else if (id === 'pl-t' && PASTE) {
    PASTE.t = t.value;
    const pr = parseMenu(t.value), pv = $('#pl-prev'), b = $('#pladd');
    if (pv) pv.innerHTML = pastePreview(pr);
    if (b) { b.disabled = !pr.ok.length; b.textContent = pr.ok.length ? `Agregar ${pr.ok.length} ${plural(pr.ok.length, 'plato', 'platos')}` : 'Agregar a la carta'; }
  }
});
document.addEventListener('change', e => {
  const t = e.target, id = t.id || '';
  if (t.name === 'tax') { D.settings.tax = t.value; commit(); if (D.setup.done) toast('Impuesto guardado', 'ok'); }
  else if (id === 'tipr') { D.settings.tip = clamp(+t.value, 0, 10); commit(); toast(`Propina sugerida: ${D.settings.tip}%`, 'ok'); }
  else if (t.name === 'sound') { D.settings.sound = t.checked; commit(); }
  else if (id === 's-open' || id === 's-close') { D.settings[id === 's-open' ? 'open' : 'close'] = +t.value; commit(); toast('Horario guardado', 'ok'); }
  else if (id === 's-base') { D.settings.cashBase = money(t.value); commit(); toast('Base de caja guardada', 'ok'); }
  else if (id === 's-breb') { D.settings.breb = t.value.trim(); commit(); toast('Llave Bre-B guardada', 'ok'); }
  else if (id === 'cofe' && CO) { CO.fe = t.checked; renderCO(); }
  else if (id === 'pl-c' && PASTE) { PASTE.c = t.value; PASTE.s = stnFor((cat(t.value) || {}).n); render(); }
  else if (id === 'pl-s' && PASTE) PASTE.s = t.value;
  else if (id.startsWith('r-')) save();
  else if (id === 'impf') importFile(t.files && t.files[0]);
  else if (id === 'plf') readPlan(t.files && t.files[0]);
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'askf') { const i = $('#askq'), q = i ? i.value.trim() : ''; if (!q) return; U.ask = { q, a: answer(q) }; const a = $('#ans'); if (a) a.innerHTML = ansHtml(); i.value = ''; }
  else if (f.id === 'stf') {
    const n = fv('st-n'); if (!n) return;
    if (staffList().some(s => norm(s.n) === norm(n))) { toast(`${nameCase(n)} ya está en el equipo`, 'warn'); return; }
    const id = 's' + uid(); D.staff[id] = { id, n: nameCase(n), o: nextO(D.staff) };
    commit(); if (D.setup.done) toast(`${nameCase(n)} está en el equipo`, 'ok');
    const i = $('#st-n'); if (i) { i.value = ''; i.focus(); }
  }
});
const svgPt = (svg, e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
document.addEventListener('pointerdown', e => {
  unlockAudio();
  if (!U.edit) return;
  const g = e.target.closest && e.target.closest('.fl .tb'); if (!g) return;
  const svg = g.ownerSVGElement, t = tab(g.dataset.id); if (!svg || !t) return;
  const pt = svgPt(svg, e);
  drag = { g, svg, t, dx: pt.x - t.x, dy: pt.y - t.y, sx: e.clientX, sy: e.clientY, moved: false };
  try { g.setPointerCapture(e.pointerId); } catch (err) {}
  e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.moved) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return; drag.moved = true; drag.g.classList.add('drag'); }
  const pt = svgPt(drag.svg, e);
  drag.t.x = Math.round(clamp(pt.x - drag.dx, 70, 890)); drag.t.y = Math.round(clamp(pt.y - drag.dy, 70, 760));
  drag.g.setAttribute('transform', `translate(${drag.t.x} ${drag.t.y})`);
});
let lastDrag = 0;
const endDrag = () => { if (!drag) return; const d = drag; drag = null; d.g.classList.remove('drag'); if (d.moved) { lastDrag = Date.now(); save(); } };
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
let tickN = 0, lastDay = today();
setInterval(() => {
  tickN++;
  $$('[data-since]').forEach(el => { const ts = +el.dataset.since, f = el.dataset.f; el.textContent = f === 'mmss' ? mmss(ts) : f === 'ago' ? `Hace ${mins(ts)} min` : `${mins(ts)} min`; });
  $$('.tkw[data-late]').forEach(el => { const m = mins(+el.dataset.late); el.classList.toggle('late', m >= 15); el.classList.toggle('warn', m >= 8 && m < 15); });
  $$('[data-clock]').forEach(el => { el.textContent = clockLabel(now()); });
  if (tickN % 30 === 0 && D.setup.done && U.view === 'salon' && !U.edit && !drag) {
    const f = $('#floor'); if (f) f.innerHTML = floorSvg(U.zone) + tableCards(U.zone);
    const s = $('#side'); if (s) { const st = s.scrollTop; s.innerHTML = sidePanel(); s.scrollTop = st; }
  }
  if (tickN % 60 === 0) { const d = today(); if (d !== lastDay) { lastDay = d; archive(); commit(); } }
}, 1000);
archive(); save(); render();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
setTimeout(() => { const b = $('.boot'); if (b) b.remove(); }, 1600);
if (D.setup.done && !tourSeen()) setTimeout(tourStart, 1900);
try { const pp = localStorage.getItem('mise-plano-pendiente'); if (pp) { localStorage.removeItem('mise-plano-pendiente'); setTimeout(() => { PI = { t: pp, pl: planOf(pp) }; renderPlanSheet(); }, 1700); } } catch (e) {}
