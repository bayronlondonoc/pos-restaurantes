/*
  Mise · Plano con fotos
  Función de Vercel: recibe las fotos del salón y le pide a Claude el boceto del plano.

  Cómo llega a Claude (sin llave en el código ni en el navegador):
    1. Si existe ANTHROPIC_API_KEY, va directo a la API de Claude y cobra la consola de Claude.
    2. Si no, va por AI Gateway de Vercel con el token OIDC que Vercel le pone a cada pedido
       (encabezado x-vercel-oidc-token). No necesita llave y cobra del saldo de AI Gateway del equipo.
    Sin ninguna de las dos responde 503 sin_llave.

  Variables de entorno en Vercel (todas opcionales):
    ANTHROPIC_API_KEY   La llave de la API de Claude, si se quiere ir directo y no por AI Gateway.
    MISE_ORIGINS        Sitios que pueden usar la función, separados por coma.
                        Por defecto: https://bayronlondonoc.github.io (y siempre el propio dominio de Vercel).
    MISE_PLANO_MODEL    Modelo de Claude por la API directa. Por defecto claude-sonnet-5-5.
    MISE_PLANO_MODEL_GATEWAY Modelo por AI Gateway. Por defecto anthropic/claude-sonnet-5.5.
    MISE_PLANO_ESFUERZO Cuánto piensa la IA: low, medium, high, xhigh o max. Por defecto medium.
    MISE_PLANO_POR_HORA Planos por hora desde una misma conexión. Por defecto 12.

  Límites:
    - Vercel no deja pasar pedidos de más de 4,5 MB. Las fotos viajan en base64 (pesan 4/3 más),
      así que el tope es 3 MB de fotos; la app las recomprime antes de mandarlas si pasan de ahí.
    - Lo que piensa la IA cuenta dentro de MAX_TOKENS, por eso el margen es amplio.
    - vercel.json da 120 s a la función; la llamada a la IA se corta antes para responder con un aviso claro.
*/
const MODEL = process.env.MISE_PLANO_MODEL || 'claude-sonnet-5-5';
const ESFUERZOS = ['low', 'medium', 'high', 'xhigh', 'max'];
const ESFUERZO = ESFUERZOS.includes(process.env.MISE_PLANO_ESFUERZO) ? process.env.MISE_PLANO_ESFUERZO : 'medium';
const API = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/$/, '');
const GATEWAY = (process.env.MISE_GATEWAY_URL || 'https://ai-gateway.vercel.sh').replace(/\/$/, '');
const MODEL_GATEWAY = process.env.MISE_PLANO_MODEL_GATEWAY || 'anthropic/claude-sonnet-5.5';
const ORIGINS = (process.env.MISE_ORIGINS || 'https://bayronlondonoc.github.io').split(',').map(s => s.trim()).filter(Boolean);
const POR_HORA = Math.max(1, parseInt(process.env.MISE_PLANO_POR_HORA || '12', 10) || 12);
const MAX_FOTOS = 6;
const MAX_BYTES = 3 * 1024 * 1024;
const MAX_TOKENS = 16000;
const TIEMPO_IA = 110 * 1000;
const hits = new Map();

function prompt(n, pista) {
  return `Eres el asistente de Mise, un punto de venta para restaurantes en Colombia. Te paso ${n} ${n === 1 ? 'foto' : 'fotos'} del salón de un restaurante, numeradas en orden. Arma un boceto del plano visto desde arriba para ubicar las mesas en el punto de venta.

Reglas:
- Si alguna foto es un plano de evacuación o un dibujo del local, úsalo como guía principal para la forma del salón y la ubicación de las cosas.
- Cuenta cada mesa una sola vez, aunque salga en varias fotos. Usa paredes, columnas, ventanas, la barra y las puertas para relacionar una foto con otra.
- Los puestos de cada mesa salen de las sillas que ves, o de las que caben si no se ven bien.
- Forma de cada mesa: "redonda", "cuadrada", "rectangular" o "taburete" (puesto individual de barra, con 1 puesto).
- Agrupa en zonas solo si las ves separadas: salón, terraza, segundo piso o barra. Si la barra tiene taburetes y está dentro del salón, pon la barra como elemento del salón y sus taburetes como mesas de forma "taburete".
- Coordenadas de 0 a 1 dentro de cada zona, como si la vieras desde arriba. Orienta el plano como lo ve quien tomó la foto 1: lo del fondo de esa foto va arriba (y cerca de 0), lo más cercano va abajo (y cerca de 1), y la izquierda queda a la izquierda. x y y marcan el centro.
- Conserva las proporciones y la distancia entre mesas lo mejor que puedas. Es un boceto para orientarse, no un plano arquitectónico.
- Elementos fijos que ayudan a orientarse, solo si los ves: barra, entrada, cocina, banos, caja, escalera, columna, ventana, pared. Con x, y, ancho (w) y alto (h) de 0 a 1.
- En notes, en español y en frases cortas, di lo que no se ve bien o conviene confirmar en el lugar.${pista ? `\n\nDatos que da el restaurante y que mandan sobre lo que se ve: ${pista}` : ''}

Responde solo con JSON, sin texto antes ni después:
{"zones":[{"name":"Salón","kind":"mesas","tables":[{"shape":"cuadrada","seats":4,"x":0.2,"y":0.3}],"elements":[{"type":"barra","x":0.5,"y":0.06,"w":0.6,"h":0.08}]}],"notes":["..."],"confidence":"alta"}`;
}

function cors(req, res) {
  const o = req.headers.origin || '';
  const own = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || '');
  const ok = !o || o === own || ORIGINS.includes(o);
  if (ok && o) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
  return ok;
}

