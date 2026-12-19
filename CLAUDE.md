# Contexto para Claude Code

Estado actual, links, proyecto de Vercel y pendientes: ver `TRASPASO.md`.

## Producto
Mise es un nombre provisional. Es un punto de venta (POS) para restaurantes a la mesa en Medellín. El dueño del proyecto es Bayron Londoño. La idea de marca viene del *mise en place* de cocina: todo en su lugar.

Decisiones tomadas (diciembre de 2026):
- El primer nicho es el restaurante a la mesa: salón, meseros, cocina, cuentas divididas.
- Primero se hizo la app y después la landing, con el mismo sistema visual.
- La marca es nueva y su nombre todavía se puede cambiar.
- 3 de diciembre de 2026: se quitó la versión de ejemplo (Fogón Laureles). La app arranca en limpio con un registro del restaurante, porque la van a probar restaurantes reales.
- El restaurante de prueba usará varios equipos (salón, cocina y caja). La siguiente fase es la base de datos en línea con Supabase en su plan gratis.
- 17 de diciembre de 2026: se agregó Plano con fotos (prototipo dentro de Claude) e Importar plano en Mise.
- 17 de diciembre de 2026: recorrido guiado de toda la app para los clientes (se abre solo al terminar el registro) y tutorial propio en Plano con fotos.

## Diferenciales que hay que defender
Salen del análisis en `docs/analisis-competencia.md`:
1. Operación y memoria del cliente juntas: alergias, favoritos y cumpleaños aparecen en el POS. Los POS locales cobran pero no conocen al cliente, y OpenTable lo conoce pero no cobra.
2. Cumplimiento colombiano de serie: tiquete POS electrónico (DIAN, Res. 165 de 2023), propina voluntaria preguntada y registrada (Ley 1935 de 2018) e impoconsumo 8% discriminado. Ninguna de las 8 páginas revisadas nombra el POS electrónico de forma explícita.
3. Bre-B nativo. Ninguna de las 8 lo menciona.
4. IA a precio de restaurante mediano: comanda en lenguaje natural, copiloto y agente de WhatsApp. Hoy solo Fudo tiene IA real, en un plan de $460.000 al mes.
5. Funciona sin internet. Entre los POS revisados, solo NexGox lo promete claramente; Yuumi ofrece un modo local.
6. Todo incluido, sin módulos sorpresa.
7. Implementación local en Medellín, con fotografía profesional de la carta como opción.

## Sistema visual
- Fondo verde monte `#0B241C`; superficies `#0F2D24`, `#143A2E`, `#1A4637`, `#215341`.
- Tinta `#EDF5EF`, secundaria `#A9C4B5`, terciaria `#809D8E`.
- Papel térmico `#F7F6F0` con tinta `#1A1D1B`; cinta de enmascarar `#EBDCA6`.
- Estados: menta `#7CE0A6` (ocupado o listo), azafrán `#F5B83D` (cuenta), tomate `#FF6B4E` (demora o alergia), orquídea `#C8A8FF` (reserva).
- Tipografía: Archivo en tres anchos. Expandida (`font-stretch:125%`) para cifras y nombres, normal para la interfaz y condensada (75%) para comandas. Permanent Marker solo para notas en cinta.
- Objetos del oficio: comandas de papel colgadas de un riel de acero, tiquete térmico con borde dentado, plano del salón visto desde arriba.
- Movimiento: solo el que responde a una acción (plato que vuela a la cuenta, comanda que cae al riel, tiquete que se imprime) y el pulso de las mesas que piden la cuenta. Siempre se respeta `prefers-reduced-motion`.

## Código de la app (`app/`)
- HTML, CSS y JS sin compilación. Los scripts cargan en este orden y comparten el ámbito global:
  - `js/core.js`: utilidades, constantes, estado `D`, guardado, cambios para sincronizar (`diff`, `applyOps`, `commit`), reloj y día del restaurante, cifras, inventario y plano automático.
  - `js/views.js`: navegación y vistas (`vSalon`, `vOrder`, `vKds`, `vPedidos`, `vClientes`, `vInv`, `vPulso`, `vAjustes`).
  - `js/sheets.js`: hojas (sentar, reservar, clientes, opciones, anular, mover, pre-cuenta, cierre, pedidos), comanda escrita, cobro, comprobante, impresión, búsqueda, avisos y sonido.
  - `js/setup.js`: registro del restaurante en cinco pasos y editores (carta, salón, equipo, cobro, datos, insumos).
  - `js/main.js`: acciones `A` (delegación con `data-a`), eventos, arrastre del plano, reloj y arranque.
