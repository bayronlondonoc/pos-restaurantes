/* Mise POS: registro del restaurante y editores (carta, salón, equipo, cobro, datos e inventario). */
'use strict';

let ED = null, PASTE = null;
const CAT_SUG = ['Entradas', 'Platos fuertes', 'Para compartir', 'Bebidas', 'Cócteles', 'Postres', 'Café', 'Adiciones'];
const UNITS = ['und', 'porc.', 'kg', 'g', 'l', 'ml', 'botella', 'trago'];
const stnFor = n => (/bebid|coctel|cafe|jugo|vino|cervez|licor|bar|trago|limonad|sodas?|gaseos/.test(norm(n)) ? 'bar' : /postre|ensalad|fri[ao]s?|helad/.test(norm(n)) ? 'fri' : 'cal');

/* ---------- registro paso a paso ---------- */
const WZ_STEPS = ['Restaurante', 'Carta', 'Salón', 'Equipo', 'Listo'];
function renderWizard() {
  document.body.classList.add('wzon');
  if (!WZ) WZ = { step: 1, zs: null };
  const host = $('#wz'), sc = host.querySelector('.wz'), top = sc ? sc.scrollTop : 0;
  const ae = document.activeElement, aeId = ae && ae.id && host.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) ? ae.id : null;
  let sel = null; try { if (aeId && ae.selectionStart != null) sel = [ae.selectionStart, ae.selectionEnd]; } catch (e) {}
  const body = [wzRest, wzCarta, wzSalon, wzEquipo, wzListo][WZ.step - 1]();
  host.innerHTML = `<div class="wz" id="wzs"><div class="wzin"><header class="wzh"><div class="brand"><svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect class="lg-t" x="2" y="5" width="28" height="22" rx="6"/><rect class="lg-a" x="6" y="9" width="9" height="14" rx="2.5"/><rect class="lg-b" x="18" y="9" width="8" height="5.5" rx="2"/><rect class="lg-c" x="18" y="17.5" width="8" height="5.5" rx="2"/></svg><b>mise</b></div><ol class="wzsteps">${WZ_STEPS.map((s, i) => `<li${i + 1 === WZ.step ? ' aria-current="step"' : ''}${i + 1 < WZ.step ? ' class="ok"' : ''}><span>${s}</span></li>`).join('')}</ol></header><div class="wzc">${body}</div></div></div>`;
  const nsc = host.querySelector('.wz'); if (nsc) nsc.scrollTop = top;
  if (aeId) { const el = document.getElementById(aeId); if (el) { el.focus({ preventScroll: true }); try { if (sel) el.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
}
function wzGo(step) { WZ.step = clamp(step, 1, 5); const sc = $('#wzs'); renderWizard(); const nsc = $('#wzs'); if (nsc) nsc.scrollTop = 0; else if (sc) sc.scrollTop = 0; }
const rField = (id, l, o = {}) => `<label class="fld${o.w ? ' w' : ''}"><span>${l}</span><input id="r-${id}" value="${esc(D.rest[id] || '')}" autocomplete="${o.ac || 'off'}"${o.type ? ` type="${o.type}"` : ''}${o.im ? ` inputmode="${o.im}"` : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}></label>`;
const restFields = () => `<div class="wzg">${rField('name', 'Nombre del restaurante', { ac: 'organization', ph: 'Como aparece en tu letrero' })}${rField('owner', 'Tu nombre', { ac: 'name' })}${rField('phone', 'Celular', { type: 'tel', im: 'tel', ac: 'tel', ph: '300 000 0000' })}${rField('email', 'Correo (opcional)', { type: 'email', ac: 'email' })}${rField('nit', 'NIT (opcional)', { im: 'numeric' })}${rField('city', 'Ciudad', { ac: 'address-level2' })}${rField('addr', 'Dirección (opcional)', { w: 1, ac: 'street-address' })}</div>`;
const rc = (name, val, cur, t, s) => `<label class="rc"><input type="radio" name="${name}" value="${val}"${cur === val ? ' checked' : ''}><b>${t}</b><small>${s}</small></label>`;
const sw = (name, on, t, s) => `<label class="sw"><span><b>${t}</b><small>${s}</small></span><input type="checkbox" name="${name}"${on ? ' checked' : ''}></label>`;
const taxFields = () => `${rc('tax', 'inc', D.settings.tax, 'Impoconsumo 8%', 'Restaurantes y bares. El precio de la carta lo incluye y la cuenta lo muestra aparte.')}${rc('tax', 'iva', D.settings.tax, 'IVA 19%', 'Franquicias de restaurantes.')}${rc('tax', 'none', D.settings.tax, 'No responsable', 'Negocios por debajo del tope de ingresos que fija la ley.')}`;
function wzRest() {
  return `<h1 class="wzt">Registra tu restaurante</h1><p class="wzl">Con esto armamos tu Mise: tu carta, tus mesas y tu equipo. Toma unos minutos y todo se puede cambiar después.</p>
  ${restFields()}
  <fieldset class="fs"><legend>¿Qué impuesto cobras?</legend>${taxFields()}</fieldset>
  <div class="wzact"><button class="btn gh" data-a="impgo">Restaurar una copia</button><button class="btn pri" data-a="wznext">Continuar</button></div>`;
}
function wzCarta() {
  const n = prodList().length;
  return `<h1 class="wzt">Tu carta</h1><p class="wzl">Crea tus categorías y escribe tus platos con su precio. Después le agregas a cada plato sus opciones, alérgenos y receta.</p>
  ${edCarta('wz')}
  <div class="wzact"><button class="btn gh" data-a="wzback">Atrás</button><button class="btn pri" data-a="wznext">${n ? 'Continuar' : 'Seguir sin platos'}</button></div>`;
}
function zsFromState() {
  const zs = zoneList().map(z => { const ts = tableList(z.id), seats = ts.map(t => (SH[t.shape] || SH.q4).seats), mode = seats.sort((a, b) => seats.filter(x => x === b).length - seats.filter(x => x === a).length)[0] || 4; return { n: z.n, kind: z.kind, cnt: ts.length, seats: z.kind === 'barra' ? 1 : mode }; });
  return zs.length ? zs : [{ n: 'Salón', kind: 'mesas', cnt: 8, seats: 4 }];
}
function wzSalon() {
  if (planned() && tableList().length) return wzPlano();
  if (!WZ.zs) WZ.zs = zsFromState();
  const tot = sum(WZ.zs.filter(z => z.kind === 'mesas'), z => z.cnt), bar = sum(WZ.zs.filter(z => z.kind === 'barra'), z => z.cnt);
  return `<h1 class="wzt">Tu salón</h1><p class="wzl">Dinos cuántas mesas tienes en cada zona. Armamos el plano y después lo acomodas arrastrando las mesas.</p>
  <div class="zsl">${WZ.zs.map((z, i) => `<div class="zrow"><label class="fld"><span>Zona</span><input id="zs-n-${i}" data-zs="${i}" value="${esc(z.n)}" autocomplete="off"></label>
    <div class="fld"><span>Tipo</span><div class="seg"><button data-a="zskind" data-id="${i}" data-k="mesas" aria-pressed="${z.kind === 'mesas'}">Mesas</button><button data-a="zskind" data-id="${i}" data-k="barra" aria-pressed="${z.kind === 'barra'}">Barra</button></div></div>
    <div class="fld"><span>${z.kind === 'barra' ? 'Puestos' : 'Mesas'}</span><div class="stp"><button data-a="zscnt" data-id="${i}" data-d="-1" aria-label="Menos">−</button><b class="num">${z.cnt}</b><button data-a="zscnt" data-id="${i}" data-d="1" aria-label="Más">+</button></div></div>
    ${z.kind === 'mesas' ? `<div class="fld"><span>Puestos por mesa</span><div class="chips">${[2, 4, 6, 8].map(s => `<button data-a="zsseat" data-id="${i}" data-s="${s}" aria-pressed="${z.seats === s}">${s}</button>`).join('')}</div></div>` : '<div></div>'}
    ${WZ.zs.length > 1 ? `<button class="x" data-a="zsdel" data-id="${i}" aria-label="Quitar la zona ${esc(z.n)}">×</button>` : ''}</div>`).join('')}</div>
  <div class="acts"><button class="btn gh" data-a="zsadd">Agregar zona</button></div>
  <p class="fine">${tot} ${plural(tot, 'mesa', 'mesas')}${bar ? ` y ${bar} ${plural(bar, 'puesto', 'puestos')} de barra` : ''}. Puedes cambiar el número de puestos de cada mesa después, en Ajustes.</p>
  <div class="wzpl"><div><b>¿Prefieres armarlo con fotos?</b><small>Toma fotos del salón y la IA propone dónde va cada mesa. Después lo ajustas arrastrando.</small></div><div class="acts"><button class="btn" data-a="planed">Plano con fotos</button><button class="btn gh" data-a="plan">Pegar un plano</button></div></div>
  <div class="wzact"><button class="btn gh" data-a="wzback">Atrás</button><button class="btn pri" data-a="wznext">Crear el salón y continuar</button></div>`;
}
function buildSalon(zs) {
  vals(D.tables).forEach(t => { if (t.zone !== '_ped' && !live(t)) delete D.tables[t.id]; });
  Object.keys(D.zones).forEach(k => { if (!tableList(k).length) delete D.zones[k]; });
  let num = 1;
  zs.forEach((s, i) => {
    const id = 'z' + uid(); D.zones[id] = { id, n: s.n.trim() || `Zona ${i + 1}`, kind: s.kind, o: i + 1 };
    for (let k = 0; k < s.cnt; k++) addTable(id, s.kind === 'barra' ? 1 : s.seats, s.kind === 'barra' ? `B${k + 1}` : String(num++));
    layoutZone(id);
  });
  U.zone = null;
}
function wzEquipo() {
  return `<h1 class="wzt">Tu equipo</h1><p class="wzl">Agrega a quienes atienden mesas. Así cada mesa, venta y propina queda con su nombre.</p>
  ${edEquipo('wz')}
  <div class="wzact"><button class="btn gh" data-a="wzback">Atrás</button><button class="btn pri" data-a="wznext">${staffList().length ? 'Continuar' : 'Seguir sin meseros'}</button></div>`;
}
function wzListo() {
  const np = prodList().length, nc = catList().length, nt = tableList().length, nz = zoneList().length, ns = staffList().length;
  return `<h1 class="wzt">Todo listo en ${esc(D.rest.name || 'tu restaurante')}</h1><p class="wzl">Esto es lo que armamos. Todo se puede cambiar en Ajustes.</p>
  <ul class="wzsum"><li><b>${np} ${plural(np, 'plato', 'platos')}</b><span>en ${nc} ${plural(nc, 'categoría', 'categorías')}</span></li><li><b>${nt} ${plural(nt, 'mesa', 'mesas')}</b><span>en ${nz} ${plural(nz, 'zona', 'zonas')}</span></li><li><b>${ns} ${plural(ns, 'mesero', 'meseros')}</b><span>${ns ? esc(list(staffList().map(s => s.n))) : 'Puedes agregarlos después'}</span></li></ul>
  <div class="wznote"><h3>Antes de empezar</h3><p>Los comprobantes que imprime Mise son internos. Sigue emitiendo tu facturación electrónica como lo haces hoy, hasta que Mise se conecte con un proveedor autorizado por la DIAN.</p><p>${SYNC.mode === 'local' ? 'Por ahora los datos se guardan en este equipo. En Ajustes, en Datos, puedes descargar una copia cuando quieras.' : 'Tus datos se guardan en línea y se sincronizan entre los equipos del restaurante.'}</p></div>
  <div class="wzact"><button class="btn gh" data-a="wzback">Atrás</button><button class="btn pri" data-a="wzdone">Empezar a usar Mise</button></div>`;
}

/* ---------- editores ---------- */
function edRest() {
  return `<div class="ajf">${restFields()}<div class="acts"><button class="btn pri" data-a="ajrest">Guardar cambios</button></div></div>`;
}
function edCobro() {
  const s = D.settings, hrs = range(0, 23);
  return `<form class="ajf" id="ajf" autocomplete="off">
  <fieldset class="fs"><legend>Impuesto en la cuenta</legend>${taxFields()}</fieldset>
  <fieldset class="fs"><legend>Propina sugerida</legend><div class="range"><input type="range" id="tipr" min="0" max="10" step="1" value="${s.tip}" aria-label="Porcentaje de propina sugerida"><b class="num" id="tipv">${s.tip}%</b></div><p class="sub">La ley permite sugerir hasta el 10% y el cliente decide si la paga. Mise pregunta antes de cobrar y guarda la respuesta.</p></fieldset>
  <fieldset class="fs"><legend>Horario</legend><div class="row3"><label class="fld"><span>Abre</span><select id="s-open">${hrs.map(h => `<option value="${h}"${s.open === h ? ' selected' : ''}>${hourLbl(h)}</option>`).join('')}</select></label><label class="fld"><span>Cierra</span><select id="s-close">${hrs.map(h => `<option value="${h}"${s.close === h ? ' selected' : ''}>${hourLbl(h)}</option>`).join('')}</select></label></div><p class="sub">Se usa para el gráfico de ventas del día y para avisar qué insumos se acaban antes del cierre.</p></fieldset>
  <fieldset class="fs"><legend>Caja</legend><div class="row3"><label class="fld"><span>Base de caja</span><input id="s-base" inputmode="numeric" value="${s.cashBase ? grp(s.cashBase) : ''}" placeholder="Ej.: 200.000"></label><label class="fld"><span>Llave Bre-B</span><input id="s-breb" value="${esc(s.breb)}" placeholder="Ej.: @mirestaurante o tu celular"></label></div><p class="sub">La base es el efectivo con el que abres el cajón. La llave Bre-B se muestra al cobrar para que el cliente te pague desde su banco.</p></fieldset>
  <fieldset class="fs"><legend>Operación</legend>${sw('sound', s.sound, 'Sonidos', 'Aviso cuando llegan comandas, platos listos y pagos.')}</fieldset></form>`;
}
function edCarta(ctx) {
  const cs = catList(), sug = CAT_SUG.filter(n => !cs.some(c => norm(c.n) === norm(n)));
  const cur = PASTE || (PASTE = { c: cs[0] ? cs[0].id : null, s: cs[0] ? stnFor(cs[0].n) : 'cal', t: '' });
  if (!cat(cur.c) && cs[0]) { cur.c = cs[0].id; cur.s = stnFor(cs[0].n); }
  const parsed = parseMenu(cur.t);
  return `<div class="carta">
  <div class="fld"><span>Categorías</span><div class="chips cats2">${cs.map(c => `<button data-a="catedit" data-id="${c.id}" style="--c:${c.c}"><i class="dot"></i>${esc(c.n)}<em class="cnt">${prodList(c.id).length}</em></button>`).join('')}${sug.slice(0, ctx === 'wz' ? 8 : 4).map(n => `<button class="sug" data-a="catsug" data-id="${esc(n)}">+ ${esc(n)}</button>`).join('')}<button class="sug" data-a="catnew">+ Otra</button></div></div>
  ${cs.length ? `<div class="panel paste"><h3>Agregar platos</h3><div class="row3"><label class="fld"><span>Categoría</span><select id="pl-c">${cs.map(c => `<option value="${c.id}"${cur.c === c.id ? ' selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label><label class="fld"><span>Sale por</span><select id="pl-s">${Object.entries(STN_L).map(([k, n]) => `<option value="${k}"${cur.s === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="fld"><span>Un plato por línea, con su precio</span><textarea id="pl-t" rows="5" placeholder="Bandeja paisa, 32000&#10;Sancocho de gallina 28.000&#10;Limonada de coco $12.000">${esc(cur.t)}</textarea></label>
    <div id="pl-prev" class="plprev">${pastePreview(parsed)}</div>
    <div class="acts"><button class="btn pri" data-a="pladd" id="pladd"${parsed.ok.length ? '' : ' disabled'}>${parsed.ok.length ? `Agregar ${parsed.ok.length} ${plural(parsed.ok.length, 'plato', 'platos')}` : 'Agregar a la carta'}</button>${ctx === 'aj' ? '<button class="btn gh" data-a="prodnew">Agregar un plato con detalles</button>' : ''}</div></div>` : '<p class="sub">Empieza por crear una categoría, por ejemplo Platos fuertes.</p>'}
  <div class="clist2">${cs.map(c => { const ps = prodList(c.id); return ps.length ? `<div class="cgrp"><h4 style="--c:${c.c}"><i class="dot"></i>${esc(c.n)}</h4><ul class="plist2">${ps.map(p => `<li><button class="prow" data-a="prodedit" data-id="${p.id}"><span class="pn">${esc(p.n)}</span><span class="pm">${esc(STN_L[p.s] || '')}${hasOpts(p) ? ', con opciones' : ''}${(p.al || []).length ? `, ${esc(p.al.join(', '))}` : ''}${hasRecipe(p.id) ? ', con receta' : ''}</span><b class="num">${cop(p.p)}</b></button></li>`).join('')}</ul></div>` : ''; }).join('')}</div></div>`;
}
function parseMenu(text) {
  const ok = [], bad = [];
  String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(l => {
    let m = l.match(/^(.*?)[\s,;:–—\-$]*\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(mil|k)?\s*(?:cop|pesos)?\s*$/i);
    if (!m || !m[1].replace(/[\s,;:–—\-$]/g, '')) { bad.push(l); return; }
    let p = +m[2].replace(/[.,]/g, ''); if (m[3] || p < 1000) p *= 1000;
    const n = m[1].replace(/[\s,;:–—\-$]+$/, '').trim();
    if (!n || p <= 0) bad.push(l); else ok.push({ n: cap(n), p });
  });
  return { ok, bad };
}
const pastePreview = pr => (!pr.ok.length && !pr.bad.length ? '<p class="fine">Ejemplo: “Bandeja paisa, 32000”. También sirve “32 mil”.</p>' : `${pr.ok.length ? `<p class="fine">Listos: ${esc(pr.ok.slice(0, 4).map(x => `${x.n} ${cop(x.p)}`).join(', '))}${pr.ok.length > 4 ? ` y ${pr.ok.length - 4} más` : ''}.</p>` : ''}${pr.bad.length ? `<p class="fine warn">Sin precio: ${esc(pr.bad.slice(0, 3).join(', '))}${pr.bad.length > 3 ? '…' : ''}</p>` : ''}`);
function edSalon() {
  const zs = zoneList();
  return `<div class="ajf wide">${zs.length ? zs.map(z => { const ts = tableList(z.id); return `<div class="panel zpan"><div class="zph"><div><h3>${esc(z.n)}</h3><p class="sub">${z.kind === 'barra' ? `${ts.length} ${plural(ts.length, 'puesto', 'puestos')} de barra` : `${ts.length} ${plural(ts.length, 'mesa', 'mesas')}, ${sum(ts, t => (SH[t.shape] || SH.q4).seats)} puestos`}</p></div><div class="acts"><button class="btn gh sm" data-a="zoneedit" data-id="${z.id}">Renombrar</button><button class="btn gh sm" data-a="zonelay" data-id="${z.id}">Reacomodar plano</button></div></div>
    <div class="chips">${ts.map(t => `<button data-a="tbledit" data-id="${t.id}"${live(t) ? ' class="busy"' : ''}>${z.kind === 'barra' ? esc(t.n) : `Mesa ${esc(t.n)}`}${z.kind === 'barra' ? '' : `<em class="seats">${(SH[t.shape] || SH.q4).seats}</em>`}</button>`).join('')}<button class="sug" data-a="tbladdz" data-id="${z.id}">+ ${z.kind === 'barra' ? 'Puesto' : 'Mesa'}</button></div></div>`; }).join('') : '<p class="sub">Aún no tienes zonas.</p>'}
  <div class="acts"><button class="btn pri" data-a="planed">Plano con fotos</button><button class="btn" data-a="zonenew">Agregar zona</button><button class="btn gh" data-a="plan">Pegar un plano</button><button class="btn gh" data-a="go" data-id="salon">Ver el plano</button></div><p class="fine">Con Plano con fotos tomas fotos del salón y la IA propone dónde va cada mesa; ahí mismo las acomodas. En el salón, con Editar plano, también las mueves arrastrándolas. Toca una mesa para cambiarle el nombre o los puestos, o para quitarla.</p></div>`;
}
function edEquipo() {
  const ss = staffList();
  return `<div class="ajf"><form class="addrow" id="stf" autocomplete="off"><label class="sr" for="st-n">Nombre</label><input id="st-n" placeholder="Nombre de quien atiende" maxlength="30"><button class="btn" type="submit">Agregar</button></form>
  ${ss.length ? `<ul class="staff">${ss.map(s => `<li><span class="av">${esc(ini(s.n))}</span><b>${esc(s.n)}</b><button class="btn gh sm" data-a="stdel" data-id="${s.id}">Quitar</button></li>`).join('')}</ul>` : '<p class="sub">Todavía no hay nadie en el equipo.</p>'}</div>`;
}
function edDatos() {
  const ns = vals(D.sales).length;
  return `<div class="ajf"><fieldset class="fs"><legend>Dónde están tus datos</legend><p class="sub">${SYNC.mode === 'local' ? 'Por ahora todo se guarda en este navegador, en este equipo. Si borras los datos del navegador o cambias de equipo, se pierde. Descarga una copia con frecuencia.' : 'Tus datos se guardan en línea y se sincronizan entre los equipos del restaurante.'}</p></fieldset>
  <fieldset class="fs"><legend>Copia de seguridad</legend><div class="sw"><span><b>Descargar una copia</b><small>Carta, mesas, equipo, clientes y ventas de los últimos días (${ns} ${plural(ns, 'venta', 'ventas')}).</small></span><button class="btn gh sm" type="button" data-a="expgo">Descargar</button></div><div class="sw"><span><b>Restaurar una copia</b><small>Reemplaza lo que hay en este equipo por la copia que elijas.</small></span><button class="btn gh sm" type="button" data-a="impgo">Elegir archivo</button></div></fieldset>
  <fieldset class="fs"><legend>Empezar de cero</legend><div class="sw"><span><b>Borrar todo</b><small>Elimina el restaurante, la carta, las mesas, los clientes y las ventas de este equipo.</small></span><button class="btn bad sm" type="button" data-a="wipe">Borrar todo</button></div></fieldset></div>`;
}

/* ---------- plano con fotos ---------- */
const EL_K = ['barra', 'entrada', 'cocina', 'banos', 'caja', 'escalera', 'columna', 'ventana', 'pared'];
let PI = null;
const planned = () => zoneList().some(z => Array.isArray(z.els));
const planBusy = () => tableList().some(t => live(t) || t.st === 'res');
const planCount = zs => { const ts = zs.flatMap(z => z.tables), st = ts.filter(t => t.shape === 'st').length; return { me: ts.length - st, st }; };
const planSum = c => `${c.me} ${plural(c.me, 'mesa', 'mesas')}${c.st ? ` y ${c.st} ${plural(c.st, 'puesto', 'puestos')} de barra` : ''}`;
function planOf(txt) {
  let x = null; try { x = JSON.parse(String(txt || '').trim()); } catch (e) { return null; }
  if (!isObj(x) || x.app !== 'mise-plano' || !Array.isArray(x.zones)) return null;
  const num = (v, a, b, d) => { const n = +v; return isFinite(n) ? clamp(Math.round(n), a, b) : d; };
  const zs = x.zones.filter(isObj).slice(0, 8).map((z, i) => ({
    n: String(z.n ?? '').trim().slice(0, 30) || `Zona ${i + 1}`,
    kind: z.kind === 'barra' ? 'barra' : 'mesas',
    els: (Array.isArray(z.els) ? z.els : []).filter(e => isObj(e) && EL_K.includes(e.k)).slice(0, 30).map(e => ({ k: e.k, x: num(e.x, 0, 960, 480), y: num(e.y, 0, 820, 410), w: num(e.w, 4, 930, 80), h: num(e.h, 4, 790, 40) })),
    tables: (Array.isArray(z.tables) ? z.tables : []).filter(t => isObj(t) && Object.prototype.hasOwnProperty.call(SH, t.shape)).slice(0, 120).map(t => ({ n: String(t.n ?? '').trim().slice(0, 12), shape: t.shape, x: num(t.x, 20, 940, 480), y: num(t.y, 20, 800, 410) }))
  })).filter(z => z.tables.length);
  return zs.length ? { zones: zs } : null;
}
function planPreview() {
  if (!PI.t.trim()) return '<p class="fine">Pega aquí el plano que copiaste, o elige el archivo plano-mise.json.</p>';
  if (!PI.pl) return '<p class="fine warn">Esto no es un plano de Mise. Cópialo de nuevo desde Plano con fotos.</p>';
  const nz = PI.pl.zones.length;
  return `<p class="fine ok">Trae ${planSum(planCount(PI.pl.zones))} en ${nz} ${plural(nz, 'zona', 'zonas')}: ${esc(list(PI.pl.zones.map(z => z.n)))}.</p>`;
}
function planSheet() { PI = { t: '', pl: null }; renderPlanSheet(); }
function renderPlanSheet() {
  const busy = planBusy(), has = tableList().length > 0;
  openSheet(`<h2 class="shh">Pegar un plano</h2>
  <p class="shp">Si armaste el plano en otro equipo, pégalo aquí o elige el archivo plano-mise.json.</p>
  <div class="acts"><button class="btn gh sm" data-a="pifile">Elegir archivo</button></div>
  <label class="fld"><span>Plano</span><textarea id="pi-t" rows="4" spellcheck="false" autocomplete="off" placeholder="Pega aquí el plano">${esc(PI.t)}</textarea></label>
  <div id="pi-prev">${planPreview()}</div>
  ${busy ? '<p class="fine warn">Hay mesas ocupadas o reservadas. Cambia el plano cuando el salón esté libre.</p>' : has ? '<p class="fine">Reemplaza las zonas y mesas que tienes ahora. La carta, el equipo y las ventas no cambian.</p>' : ''}
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" id="pigo" data-a="pigo"${!PI.pl || busy ? ' disabled' : ''}>Usar este plano</button></div>`);
}
function readPlan(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => { const t = String(r.result || ''); PI = { t, pl: planOf(t) }; renderPlanSheet(); if (!PI.pl) toast('Ese archivo no es un plano de Mise.', 'bad'); };
  r.readAsText(file);
}
function applyPlan(pl) {
  vals(D.tables).forEach(t => { if (t.zone !== '_ped') { delete D.tables[t.id]; delete D.orders[t.id]; } });
  vals(D.res).forEach(r => { if (r.table && !tab(r.table)) r.table = null; });
  Object.keys(D.zones).forEach(k => delete D.zones[k]);
  const used = new Set();
  pl.zones.forEach((z, i) => {
    const id = 'z' + uid(); D.zones[id] = { id, n: z.n, kind: z.kind, o: i + 1, els: z.els };
    z.tables.forEach(p => {
      const t = addTable(id, SH[p.shape].seats, p.n && !used.has(norm(p.n)) ? p.n : null);
      Object.assign(t, { shape: p.shape, x: p.x, y: p.y }); used.add(norm(t.n));
    });
  });
  U.zone = null; U.table = null; U.edit = false;
}
/* editor Plano con fotos (plano.html) abierto dentro de Mise */
function currentPlan() {
  return zoneList().map(z => ({ n: z.n, kind: z.kind, els: Array.isArray(z.els) ? clone(z.els) : [], tables: tableList(z.id).map(t => ({ n: String(t.n), shape: t.shape, x: t.x, y: t.y })) })).filter(z => z.tables.length);
}
function usePlan(pl) {
  const c = planCount(pl.zones), wz = !D.setup.done;
  applyPlan(pl);
  if (wz) { if (WZ) WZ.zs = null; commit(); }
  else { feed('setup', `Plano del salón actualizado: ${planSum(c)}`); commit(true); go('salon'); }
  toast(`Plano listo: ${planSum(c)}`, 'ok');
}
function openPlanEditor() {
  if (planBusy()) { toast('Hay mesas ocupadas o reservadas. Cambia el plano cuando el salón esté libre.', 'warn'); return; }
  if ($('#plov')) return;
  if ($('#sheet').firstElementChild) closeSheet();
  const o = document.createElement('div'); o.className = 'plov'; o.id = 'plov';
  o.innerHTML = '<iframe src="plano.html" title="Plano con fotos"></iframe>';
  document.body.appendChild(o);
  $('#app').inert = true; $('#wz').inert = true;
}
function closePlanEditor() {
  const o = $('#plov'); if (o) o.remove();
  $('#app').inert = false; $('#wz').inert = false;
}
window.miseHost = {
  plan: currentPlan,
  close: closePlanEditor,
  use: p => {
    const pl = planOf(JSON.stringify(p));
    if (!pl) { toast('Ese plano no tiene mesas.', 'warn'); return false; }
    if (planBusy()) { toast('Hay mesas ocupadas o reservadas. Cambia el plano cuando el salón esté libre.', 'warn'); return false; }
    closePlanEditor(); usePlan(pl); return true;
  },
};
function wzPlano() {
  const zs = zoneList(), c = planCount(zs.map(z => ({ tables: tableList(z.id) })));
  return `<h1 class="wzt">Tu salón</h1><p class="wzl">Usamos el plano que armaste con fotos: ${planSum(c)} en ${zs.length} ${plural(zs.length, 'zona', 'zonas')}. En el salón, con Editar plano, las mueves cuando quieras.</p>
  <div class="wzplans">${zs.map(z => `<figure class="wzplan"><figcaption>${esc(z.n)}</figcaption><div inert>${floorSvg(z.id)}</div></figure>`).join('')}</div>
  <div class="acts"><button class="btn gh" data-a="planed">Ajustar con Plano con fotos</button><button class="btn gh" data-a="planoff">Armarlo por cantidades</button></div>
  <div class="wzact"><button class="btn gh" data-a="wzback">Atrás</button><button class="btn pri" data-a="wznext">Continuar</button></div>`;
}

/* ---------- recorrido: cómo se usa Mise ---------- */
const TOUR_KEY = 'mise-recorrido';
let TOUR = null;
const tourSeen = () => { try { return !!localStorage.getItem(TOUR_KEY); } catch (e) { return true; } };
const isVis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const pickEl = sels => sels.find(s => isVis($(s))) || null;
const TOUR_STEPS = [
  { v: 'salon', el: ['#nav'], t: 'Tu menú', p: 'Desde aquí pasas por todo Mise: el salón, la cocina, los pedidos, los clientes, el inventario, el pulso del día y los ajustes. Te mostramos cada parte en un minuto.' },
  { v: 'salon', el: ['#main .fl', '#main .tgrid'], t: 'El salón', p: 'Cada mesa cambia de color según su estado: libre, ocupada, pidió la cuenta, reservada o por limpiar. Toca una mesa libre para sentar a los clientes o para reservarla.' },
  { v: 'salon', el: ['#main .fl .tb', '#main .tcard'], t: 'La mesa', p: 'Al tocar una mesa ocupada se abre su comanda: eliges los platos con término, opciones y notas, y los mandas a la cocina. Cuando pidan la cuenta, cobras desde ahí mismo: Mise pregunta la propina, divide la cuenta y registra efectivo, tarjeta o Bre-B.' },
  { v: 'salon', el: ['#top [data-a=edit]'], when: () => innerWidth > 760, t: 'Zonas y plano', p: () => `${zoneList().length > 1 ? 'Arriba cambias de zona. ' : ''}Con Editar plano acomodas las mesas arrastrándolas, o tocas una para cambiarle los puestos o quitarla. En Ajustes, Salón, con Plano con fotos, la IA arma el plano a partir de fotos del salón.` },
  { v: 'salon', el: ['#side'], t: 'Lo que pasa ahora', p: 'Aquí ves las ventas del día, la ocupación, lo que necesita atención, las próximas reservas y la actividad.' },
  { v: 'kds', el: ['#main .kmain', '#main'], t: 'Cocina', p: 'Las comandas llegan aquí como papeles en un riel, separadas por estación: caliente, fría y bar. Cambian de color a los 8 y a los 15 minutos. Cuando la cocina marca un plato como listo, el mesero lo ve en el salón.' },
  { v: 'pedidos', el: ['#top [data-a=pednew]', '#main [data-a=pednew]', '#main'], t: 'Pedidos', p: 'Para llevar y a domicilio. Con Nuevo pedido anotas quién pide, el teléfono y la dirección. El pedido pasa por la cocina y se cobra como una mesa.' },
  { v: 'clientes', el: ['#top [data-a=gnew]', '#main [data-a=gnew]', '#main'], t: 'Clientes', p: 'Cada cliente guarda sus visitas, cuánto gasta, sus alergias, sus gustos y su cumpleaños. Se registra al sentarlo en una mesa o al tomar un pedido.' },
  { v: 'inv', el: ['#top [data-a=ingnew]', '#main [data-a=ingnew]', '#main'], t: 'Inventario', p: 'Agrega tus insumos y la receta de cada plato. Mise descuenta lo que se vende, calcula el costo de cada plato y avisa lo que se va a acabar antes del cierre.' },
  { v: 'pulso', el: ['#main .krow', '#main'], t: 'Pulso del día', p: 'Aquí ves cómo va el día: ventas, cuentas, ticket promedio, propinas y food cost, con la gráfica por hora y lo más vendido. Más abajo haces el cierre de caja.' },
  { v: 'ajustes', el: ['#main .ajw > header', '#main'], t: 'Ajustes', p: 'Aquí cambias los datos del restaurante, la carta, el salón, el equipo, el cobro y las copias de seguridad. Con Ver cómo se usa Mise repites este recorrido cuando quieras.' },
];
function tourStart() {
  if (TOUR || !D.setup.done) return;
  if ($('#sheet').firstElementChild) closeSheet();
  if (CMD) closeCmd();
  if (CO) closeCO();
  TOUR = { i: 0, seq: 0, sel: null, from: U.view === 'order' ? 'salon' : U.view, steps: TOUR_STEPS.filter(s => !s.when || s.when()) };
  const h = document.createElement('div'); h.className = 'mtour'; h.id = 'mtour';
  h.innerHTML = '<div class="mtour-hole" id="mtHole"></div><div class="mtour-card" id="mtCard" role="dialog" aria-modal="true" aria-labelledby="mtT" aria-describedby="mtP"><p class="mtn" id="mtN"></p><h2 id="mtT"></h2><p class="mtp" id="mtP"></p><div class="mtacts"><button class="btn gh" type="button" data-t="skip">Salir</button><div><button class="btn gh" type="button" data-t="back">Atrás</button><button class="btn pri" type="button" data-t="next">Siguiente</button></div></div></div>';
  document.body.appendChild(h);
  $('#app').inert = true;
  tourGo(0);
}
async function tourGo(i) {
  if (!TOUR || i < 0 || i >= TOUR.steps.length) return;
  const s = TOUR.steps[i], seq = ++TOUR.seq; TOUR.i = i;
  if (s.v === 'ajustes' && U.view !== 'ajustes') U.aj = 'rest';
  if (U.view !== s.v) { go(s.v); await new Promise(r => setTimeout(r, reduced ? 60 : 460)); }
  if (!TOUR || TOUR.seq !== seq) return;
  TOUR.sel = pickEl(s.el);
  const el = TOUR.sel && $(TOUR.sel); if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('#mtN').textContent = `Paso ${i + 1} de ${TOUR.steps.length}`;
  $('#mtT').textContent = s.t;
  $('#mtP').textContent = typeof s.p === 'function' ? s.p() : s.p;
  $('#mtour [data-t=back]').hidden = i === 0;
  $('#mtour [data-t=next]').textContent = i === TOUR.steps.length - 1 ? 'Empezar' : 'Siguiente';
  tourPlace(); setTimeout(tourPlace, 320);
  $('#mtour [data-t=next]').focus({ preventScroll: true });
}
function tourPlace() {
  if (!TOUR) return;
  const hole = $('#mtHole'), card = $('#mtCard'); if (!hole || !card) return;
  const vw = innerWidth, vh = innerHeight, el = TOUR.sel && $(TOUR.sel);
  let r = null;
  if (isVis(el)) { const b = el.getBoundingClientRect(); r = { top: Math.max(b.top - 6, 4), left: Math.max(b.left - 6, 4), bottom: Math.min(b.bottom + 6, vh - 4), right: Math.min(b.right + 6, vw - 4) }; }
  hole.classList.toggle('none', !r);
  Object.assign(hole.style, r ? { top: r.top + 'px', left: r.left + 'px', width: Math.max(0, r.right - r.left) + 'px', height: Math.max(0, r.bottom - r.top) + 'px' } : { top: vh / 2 + 'px', left: vw / 2 + 'px', width: '0px', height: '0px' });
  const cw = card.offsetWidth, ch = card.offsetHeight, m = 14, cx = v => clamp(v, 12, vw - 12 - cw), cy = v => clamp(v, 12, vh - 12 - ch);
  let pos = null;
  if (r && vw > 760) pos = [[cx(r.left), r.bottom + m, r.bottom + m + ch <= vh - 12], [cx(r.left), r.top - m - ch, r.top - m - ch >= 12], [r.right + m, cy(r.top), r.right + m + cw <= vw - 12], [r.left - m - cw, cy(r.top), r.left - m - cw >= 12]].find(o => o[2]);
  if (!pos) { const ov = y => (r ? Math.max(0, Math.min(y + ch, r.bottom) - Math.max(y, r.top)) : 0), bot = vh - ch - 12; pos = [(vw - cw) / 2, ov(bot) <= ov(12) ? bot : 12]; }
  card.style.left = Math.round(pos[0]) + 'px'; card.style.top = Math.round(pos[1]) + 'px';
}
function tourEnd(done) {
  if (!TOUR) return;
  const from = TOUR.from; TOUR = null;
  const h = $('#mtour'); if (h) h.remove();
  $('#app').inert = false;
  try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
  go(done ? 'salon' : from);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#mtour [data-t]'); if (!b || !TOUR) return;
  const t = b.dataset.t;
  if (t === 'next') { if (TOUR.i >= TOUR.steps.length - 1) tourEnd(true); else tourGo(TOUR.i + 1); }
  else if (t === 'back') tourGo(TOUR.i - 1);
  else tourEnd(false);
});
document.addEventListener('keydown', e => {
  if (!TOUR) return;
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); tourEnd(false); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); $('#mtour [data-t=next]').click(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); if (TOUR.i > 0) tourGo(TOUR.i - 1); }
  else if (e.key === 'Tab') { e.preventDefault(); const bs = $$('#mtCard button').filter(b => !b.hidden), i = bs.indexOf(document.activeElement); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') e.preventDefault();
}, true);
addEventListener('resize', () => tourPlace());
document.addEventListener('scroll', () => tourPlace(), true);

/* ---------- formularios ---------- */
function prodForm(id) {
  const p = id && prod(id), cs = catList();
  ED = { kind: 'prod', id: p ? p.id : null, n: p ? p.n : '', price: p ? String(p.p) : '', c: p ? p.c : (U.view === 'ajustes' && ED && ED.c) || (cs[0] && cs[0].id) || null, s: p ? p.s : 'cal', al: p ? [...(p.al || [])] : [], term: p ? !!p.term : false, sin: p ? (p.sin || []).join(', ') : '', ogN: p && p.og ? p.og.n || '' : '', ogO: p && p.og ? (p.og.opts || []).join(', ') : '', a: p ? (p.a || []).join(', ') : '', r: p ? Object.entries(p.r || {}).filter(([k]) => ingr(k) && !ingr(k).off).map(([k, q]) => ({ k, q: String(q) })) : [] };
  if (!p && cat(ED.c)) ED.s = stnFor(cat(ED.c).n);
  renderProdForm();
}
function edSync() {
  if (!ED || ED.kind !== 'prod') return;
  ED.n = fv('ep-n'); ED.price = String(money(fv('ep-p')) || ''); ED.sin = fv('ep-sin'); ED.ogN = fv('ep-ogn'); ED.ogO = fv('ep-ogo'); ED.a = fv('ep-a');
  const tm = $('#ep-term'); if (tm) ED.term = tm.checked;
  ED.r = ED.r.map((r, i) => ({ k: fv('ep-rk-' + i) || r.k, q: fv('ep-rq-' + i) }));
}
function renderProdForm() {
  const cs = catList(), ig = ingList();
  openSheet(`<h2 class="shh">${ED.id ? 'Editar plato' : 'Nuevo plato'}</h2>
  <div class="row2"><label class="fld"><span>Nombre</span><input id="ep-n" value="${esc(ED.n)}" autocomplete="off" maxlength="60"></label><label class="fld"><span>Precio con impuesto</span><input id="ep-p" inputmode="numeric" value="${ED.price ? grp(+ED.price) : ''}" autocomplete="off" placeholder="32.000"></label></div>
  <div class="fld"><span>Categoría</span><div class="chips">${cs.map(c => `<button data-a="edcat" data-id="${c.id}" aria-pressed="${ED.c === c.id}">${esc(c.n)}</button>`).join('')}</div></div>
  <div class="fld"><span>Sale por</span><div class="chips">${Object.entries(STN_L).map(([k, n]) => `<button data-a="edstn" data-id="${k}" aria-pressed="${ED.s === k}">${n}</button>`).join('')}</div></div>
  <div class="fld"><span>Alérgenos</span><div class="chips">${ALERG.map(a => `<button data-a="edal" data-id="${esc(a)}" aria-pressed="${ED.al.includes(a)}">${cap(a)}</button>`).join('')}</div></div>
  <label class="sw"><span><b>Preguntar el término</b><small>Azul, medio, tres cuartos o bien asado.</small></span><input type="checkbox" id="ep-term"${ED.term ? ' checked' : ''}></label>
  <div class="row2"><label class="fld"><span>Opción a elegir (opcional)</span><input id="ep-ogn" value="${esc(ED.ogN)}" placeholder="Ej.: Acompañante" autocomplete="off"></label><label class="fld"><span>Opciones, separadas por coma</span><input id="ep-ogo" value="${esc(ED.ogO)}" placeholder="Ej.: papa, arroz, ensalada" autocomplete="off"></label></div>
  <label class="fld"><span>Lo que se puede quitar (opcional)</span><input id="ep-sin" value="${esc(ED.sin)}" placeholder="Ej.: cebolla, tomate" autocomplete="off"></label>
  <label class="fld"><span>Otros nombres con que lo piden (opcional)</span><input id="ep-a" value="${esc(ED.a)}" placeholder="Ej.: la paisa, bandeja" autocomplete="off"></label>
  <div class="fld"><span>Receta, para descontar inventario y calcular el costo</span>${ig.length ? `${ED.r.map((r, i) => `<div class="rrow"><select id="ep-rk-${i}" aria-label="Insumo">${ig.map(x => `<option value="${x.id}"${r.k === x.id ? ' selected' : ''}>${esc(x.n)} (${esc(x.u)})</option>`).join('')}</select><input id="ep-rq-${i}" inputmode="decimal" value="${esc(r.q)}" placeholder="Cantidad" aria-label="Cantidad"><button class="x" data-a="edrdel" data-id="${i}" aria-label="Quitar insumo">×</button></div>`).join('')}<div class="acts"><button class="btn gh sm" data-a="edradd">Agregar insumo a la receta</button></div>` : '<p class="fine">Primero agrega insumos en Inventario. Después vuelves aquí y armas la receta.</p>'}</div>
  <div class="shact">${ED.id ? '<button class="btn gh" data-a="edpdel">Quitar de la carta</button>' : ''}<button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="edpsave">Guardar plato</button></div>`, true);
  if (!ED.n) setTimeout(() => { const i = $('#ep-n'); if (i) i.focus(); }, 40);
}
function catForm(id) {
  const c = id && cat(id);
  ED = { kind: 'cat', id: c ? c.id : null, n: c ? c.n : '', c: c ? c.c : PAL[catList().length % PAL.length] };
  renderCatForm();
}
function renderCatForm() {
  const n = ED.id ? prodList(ED.id).length : 0;
  openSheet(`<h2 class="shh">${ED.id ? 'Editar categoría' : 'Nueva categoría'}</h2>
  <label class="fld"><span>Nombre</span><input id="ec-n" value="${esc(ED.n)}" autocomplete="off" maxlength="30" placeholder="Ej.: Platos fuertes"></label>
  <div class="fld"><span>Color</span><div class="chips">${PAL.map(c => `<button class="sw8" data-a="eccol" data-id="${c}" aria-pressed="${ED.c === c}" style="--c:${c}" aria-label="Color ${c}"><i></i></button>`).join('')}</div></div>
  ${ED.id && n ? `<p class="fine">Tiene ${n} ${plural(n, 'plato', 'platos')}. Para eliminarla, primero muévelos a otra categoría.</p>` : ''}
  <div class="shact">${ED.id && !n ? '<button class="btn gh" data-a="ecdel">Eliminar</button>' : ''}<button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="ecsave">Guardar</button></div>`);
  setTimeout(() => { const i = $('#ec-n'); if (i && !ED.n) i.focus(); }, 40);
}
function zoneForm(id) {
  const z = id && zone(id);
  ED = { kind: 'zone', id: z ? z.id : null, n: z ? z.n : '', zk: z ? z.kind : 'mesas', cnt: 4, seats: 4 };
  renderZoneForm();
}
function renderZoneForm() {
  openSheet(`<h2 class="shh">${ED.id ? 'Renombrar zona' : 'Nueva zona'}</h2>
  <label class="fld"><span>Nombre</span><input id="ez-n" value="${esc(ED.n)}" autocomplete="off" maxlength="30" placeholder="Ej.: Terraza, Segundo piso"></label>
  ${ED.id ? '' : `<div class="fld"><span>Tipo</span><div class="seg"><button data-a="ezk" data-id="mesas" aria-pressed="${ED.zk === 'mesas'}">Mesas</button><button data-a="ezk" data-id="barra" aria-pressed="${ED.zk === 'barra'}">Barra</button></div></div>
  <div class="row2"><div class="fld"><span>${ED.zk === 'barra' ? 'Puestos' : 'Mesas'}</span><div class="stp"><button data-a="ezc" data-id="-1" aria-label="Menos">−</button><b class="num">${ED.cnt}</b><button data-a="ezc" data-id="1" aria-label="Más">+</button></div></div>${ED.zk === 'mesas' ? `<div class="fld"><span>Puestos por mesa</span><div class="chips">${[2, 4, 6, 8].map(s => `<button data-a="ezs" data-id="${s}" aria-pressed="${ED.seats === s}">${s}</button>`).join('')}</div></div>` : ''}</div>`}
  <div class="shact">${ED.id && !tableList(ED.id).some(t => live(t) || t.st === 'res') ? '<button class="btn gh" data-a="ezdel">Eliminar zona</button>' : ''}<button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="ezsave">${ED.id ? 'Guardar' : 'Crear zona'}</button></div>`);
  setTimeout(() => { const i = $('#ez-n'); if (i && !ED.n) i.focus(); }, 40);
}
function tableForm(id) {
  const t = tab(id); if (!t) return;
  ED = { kind: 'table', id, n: t.n, seats: (SH[t.shape] || SH.q4).seats };
  renderTableForm();
}
function renderTableForm() {
  const t = tab(ED.id), z = zone(t.zone) || {}, busy = live(t) || t.st === 'res';
  openSheet(`<h2 class="shh">${z.kind === 'barra' ? 'Puesto de barra' : 'Mesa'} ${esc(t.n)}</h2><p class="shp">${esc(z.n || '')}</p>
  <label class="fld"><span>Nombre o número</span><input id="et-n" value="${esc(ED.n)}" autocomplete="off" maxlength="12"></label>
  ${z.kind === 'barra' ? '' : `<div class="fld"><span>Puestos</span><div class="chips">${[2, 4, 6, 8].map(s => `<button data-a="ets" data-id="${s}" aria-pressed="${ED.seats === s}">${s}</button>`).join('')}</div></div>`}
  ${busy ? '<p class="fine">Está ocupada o reservada: para quitarla, primero libérala.</p>' : ''}
  <div class="shact">${busy ? '' : `<button class="btn gh bad-t" data-a="etdel">${z.kind === 'barra' ? 'Quitar puesto' : 'Quitar mesa'}</button>`}<button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="etsave">Guardar</button></div>`);
}
function ingForm(id) {
  const i = id && ingr(id);
  ED = { kind: 'ing', id: i ? i.id : null, n: i ? i.n : '', u: i ? i.u : 'und', st: i ? String(stocks()[i.id] ?? 0) : '', par: i && i.par ? String(i.par) : '', cost: i && i.cost ? String(i.cost) : '' };
  renderIngForm();
}
function ingSync() { if (!ED || ED.kind !== 'ing') return; ED.n = fv('ei-n'); ED.st = fv('ei-st'); ED.par = fv('ei-par'); ED.cost = String(money(fv('ei-c')) || ''); }
function renderIngForm() {
  openSheet(`<h2 class="shh">${ED.id ? 'Editar insumo' : 'Nuevo insumo'}</h2>
  <label class="fld"><span>Nombre</span><input id="ei-n" value="${esc(ED.n)}" autocomplete="off" maxlength="40" placeholder="Ej.: Pechuga de pollo"></label>
  <div class="fld"><span>Unidad</span><div class="chips">${UNITS.map(u => `<button data-a="eiu" data-id="${esc(u)}" aria-pressed="${ED.u === u}">${esc(u)}</button>`).join('')}</div></div>
  <div class="row3"><label class="fld"><span>${ED.id ? 'Cantidad contada hoy' : 'Cantidad disponible'}</span><input id="ei-st" inputmode="decimal" value="${esc(ED.st)}" placeholder="0"></label><label class="fld"><span>Nivel ideal (opcional)</span><input id="ei-par" inputmode="decimal" value="${esc(ED.par)}" placeholder="Ej.: 30"></label><label class="fld"><span>Costo por ${esc(ED.u)}</span><input id="ei-c" inputmode="numeric" value="${ED.cost ? grp(+ED.cost) : ''}" placeholder="Ej.: 6.500"></label></div>
  ${ED.id ? '<p class="fine">Si cambias la cantidad, queda como un conteo nuevo desde este momento.</p>' : ''}
  <div class="shact">${ED.id ? '<button class="btn gh" data-a="eidel">Eliminar</button>' : ''}<button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="eisave">Guardar insumo</button></div>`);
  setTimeout(() => { const i = $('#ei-n'); if (i && !ED.n) i.focus(); }, 40);
}
function ingInForm(id) {
  const i = ingr(id); if (!i) return;
  ED = { kind: 'ingin', id };
  openSheet(`<h2 class="shh">Entrada de ${esc(i.n.toLowerCase())}</h2><p class="shp">Hay ${fq(+(stocks()[id] || 0).toFixed(1))} ${esc(i.u)}. Suma lo que llegó del proveedor.</p>
  <div class="row3"><label class="fld"><span>Cantidad que entra</span><input id="ii-q" inputmode="decimal" placeholder="Ej.: 20"></label><label class="fld"><span>Costo por ${esc(i.u)} (opcional)</span><input id="ii-c" inputmode="numeric" placeholder="${i.cost ? grp(i.cost) : ''}"></label></div>
  <div class="shact"><button class="btn gh" data-a="sclose">Cancelar</button><button class="btn pri" data-a="iigo">Registrar entrada</button></div>`);
  setTimeout(() => { const el = $('#ii-q'); if (el) el.focus(); }, 40);
}
const decimal = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(x) ? x : 0; };

/* ---------- datos ---------- */
function exportData() {
  const blob = new Blob([JSON.stringify({ app: 'mise-pos', at: now(), data: D }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'), slug = norm(D.rest.name || 'mise').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mise';
  a.href = URL.createObjectURL(blob); a.download = `mise-${slug}-${today()}.json`; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast('Copia descargada', 'ok');
}
function importFile(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const x = JSON.parse(r.result), d = x && x.data ? x.data : x;
      if (!d || d.v !== VER || !d.rest) throw new Error('formato');
      D = fill(d); WZ = null; CO = null; $('#co').innerHTML = ''; closeSheet(); U.view = 'salon'; U.zone = null;
      commit(); toast(`Copia restaurada: ${D.rest.name || 'restaurante'}`, 'ok');
    } catch (e) { toast('Ese archivo no es una copia de Mise.', 'bad'); }
  };
  r.readAsText(file);
}
