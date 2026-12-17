/* Mise POS: vistas. Salón, comanda, cocina, pedidos, clientes, inventario, pulso y ajustes. */
'use strict';

/* ---------- piezas comunes ---------- */
const stat = (l, v, s = '', c = '') => `<div class="stat"><span>${l}</span><b>${v}</b>${s ? `<em class="${c}">${s}</em>` : ''}</div>`;
const det = (l, v) => `<div class="det"><span>${l}</span><b>${v}</b></div>`;
const bar = (l, v, f, c) => `<li style="--c:${c || 'var(--mint)'}"><span>${esc(l)}</span><span class="bv">${v}</span><span class="bt"><i style="width:${Math.max(2, Math.round(f * 100))}%"></i></span></li>`;
const mtx = m => (m === 'Bre-B' ? m : m.toLowerCase());
const paySummary = pays => [...new Set(pays.map(p => mtx(p.method)))].join(' y ') + (pays.length > 1 ? `, en ${pays.length} pagos` : '');
const emptyView = (cls, title, tx, btn) => `<section class="${cls} vempty"><div class="kempty"><b>${title}</b><span>${tx}</span>${btn ? `<div class="acts" style="margin-top:10px">${btn}</div>` : ''}</div></section>`;
function attItem(x) { return `<li style="--c:${TONE[x.tone]}"><span class="d"></span><div><b>${esc(x.tx)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div>${x.act ? `<button class="btn" data-a="${x.act.a}" data-id="${x.act.id}">${esc(x.act.l)}</button>` : ''}</li>`; }