- No hay datos de ejemplo. Si `D.setup.done` es falso, se muestra el registro.
- Las colecciones de `D` son objetos por id: `cats`, `prods`, `ing`, `moves`, `zones`, `tables`, `staff`, `guests`, `orders` (ítems en `it` por uid), `tickets` (ítems en `it`), `res`, `sales`, `feed`, `audit`, `cierres`, `days`. Así dos equipos pueden cambiar cosas distintas a la vez sin pisarse.
- `commit()` compara con la última versión guardada y produce cambios como `{ p: ruta, v: valor }` o `{ p: ruta, d: 1 }`. Hoy se guardan en `localStorage`, se reparten entre pestañas con BroadcastChannel y pasan por `SYNC.push(ops)`, que está vacío a la espera de la base de datos en línea. `remoteOps(ops)` aplica los que llegan.
- Las cifras del día se calculan desde las ventas (no hay contadores que dos cajas puedan pisar). El inventario es el último conteo de cada insumo más los movimientos posteriores (`moves`). Los días pasados se resumen en `days` y las ventas de más de 8 días se podan.
- El día del restaurante empieza a las 5 a. m. (`DAYCUT`) para que el servicio de la noche no se parta a medianoche.
- Los pedidos para llevar y a domicilio son mesas en la zona `_ped` (con `kind` `llevar` o `dom`); el valor del domicilio es el producto de sistema `_dom`.
- Los platos, insumos y meseros que se quitan quedan marcados con `off` para no romper el historial. Los clientes se borran del todo.
- Las mesas sí se borran (`etdel` pide confirmación y `etdelgo` borra), solo si están libres y sin reserva. Las ventas guardan el nombre de la mesa en `label`, así que el historial no se pierde. En Editar plano, tocar una mesa sin arrastrarla abre su hoja (`tableForm`); `lastDrag` evita que se abra justo después de un arrastre.
- El comprobante es interno y lo dice: no hay CUDE, CUFE ni QR simulados. La factura electrónica se pide en el cobro y queda anotada para emitirla en el sistema del restaurante.
- El dinero se maneja en pesos enteros. Los precios de carta incluyen el impuesto: base = total / (1 + tasa). La propina sugerida se calcula sobre la base y nunca pasa del 10%.
- PWA: `manifest.webmanifest` y `sw.js` (primero la red y, si no hay internet, la copia guardada).

