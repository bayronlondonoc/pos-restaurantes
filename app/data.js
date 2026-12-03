/* Datos de ejemplo para la demo de Mise: un restaurante ficticio (Fogón Laureles) a mitad del servicio de la noche. */
window.MISE_DATA = (() => {
  const CATS = [
    { id: 'ent', n: 'Entradas', c: '#7CE0A6' },
    { id: 'casa', n: 'De la casa', c: '#F5B83D' },
    { id: 'fue', n: 'Fuertes', c: '#FF6B4E' },
    { id: 'mar', n: 'Del mar', c: '#79BFFF' },
    { id: 'beb', n: 'Bebidas', c: '#6FD6CF' },
    { id: 'coc', n: 'Cócteles', c: '#C8A8FF' },
    { id: 'pos', n: 'Postres', c: '#F1E4CF' },
    { id: 'caf', n: 'Café', c: '#C99367' },
  ];

  const MODS = {
    term: { name: 'Término', opts: ['Azul', 'Medio', 'Tres cuartos', 'Bien asado'] },
    side: { name: 'Acompañante', opts: ['Papa criolla', 'Papa francesa', 'Patacón'] },
    termb: { name: 'Término', opts: ['Medio', 'Tres cuartos', 'Bien asada'] },
    juice: { name: 'Preparación', opts: ['En agua', 'En leche'] },
  };

  // id, nombre, categoría, precio (con impuesto incluido), estación, alérgenos, receta, modificadores, "sin", alias para la comanda escrita
  const PRODUCTS = [
    { id: 'emp', n: 'Empanadas de pipián (6)', c: 'ent', p: 16000, s: 'cal', al: [], r: { masa: 1 }, a: ['empanadas', 'empanada'] },
    { id: 'pat', n: 'Patacón con hogao', c: 'ent', p: 18000, s: 'cal', al: [], r: { verde: 1 }, a: ['patacon con hogao', 'patacones', 'patacon'] },
    { id: 'chi', n: 'Chicharrón con arepa', c: 'ent', p: 28000, s: 'cal', al: [], r: { chich: 1, arepa: 1 }, a: ['chicharron con arepa', 'chicharrones', 'chicharron'] },
    { id: 'cev', n: 'Ceviche de camarón', c: 'ent', p: 34000, s: 'fri', al: ['mariscos'], r: { camaron: 1, limon: 3 }, a: ['ceviche de camaron', 'ceviches', 'ceviche'] },
    { id: 'qui', n: 'Ensalada de quinua y maní', c: 'ent', p: 29000, s: 'fri', al: ['maní'], r: { quinua: 1, aguacate: 0.5 }, a: ['ensalada de quinua', 'ensaladas', 'ensalada'] },
    { id: 'ban', n: 'Bandeja paisa', c: 'casa', p: 42000, s: 'cal', al: ['huevo'], r: { frijol: 1, arroz: 1, chich: 1, huevo: 1, madura: 1, arepa: 1, aguacate: 0.5 }, sin: ['Huevo', 'Chicharrón'], a: ['bandejas paisas', 'bandeja paisa', 'bandejas', 'bandeja'] },
    { id: 'san', n: 'Sancocho trifásico', c: 'casa', p: 36000, s: 'cal', al: [], r: { pollo: 1, verde: 1 }, a: ['sancochos', 'sancocho'] },
    { id: 'pon', n: 'Posta negra cartagenera', c: 'casa', p: 44000, s: 'cal', al: [], r: { posta: 1, arroz: 1 }, a: ['posta negra', 'postas', 'posta'] },
    { id: 'chu', n: 'Churrasco 400 g', c: 'fue', p: 58000, s: 'cal', al: [], r: { res: 1 }, m: ['term', 'side'], a: ['churrascos', 'churrasco'] },
    { id: 'ham', n: 'Hamburguesa de la casa', c: 'fue', p: 36000, s: 'cal', al: ['gluten', 'lácteos'], r: { carneh: 1, pan: 1 }, m: ['termb'], sin: ['Cebolla', 'Pepinillos', 'Tomate'], a: ['hamburguesas', 'hamburguesa'] },
    { id: 'pol', n: 'Pollo a la plancha', c: 'fue', p: 32000, s: 'cal', al: [], r: { pollo: 1 }, a: ['pollo a la plancha', 'pollos', 'pollo'] },
    { id: 'moj', n: 'Mojarra frita', c: 'mar', p: 45000, s: 'cal', al: ['pescado'], r: { mojarra: 1, verde: 1 }, a: ['mojarras', 'mojarra'] },
    { id: 'arr', n: 'Arroz con camarones', c: 'mar', p: 46000, s: 'cal', al: ['mariscos'], r: { camaron: 1, arroz: 1 }, a: ['arroz con camarones', 'arroz con camaron'] },
    { id: 'lim', n: 'Limonada de coco', c: 'beb', p: 14000, s: 'bar', al: [], r: { coco: 1, limon: 2 }, a: ['limonadas de coco', 'limonada de coco', 'limonadas', 'limonada'] },
    { id: 'lul', n: 'Jugo de lulo', c: 'beb', p: 9000, s: 'bar', al: [], r: { lulo: 1 }, m: ['juice'], a: ['jugos de lulo', 'jugo de lulo', 'jugos', 'jugo'] },
    { id: 'gas', n: 'Gaseosa', c: 'beb', p: 6000, s: 'bar', al: [], r: { gase: 1 }, a: ['gaseosas', 'gaseosa'] },
    { id: 'agu', n: 'Agua con gas', c: 'beb', p: 6000, s: 'bar', al: [], r: { gase: 1 }, a: ['aguas con gas', 'agua con gas', 'aguas', 'agua'] },
    { id: 'cer', n: 'Cerveza nacional', c: 'beb', p: 9000, s: 'bar', al: ['gluten'], r: { cerv: 1 }, a: ['cervezas', 'cerveza', 'polas', 'pola'] },
    { id: 'mji', n: 'Mojito', c: 'coc', p: 26000, s: 'bar', al: [], r: { ron: 1, limon: 2 }, a: ['mojitos', 'mojito'] },
    { id: 'gin', n: 'Gin tonic de la casa', c: 'coc', p: 32000, s: 'bar', al: [], r: { gin: 1 }, a: ['gin tonics', 'gin tonic', 'gin'] },
    { id: 'lud', n: 'Lulada', c: 'coc', p: 15000, s: 'bar', al: [], r: { lulo: 1, limon: 1 }, a: ['luladas', 'lulada'] },
    { id: 'nat', n: 'Postre de natas', c: 'pos', p: 14000, s: 'fri', al: ['lácteos'], r: { natas: 1 }, a: ['postres de natas', 'postre de natas', 'natas'] },
    { id: 'tre', n: 'Tres leches', c: 'pos', p: 13000, s: 'fri', al: ['lácteos', 'gluten', 'huevo'], r: { leche: 1 }, a: ['tres leches'] },
    { id: 'bre', n: 'Brevas con arequipe', c: 'pos', p: 12000, s: 'fri', al: ['lácteos'], r: { brevas: 1 }, a: ['brevas con arequipe', 'brevas'] },
    { id: 'tin', n: 'Tinto campesino', c: 'caf', p: 4000, s: 'bar', al: [], r: { cafe: 1 }, a: ['tintos', 'tinto'] },
    { id: 'cap', n: 'Capuchino', c: 'caf', p: 8000, s: 'bar', al: ['lácteos'], r: { cafe: 1, leche: 1 }, a: ['capuchinos', 'capuchino'] },
    { id: 'v60', n: 'Café de origen en V60', c: 'caf', p: 12000, s: 'bar', al: [], r: { cafe: 1 }, a: ['cafe de origen', 'v60', 'cafe filtrado'] },
  ];

  // stock: lo que queda ahora; par: nivel ideal; cost: costo por unidad; used: consumido hoy desde el mediodía
  const ING = [
    { id: 'chich', n: 'Chicharrón', u: 'porc.', stock: 7, par: 30, cost: 6500, used: 33 },
    { id: 'res', n: 'Res para churrasco', u: 'porc.', stock: 14, par: 20, cost: 19000, used: 18 },
    { id: 'posta', n: 'Posta negra', u: 'porc.', stock: 9, par: 12, cost: 12500, used: 7 },
    { id: 'carneh', n: 'Carne de hamburguesa', u: 'und', stock: 18, par: 24, cost: 6000, used: 16 },
    { id: 'pollo', n: 'Pollo', u: 'porc.', stock: 16, par: 24, cost: 7000, used: 23 },
    { id: 'camaron', n: 'Camarón', u: 'porc.', stock: 6, par: 15, cost: 9500, used: 18 },
    { id: 'mojarra', n: 'Mojarra', u: 'und', stock: 8, par: 12, cost: 11000, used: 9 },
    { id: 'frijol', n: 'Frijol cargamanto', u: 'porc.', stock: 26, par: 40, cost: 1800, used: 21 },
    { id: 'arroz', n: 'Arroz', u: 'porc.', stock: 60, par: 60, cost: 600, used: 40 },
    { id: 'huevo', n: 'Huevos', u: 'und', stock: 48, par: 60, cost: 600, used: 21 },
    { id: 'madura', n: 'Plátano maduro', u: 'und', stock: 22, par: 30, cost: 900, used: 21 },
    { id: 'verde', n: 'Plátano verde', u: 'und', stock: 18, par: 30, cost: 800, used: 36 },
    { id: 'arepa', n: 'Arepas', u: 'und', stock: 54, par: 80, cost: 700, used: 33 },
    { id: 'aguacate', n: 'Aguacate', u: 'und', stock: 9, par: 20, cost: 2500, used: 14.5 },
    { id: 'masa', n: 'Empanadas armadas (6)', u: 'porc.', stock: 25, par: 30, cost: 3500, used: 27 },
    { id: 'quinua', n: 'Quinua cocida', u: 'porc.', stock: 10, par: 15, cost: 3000, used: 8 },
    { id: 'coco', n: 'Crema de coco', u: 'porc.', stock: 15, par: 30, cost: 1900, used: 46 },
    { id: 'lulo', n: 'Pulpa de lulo', u: 'porc.', stock: 20, par: 30, cost: 1200, used: 25 },
    { id: 'limon', n: 'Limón', u: 'und', stock: 80, par: 120, cost: 250, used: 158 },
    { id: 'ron', n: 'Ron blanco', u: 'tragos', stock: 22, par: 40, cost: 4000, used: 19 },
    { id: 'gin', n: 'Ginebra', u: 'tragos', stock: 12, par: 30, cost: 6500, used: 14 },
    { id: 'cafe', n: 'Café de origen', u: 'tazas', stock: 70, par: 100, cost: 900, used: 61 },
    { id: 'leche', n: 'Leche', u: 'porc.', stock: 40, par: 50, cost: 500, used: 18 },
    { id: 'natas', n: 'Postre de natas', u: 'porc.', stock: 6, par: 12, cost: 4200, used: 14 },
    { id: 'brevas', n: 'Brevas con arequipe', u: 'porc.', stock: 11, par: 12, cost: 3800, used: 6 },
    { id: 'pan', n: 'Pan brioche', u: 'und', stock: 20, par: 30, cost: 1500, used: 16 },
    { id: 'cerv', n: 'Cerveza', u: 'und', stock: 96, par: 144, cost: 3200, used: 52 },
    { id: 'gase', n: 'Gaseosas y aguas', u: 'und', stock: 60, par: 96, cost: 1900, used: 18 },
  ];

  // Plano en un lienzo de 960 x 600. Formas: r2/r4 redondas, q4 cuadrada, l6/l8 largas, st taburete de barra
  const TABLES = [
    { id: 'T1', n: '1', zone: 'salon', shape: 'r2', x: 130, y: 180 },
    { id: 'T2', n: '2', zone: 'salon', shape: 'q4', x: 310, y: 180 },
    { id: 'T3', n: '3', zone: 'salon', shape: 'q4', x: 500, y: 180 },
    { id: 'T4', n: '4', zone: 'salon', shape: 'r4', x: 700, y: 190 },
    { id: 'T5', n: '5', zone: 'salon', shape: 'l6', x: 230, y: 430 },
    { id: 'T6', n: '6', zone: 'salon', shape: 'r2', x: 490, y: 420 },
    { id: 'T7', n: '7', zone: 'salon', shape: 'q4', x: 690, y: 430 },
    { id: 'T8', n: '8', zone: 'salon', shape: 'l8', x: 330, y: 650 },
    { id: 'T9', n: '9', zone: 'terraza', shape: 'r4', x: 170, y: 230 },
    { id: 'T10', n: '10', zone: 'terraza', shape: 'r2', x: 370, y: 220 },
    { id: 'T11', n: '11', zone: 'terraza', shape: 'q4', x: 560, y: 230 },
    { id: 'T12', n: '12', zone: 'terraza', shape: 'l6', x: 790, y: 240 },
    { id: 'T13', n: '13', zone: 'terraza', shape: 'r2', x: 260, y: 520 },
    { id: 'T14', n: '14', zone: 'terraza', shape: 'q4', x: 480, y: 530 },
    { id: 'B1', n: 'B1', zone: 'barra', shape: 'st', x: 205, y: 400 },
    { id: 'B2', n: 'B2', zone: 'barra', shape: 'st', x: 315, y: 400 },
    { id: 'B3', n: 'B3', zone: 'barra', shape: 'st', x: 425, y: 400 },
    { id: 'B4', n: 'B4', zone: 'barra', shape: 'st', x: 535, y: 400 },
    { id: 'B5', n: 'B5', zone: 'barra', shape: 'st', x: 645, y: 400 },
    { id: 'B6', n: 'B6', zone: 'barra', shape: 'st', x: 755, y: 400 },
  ];

  const GUESTS = [
    { id: 'g1', n: 'Laura Méndez', ph: '300 ••• 41 22', v: 6, avg: 96000, last: 12, al: ['mariscos'], pref: 'Terraza o mesa tranquila. Pide el churrasco tres cuartos.', fav: ['chu', 'lud'], bd: '14 dic', tags: ['Frecuente'] },
    { id: 'g2', n: 'Andrés Felipe Gómez', ph: '311 ••• 08 75', v: 12, avg: 74000, last: 7, al: [], pref: 'Viene los viernes con compañeros de trabajo.', fav: ['ban', 'cer'], bd: '3 mar', tags: ['Frecuente'] },
    { id: 'g3', n: 'Valentina Ríos', ph: '315 ••• 62 10', v: 3, avg: 58000, last: 21, al: [], pref: 'Vegetariana. Mesa junto a la ventana.', fav: ['pat', 'lim'], bd: '27 ago', tags: ['Vegetariana'] },
    { id: 'g4', n: 'Familia Restrepo', ph: '304 ••• 90 33', v: 9, avg: 265000, last: 14, al: [], pref: 'Mesa larga y silla para niño.', fav: ['san', 'ban'], bd: '9 feb', tags: ['Grupo'] },
    { id: 'g5', n: 'Camila Ortiz', ph: '320 ••• 15 48', v: 5, avg: 61000, last: 9, al: [], pref: 'Pide por WhatsApp a domicilio en Laureles.', fav: ['ban', 'lim'], bd: '19 jun', tags: ['Domicilio'] },
    { id: 'g6', n: 'Sebastián Mejía', ph: '301 ••• 77 02', v: 2, avg: 180000, last: 40, al: ['lácteos'], pref: 'Celebraciones de empresa.', fav: ['chu', 'gin'], bd: '5 nov', tags: ['Empresa'] },
    { id: 'g7', n: 'Tomás Arango', ph: '318 ••• 23 91', v: 8, avg: 88000, last: 30, al: ['maní'], pref: 'Le gusta la terraza.', fav: ['arr', 'mji'], bd: 'hoy', tags: ['Cumple hoy'] },
    { id: 'g8', n: 'Sara Villegas', ph: '313 ••• 54 60', v: 15, avg: 70000, last: 71, al: ['gluten'], pref: 'Siempre pedía postre de natas y café en V60.', fav: ['nat', 'v60'], bd: '22 ene', tags: ['En riesgo'] },
  ];

  const SERVERS = [
    { id: 'ju', n: 'Juli' },
    { id: 'an', n: 'Andrés' },
    { id: 'ca', n: 'Caro' },
    { id: 'ma', n: 'Mateo' },
  ];

  // Pedidos que van llegando por los canales durante la demo
  const CH_TPL = [
    { src: 'rappi', items: [['ham', 1, ['Medio']], ['gas', 1]], pay: 'Pagado en la app', addr: 'Recoge el domiciliario' },
    { src: 'didi', items: [['chi', 1], ['lim', 2]], pay: 'Pagado en la app', addr: 'Recoge el domiciliario' },
    {
      src: 'wa', who: 'Juan Pablo Restrepo', items: [['ban', 2], ['lul', 2, ['En agua']]], fee: 5000, pay: 'Pagado con Bre-B', addr: 'Laureles, circular 1',
      chat: [['c', 'Hola, ¿me mandan 2 bandejas y 2 jugos de lulo?'], ['a', '¡Claro, Juan Pablo! ¿Los jugos en agua o en leche?'], ['c', 'En agua'], ['a', 'Listo: $107.000 con domicilio. Te comparto el QR de Bre-B para pagar.'], ['c', 'Ya pagué']],
    },
    { src: 'web', who: 'Ana María Gil', items: [['emp', 1], ['tin', 2]], pay: 'Paga al recoger', addr: 'Recoge en el local' },
    { src: 'rappi', items: [['arr', 1], ['agu', 1]], pay: 'Pagado en la app', addr: 'Recoge el domiciliario' },
    {
      src: 'wa', who: 'Daniel Castaño', items: [['chu', 1, ['Medio', 'Papa criolla']], ['cer', 2]], fee: 5000, pay: 'Paga al recibir, en efectivo', addr: 'Estadio, carrera 74',
      chat: [['c', 'Buenas, un churrasco medio con papa criolla y dos cervezas'], ['a', '¡Hola, Daniel! Anotado. Son $81.000 con domicilio. ¿Pagas al recibir?'], ['c', 'Sí, en efectivo'], ['a', 'Perfecto. Llega en unos 40 minutos.']],
    },
  ];

  // Lo vendido hoy antes de que empiece la demo (7:42 p. m.)
  const DAY = {
    bills: 64, covers: 171, tips: 418000, asked: 44, yes: 35, cash: 1240000,
    chan: { salon: 5320000, wa: 840000, rappi: 610000, didi: 240000, web: 120000 },
    srv: { ju: [1720000, 128000], an: [1460000, 112000], ca: [1290000, 104000], ma: [850000, 74000] },
    top: { cer: 52, lim: 46, tin: 41, emp: 27, ban: 21, mji: 19, chu: 18, ham: 16, lul: 15, san: 14, nat: 14, gin: 14, pat: 13, chi: 12, arr: 12, gas: 12, cap: 11, lud: 10, moj: 9, pol: 9, v60: 9, qui: 8, pon: 7, tre: 7, cev: 6, bre: 6, agu: 6 },
  };

  // Ventas por hora desde las 12 m. (índice 0) hasta las 11 p. m. (índice 11)
  const HIST = {
    today: [480000, 1420000, 1690000, 820000, 290000, 340000, 910000, 1180000, 0, 0, 0, 0],
    lw: [410000, 1250000, 1580000, 760000, 310000, 280000, 820000, 1460000, 1720000, 1340000, 690000, 210000],
  };

  return { CATS, MODS, PRODUCTS, ING, TABLES, GUESTS, SERVERS, CH_TPL, DAY, HIST };
})();
