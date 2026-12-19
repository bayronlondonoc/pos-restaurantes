# Traspaso a Claude Code: estado de Mise al 17 de diciembre de 2026

Lee también `CLAUDE.md` (decisiones, sistema visual, código y reglas legales) y `README.md`.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Código (fuente de verdad) | Repositorio `bayronlondonoc/pos-restaurantes`, rama `main` (antes carpeta `pos-restaurantes/` de `websites-examples`; separado el 17 de diciembre de 2026 con su historial) |
| App en GitHub Pages | https://bayronlondonoc.github.io/pos-restaurantes/app/ |
| Landing | https://bayronlondonoc.github.io/pos-restaurantes/ |
| App en Vercel | https://mise-pos-medellin.vercel.app/app/ |
| Proyecto de Vercel | `mise-pos-medellin` (id `prj_aafdoRFA3g9zt3uwXurFwDcpmGk6`), equipo Lemont Group SAS (`team_JIYFdFhGG2JDemcfdUF693aK`, slug `bayronlondonoc`). Conectado al repositorio `bayronlondonoc/pos-restaurantes`, Root Directory vacío, sin build, Node 24 |
| Plano con fotos dentro de Claude (versión de Bayron) | https://claude.ai/artifact/WVTgx5f2gpw4885T4W5anR, código en `plano/index.html` |
| Mise dentro de Claude (copia de revisión) | https://claude.ai/artifact/FrAcEKw8PZxHXfDJB7xMjG |

Cada `git push` a `main` publica en GitHub Pages y en Vercel. El repositorio es solo de Mise.

La carpeta `Proyectos IA/POS Restaurantes` del computador era una copia, no un clon de git. Para trabajar con Claude Code, clona `bayronlondonoc/pos-restaurantes` y trabaja en la raíz. En esa copia vieja sobran `app/app.js` y `app/data.js` (versión de ejemplo antigua).

## Qué está hecho

1. **App en limpio con registro** de 5 pasos: restaurante, carta, salón, equipo y listo. Datos en `localStorage` por equipo, sincronizados entre pestañas.
2. **Plano con fotos dentro de la app** (`app/plano.html`, abierto en iframe desde el registro, Ajustes › Salón y el salón vacío). Cámara (`capture="environment"`), hasta 6 fotos (1400 px, JPEG 0,8), IA por `api/plano.js`, editor de mesas y zonas, "Usar este plano" directo al salón, tutorial propio. Sin IA conectada se puede armar el plano a mano.
3. **Función de Vercel `api/plano.js`**: recibe `{ fotos, pista }`, llama a la API de Claude (`claude-sonnet-5-5`, `anthropic-version: 2023-06-01`), devuelve `{ plan }`. Valida CORS (GitHub Pages de Bayron y su propio dominio), limita 12 planos por hora por conexión, registra tokens y `stop_reason` en los logs. Esfuerzo `medium`, `max_tokens` 16.000, avisos propios si la IA rechaza o no termina, y corte a los 110 s con aviso (`vercel.json` da 120 s). Tope de 3 MB de fotos por el límite de 4,5 MB de Vercel; la app recomprime si pasan.
4. **`app/config.js`**: en `*.vercel.app` usa la función del mismo sitio; en cualquier otro lugar usa `https://mise-pos-medellin.vercel.app`.
5. **Pegar un plano** (hoja secundaria): para planos hechos en la versión de Claude.
6. **Recorrido guiado de toda la app** (`TOUR_STEPS` en `js/setup.js`): se abre solo al terminar el registro y una vez por equipo; se repite desde Ajustes, Buscar y el pie del menú.
7. **Quitar mesas**: en Editar plano, tocar una mesa abre su hoja; "Quitar mesa" pide confirmación (`etdel` → `etdelgo`). No deja si está ocupada o reservada. Las ventas guardan el nombre de la mesa en `label`.
8. **Arreglos de celular**: botones de la barra superior, pestañas de Ajustes y riel vacío de cocina.
9. **Guías en imagen** para clientes: `docs/guia-mise.png` y `docs/guia-plano-con-fotos.png`.

## Qué falta, en orden

1. **IA por AI Gateway: falta la tarjeta (19 de diciembre de 2026).** La llave de Anthropic nunca llegó a Vercel, así que la función entra por AI Gateway con el token OIDC de Vercel, sin llave, y cobra del saldo de AI Gateway del equipo. El token ya entra (`POST {}` da 400 `fotos`), pero AI Gateway responde 403 `customer_verification_required` hasta que Bayron agregue una tarjeta en https://vercel.com/bayronlondonoc/~/ai-gateway?modal=add-credit-card para usar el crédito gratis. Después: prueba real y presupuesto (budget) en AI Gateway. Si algún día se guarda `ANTHROPIC_API_KEY` en Vercel (Production, Sensitive) y se vuelve a desplegar, la función pasa sola a la API directa y cobra la consola de Claude. La llave nunca va en el código ni en el chat.
2. **Verificar en vivo.** `POST https://mise-pos-medellin.vercel.app/api/plano` con `{}` debe dar 400 `fotos` (503 `sin_llave` significa que no hay ni llave ni token). Después, prueba real con fotos de un salón y ajuste del pedido a la IA si hace falta.
3. **Fase 2: varios equipos con Supabase** (salón, cocina y caja en equipos distintos). Ver la sección en `CLAUDE.md`. Es lo que bloquea la prueba real con el restaurante.
4. **Limitar planos por restaurante** cuando haya usuarios (Supabase), en lugar de por conexión.
5. Después: proveedor DIAN, Bre-B con QR, datáfono, WhatsApp, Rappi y DiDi Food.

## Cómo se probó (para repetirlo en local)

Se probó con Playwright y Chrome, con la IA simulada (interceptando `**/api/plano`):
- Registro completo, comanda, comanda escrita, cocina, cobro con división, pedidos, clientes, inventario, pulso, ajustes, exportar e importar, sincronización entre dos pestañas, vista de celular sin desbordes.
- Plano con fotos dentro de la app: abrir, tomar o subir fotos, crear, mover una mesa, usar, volver, aviso sin IA, bloqueo con mesas ocupadas, celular.
- Recorrido en computador, tablet y celular; quitar mesas desde el plano y desde Ajustes.
- La función `api/plano.js` contra una API simulada: CORS, sin llave, sin fotos, foto dañada, IA ocupada, respuesta sin plano y límite por hora.

Para servir en local: `node .claude/static-server.js` (puerto 8765, es la configuración de `.claude/launch.json`) o `npx serve .`, y abrir `/app/`. Para probar la función en local: `vercel dev` en la raíz del repositorio con `ANTHROPIC_API_KEY` en `.env.local`. `.gitignore` deja por fuera `.env*` y `.vercel/`, pero revisa `git status` antes de subir.