## Plano con fotos
Dos versiones con el mismo editor:
- **Dentro de Mise (la de los clientes):** `app/plano.html`, abierto a pantalla completa en un iframe desde el registro (paso Salón), Ajustes › Salón y el salón vacío (acción `planed`). Habla con Mise por `window.parent.miseHost` (`plan()` da el salón actual en formato de plano, `use(plano)` lo aplica y cierra, `close()`). Si se abre suelto, "Usar este plano" lo deja en `localStorage` `mise-plano-pendiente` y Mise lo ofrece en la hoja "Pegar un plano" al arrancar.
- **La IA:** `api/plano.js`, función de Vercel. Recibe `{ fotos: [dataURL...], pista }` (máx. 6 fotos, 1400 px, JPEG 0,8; tope de 3 MB entre todas, porque Vercel corta los pedidos de más de 4,5 MB y el base64 pesa 4/3 más; si pasan, `plano.html` las recomprime en `ajustarPeso()` antes de mandarlas), arma el pedido para la API de Claude (`claude-sonnet-5-5` por defecto, `anthropic-version: 2023-06-01`, esfuerzo `medium` con `output_config.effort`, `max_tokens` 16.000 porque lo que piensa la IA cuenta dentro) y devuelve `{ plan }`. Lee la respuesta por tipo de bloque y mira `stop_reason`: `refusal` y `max_tokens` dan avisos propios. La llamada a la IA se corta a los 110 s (la función tiene 120 s en `vercel.json`) para responder 504 con aviso y CORS en vez del error de Vercel. Llega a Claude por dos caminos (`acceso()`): si existe `ANTHROPIC_API_KEY` en Vercel, va directo a la API de Claude; si no, va por AI Gateway de Vercel (`https://ai-gateway.vercel.sh/v1/messages`, modelo `anthropic/claude-sonnet-5.5`) con el token OIDC que Vercel pone en cada pedido (`x-vercel-oidc-token`), sin llave, y cobra del saldo de AI Gateway del equipo Lemont Group SAS. Sin saldo responde 502 `saldo`. El 19 de diciembre de 2026 el token ya entra (`POST {}` da 400 `fotos`), pero AI Gateway responde 403 `customer_verification_required`: para usar el crédito gratis hay que agregar una tarjeta en https://vercel.com/bayronlondonoc/~/ai-gateway?modal=add-credit-card. Restringe el origen (CORS) y limita planos por hora por conexión. Registra en los logs de Vercel los tokens y el `stop_reason` de cada plano; los logs duran poco, así que el costo se sigue mejor en AI Gateway › Usage del equipo en Vercel (o en la consola de Claude si se usa la llave directa).
- `app/config.js`: en `*.vercel.app` usa la función del mismo sitio; en cualquier otro lugar (GitHub Pages) usa `https://mise-pos-medellin.vercel.app`. Proyecto de Vercel `mise-pos-medellin`, conectado al repositorio `bayronlondonoc/pos-restaurantes` (raíz del repositorio).
- **Dentro de Claude (la de Bayron):** `plano/index.html`, la página de Claude (https://claude.ai/artifact/WVTgx5f2gpw4885T4W5anR) que usa `claude.use("sample")` con la cuenta de quien la abre y entrega el plano para pegar en Mise ("Pegar un plano").
- Las fotos se orientan con la foto 1: el fondo de esa foto queda arriba. La IA responde zonas, mesas (`shape`, `seats`, `x`, `y` de 0 a 1) y elementos (`barra`, `entrada`, `cocina`, `banos`, `caja`, `escalera`, `columna`, `ventana`, `pared`). El editor los pasa al plano (x = 30 + 900·x, y = 30 + 760·y), separa las mesas que se pisan con su medida real con sillas (`BOX`) y las saca de los obstáculos.
- Formato del plano: `{ app: 'mise-plano', v: 1, at, zones: [{ n, kind, els: [{ k, x, y, w, h }], tables: [{ n, shape, x, y }] }] }` en coordenadas de 960 × 820.
- En Mise: `planOf()` valida, `applyPlan()` reemplaza zonas y mesas (conserva `_ped`) y no se usa si hay mesas ocupadas o reservadas. Las zonas con `els` (aunque esté vacío) se dibujan con el croquis en `decor()`.
- Costo: cada plano con 6 fotos son unos 15.000 tokens de entrada; con `claude-sonnet-5-5` ($2 por millón de entrada y $10 por millón de salida) sale en unos USD 0,05 a 0,09. El límite por hora vive en la memoria de cada copia de la función (no se comparte y se reinicia), así que la protección real es el presupuesto de AI Gateway (o el tope de gasto de la consola de Claude si se usa la llave directa). Falta limitar planos por restaurante cuando entre Supabase.

## Recorrido (tutorial para clientes)
- En `js/setup.js`, sección "recorrido": `TOUR_STEPS` define cada paso con su vista (`v`), los elementos a resaltar en orden de preferencia (`el`, el primero visible gana), título y texto. `when` deja fuera pasos que no aplican (Editar plano no existe en celular).
- Se abre solo al terminar el registro y al cargar la app si no se ha visto en ese equipo (`localStorage` `mise-recorrido`). Se repite con la acción `tour`: botón en Ajustes, enlace en el pie del menú (pantallas grandes) y en Buscar.
- Mientras corre, `#app` queda `inert`; la nota (papel) se ubica junto al resaltado y en celular arriba o abajo según tape menos. El resaltado se vuelve a medir con cada scroll, cambio de tamaño y redibujo, porque el salón se redibuja cada 30 s.
- Al agregar o cambiar secciones, actualiza `TOUR_STEPS`.
- Plano con fotos tiene su propio recorrido de 4 pasos (`localStorage` `mise-plano-tutorial`).

## Siguiente fase: varios equipos con Supabase
- Autenticación con correo y contraseña; un restaurante por cuenta y los equipos entran con esa cuenta.
- Tabla `ops` (`id` serial, `restaurant_id`, `device`, `ops` jsonb, `created_at`) con Realtime, y tabla `snapshots` para arrancar rápido. Políticas RLS por restaurante.
- Cada equipo aplica los cambios en el orden del servidor y pone encima los suyos que aún no se confirman; así todos llegan al mismo estado.

## Arquitectura propuesta para producción
Sin herramientas pagas nuevas mientras no haga falta:
- Frontend como PWA. Ya tiene service worker; falta guardar los cambios pendientes en IndexedDB mientras no hay conexión.
- Backend en Cloudflare (Pages + Workers + D1 + Durable Objects para el tiempo real de la cocina), en línea con la SaaS de hoteles. La alternativa es Supabase (Postgres + Realtime + Auth) en su plan gratuito.
- DIAN: integrarse por API con un proveedor tecnológico autorizado. No conviene volverse proveedor.
- WhatsApp: Cloud API de Meta (Lemont Group ya está verificada) y el mismo motor de agente de la SaaS de hoteles.
- Pagos: QR de Bre-B por medio de un banco o una pasarela, y datáfono por medio de un aliado.
- Rappi y DiDi Food: APIs de aliados, que requieren aprobación.

## Decisiones abiertas
Falta definir el nombre definitivo, los precios (la landing trae una propuesta de $139.000 y $219.000 al mes antes de IVA), los documentos electrónicos incluidos por plan, el proveedor DIAN, la pasarela de Bre-B y el datáfono, y los restaurantes fundadores.

## Reglas legales verificadas (diciembre de 2026)
- El tiquete POS debe ser documento equivalente electrónico (Resolución DIAN 000165 de 2023; grandes contribuyentes desde el 3 de febrero de 2024). Si el comprador se identifica, le sirve para soportar costos, deducciones e IVA descontable.
- Propina (Ley 1935 de 2018): es voluntaria, se sugiere máximo el 10% del valor del servicio y hay que preguntarle al cliente antes de facturar si la incluye o cuánto quiere dar. Es del personal y no se puede retener.
- Impoconsumo: 8% en restaurantes y bares que superan el tope de ingresos de 3.500 UVT. Las franquicias cobran IVA del 19%. La propina no entra en la base. Hay un proyecto de ley que propone cambiarlo, así que la tasa debe ser configurable.
- Bre-B: sistema de pagos inmediatos del Banco de la República, con QR interoperable para comercios.