function allowHit(ip) {
  const now = Date.now(), hour = 3600e3, list = (hits.get(ip) || []).filter(t => now - t < hour);
  if (list.length >= POR_HORA) { hits.set(ip, list); return false; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

function extractJson(text) {
  const t = String(text || '').replace(/```(?:json)?/gi, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { const x = JSON.parse(t.slice(a, b + 1)); return x && Array.isArray(x.zones) ? x : null; } catch (e) { return null; }
}

// La llave directa manda; si no hay, el token OIDC que Vercel pone en cada pedido abre AI Gateway.
function acceso(req) {
  if (process.env.ANTHROPIC_API_KEY) return { via: 'anthropic', url: API + '/v1/messages', model: MODEL, auth: { 'x-api-key': process.env.ANTHROPIC_API_KEY } };
  const oidc = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (oidc) return { via: 'gateway', url: GATEWAY + '/v1/messages', model: MODEL_GATEWAY, auth: { authorization: 'Bearer ' + oidc } };
  return null;
}

const send = (res, code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); };

module.exports = async function handler(req, res) {
  const ok = cors(req, res);
  if (req.method === 'OPTIONS') { res.statusCode = ok ? 204 : 403; return res.end(); }
  if (!ok) return send(res, 403, { error: 'origen', message: 'Este sitio no puede usar la IA del plano.' });
  if (req.method !== 'POST') return send(res, 405, { error: 'metodo', message: 'Usa POST.' });
  const ia = acceso(req);
  if (!ia) return send(res, 503, { error: 'sin_llave', message: 'La IA del plano todavía no está conectada.' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  if (!allowHit(ip)) return send(res, 429, { error: 'limite', message: 'Ya se crearon varios planos seguidos. Intenta de nuevo en un rato.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const fotos = body && Array.isArray(body.fotos) ? body.fotos : [];
  if (!fotos.length || fotos.length > MAX_FOTOS) return send(res, 400, { error: 'fotos', message: 'Manda entre 1 y 6 fotos.' });
  const content = []; let bytes = 0;
  for (let i = 0; i < fotos.length; i++) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(fotos[i] || ''));
    if (!m) return send(res, 400, { error: 'fotos', message: 'Una de las fotos no se pudo leer. Prueba con otra.' });
    bytes += Math.floor(m[2].length * 3 / 4);
    content.push({ type: 'text', text: `Foto ${i + 1}` }, { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } });
  }
  if (bytes > MAX_BYTES) return send(res, 413, { error: 'peso', message: 'Las fotos pesan demasiado. Prueba con menos fotos.' });
  const pista = String((body && body.pista) || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  content.push({ type: 'text', text: prompt(fotos.length, pista) });

  try {
    const r = await fetch(ia.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'anthropic-version': '2023-06-01', ...ia.auth },
      body: JSON.stringify({ model: ia.model, max_tokens: MAX_TOKENS, output_config: { effort: ESFUERZO }, messages: [{ role: 'user', content }] }),
      signal: AbortSignal.timeout(TIEMPO_IA),
    });
    const data = await r.json().catch(() => null);
    if (!r.ok) {
      const err = (data && data.error) || {}, type = err.type || '';
      console.error('plano: error de la API', ia.via, r.status, type, String(err.message || '').slice(0, 300));
      const saldo = r.status === 402 || /insufficient|credit|balance|billing|payment/i.test(type + ' ' + (err.message || ''));
      if (saldo) return send(res, 502, { error: 'saldo', message: 'La IA del plano se quedó sin saldo. Mientras tanto, arma el plano a mano con Agregar mesa.' });
      const busy = r.status === 429 || r.status === 529 || type === 'overloaded_error' || type === 'rate_limit_error';
      return send(res, busy ? 429 : 502, { error: 'ia', message: busy ? 'La IA está ocupada en este momento. Intenta de nuevo en un rato.' : 'La IA no pudo leer las fotos. Intenta de nuevo.' });
    }
    // Se lee por tipo de bloque: la respuesta puede empezar con bloques de razonamiento (thinking) vacíos.
    const fin = data && data.stop_reason;
    const text = ((data && data.content) || []).filter(b => b && b.type === 'text').map(b => b.text).join('');
    const plan = fin === 'refusal' ? null : extractJson(text);
    const u = (data && data.usage) || {};
    console.log(JSON.stringify({ plano: plan ? 'ok' : 'sin_formato', fin, fotos: fotos.length, entrada: u.input_tokens, salida: u.output_tokens, via: ia.via, modelo: ia.model, esfuerzo: ESFUERZO }));
    if (fin === 'refusal') return send(res, 502, { error: 'rechazo', message: 'La IA no pudo trabajar con estas fotos. Prueba con otras fotos del salón.' });
    if (!plan && fin === 'max_tokens') return send(res, 502, { error: 'incompleto', message: 'La IA no alcanzó a terminar el plano. Prueba con menos fotos.' });
    if (!plan) return send(res, 502, { error: 'formato', message: 'La IA respondió algo que no es un plano. Intenta de nuevo.' });
    return send(res, 200, { plan });
  } catch (e) {
    const tarde = e && (e.name === 'TimeoutError' || e.name === 'AbortError');
    console.error(tarde ? 'plano: la IA se demoró demasiado' : 'plano: sin conexión con la API', e && e.message);
    if (tarde) return send(res, 504, { error: 'tiempo', message: 'La IA se demoró demasiado. Prueba con menos fotos.' });
    return send(res, 502, { error: 'red', message: 'No se pudo hablar con la IA. Intenta de nuevo.' });
  }
};
