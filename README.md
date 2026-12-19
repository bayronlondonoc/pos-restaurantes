# Mise POS (nombre provisional)

Punto de venta para restaurantes a la mesa en Medellín. La carpeta tiene la app, la landing comercial y el análisis de la competencia que sirvió de base.

## Qué hay en la carpeta

| Carpeta | Qué es |
|---|---|
| `app/` | La app del POS, en limpio y con registro del restaurante. HTML, CSS y JavaScript sin dependencias. |
| `landing/` | Landing comercial con el mismo sistema visual de la app. |
| `app/plano.html` | Plano con fotos dentro de Mise: cámara, IA, ajuste y "Usar este plano". |
| `api/plano.js` | Función de Vercel que le pasa las fotos a la API de Claude. La llave vive en Vercel, nunca en el navegador. |
| `vercel.json` | Configuración de la función (tiempo máximo 120 s). |
| `plano/` | Versión de Plano con fotos que corre dentro de Claude, con la cuenta de Bayron. |
| `docs/analisis-competencia.md` | Análisis de los 8 POS revisados y requisitos legales en Colombia, a diciembre de 2026. |
| `CLAUDE.md` | Contexto del proyecto para trabajar con Claude Code. |

## En línea

- Landing: https://bayronlondonoc.github.io/pos-restaurantes/
- App: https://bayronlondonoc.github.io/pos-restaurantes/app/
- Plano con fotos (dentro de Claude, en la cuenta de Bayron): https://claude.ai/artifact/WVTgx5f2gpw4885T4W5anR

Se publican desde el repositorio `bayronlondonoc/pos-restaurantes` (GitHub Pages, rama `main`, raíz). Hasta el 17 de diciembre de 2026 vivía en la carpeta `pos-restaurantes/` de `bayronlondonoc/websites-examples`; se separó con su historial.

## Conectar la IA del plano (Vercel)

1. En Vercel, crea un proyecto nuevo importando el repositorio `bayronlondonoc/pos-restaurantes`, con la carpeta raíz (Root Directory) vacía. No necesita comando de build.
2. No hace falta llave: en Vercel la función entra a Claude por AI Gateway con el token OIDC que Vercel le pone a cada pedido, y cobra del saldo de AI Gateway del equipo. Ponle un presupuesto (budget) al proyecto en AI Gateway.
3. Si prefieres que cobre la consola de Claude, crea una llave en platform.claude.com con límite de gasto, guárdala en Vercel como `ANTHROPIC_API_KEY` y vuelve a desplegar: la llave directa tiene prioridad.
4. Mise queda en `https://<proyecto>.vercel.app/app/` con la IA funcionando. Para que también funcione desde GitHub Pages, pon el dominio del proyecto en `app/config.js` (`window.MISE_API`).

Variables opcionales: `MISE_ORIGINS` (sitios que pueden usar la función, por defecto GitHub Pages de Bayron), `MISE_PLANO_MODEL` (por defecto `claude-sonnet-5-5`), `MISE_PLANO_MODEL_GATEWAY` (por defecto `anthropic/claude-sonnet-5.5`), `MISE_PLANO_ESFUERZO` (por defecto `medium`) y `MISE_PLANO_POR_HORA` (planos por hora desde una misma conexión, por defecto 12).

## Cómo abrirlo en local

No hay que instalar ni compilar nada. Sirve la carpeta con cualquier servidor estático, por ejemplo `npx serve .`, y abre `app/` o `landing/` en Chrome.

## Cómo funciona esta versión

- **Arranca vacía.** El registro tiene cinco pasos: datos del restaurante e impuesto, carta (se puede pegar una lista de platos con precio), salón (zonas y mesas, con plano automático), equipo y resumen.
- **Salón:** plano por zonas que se acomoda arrastrando las mesas, reservas, mesas por limpiar y panel con lo que necesita atención.
- **Plano con fotos:** dentro de Mise (paso Salón del registro y Ajustes, Salón). Se toman fotos del salón, la IA propone las mesas con sus puestos, la barra, la entrada y otros puntos de referencia, se ajusta arrastrando y con "Usar este plano" queda en el salón. Sin la IA conectada, el mismo editor sirve para armar el plano a mano.
- **Comanda:** carta por categorías, término, opciones, “sin…”, notas, puestos y comanda escrita en lenguaje natural con la carta del restaurante.
- **Cocina:** riel con semáforo (8 y 15 minutos), estaciones caliente, fría y bar, y aviso de platos listos.
- **Cobro:** la propina se pregunta antes de cobrar y se registra, el impoconsumo sale discriminado, se divide por partes o por puesto, y se paga en efectivo (con cambio), tarjeta o Bre-B. Se imprime un comprobante interno o se envía por WhatsApp.
- **Pedidos:** para llevar y a domicilio, que pasan por la cocina y se cobran como una mesa.
- **Clientes:** se registran al sentarlos o al tomar un pedido; guardan visitas, gasto, alergias, gustos y cumpleaños.
- **Inventario:** insumos, entradas, recetas por plato, food cost y aviso de lo que se acaba antes del cierre.
- **Pulso:** ventas del día por hora, comparación con la semana pasada cuando hay datos, lo más vendido, canales, meseros, copiloto, movimientos sensibles y cierre de caja a ciegas.
- **Ajustes:** restaurante, carta, salón, equipo, cobro (impuesto, propina, horario, base de caja, llave Bre-B) y datos (copia, restaurar y borrar todo).
- **Recorrido de cómo se usa:** al terminar el registro, Mise muestra paso a paso cada sección. Se repite desde Ajustes (Ver cómo se usa Mise), desde Buscar o desde el menú en pantallas grandes. Plano con fotos tiene su propio recorrido la primera vez.
- **Se instala** en la tablet o el celular desde el navegador y abre aunque se caiga el internet.

## Límites de esta versión

- **Un solo equipo.** Los datos se guardan en el navegador de cada equipo. Entre pestañas del mismo equipo se sincroniza; entre equipos distintos falta la base de datos en línea (siguiente fase).
- **No factura.** El comprobante es interno y lo dice. El restaurante sigue emitiendo su facturación electrónica con su sistema hasta que se conecte un proveedor autorizado por la DIAN.
- **Pagos:** Mise registra el pago, pero el cobro con tarjeta pasa por el datáfono del restaurante y el de Bre-B por su banco.
- **Canales:** WhatsApp con agente, Rappi y DiDi Food aparecen como “por conectar”.
- El copiloto responde con reglas sobre los datos del día; todavía no usa un modelo de IA.
- **La IA de Plano con fotos necesita el proyecto en Vercel con la llave de la API de Claude** (ver "Conectar la IA del plano"). Mientras no esté, el editor avisa y permite armar el plano a mano.

## Siguientes pasos

1. Base de datos en línea para varios equipos (salón, cocina y caja): Supabase en su plan gratis, con usuarios y sincronización en tiempo real. El núcleo ya manda cada cambio como una ruta, listo para enviarlo.
2. Proveedor tecnológico DIAN por API para tiquete POS electrónico y factura electrónica.
3. Pagos: QR de Bre-B por medio de un banco o una pasarela, y datáfono integrado.
4. Agente de WhatsApp (el de la SaaS de hoteles) y APIs de aliados de Rappi y DiDi Food.
5. Plano con fotos: conectar el proyecto de Vercel y, con Supabase, limitar los planos por restaurante.
6. Probarlo con uno o dos restaurantes fundadores de Medellín antes de abrir la venta.