/* ---------- navegación ---------- */
function renderNav() {
  const kc = vals(D.tickets).length, pc = pedList().length;
  $$('#nav .ni').forEach(b => {
    const id = b.dataset.id, cur = U.view === id || (id === 'salon' && U.view === 'order' && !(tab(U.table) && tab(U.table).zone === '_ped')) || (id === 'pedidos' && U.view === 'order' && tab(U.table) && tab(U.table).zone === '_ped');
    b.setAttribute('aria-current', cur ? 'page' : 'false');
    const bd = b.querySelector('.bd');
    if (bd) { const n = id === 'kds' ? kc : id === 'pedidos' ? pc : 0; bd.textContent = n; bd.hidden = !n; }
  });
  const nf = $('#navfoot'); if (nf) nf.innerHTML = `<b>${esc(D.rest.name || 'Mise')}</b>${esc(SYNC.mode === 'local' ? 'Datos en este equipo' : D.rest.city || '')}<button class="nflink" data-a="tour">Ver cómo se usa</button>`;
}
function bumpBadge(id) { const bd = $(`#nav .ni[data-id="${id}"] .bd`); if (!bd || reduced) return; bd.classList.remove('bdp'); void bd.offsetWidth; bd.classList.add('bdp'); }
function renderTop() {
  const v = U.view;
  let ctx;
  if (v === 'salon') {
    const zs = zoneList();
    ctx = `<h1>Salón</h1>${zs.length > 1 ? `<div class="seg" role="group" aria-label="Zona">${zs.map(z => { const ts = tableList(z.id), occ = ts.filter(live).length; return `<button data-a="zone" data-id="${z.id}" aria-pressed="${U.zone === z.id}">${esc(z.n)}<span class="num">${occ}/${ts.length}</span></button>`; }).join('')}</div>` : ''}${zs.length ? `<button class="btn gh sm" data-a="edit" aria-pressed="${U.edit}">${U.edit ? 'Listo' : 'Editar plano'}</button>` : ''}`;
  } else if (v === 'order') { const t = tab(U.table); ctx = `<h1>${t && t.zone === '_ped' ? 'Pedidos' : 'Salón'}<span class="crumb"> / ${esc(tlabel(t))}</span></h1>`; }
  else if (v === 'kds') ctx = `<h1>Cocina</h1><div class="seg" role="group" aria-label="Estación">${[['all', 'Todo'], ['cal', 'Caliente'], ['fri', 'Fría'], ['bar', 'Bar']].map(([s, n]) => { const c = vals(D.tickets).filter(k => vals(k.it).some(i => !i.done && (s === 'all' || i.st === s))).length; return `<button data-a="station" data-id="${s}" aria-pressed="${U.station === s}">${n}<span class="num">${c}</span></button>`; }).join('')}</div>`;
  else if (v === 'pedidos') ctx = '<h1>Pedidos</h1><button class="btn sm" data-a="pednew">Nuevo pedido</button>';
  else if (v === 'clientes') ctx = '<h1>Clientes</h1><button class="btn sm" data-a="gnew">Nuevo cliente</button>';
  else if (v === 'inv') ctx = '<h1>Inventario</h1><button class="btn sm" data-a="ingnew">Agregar insumo</button>';
  else ctx = `<h1>${(VIEWS.find(x => x.id === v) || VIEWS[0]).n}</h1>`;
  const loc = SYNC.mode === 'local', on = SYNC.online;
  $('#top').innerHTML = `<div class="tctx">${ctx}</div><div class="tright"><button class="sbtn" data-a="cmd" aria-label="Buscar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>Buscar</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd></button><button class="conn${loc ? ' loc' : on ? '' : ' off'}" data-a="syncinfo"><i></i><span>${loc ? 'En este equipo' : on ? 'Sincronizado' : 'Sin conexión'}</span></button><b class="clock num" data-clock>${clockLabel(now())}</b></div>`;
}
function render(anim) {
  if (!D.setup.done) { renderWizard(); return; }
  const wz = $('#wz'); if (wz && wz.firstElementChild) { wz.innerHTML = ''; document.body.classList.remove('wzon'); }
  renderNav(); renderTop();
  const m = $('#main'), keep = {};
  $$('[data-keep]', m).forEach(el => { if (el.id) keep[el.id] = [el.scrollLeft, el.scrollTop]; });
  const ae = document.activeElement, aeId = ae && ae.id && m.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) ? ae.id : null;
  let sel = null; try { if (aeId && ae.selectionStart != null) sel = [ae.selectionStart, ae.selectionEnd]; } catch (e) {}
  let html;
  try { html = (V[U.view] || V.salon)(); } catch (err) { console.error(err); U.view = 'salon'; html = V.salon(); }
  m.innerHTML = html;
  m.classList.toggle('vin', !!anim);
  for (const id in keep) { const el = document.getElementById(id); if (el) { el.scrollLeft = keep[id][0]; el.scrollTop = keep[id][1]; } }
  if (aeId) { const el = document.getElementById(aeId); if (el) { el.focus({ preventScroll: true }); try { if (sel) el.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
  const af = AFTER[U.view]; if (af) af();
  U.pop = null; U.fresh = null;
}
function go(v) {
  if (v === U.view && v !== 'order') { render(); return; }
  if (v !== 'order') U.tkOpen = false;
  U.edit = false;
  const run = () => { U.view = v; render(!document.startViewTransition || reduced); };
  if (document.startViewTransition && !reduced) { try { const vt = document.startViewTransition(run); if (vt && vt.ready) vt.ready.catch(() => {}); return; } catch (e) {} }
  run();
}

/* ---------- salón ---------- */
const plant = (x, y, r) => `<g class="plant" aria-hidden="true"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r * 0.7}" cy="${y - r * 0.55}" r="${r * 0.72}"/><circle cx="${x - r * 0.6}" cy="${y - r * 0.5}" r="${r * 0.6}"/></g>`;
const EL_L = { barra: 'Barra', cocina: 'Cocina', banos: 'Baños', caja: 'Caja', escalera: 'Escalera' };
function elSvg(e) {
  const x = e.x - e.w / 2, y = e.y - e.h / 2;
  const line = c => (e.w >= e.h ? `<line class="${c}" x1="${x}" y1="${e.y}" x2="${x + e.w}" y2="${e.y}"/>` : `<line class="${c}" x1="${e.x}" y1="${y}" x2="${e.x}" y2="${y + e.h}"/>`);
  if (e.k === 'ventana') return line('win');
  if (e.k === 'pared') return line('elw');
  if (e.k === 'columna') return `<rect class="elc" x="${x}" y="${y}" width="${e.w}" height="${e.h}" rx="4"/>`;
  if (e.k === 'entrada') return `${line('eld')}<text class="dl eldt" x="${clamp(e.x, 70, 890)}" y="${clamp(e.y + (e.y > 700 ? -24 : 24), 30, 790)}">Entrada</text>`;
  const l = EL_L[e.k] || '';
  return `<rect class="${e.k === 'barra' ? 'counter' : 'ela'}" x="${x}" y="${y}" width="${e.w}" height="${e.h}" rx="${Math.min(14, e.h / 2, e.w / 2)}"/>${l && e.w > 60 && e.h > 24 ? `<text class="dl" x="${e.x}" y="${e.y}">${l}</text>` : ''}`;
}
function decor(z) {
  const zz = zone(z) || {};
  const base = cls => `<rect class="${cls}" x="16" y="16" width="928" height="788" rx="22"/>`;
  if (Array.isArray(zz.els)) { const terr = TERRAZA.test(norm(zz.n)); return `${base(terr ? 'terr' : 'room')}<rect x="16" y="16" width="928" height="788" rx="22" fill="url(#${terr ? 'deck' : 'tiles'})"/>${zz.els.map(elSvg).join('')}`; }
  if (zz.kind === 'barra') return `${base('room')}<rect x="16" y="16" width="928" height="788" rx="22" fill="url(#tiles)"/><g class="fx"><rect x="120" y="40" width="720" height="54" rx="10"/></g>${range(0, 22).map(i => `<circle class="bottle" cx="${150 + i * 30}" cy="67" r="${i % 3 ? 7 : 9}"/>`).join('')}<rect class="counter" x="110" y="124" width="740" height="64" rx="32"/><text class="dl" x="480" y="157">Barra</text>${plant(56, 772, 20)}${plant(904, 772, 18)}`;
  if (TERRAZA.test(norm(zz.n))) return `${base('terr')}<rect x="16" y="16" width="928" height="788" rx="22" fill="url(#deck)"/><path class="wall" d="M16 804V38a22 22 0 0 1 22-22H944"/><path class="barand" d="M944 16V782a22 22 0 0 1-22 22H16"/>${plant(52, 54, 18)}${plant(908, 56, 16)}${plant(54, 772, 20)}${plant(906, 774, 17)}`;
  return `${base('room')}<rect x="16" y="16" width="928" height="788" rx="22" fill="url(#tiles)"/><path class="win" d="M16 120V250M16 400V530"/>${plant(52, 774, 20)}${plant(906, 774, 16)}`;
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
const resOf = tid => vals(D.res).find(x => x.table === tid);
const lateOf = tid => vals(D.tickets).filter(k => k.tid === tid).reduce((m, k) => Math.max(m, mins(k.at)), 0);
function tableSvg(t) {
  const sh = SH[t.shape] || SH.q4, o = D.orders[t.id], lv = live(t), small = t.shape === 'st';
  const amt = lv ? orderSum(o) : 0, lateM = lateOf(t.id);
  const ready = lv && liveItems(o).some(i => i.state === 'ready');
  const r = t.st === 'res' ? resOf(t.id) : null;
  const half = sh.k === 'c' ? sh.r : sh.h / 2, chairs = chairPos(sh), extent = chairs.length ? half + 24 : half;
  const box = sh.k === 'c' ? `r="${sh.r}"` : `x="${-sh.w / 2}" y="${-sh.h / 2}" width="${sh.w}" height="${sh.h}" rx="16"`;
  const tag = sh.k === 'c' ? 'circle' : 'rect';
  const m = lv ? mins(t.seatedAt) : 0, prog = (clamp(m / 120, 0.02, 1) * 100).toFixed(1);
  const ring = lv ? `<${tag} class="ring${m > 90 ? ' long' : ''}" ${box} pathLength="100" stroke-dasharray="${prog} 100"${sh.k === 'c' ? ' transform="rotate(-90)"' : ''}/>` : '';
  const ch = chairs.map((c, i) => `<rect class="ch${lv && i < t.g ? ' on' : ''}" x="-15" y="-7" width="30" height="14" rx="6" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.rot.toFixed(1)})"/>`).join('');
  const tight = sh.k === 'c' && sh.r < 40;
  const sub = lv ? `${m} min` : t.st === 'dirty' ? 'Limpiar' : t.st === 'res' ? 'Reserva' : small || tight ? '' : `${sh.seats} puestos`;
  const inner = small || !sub ? `<text class="n" y="0">${esc(t.n)}</text>` : `<text class="n" y="${tight ? -9 : -11}">${esc(t.n)}</text><text class="m" y="${tight ? 16 : 18}">${sub}</text>`;
  const below = small && sub ? `<text class="m" y="${half + 22}">${sub}</text>` : '';
  const amtY = half + (chairs.length ? 46 : 26) + (small && sub ? 22 : 0);
  const amtT = lv && amt ? `<text class="amt" y="${amtY}">${cop(amt)}</text>` : '';
  const flag = t.st === 'bill' ? ['Cuenta', 'fb'] : ready ? ['Platos listos', 'fr'] : r ? [clockLabel(r.at), 'fv'] : null;
  const fw = flag ? flag[0].length * 8.8 + 28 : 0;
  const flagS = flag ? `<g class="flag ${flag[1]}" transform="translate(0 ${-extent - 22})"><rect x="${-fw / 2}" y="-14" width="${fw}" height="28" rx="14"/><text>${esc(flag[0])}</text></g>` : '';
  const lateS = lateM >= 15 ? `<g class="late" transform="translate(${(sh.k === 'c' ? sh.r : sh.w / 2) - 2} ${-half + 2})"><circle r="18"/><text>${lateM}'</text></g>` : '';
  const aria = `Mesa ${t.n}, ${stateName(t)}${lv ? `, ${t.g} ${plural(t.g, 'persona', 'personas')}, ${m} minutos, ${cop(amt)}` : ''}`;
  return `<g class="tb st-${t.st}${small ? ' sh-st' : ''}${U.pop === t.id ? ' pop' : ''}" data-a="table" data-id="${t.id}" tabindex="0" role="button" aria-label="${esc(aria)}" transform="translate(${t.x} ${t.y})"><g class="tbi">${ch}<${tag} class="su" ${box}/>${ring}${inner}</g><${tag} class="rip" ${box}/>${below}${amtT}${flagS}${lateS}</g>`;
}
function floorSvg(z) {
  return `<svg class="fl${U.edit ? ' editing' : ''}" viewBox="0 0 960 820" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Plano de ${esc((zone(z) || {}).n || '')}"><defs>
    <pattern id="tiles" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="rgba(205,232,216,.05)" stroke-width="1.5"/></pattern>
    <pattern id="deck" width="60" height="22" patternUnits="userSpaceOnUse"><path d="M0 21H60" stroke="rgba(205,232,216,.07)" stroke-width="2"/></pattern></defs>
    ${decor(z)}${tableList(z).map(tableSvg).join('')}</svg>`;
}
function tableCards(z) {
  const ts = tableList(z);
  if (!ts.length) return '<div class="tgrid"><p class="sub">Esta zona no tiene mesas.</p></div>';
  return `<div class="tgrid">${ts.map(t => {
    const lv = live(t), o = D.orders[t.id], r = t.st === 'res' ? resOf(t.id) : null;
    const ready = lv && liveItems(o).some(i => i.state === 'ready'), lateM = lateOf(t.id), seats = (SH[t.shape] || SH.q4).seats;
    const info = lv ? `${t.g} ${plural(t.g, 'persona', 'personas')}, ${mins(t.seatedAt)} min` : r ? `Reserva ${clockLabel(r.at)}` : t.st === 'dirty' ? 'Por limpiar' : `Libre, ${seats} ${plural(seats, 'puesto', 'puestos')}`;
    const chip = t.st === 'bill' ? '<span class="chip sf">Pidió la cuenta</span>' : ready ? '<span class="chip ok">Platos listos</span>' : lateM >= 15 ? `<span class="chip bad">Cocina, ${lateM} min</span>` : '';
    return `<button class="tcard st-${t.st}${U.pop === t.id ? ' pop' : ''}" data-a="table" data-id="${t.id}"><b>${esc(t.n)}</b><span>${info}</span>${lv ? `<span class="num">${cop(orderSum(o))}</span>` : ''}${chip}</button>`;
  }).join('')}</div>`;
}
function sidePanel() {
  const k = kpis(), ins = insights().slice(0, 4);
  const res = vals(D.res).filter(r => r.at > now() - 15 * MIN).sort((a, b) => a.at - b.at).slice(0, 4);
  const fd = vals(D.feed).sort((a, b) => b.at - a.at).slice(0, 7);
  const vs = k.vsLw == null ? `${k.st.bills} ${plural(k.st.bills, 'cuenta cobrada', 'cuentas cobradas')}` : `${k.vsLw >= 0 ? '+' : ''}${k.vsLw}% vs. semana pasada`;
  return `<div class="sh2"><h2>Ahora</h2><span class="clock num" data-clock>${clockLabel(now())}</span></div>
  <div class="kpis">${stat('Ventas hoy', copM(k.sales), vs, k.vsLw == null ? '' : k.vsLw >= 0 ? 'up' : 'dn')}${stat('Ocupación', k.occ + '%', `${k.seatedTables} de ${k.totalTables} mesas`)}${stat('En el salón', k.inHouse, `${plural(k.inHouse, 'persona', 'personas')} ahora`)}${stat('Ticket promedio', cop(k.avg), 'Por cuenta')}</div>
  <section><h3>Necesita atención</h3>${ins.length ? `<ul class="att">${ins.map(attItem).join('')}</ul>` : '<p class="sub">Todo en orden por ahora.</p>'}</section>
  <section><h3>Próximas reservas</h3>${res.length ? `<ul class="resl">${res.map(r => { const g = r.guest && guest(r.guest); return `<li><time>${clockLabel(r.at)}</time><div><b>${esc(r.name)}</b><small>${r.people} ${plural(r.people, 'persona', 'personas')}${r.table && tab(r.table) ? `, mesa ${esc(tab(r.table).n)}` : ', sin mesa asignada'}${g && (g.al || []).length ? `, alergia: ${esc(g.al.join(', '))}` : ''}</small></div></li>`; }).join('')}</ul>` : '<p class="sub">No hay reservas. Para reservar, toca una mesa libre.</p>'}</section>
  <section><h3>Actividad</h3>${fd.length ? `<ul class="feed">${fd.map(f => `<li><time>${clockLabel(f.at)}</time><span>${esc(f.tx)}</span></li>`).join('')}</ul>` : '<p class="sub">Aquí ves lo que va pasando en el servicio.</p>'}</section>`;
}
function vSalon() {
  const zs = zoneList();
  if (!zs.length) return emptyView('salon', 'Aún no hay mesas', 'Crea las zonas y las mesas de tu restaurante para empezar a sentar clientes.', '<button class="btn pri" data-a="ajgo" data-id="salon">Configurar el salón</button><button class="btn gh" data-a="planed">Plano con fotos</button>');
  if (!zone(U.zone)) U.zone = zs[0].id;
  const zt = tableList(U.zone), cnt = st => zt.filter(t => t.st === st).length;
  const pg = U.pendingGuest && guest(U.pendingGuest);
  return `<section class="salon"><div class="fwrap">
    ${pg ? `<div class="banner">Elige una mesa libre para ${esc(pg.n)}.<button class="btn gh sm" data-a="pgcancel">Cancelar</button></div>` : ''}
    ${U.edit ? `<div class="banner ok">Arrastra las mesas para acomodar ${esc((zone(U.zone) || {}).n || 'el plano')}. Toca una para cambiarle los puestos o quitarla.<span class="acts" style="margin-left:auto"><button class="btn gh sm" data-a="tbladd">Agregar mesa</button><button class="btn sm" data-a="edit">Listo</button></span></div>` : ''}
    <div class="legend"><span><i style="--c:var(--line2)"></i>Libres ${cnt('free')}</span><span><i style="--c:var(--mint);--f:#1D4A3A"></i>Ocupadas ${cnt('seated')}</span><span><i style="--c:var(--saffron);--f:#4A4422"></i>Pidieron la cuenta ${cnt('bill')}</span><span><i style="--c:var(--orchid)"></i>Reservadas ${cnt('res')}</span><span><i style="--c:#3E6656;--f:#173d30"></i>Por limpiar ${cnt('dirty')}</span></div>
    <div class="floor" id="floor">${floorSvg(U.zone)}${tableCards(U.zone)}</div></div><aside class="side" id="side">${sidePanel()}</aside></section>`;
}
function openTable(id) {
  const t = tab(id); if (!t) return;
  if (U.edit) { if (Date.now() - lastDrag > 350 && t.zone !== '_ped') tableForm(id); return; }
  if (t.zone !== '_ped') U.zone = t.zone;
  if (t.st === 'free') { seatSheet(id); return; }
  if (U.pendingGuest) { toast(`La mesa ${t.n} no está libre. Elige otra.`, 'warn'); return; }
  if (t.st === 'res') { resSheet(id); return; }
  if (t.st === 'dirty') { t.st = 'free'; U.pop = id; feed('clean', `Mesa ${t.n} limpia y lista`); commit(); toast(`Mesa ${t.n} lista para sentar`, 'ok'); return; }
  U.table = id; U.seat = 0; U.pq = ''; U.tkOpen = false;
  go('order');
}

/* ---------- comanda ---------- */
const hasOpts = p => !!(p.term || (p.sin || []).length || (p.og && (p.og.opts || []).length));
function productCards() {
  const q = norm(U.pq.trim());
  const ps = q ? prodList().filter(p => norm(p.n).includes(q) || (p.a || []).some(a => norm(a).includes(q))) : prodList(U.cat);
  if (!ps.length) return q ? `<p class="pempty">No hay platos con “${esc(U.pq)}”.</p>` : '<p class="pempty">Esta categoría no tiene platos. Agrégalos en Ajustes, en la pestaña Carta.</p>';
  const t = tab(U.table), gid = t && t.guest;
  return ps.map(p => {
    const av = avail(p.id), out = av < 1, low = !out && av <= 8, hit = allergyHit(p.id, gid), c = (cat(p.c) || {}).c || 'var(--mint)';
    return `<button class="pc${out ? ' out' : ''}" data-a="prod" data-id="${p.id}" style="--c:${c}"${out ? ' aria-disabled="true"' : ''}><span class="pct"><i class="cd"></i>${hit.length ? '<span class="alg">Alergia en la mesa</span>' : hasOpts(p) ? '<span class="opt">Con opciones</span>' : ''}</span><span class="nm">${esc(p.n)}</span>${(p.al || []).length ? `<span class="al">Contiene ${esc(p.al.join(', '))}</span>` : ''}<span class="pb"><span class="pr num">${cop(p.p)}</span>${out ? '<span class="lw o">Agotado</span>' : low ? `<span class="lw">Quedan ${av}</span>` : ''}</span></button>`;
  }).join('');
}
function line(i, t) {
  const hit = allergyHit(i.pid, t.guest);
  const st = { new: '<span class="ls nw">Nuevo</span>', sent: '<span class="ls">En cocina</span>', ready: '<span class="ls rd">Listo</span>' }[i.state] || '';
  const notes = [...hit.map(h => `<span class="tape red">Alergia: ${esc(h)}</span>`), ...(i.mods || []).map(m => `<span class="tape">${esc(m)}</span>`), ...(i.note ? [`<span class="tape">${esc(i.note)}</span>`] : [])].join('');
  const sys = prod(i.pid) && prod(i.pid).sys;
  return `<div class="ln ${i.state}${U.fresh && U.fresh.includes(i.uid) ? ' fresh' : ''}"><span class="q num">${i.qty}</span><div><span class="nm">${esc(pname(i.pid))}</span>${i.seat ? `<span class="sb" title="Puesto ${i.seat}">${i.seat}</span>` : ''}${st}${notes ? `<div class="notes">${notes}</div>` : ''}</div><div class="lr"><span class="p">${i.price === 0 ? 'Cortesía' : cop(i.price * i.qty)}</span><div class="lc">${i.state === 'new' ? `<button data-a="qty" data-id="${i.uid}" data-d="-1" aria-label="Quitar uno">−</button><button data-a="qty" data-id="${i.uid}" data-d="1" aria-label="Agregar uno">+</button>` : sys ? `<button class="vd" data-a="void" data-id="${i.uid}">Quitar</button>` : `<button class="vd" data-a="void" data-id="${i.uid}">Anular</button>`}</div></div></div>`;
}
function ticketPanel(t, o) {
  const items = liveItems(o), pend = items.filter(i => i.state === 'new'), total = orderSum(o), np = sum(pend, i => i.qty);
  const cs = catList(), known = new Set(cs.map(c => c.id));
  const groups = [...cs.map(c => [c.n, items.filter(i => prod(i.pid) && prod(i.pid).c === c.id)]), ['Otros', items.filter(i => !prod(i.pid) || !known.has(prod(i.pid).c))]];
  const body = items.length ? groups.map(([gn, gi]) => (gi.length ? `<div class="grp"><h4>${esc(gn)}</h4>${gi.map(i => line(i, t)).join('')}</div>` : '')).join('') : '<p class="empty">Toca un plato o escribe la comanda para empezar.</p>';
  const isPed = t.zone === '_ped';
  return `<div class="tkh"><h3>Cuenta: ${esc(tlabel(t))}</h3><button class="btn gh sm tkx" data-a="tkclose">Seguir pidiendo</button></div>
  <div class="paper" id="paper" data-keep><div class="ph"><b>${esc(tlabel(t))}</b><span>Abierta a las ${clockLabel(t.seatedAt)}</span></div>${body}<div class="ptot"><span>Total</span><b>${cop(total)}</b></div></div>
  <div class="tka"><button class="btn pri send" data-a="send"${np ? '' : ' disabled'}><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg>${np ? `Enviar a cocina (${np})` : 'Nada pendiente por enviar'}</button><button class="btn" data-a="precuenta"${items.length ? '' : ' disabled'}>Pre-cuenta</button><button class="btn sf" data-a="checkout"${items.length ? '' : ' disabled'}>Cobrar</button>${isPed ? '' : '<div class="more"><button class="btn gh sm" data-a="move">Mover de mesa</button></div>'}</div>`;
}
function favs(g, n = 3) { return Object.entries((g && g.fav) || {}).filter(([p]) => prod(p) && !prod(p).sys).sort((a, b) => b[1] - a[1]).slice(0, n).map(([p]) => prod(p).n); }
function vOrder() {
  const t = tab(U.table);
  if (!live(t)) { U.table = null; U.view = t && t.zone === '_ped' ? 'pedidos' : 'salon'; return V[U.view](); }
  const o = ord(t.id), isPed = t.zone === '_ped';
  const g = t.guest && guest(t.guest), items = liveItems(o), ready = items.filter(i => i.state === 'ready'), n = sum(items, i => i.qty);
  const cs = catList().filter(c => prodList(c.id).length);
  if (!cs.some(c => c.id === U.cat)) U.cat = cs.length ? cs[0].id : null;
  const fv = g ? favs(g, 2) : [];
  const meta = isPed ? [esc(t.who || ''), t.ph ? esc(t.ph) : '', t.kind === 'dom' && t.addr ? esc(t.addr) : ''] : [`${t.g} ${plural(t.g, 'persona', 'personas')}`, esc(waiterName(t.sv))];
  return `<section class="order${U.tkOpen ? ' tk-open' : ''}"><div class="menu">
    <div class="ohead"><button class="back" data-a="go" data-id="${isPed ? 'pedidos' : 'salon'}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>${isPed ? 'Pedidos' : 'Salón'}</button>
      <div class="otitle"><h2>${esc(tlabel(t))}</h2><div class="meta">${meta.filter(Boolean).map(x => `<span>${x}</span>`).join('')}<span><span data-since="${t.seatedAt}" data-f="min">${mins(t.seatedAt)} min</span>${isPed ? ' desde que entró' : ' en la mesa'}</span>${t.st === 'bill' ? '<span class="chip sf">Pidió la cuenta</span>' : ''}</div></div>
      ${g ? `<button class="gchip" data-a="gopen" data-id="${g.id}"><span class="av">${esc(ini(g.n))}</span><span><b>${esc(g.n)}</b><small>${g.v ? `${g.v} ${plural(g.v, 'visita', 'visitas')}` : 'Primera visita'}${fv.length ? `, le gusta ${esc(fv.map(x => x.toLowerCase()).join(' y '))}` : ''}</small>${(g.al || []).length ? `<span class="tape red">Alergia: ${esc(g.al.join(', '))}</span> ` : ''}${bdToday(g) ? '<span class="tape">Cumple hoy</span>' : ''}</span></button>` : '<button class="btn gh sm" data-a="linkguest">Asociar cliente</button>'}</div>
    ${ready.length ? `<div class="ready">Listo para servir: ${esc(ready.map(i => `${i.qty} ${pname(i.pid)}`).join(', '))}<button class="btn pri sm" data-a="served">Marcar servido</button></div>` : ''}
    ${cs.length ? `<div class="tools"><div class="cats" id="cats" data-keep>${cs.map(c => `<button data-a="cat" data-id="${c.id}" aria-pressed="${!U.pq && U.cat === c.id}" style="--c:${c.c}"><i></i>${esc(c.n)}</button>`).join('')}</div>
      <div class="trow"><label class="srch"><span class="sr">Buscar plato</span><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="psearch" type="search" placeholder="Buscar en la carta" autocomplete="off" value="${esc(U.pq)}"></label><button class="btn" data-a="nl"><svg viewBox="0 0 24 24"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/></svg>Escribir comanda</button></div>
      ${!isPed && t.g > 1 ? `<div class="seats"><span>Para</span>${[0, ...range(1, t.g)].map(s => `<button data-a="seat" data-id="${s}" aria-pressed="${U.seat === s}">${s ? `Puesto ${s}` : 'La mesa'}</button>`).join('')}</div>` : ''}</div>
    <div class="pgrid" id="pgrid" data-keep>${productCards()}</div>` : '<div class="kempty"><b>Tu carta está vacía</b><span>Agrega tus platos en Ajustes, en la pestaña Carta, para tomar pedidos.</span><div class="acts" style="margin-top:10px"><button class="btn pri" data-a="ajgo" data-id="carta">Agregar platos</button></div></div>'}</div>
    <aside class="tk" aria-label="Cuenta">${ticketPanel(t, o)}</aside>
    <button class="tkbar" data-a="tkopen"><span>Ver la cuenta, ${n} ${plural(n, 'ítem', 'ítems')}</span><b class="num">${cop(orderSum(o))}</b></button></section>`;
}
function tapProduct(pid, rect) {
  const p = prod(pid);
  if (!p || !tab(U.table)) return;
  if (avail(pid) < 1) { toast(`${p.n} está agotado`, 'bad'); return; }
  if (hasOpts(p)) { modSheet(pid, rect); return; }
  addItem(pid, { qty: 1, mods: [], note: '', seat: U.seat }, rect);
}
function addItem(pid, opt, rect, force) {
  const t = tab(U.table); if (!t) return;
  const p = prod(pid), hit = allergyHit(pid, t.guest);
  if (hit.length && !force) { allergySheet(pid, opt, rect, hit); return; }
  const o = ord(t.id), its = liveItems(o);
  const av = avail(pid), pend = sum(its.filter(i => i.state === 'new' && i.pid === pid), i => i.qty);
  if (pend + opt.qty > av) { if (av - pend < 1) { toast(`No quedan más ${p.n}`, 'warn'); return; } toast(`Solo quedan ${av} de ${p.n}`, 'warn'); opt.qty = av - pend; }
  const price = opt.price ?? p.p, key = JSON.stringify([opt.mods || [], opt.note || '', opt.seat || 0, price]);
  let it = its.find(i => i.state === 'new' && i.pid === pid && JSON.stringify([i.mods, i.note, i.seat, i.price]) === key);
  if (it) it.qty += opt.qty;
  else { it = { uid: uid(), pid, qty: opt.qty, seat: opt.seat || 0, mods: opt.mods || [], note: opt.note || '', state: 'new', sentAt: null, price, at: now() }; o.it[it.uid] = it; }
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
  const pend = liveItems(o).filter(i => i.state === 'new'); if (!pend.length) return;
  const kit = pend.filter(i => prod(i.pid) && prod(i.pid).s !== 'none');
  useStock(pend);
  pend.forEach(i => { i.state = kit.includes(i) ? 'sent' : 'served'; i.sentAt = now(); });
  if (kit.length) { const id = uid(); D.tickets[id] = { id, tid: t.id, label: tlabel(t), src: t.kind || 'mesa', at: now(), it: Object.fromEntries(kit.map((i, ix) => [i.uid, kItem(i, ix)])) }; U.newTk.add(id); }
  const st = [...new Set(kit.map(i => (prod(i.pid).s === 'bar' ? 'la barra' : 'cocina')))].sort();
  const n = sum(kit, i => i.qty);
  feed('kds', `${tlabel(t)}: comanda enviada a ${list(st)} (${n} ${plural(n, 'ítem', 'ítems')})`);
  commit();
  toast(`Enviado a ${list(st)}`, 'ok');
  bumpBadge('kds'); beep('send');
}

/* ---------- cocina ---------- */
function ticketCard(k) {
  const items = tkItems(k).filter(i => U.station === 'all' || i.st === U.station);
  const m = mins(k.at), cls = m >= 15 ? ' late' : m >= 8 ? ' warn' : '';
  const t = tab(k.tid);
  const sub = t ? (t.zone === '_ped' ? [t.kind === 'dom' ? 'Domicilio' : 'Para llevar', t.who || ''] : [waiterName(t.sv), (zone(t.zone) || {}).n || '', t.g ? `${t.g} pers.` : '']) : [k.src === 'mesa' ? 'Cuenta cerrada' : 'Pedido pagado'];
  const gal = t && t.guest && guest(t.guest) ? guest(t.guest).al || [] : [];
  const otherLeft = U.station !== 'all' && vals(k.it).some(i => i.st !== U.station && !i.done);
  return `<article class="tkw${cls}${U.newTk.has(k.id) ? ' drop' : ''}" data-id="${k.id}" data-late="${k.at}"><span class="clip" aria-hidden="true"></span><div class="tkt">
    <header class="hd"><div><b class="tl">${esc(k.label)}</b><div class="ts">${sub.filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('')}</div></div><b class="tm" data-since="${k.at}" data-f="mmss">${mmss(k.at)}</b></header>
    <div class="its">${items.map(i => { const al = ((prod(i.pid) || {}).al || []).filter(a => gal.includes(a)); const notes = [...al.map(a => `<span class="tape red">Alergia: ${esc(a)}</span>`), ...(i.mods || []).map(x => `<span class="tape">${esc(x)}</span>`), ...(i.note ? [`<span class="tape">${esc(i.note)}</span>`] : [])].join(''); return `<button class="ki${i.done ? ' done' : ''}" data-a="ki" data-id="${k.id}" data-u="${i.uid}" aria-pressed="${i.done}"><span class="kq">${i.qty}</span><span class="kn">${esc(pname(i.pid))}${notes ? `<span class="notes">${notes}</span>` : ''}</span>${U.station === 'all' ? `<span class="kst">${STN[i.st] || ''}</span>` : ''}</button>`; }).join('')}</div>
    <button class="bump" data-a="bump" data-id="${k.id}">${otherLeft ? `Listo en ${STN[U.station].toLowerCase()}` : 'Listo'}</button></div></article>`;
}
function vKds() {
  const ks = tkList().filter(k => U.station === 'all' || vals(k.it).some(i => i.st === U.station && !i.done));
  const agg = {};
  vals(D.tickets).forEach(k => vals(k.it).forEach(i => { if (!i.done && (U.station === 'all' || i.st === U.station)) agg[i.pid] = (agg[i.pid] || 0) + i.qty; }));
  const aggL = Object.entries(agg).sort((a, b) => b[1] - a[1]);
  return `<section class="kds"><div class="kmain"><div class="ktools"><div class="kleg"><span><i style="--c:var(--paper)"></i>A tiempo</span><span><i style="--c:var(--saffron)"></i>Más de 8 min</span><span><i style="--c:var(--tomato)"></i>Más de 15 min</span></div><p class="sub">Toca un plato para tacharlo. Con Listo, el mesero recibe el aviso.</p>
    <div class="karr"><button data-a="krail" data-id="-1" aria-label="Comandas anteriores"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button data-a="krail" data-id="1" aria-label="Comandas siguientes"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
    <div class="rail" id="rail" data-keep tabindex="0" aria-label="Riel de comandas"><div class="rtrack">${ks.length ? ks.map(ticketCard).join('') : '<div class="kempty"><b>Riel vacío</b><span>Las comandas cuelgan aquí apenas un mesero las envía desde una mesa o un pedido.</span></div>'}</div></div></div>
    <aside class="allday"><h3>Todo el día</h3><p>Platos pendientes ${U.station === 'all' ? 'en todas las estaciones' : 'en esta estación'}, sumados.</p>${aggL.length ? `<ul>${aggL.map(([pid, q]) => `<li><span>${esc(pname(pid))}</span><b>${q}</b></li>`).join('')}</ul>` : '<p>Nada pendiente.</p>'}</aside></section>`;
}
function bumpTicket(id) {
  const k = D.tickets[id]; if (!k) return;
  vals(k.it).forEach(i => { if (U.station === 'all' || i.st === U.station) i.done = true; });
  if (!vals(k.it).every(i => i.done)) { commit(); toast(`${k.label}: listo en ${STN[U.station].toLowerCase()}`, 'ok'); return; }
  const el = $(`.tkw[data-id="${id}"]`);
  const fin = () => { if (!D.tickets[id]) return; delete D.tickets[id]; markReady(k); commit(); };
  if (el && !reduced) { el.classList.add('out'); setTimeout(fin, 380); } else fin();
}
function markReady(k) {
  const o = D.orders[k.tid], t = tab(k.tid);
  if (o) vals(k.it).forEach(ki => { const it = o.it[ki.uid]; if (it && it.state === 'sent') it.state = 'ready'; });
  feed('ready', `${k.label}: ${t && t.zone === '_ped' ? 'listo para entregar' : 'platos listos para servir'}`);
  toast(`${k.label}: ${t && t.zone === '_ped' ? 'listo para entregar' : 'listo para servir'}${t && waiter(t.sv) ? `. Avisamos a ${waiter(t.sv).n}` : ''}`, 'ok');
  beep('ready');
}

/* ---------- pedidos ---------- */
function pedState(t) {
  const its = liveItems(D.orders[t.id]).filter(i => prod(i.pid) && prod(i.pid).s !== 'none');
  if (!its.length) return ['new', 'Nuevo'];
  if (its.some(i => i.state === 'new')) return ['taking', 'Tomando pedido'];
  if (its.some(i => i.state === 'sent')) return ['kitchen', 'En cocina'];
  if (its.some(i => i.state === 'ready')) return ['ready', 'Listo para entregar'];
  return ['out', 'Entregado, por cobrar'];
}
const PED_ST = [['new', 'Nuevos'], ['taking', 'Tomando pedido'], ['kitchen', 'En cocina'], ['ready', 'Listos para entregar'], ['out', 'Entregados, por cobrar']];
const pedColor = t => (t.kind === 'dom' ? 'var(--saffron)' : 'var(--orchid)');
function pedCard(t, sel) {
  const its = liveItems(D.orders[t.id]).filter(i => !(prod(i.pid) || {}).sys);
  return `<button class="cc${pedState(t)[0] === 'ready' ? ' nw' : ''}" data-a="ch" data-id="${t.id}" aria-current="${!!sel && sel.id === t.id}"><span class="src" style="--c:${pedColor(t)}"><i></i>${esc(tlabel(t))}</span><span class="amt num">${cop(orderSum(D.orders[t.id]))}</span><b>${esc(t.who || 'Sin nombre')}</b><small>${its.length ? esc(its.map(i => `${i.qty} ${pname(i.pid)}`).join(', ')) : 'Sin platos todavía'}</small><small data-since="${t.seatedAt}" data-f="ago">Hace ${mins(t.seatedAt)} min</small></button>`;
}
function pedDetail(t) {
  const o = D.orders[t.id], its = liveItems(o), [st, stn] = pedState(t), kit = its.filter(i => !(prod(i.pid) || {}).sys), sent = kit.some(i => i.state !== 'new');
  let acts = `<button class="btn pri" data-a="table" data-id="${t.id}">${kit.length ? 'Abrir pedido' : 'Agregar platos'}</button>`;
  if (st === 'ready') acts += `<button class="btn" data-a="pedout" data-id="${t.id}">Marcar entregado</button>`;
  if (its.length) acts += `<button class="btn sf" data-a="cobrar" data-id="${t.id}">Cobrar</button>`;
  if (!sent) acts += `<button class="btn gh" data-a="pedcancel" data-id="${t.id}">Cancelar pedido</button>`;
  return `<header class="pdh"><span class="src" style="--c:${pedColor(t)}"><i></i>${esc(tlabel(t))}</span><h2>${esc(t.who || 'Sin nombre')}</h2><p class="sub">Entró a las ${clockLabel(t.seatedAt)}, ${stn.toLowerCase()}.</p></header>
  <div class="dets">${t.ph ? det('Celular', esc(t.ph)) : ''}${t.kind === 'dom' ? det('Dirección', esc(t.addr || 'Sin dirección')) : ''}${waiter(t.sv) ? det('Atiende', esc(waiter(t.sv).n)) : ''}</div>
  ${its.length ? `<ul class="olist">${its.map(i => `<li><span class="num">${i.qty}</span><div>${esc(pname(i.pid))}${(i.mods || []).length ? `<div class="notes">${i.mods.map(m => `<span class="tape">${esc(m)}</span>`).join('')}</div>` : ''}</div><span class="num">${cop(i.price * i.qty)}</span></li>`).join('')}</ul><div class="dets">${det('Total', cop(orderSum(o)))}</div>` : '<p class="sub">Todavía no tiene platos.</p>'}
  <div class="acts">${acts}</div>`;
}
function vPedidos() {
  const ps = pedList();
  const sel = ps.find(t => t.id === U.ch) || ps[0]; U.ch = sel ? sel.id : null;
  const chans = `<div class="chans"><h3>Canales en línea</h3><p class="sub">WhatsApp con agente, Rappi y DiDi Food se conectan en la siguiente fase. Por ahora registra aquí los pedidos que te llegan.</p><div class="chips">${[['WhatsApp', 'var(--mint)'], ['Rappi', 'var(--tomato)'], ['DiDi Food', 'var(--saffron)']].map(([n, c]) => `<span class="chip"><i class="dot" style="--c:${c}"></i>${n}, por conectar</span>`).join('')}</div></div>`;
  return `<section class="ped"><div class="plist" id="plist" data-keep>${ps.length ? PED_ST.map(([s, n]) => { const cs = ps.filter(t => pedState(t)[0] === s); return cs.length ? `<h3>${n}<span class="num">${cs.length}</span></h3>${cs.map(t => pedCard(t, sel)).join('')}` : ''; }).join('') : '<p class="sub" style="padding:8px 4px">No hay pedidos activos.</p>'}${chans}</div>
  <div class="pdet">${sel ? pedDetail(sel) : '<div class="kempty"><b>Sin pedidos por ahora</b><span>Crea un pedido para llevar o a domicilio: pasa por la cocina y se cobra igual que una mesa.</span><div class="acts" style="margin-top:10px"><button class="btn pri" data-a="pednew">Nuevo pedido</button></div></div>'}</div></section>`;
}

/* ---------- clientes ---------- */
const daysAgo = ts => Math.floor((now() - ts) / 86400000);
const isRisk = g => (g.v || 0) >= 2 && g.lastAt && daysAgo(g.lastAt) >= 45;
const lastTx = g => (!g.lastAt ? 'Sin visitas todavía' : daysAgo(g.lastAt) === 0 ? 'Vino hoy' : daysAgo(g.lastAt) === 1 ? 'Vino ayer' : `Última visita hace ${daysAgo(g.lastAt)} días`);
function gTag(g) { if (bdToday(g)) return ['Cumple hoy', 'sf']; if (isRisk(g)) return ['Hace rato no viene', 'bad']; if ((g.v || 0) >= 4) return ['Frecuente', '']; if ((g.al || []).length) return ['Alergia', 'bad']; return null; }
function guestOk(g) {
  const mo = new Date().getMonth() + 1;
  if (U.gseg === 'freq' && (g.v || 0) < 4) return false;
  if (U.gseg === 'bday' && !(g.bd && +g.bd.split('-')[0] === mo)) return false;
  if (U.gseg === 'risk' && !isRisk(g)) return false;
  if (U.gseg === 'al' && !(g.al || []).length) return false;
  return !U.gq || norm(g.n + ' ' + (g.ph || '')).includes(norm(U.gq));
}
function guestRows() {
  const gs = guestList().filter(guestOk);
  return gs.length ? gs.map(g => { const tg = gTag(g); return `<button class="gr" data-a="gsel" data-id="${g.id}" aria-current="${U.guest === g.id}"><span class="av">${esc(ini(g.n))}</span><span><b>${esc(g.n)}</b><small>${g.v ? `${g.v} ${plural(g.v, 'visita', 'visitas')}, ` : ''}${esc(lastTx(g).toLowerCase())}</small></span>${tg ? `<span class="chip${tg[1] ? ' ' + tg[1] : ''}">${tg[0]}</span>` : ''}</button>`; }).join('') : '<p class="sub" style="padding:12px">Nadie con ese filtro.</p>';
}
function profile(g) {
  const seated = vals(D.tables).find(t => t.guest === g.id && live(t));
  const res = vals(D.res).find(r => r.guest === g.id && r.at > now() - 15 * MIN);
  const fv = favs(g, 4), tg = gTag(g);
  return `<div class="prof"><div class="ph2"><span class="av">${esc(ini(g.n))}</span><div><h2>${esc(g.n)}</h2><p class="sub">${g.ph ? `<span>${esc(g.ph)}</span>` : '<span>Sin celular</span>'}${tg ? `<span class="chip${tg[1] ? ' ' + tg[1] : ''}">${tg[0]}</span>` : ''}</p></div></div>
  ${seated ? `<div class="banner ok">Está en ${esc(tlabel(seated).toLowerCase())} ahora mismo.<button class="btn sm" data-a="table" data-id="${seated.id}">Abrir</button></div>` : res ? `<div class="banner">Tiene reserva a las ${clockLabel(res.at)} para ${res.people} ${plural(res.people, 'persona', 'personas')}${res.table && tab(res.table) ? `, mesa ${esc(tab(res.table).n)}` : ''}.</div>` : ''}
  <div class="stats">${stat('Visitas', g.v || 0)}${stat('Ticket promedio', g.v ? cop(Math.round((g.spent || 0) / g.v)) : '$0')}${stat('Última visita', g.lastAt ? (daysAgo(g.lastAt) === 0 ? 'Hoy' : `Hace ${daysAgo(g.lastAt)} días`) : 'Sin visitas')}${stat('Cumpleaños', g.bd ? (bdToday(g) ? 'Hoy' : esc(bdLabel(g))) : 'Sin registrar')}</div>
  <dl class="kv"><dt>Alergias</dt><dd>${(g.al || []).length ? g.al.map(a => `<span class="tape red">${esc(a)}</span>`).join('') : '<span class="sub">Ninguna registrada</span>'}</dd><dt>Preferencias</dt><dd>${g.pref ? esc(g.pref) : '<span class="sub">Sin notas</span>'}</dd><dt>Sus favoritos</dt><dd>${fv.length ? fv.map(f => `<span class="chip">${esc(f)}</span>`).join('') : '<span class="sub">Se arman con sus visitas</span>'}</dd></dl>
  <div class="acts">${seated ? '' : `<button class="btn pri" data-a="gseat" data-id="${g.id}">Sentar en una mesa</button>`}<button class="btn" data-a="gwa" data-id="${g.id}"${g.ph ? '' : ' disabled'}>Escribirle por WhatsApp</button><button class="btn gh" data-a="gedit" data-id="${g.id}">Editar</button></div></div>`;
}
function vClientes() {
  const gs = guestList();
  if (!gs.length) return emptyView('cli', 'Aún no tienes clientes', 'Regístralos al sentarlos en una mesa o desde aquí: Mise guarda sus visitas, alergias, gustos y cumpleaños.', '<button class="btn pri" data-a="gnew">Nuevo cliente</button>');
  const g = guest(U.guest) && !guest(U.guest).off ? guest(U.guest) : gs[0]; U.guest = g.id;
  const segs = [['all', 'Todos'], ['freq', 'Frecuentes'], ['bday', 'Cumpleaños del mes'], ['risk', 'Hace rato no vienen'], ['al', 'Con alergias']];
  return `<section class="cli"><div class="clist"><div class="clh"><label class="srch"><span class="sr">Buscar cliente</span><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input id="gq" type="search" placeholder="Buscar por nombre o celular" value="${esc(U.gq)}" autocomplete="off"></label><div class="gsegs">${segs.map(([id, n]) => `<button data-a="gseg" data-id="${id}" aria-pressed="${U.gseg === id}">${n}</button>`).join('')}</div></div><div class="gl" id="gl" data-keep>${guestRows()}</div></div>${profile(g)}</section>`;
}
function waMsg(g) {
  const f = g.n.split(' ')[0], r = D.rest.name || 'nosotros';
  if (bdToday(g)) return `¡Feliz cumpleaños, ${f}! En ${r} queremos celebrarlo contigo. Te esperamos.`;
  if (isRisk(g)) return `Hola, ${f}. Hace rato no te vemos por ${r}. Nos encantaría recibirte de nuevo esta semana.`;
  return `Hola, ${f}. Gracias por visitarnos en ${r}. Cuando quieras volver, te guardamos tu mesa.`;
}
function waLink(ph, text) { let d = String(ph || '').replace(/\D/g, ''); if (d.length === 10 && d[0] === '3') d = '57' + d; return d.length >= 10 ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null; }

/* ---------- inventario ---------- */
function recipeCard() {
  const wr = prodList().filter(p => hasRecipe(p.id));
  if (!wr.length) return '<h3>Receta y costo</h3><p class="sub">Cuando agregues la receta de un plato en Ajustes, en Carta, aquí ves cuánto cuesta prepararlo y cuánto te deja.</p><button class="btn gh sm" data-a="ajgo" data-id="carta" style="margin-top:12px">Ir a la carta</button>';
  const p = wr.find(x => x.id === U.recipe) || wr[0]; U.recipe = p.id;
  const rows = Object.entries(recipeOf(p.id)).map(([k, q]) => ({ n: ingr(k).n, q, u: ingr(k).u, c: (ingr(k).cost || 0) * q }));
  const cost = sum(rows, r => r.c), base = p.p / (1 + taxRate()), fc = base ? cost / base : 0;
  return `<h3>Receta y costo</h3><div class="rsel" id="rsel" data-keep>${wr.map(x => `<button data-a="recipe" data-id="${x.id}" aria-pressed="${x.id === p.id}">${esc(x.n)}</button>`).join('')}</div>
  <ul class="rlist">${rows.map(r => `<li><span>${esc(r.n)}</span><span class="num">${fq(r.q)} ${esc(r.u)}, ${cop(r.c)}</span></li>`).join('')}</ul>
  <div class="fcm"><p><span>Food cost de ${esc(p.n.toLowerCase())}</span><b class="num">${Math.round(fc * 100)}%</b></p><div class="meter" style="--c:${fc <= 0.3 ? 'var(--mint)' : fc <= 0.38 ? 'var(--saffron)' : 'var(--tomato)'}"><i style="width:${Math.min(100, Math.round(fc * 100))}%"></i></div><p class="sub">Cuesta ${cop(cost)} y deja ${cop(base - cost)} por plato antes de nómina y arriendo. Precio en carta ${cop(p.p)}.</p></div>`;
}
function vInv() {
  if (!ingList().length) return emptyView('inv', 'Aún no controlas insumos', 'Agrega los insumos que quieras controlar y la receta de tus platos: Mise los descuenta con cada comanda y te avisa antes de que se acaben.', '<button class="btn pri" data-a="ingnew">Agregar insumo</button>');
  const rows = runRows().sort((a, b) => (a.before === b.before ? a.at - b.at : a.before ? -1 : 1));
  const ro = rows.filter(r => r.before), low = rows.filter(r => r.low), outP = prodList().filter(p => avail(p.id) < 1), sup = rows.filter(r => r.par && r.st < r.par);
  const fc = fcDay();
  const title = ro.length ? `${ro.length} ${plural(ro.length, 'insumo se acaba', 'insumos se acaban')} antes del cierre` : 'El inventario alcanza para el servicio';
  return `<section class="inv"><header class="ihead"><div><h2>${title}</h2><p class="sub">Calculado con lo que va saliendo hoy. El cierre es a las ${hourLbl(D.settings.close)}</p></div>
  <div class="mini">${stat('Food cost de hoy', fc == null ? '—' : fc + '%', fc == null ? 'Se calcula con ventas de platos con receta' : 'Insumos sobre ventas sin impuesto')}${stat('Bajo la mitad del nivel ideal', low.length, `de ${rows.length} insumos`)}${stat('Platos agotados', outP.length, outP.length ? esc(outP.map(p => p.n).join(', ')) : 'Ninguno por ahora')}</div></header>
  <div class="igrid"><div class="panel"><h3>Insumos</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>Insumo</th><th>Disponible</th><th class="r">Se acaba</th><th class="r">Costo unidad</th><th class="r"><span class="sr">Acciones</span></th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Insumo"><b>${esc(r.n)}</b></td><td data-l="Disponible"><div class="avl"><div class="meter" style="--c:${r.before ? 'var(--tomato)' : r.low ? 'var(--saffron)' : 'var(--mint)'}"><i style="width:${Math.round(r.pct * 100)}%"></i></div><span class="num">${fq(+r.st.toFixed(1))} ${esc(r.u)}</span></div></td><td data-l="Se acaba" class="r${r.before ? ' bad' : ''}">${r.before ? 'Hacia las ' + clockLabel(r.at) : 'Alcanza'}</td><td data-l="Costo unidad" class="r num">${cop(r.cost || 0)}</td><td data-l="" class="r"><span class="acts tacts"><button class="btn gh sm" data-a="ingin" data-id="${r.id}">Entrada</button><button class="btn gh sm" data-a="inged" data-id="${r.id}">Editar</button></span></td></tr>`).join('')}</tbody></table></div></div>
  <div class="icol"><div class="panel">${recipeCard()}</div><div class="panel"><h3>Pedido sugerido al proveedor</h3>${sup.length ? `<p class="sub" style="margin-bottom:10px">Lo que falta para volver al nivel ideal de cada insumo.</p><ul class="sup">${sup.slice(0, 10).map(r => `<li><span>${esc(r.n)}</span><b class="num">${fq(+(r.par - r.st).toFixed(1))} ${esc(r.u)}</b></li>`).join('')}</ul><button class="btn" data-a="supplier">Copiar pedido</button>` : '<p class="sub">Todo está en su nivel ideal.</p>'}</div></div></div></section>`;
}

/* ---------- pulso ---------- */
function niceStep(v) { return [20000, 50000, 100000, 200000, 250000, 500000, 1e6, 2e6, 2.5e6, 5e6, 1e7].find(s => s >= v) || 1e7; }
const axisM = v => (v >= 1e6 ? '$' + (v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M' : '$' + Math.round(v / 1000) + ' mil');
function drawChart() {
  const host = $('#chart'); if (!host) return;
  const W = host.clientWidth, H = host.clientHeight; if (W < 40 || H < 40) return;
  const sm = W < 520, L = sm ? 56 : 68, R = sm ? 16 : 92, T = 24, B = 30, iw = W - L - R, ih = H - T - B;
  const o = D.settings.open, span = clamp(Math.round((closeAt() - openAt()) / HOUR), 1, 24);
  const st = dayStats(today()), lw = lastWeek();
  const bucket = h => clamp(bizH(h) - bizH(o), 0, span - 1);
  const tH = Array(span).fill(0), lH = Array(span).fill(0);
  for (const h in st.hours) tH[bucket(+h)] += st.hours[h];
  if (lw) for (const h in lw.hours) lH[bucket(+h)] += lw.hours[h];
  const cumT = [0], cumL = [0];
  for (let i = 0; i < span; i++) { cumT.push(cumT[i] + tH[i]); cumL.push(cumL[i] + lH[i]); }
  const hNow = clamp((now() - openAt()) / HOUR, 0, span), todayNow = st.T, top = Math.max(lw ? cumL[span] : 0, todayNow, 1);
  const step = niceStep(top / 4), maxV = Math.max(step * 2, Math.ceil(top * 1.05 / step) * step);
  const X = h => L + h / span * iw, Y = v => T + ih - v / maxV * ih;
  let s = '';
  for (let v = 0; v <= maxV + 1; v += step) s += `<line class="gl" x1="${L}" x2="${L + iw}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ya" x="${L - 8}" y="${Y(v)}">${v ? axisM(v) : '$0'}</text>`;
  const every = span <= 8 ? 1 : sm ? 4 : 2;
  for (let h = 0; h <= span; h += every) s += `<text class="xa" x="${X(h)}" y="${T + ih + 20}">${hourLbl(o + h)}</text>`;
  const fh = Math.floor(hNow), pts = [];
  for (let i = 0; i <= fh && i <= span; i++) pts.push([X(i), Y(cumT[i])]);
  pts.push([X(hNow), Y(todayNow)]);
  const ln = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const lx = X(hNow), ly = Y(todayNow), right = lx + 150 < W;
  if (lw) s += `<polyline class="lwk" points="${cumL.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
  s += `<path class="tda" d="${ln} L${lx.toFixed(1)},${Y(0)} L${X(0)},${Y(0)} Z"/><path class="tdl" d="${ln}"/><line class="nowl" x1="${lx}" x2="${lx}" y1="${T}" y2="${T + ih}"/><circle class="nowd" cx="${lx}" cy="${ly}" r="6"/>`;
  s += `<text class="lab a" x="${right ? lx + 12 : lx - 12}" y="${ly - 14}" text-anchor="${right ? 'start' : 'end'}">Hoy ${copM(todayNow)}</text>`;
  if (lw && !sm) s += `<text class="lab b" x="${X(span) + 8}" y="${Y(cumL[span])}" dominant-baseline="central">${copM(cumL[span])}</text>`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${s}</svg>`;
}
function answer(q) {
  const n = norm(q), k = kpis(), st = k.st;
  if (/margen|ganancia|rentab|food|costo|deja/.test(n)) {
    const arr = prodList().filter(p => hasRecipe(p.id)).map(p => { const b = p.p / (1 + taxRate()), c = recipeCost(p.id); return { p, m: b - c, fc: b ? c / b : 0 }; });
    if (!arr.length) return 'Para saber qué plato deja más margen, agrega la receta de tus platos y el costo de cada insumo. Se hace en Ajustes, en Carta, y en Inventario.';
    const best = arr.slice().sort((a, b) => b.m - a.m)[0], worst = arr.slice().sort((a, b) => b.fc - a.fc)[0];
    return `${best.p.n} es el que más deja: ${cop(best.m)} por plato antes de gastos fijos, con food cost de ${Math.round(best.fc * 100)}%. El food cost más alto es el de ${worst.p.n.toLowerCase()}, con ${Math.round(worst.fc * 100)}%.`;
  }
  if (/propina/.test(n)) return st.asked ? `Hoy se registraron ${cop(st.tips)} en propinas. ${Math.round(st.yes / st.asked * 100)}% de las cuentas a las que se les preguntó la incluyó.` : 'Todavía no hay cuentas cobradas hoy.';
  if (/meser|equipo|quien vend/.test(n)) { const s = Object.entries(st.srv).filter(([id]) => id !== '_').sort((a, b) => b[1][0] - a[1][0])[0]; return s ? `${waiterName(s[0]) || 'Un mesero'} va adelante con ${copM(s[1][0])} en ventas y ${cop(s[1][1])} en propinas.` : 'Todavía no hay ventas con mesero asignado hoy.'; }
  if (/agot|inventar|queda|stock|insumo|proveedor/.test(n)) { if (!ingList().length) return 'Aún no controlas insumos. Agrégalos en Inventario.'; const r = runouts(); return r.length ? `Ojo con ${list(r.map(x => `${x.n.toLowerCase()} (hacia las ${clockLabel(x.at)})`))}. Lo demás alcanza hasta el cierre.` : 'Todo alcanza hasta el cierre.'; }
  if (/cocina|demora|tard|espera/.test(n)) { const late = tkList().filter(t => mins(t.at) >= 15); return late.length ? `${list(late.map(t => t.label))} ${plural(late.length, 'lleva', 'llevan')} más de 15 minutos en cocina.` : 'Ninguna comanda pasa de 15 minutos.'; }
  if (/plato|mas vendid|top|pide/.test(n)) { const top = Object.entries(st.top).filter(([p]) => prod(p)).sort((a, b) => b[1] - a[1]).slice(0, 3); return top.length ? `Lo más vendido hoy: ${list(top.map(([p, q]) => `${prod(p).n.toLowerCase()} (${q})`))}.` : 'Todavía no hay ventas hoy.'; }
  if (/vend|venta|cuanto|llevamos|vamos|plata/.test(n)) return st.bills ? `Llevas ${copM(k.sales)} en ${st.bills} ${plural(st.bills, 'cuenta', 'cuentas')}, con ticket promedio de ${cop(k.avg)}.${k.vsLw != null ? ` Vas ${k.vsLw >= 0 ? `${k.vsLw}% arriba` : `${-k.vsLw}% abajo`} de la semana pasada a esta hora.` : ''}` : 'Todavía no hay ventas hoy.';
  return 'Puedo responder sobre ventas, lo más vendido, márgenes, propinas, meseros, inventario y tiempos de cocina.';
}
const ansHtml = () => `<div class="ans"><b>${esc(U.ask.q)}</b>${esc(U.ask.a)}</div>`;
function vPulso() {
  const k = kpis(), st = k.st, tipRate = st.asked ? Math.round(st.yes / st.asked * 100) : 0, up = (k.vsLw || 0) >= 0, fc = fcDay();
  const top = Object.entries(st.top).filter(([p]) => prod(p)).sort((a, b) => b[1] - a[1]).slice(0, 6), tmax = top.length ? top[0][1] : 1;
  const chs = Object.entries(st.chan).sort((a, b) => b[1] - a[1]), cmax = chs.length ? chs[0][1] || 1 : 1;
  const srv = Object.entries(st.srv).sort((a, b) => b[1][0] - a[1][0]), smax = srv.length ? srv[0][1][0] || 1 : 1;
  const cop3 = insights().filter(x => ['late', 'bday', 'stock', 'res', 'bill'].includes(x.k)).slice(0, 4);
  const aud = vals(D.audit).sort((a, b) => b.at - a.at).slice(0, 6);
  const lastC = vals(D.cierres).sort((a, b) => b.at - a.at)[0];
  const head = !st.bills ? ['Aún no hay ventas hoy', 'Apenas cobres la primera cuenta, aquí ves cómo va el día.'] : k.vsLw != null ? [up ? `Vas ${k.vsLw}% arriba de la semana pasada a esta hora` : `Vas ${-k.vsLw}% abajo de la semana pasada a esta hora`, 'Ventas acumuladas desde la apertura, comparadas con el mismo día de la semana pasada.'] : [`Llevas ${copM(st.T)} en ${st.bills} ${plural(st.bills, 'cuenta', 'cuentas')}`, 'Desde la próxima semana ves la comparación con el mismo día de la semana anterior.'];
  return `<section class="pulso"><header class="phead"><h2>${head[0]}</h2><p class="sub">${head[1]}</p></header>
  <div class="krow">${stat('Ventas hoy', copM(k.sales), k.vsLw != null ? `${up ? '+' : ''}${k.vsLw}% vs. semana pasada` : 'Desde la apertura', k.vsLw != null ? (up ? 'up' : 'dn') : '')}${stat('Cuentas', st.bills, `${st.covers} ${plural(st.covers, 'persona atendida', 'personas atendidas')}`)}${stat('Ticket promedio', cop(k.avg), 'Por cuenta')}${stat('Propinas registradas', cop(st.tips), st.asked ? `${tipRate}% de las cuentas la incluyó` : 'Se pregunta en cada cobro')}${stat('Food cost', fc == null ? '—' : fc + '%', fc == null ? 'Necesita recetas' : 'Insumos sobre ventas')}</div>
  <div class="pg1"><div class="panel"><div class="ph3"><h3>Ventas acumuladas de hoy</h3><div class="lgd"><span><i></i>Hoy</span>${k.lw ? '<span><i class="b"></i>Semana pasada</span>' : ''}</div></div><div class="fig" id="chart" role="img" aria-label="Ventas acumuladas de hoy: ${copM(k.sales)}"></div></div>
  <div class="panel copi"><h3>Copiloto</h3><ul class="att">${cop3.length ? cop3.map(attItem).join('') : '<li style="--c:var(--mint)"><span class="d"></span><div><b>Todo en orden</b></div></li>'}</ul><form class="ask" id="askf" autocomplete="off"><label class="sr" for="askq">Pregúntale al copiloto</label><input id="askq" placeholder="Ej.: ¿qué plato deja más margen?"><button class="btn pri sm" type="submit">Preguntar</button></form><div id="ans">${U.ask ? ansHtml() : ''}</div><p class="fine">Responde con los datos de hoy en ${esc(rname())}.</p></div></div>
  <div class="pg2"><div class="panel"><h3>Lo más vendido</h3>${top.length ? `<ul class="bars">${top.map(([p, q]) => bar(prod(p).n, String(q), q / tmax, (cat(prod(p).c) || {}).c)).join('')}</ul>` : '<p class="sub">Sin ventas todavía.</p>'}</div><div class="panel"><h3>Ventas por canal</h3>${chs.length ? `<ul class="bars">${chs.map(([c, v]) => bar(CH_N[c] || c, copM(v), v / cmax)).join('')}</ul>` : '<p class="sub">Sin ventas todavía.</p>'}</div><div class="panel"><h3>Meseros</h3>${srv.length ? `<ul class="bars">${srv.map(([s, [v, tp]]) => bar(s === '_' ? 'Sin mesero' : waiterName(s) || 'Mesero', `${copM(v)}<small>Propinas ${cop(tp)}</small>`, v / smax, 'var(--saffron)')).join('')}</ul>` : '<p class="sub">Sin ventas todavía.</p>'}</div></div>
  <div class="pg3"><div class="panel"><h3>Movimientos sensibles</h3><p class="sub" style="margin-bottom:8px">Anulaciones, cortesías y cierres, con quién y a qué hora.</p>${aud.length ? `<ul class="aud">${aud.map(a => `<li><time>${clockLabel(a.at)}</time><div><b>${esc(a.who)}</b> ${esc(a.tx.charAt(0).toLowerCase() + a.tx.slice(1))}${a.why ? `<small>${esc(a.why)}</small>` : ''}</div></li>`).join('')}</ul>` : '<p class="sub">Sin movimientos por ahora.</p>'}</div>
  <div class="panel cier"><h3>Cierre de caja</h3><p>Cuentas el efectivo sin ver el valor esperado. Después Mise te muestra la diferencia.</p>${lastC ? `<p class="fine">Último cierre: ${dateLabel(lastC.at)}, ${clockLabel(lastC.at)}, ${lastC.d === 0 ? 'cuadró' : lastC.d > 0 ? `sobraron ${cop(lastC.d)}` : `faltaron ${cop(-lastC.d)}`}.</p>` : ''}<button class="btn sf" data-a="cierre">Hacer cierre de caja</button></div></div></section>`;
}

/* ---------- ajustes ---------- */
const AJ_TABS = [['rest', 'Restaurante'], ['carta', 'Carta'], ['salon', 'Salón'], ['equipo', 'Equipo'], ['cobro', 'Cobro'], ['datos', 'Datos']];
function vAjustes() {
  const body = { rest: edRest, carta: edCarta, salon: edSalon, equipo: edEquipo, cobro: edCobro, datos: edDatos }[U.aj] || edRest;
  return `<section class="aj"><div class="ajw"><header><div class="ajhd"><h2>Ajustes de ${esc(rname())}</h2><button class="btn gh sm" data-a="tour">Ver cómo se usa Mise</button></div><div class="ajtabs" role="tablist">${AJ_TABS.map(([id, n]) => `<button role="tab" data-a="ajtab" data-id="${id}" aria-selected="${U.aj === id}">${n}</button>`).join('')}</div></header>${body('aj')}</div></section>`;
}
