// PavaBet: mercados y cuotas. Lo usan igual la web y el servidor, así las cuotas cuadran siempre.
// k:'yn' = sí o no · k:'ou' = más o menos de una línea · who:'g' = apuesta sobre el grupo entero
// b/l/a: probabilidad base y cuánto la mueven el ligoteo (l) y el aguante (a) de cada uno.
// mu: media esperada (Poisson si no hay sd/sa; normal con sd relativa o sa absoluta).

export const START = 200;
export const DEFV = 7;
export const BUCKET = 5000;

export const CATS = [
  { id: 'fiesta', n: 'Fiesta' },
  { id: 'ligue', n: 'Ligoteo' },
  { id: 'desastre', n: 'Desastres' },
  { id: 'casa', n: 'En la casa' },
  { id: 'nieve', n: 'Nieve y Cerdanya' },
  { id: 'mm', n: 'Más o menos' },
  { id: 'grupo', n: 'El grupo' },
  { id: 'gmm', n: 'Grupo: más o menos' },
];

const hora = l => 'las ' + Math.floor(l) + ':30';

export const MK = [
  // ── Fiesta
  { id: 'coma', c: 'fiesta', n: 'Coma etílico', d: 'Hay que llevarlo a casa a cuestas o acaba en urgencias.', b: .08, l: 0, a: -1.3 },
  { id: 'vomita', c: 'fiesta', n: 'Echa la pota antes de las 3', d: 'Vómito oficial antes de las 3:00, cualquier noche.', b: .22, l: 0, a: -1 },
  { id: 'cierra', c: 'fiesta', n: 'Cierra la discoteca', d: 'Está dentro cuando encienden las luces.', b: .25, l: .3, a: .9 },
  { id: 'echan', c: 'fiesta', n: 'Le echan del garito', d: 'Un portero le acompaña a la salida.', b: .07, l: .2, a: -.8 },
  { id: 'kebab', c: 'fiesta', n: 'Kebab o pizza de las 5', d: 'Comida de madrugada antes de dormir.', b: .4, l: 0, a: .3 },
  { id: 'desaparece', c: 'fiesta', n: 'Desaparece sin avisar', d: 'Nadie sabe dónde está durante más de una hora.', b: .14, l: .5, a: -.6 },
  { id: 'llora', c: 'fiesta', n: 'Llora borracho', d: 'Lágrimas confirmadas por un testigo.', b: .08, l: -.3, a: -.6 },
  { id: 'mangas', c: 'fiesta', n: 'Sale en manga corta con -5 ºC', d: 'Ni abrigo ni chaqueta en la Cerdanya en diciembre.', b: .1, l: .2, a: -.4 },
  { id: 'francia', c: 'fiesta', n: 'Acaba la noche en Francia', d: 'Cruza la frontera de fiesta (Bourg-Madame cuenta).', b: .1, l: .3, a: .2 },
  { id: 'dj', c: 'fiesta', n: 'Pide una canción al DJ', d: 'Y se queja si no la pone.', b: .2, l: .2, a: -.2 },
  // ── Ligoteo
  { id: 'lia', c: 'ligue', n: 'Se lía con alguien', d: 'Beso confirmado por al menos un testigo.', b: .35, l: 1, a: .2 },
  { id: 'sexo', c: 'ligue', n: 'Moja en el viaje', d: 'Acaba la noche en buena compañía. Se acepta su palabra (con reservas).', b: .12, l: 1.2, a: 0 },
  { id: 'primero', c: 'ligue', n: 'Es el primero en liarse', d: 'Solo gana uno: el primero del grupo.', b: .14, l: 1.3, a: 0 },
  { id: 'pija', c: 'ligue', n: 'Se lía con una pija de Barcelona', d: 'Chaleco, apartamento en la Cerdanya y casa en Sant Gervasi.', b: .1, l: 1, a: 0 },
  { id: 'francesa', c: 'ligue', n: 'Se lía con una francesa', d: 'La frontera está a 2 km: hay que aprovecharlo.', b: .06, l: 1.2, a: .1 },
  { id: 'insta', c: 'ligue', n: 'Consigue un Instagram', d: 'Se lo da ella, no vale buscarlo luego.', b: .35, l: 1, a: 0 },
  { id: 'calabaza', c: 'ligue', n: 'Calabaza en directo', d: 'Rechazo público presenciado por el grupo.', b: .3, l: .4, a: -.3 },
  { id: 'ex', c: 'ligue', n: 'Escribe a la ex', d: 'Mensaje o llamada a la ex después de la 1:00.', b: .14, l: -.4, a: -.7 },
  // ── Desastres
  { id: 'puente', c: 'desastre', n: 'Le atropellan (otra vez)', d: 'Coche, bici, patinete o trineo. Isan ya sabe de qué va esto.', b: .03, l: 0, a: -.9 },
  { id: 'movil', c: 'desastre', n: 'Pierde el móvil o la cartera', d: 'Desaparece y no aparece antes del desayuno.', b: .15, l: 0, a: -.6 },
  { id: 'llaves', c: 'desastre', n: 'Pierde las llaves de la casa', d: 'Y toca despertar a alguien para entrar.', b: .1, l: 0, a: -.5 },
  { id: 'urgencias', c: 'desastre', n: 'Acaba en urgencias', d: 'Hospital de Puigcerdà, por lo que sea.', b: .04, l: 0, a: -.8 },
  { id: 'mossos', c: 'desastre', n: 'Lío con los Mossos', d: 'Le paran, le multan o le piden el DNI de malas maneras.', b: .06, l: .1, a: -.6 },
  { id: 'bus', c: 'desastre', n: 'Se duerme en el coche o el taxi', d: 'Se queda frito de vuelta y hay que despertarle.', b: .15, l: 0, a: -.5 },
  // ── Casa
  { id: 'shisha', c: 'casa', n: 'Se marea con la shisha', d: 'Blanco, sentado y pidiendo agua.', b: .15, l: 0, a: -.7 },
  { id: 'cocina', c: 'casa', n: 'Quema la comida', d: 'Cuando le toca cocinar, salta la alarma o se tira algo.', b: .18, l: 0, a: 0 },
  { id: 'sofa', c: 'casa', n: 'Duerme en el sofá vestido', d: 'Con zapatos incluidos.', b: .2, l: 0, a: -.6 },
  { id: 'resaca', c: 'casa', n: 'No se levanta antes de las 14:00', d: 'Algún día del viaje.', b: .32, l: 0, a: -.3 },
  { id: 'ducha', c: 'casa', n: 'No se ducha en todo el viaje', d: 'Y dice que no hace falta.', b: .1, l: -.8, a: 0 },
  { id: 'friega', c: 'casa', n: 'No friega ni un plato', d: 'En todo el viaje.', b: .3, l: 0, a: 0 },
  { id: 'bpong', c: 'casa', n: 'Gana el torneo de beer pong', d: 'Solo puede ganar uno (o una pareja).', b: .16, l: 0, a: .5 },
  { id: 'poker', c: 'casa', n: 'Gana la timba de póker', d: 'El que acaba con más fichas la noche de cartas.', b: .14, l: 0, a: .2 },
  { id: 'karaoke', c: 'casa', n: 'Se apodera del altavoz', d: 'Pone su música toda la noche y no deja tocarlo.', b: .2, l: .3, a: 0 },
  // ── Nieve y Cerdanya
  { id: 'esquia', c: 'nieve', n: 'Sube a esquiar', d: 'La Molina o Masella, con forfait pagado.', b: .45, l: 0, a: .6 },
  { id: 'hielo', c: 'nieve', n: 'Se mete una hostia en el hielo', d: 'Caída completa, culo en el suelo.', b: .35, l: 0, a: -.5 },
  { id: 'nievecalz', c: 'nieve', n: 'Se tira a la nieve en calzoncillos', d: 'Con foto como prueba.', b: .1, l: .3, a: -.3 },
  { id: 'bolas', c: 'nieve', n: 'Empieza una guerra de bolas', d: 'Tira la primera bola de nieve del viaje.', b: .15, l: .2, a: 0 },
  { id: 'llivia', c: 'nieve', n: 'Sabe explicar qué pinta Llívia', d: 'Pueblo español rodeado de Francia. Examen oral en la cena.', b: .25, l: 0, a: .2 },
  // ── Más o menos (cada uno)
  { id: 'copas', c: 'mm', k: 'ou', n: 'Copas en la noche gorda', d: 'Copas y cubatas de la noche que más se beba.', u: 'copas', lines: [4.5, 7.5, 10.5], mu: 6, l: .1, a: .3 },
  { id: 'chupitos', c: 'mm', k: 'ou', n: 'Chupitos en todo el viaje', d: 'Cuenta él mismo; los testigos vigilan.', u: 'chupitos', lines: [5.5, 8.5, 12.5], mu: 7, l: .1, a: .2 },
  { id: 'cervezas', c: 'mm', k: 'ou', n: 'Cervezas en todo el viaje', d: 'Latas, botellines y cañas.', u: 'cervezas', lines: [12.5, 17.5, 24.5], mu: 17, sd: .35, l: 0, a: .3 },
  { id: 'noches', c: 'mm', k: 'ou', n: 'Noches que sale de fiesta', d: 'Salir de casa a un bar o discoteca después de cenar.', u: 'noches', lines: [0.5, 1.5, 2.5], mu: 2, l: .3, a: .4 },
  { id: 'hora', c: 'mm', k: 'ou', n: 'Hora de volver la noche gorda', d: 'Hora a la que entra por la puerta de la casa.', fl: hora, lines: [4.5, 5.5, 6.5], mu: 5.2, sa: 1.2, l: .1, a: .2 },
  { id: 'dormir', c: 'mm', k: 'ou', n: 'Horas que duerme la peor noche', d: 'De cama a cama, la noche que menos duerma.', u: 'horas', lines: [2.5, 4.5, 6.5], mu: 4.5, sa: 1.5, l: 0, a: 0 },
  { id: 'potas', c: 'mm', k: 'ou', n: 'Potas en el viaje', d: 'Cada vómito cuenta por separado.', u: 'potas', lines: [0.5, 1.5, 2.5], mu: .8, l: 0, a: -1 },
  { id: 'liadas', c: 'mm', k: 'ou', n: 'Chicas con las que se lía', d: 'Distintas, en todo el viaje.', u: 'chicas', lines: [0.5, 1.5, 2.5], mu: .7, l: 1.3, a: .1 },
  { id: 'caidas', c: 'mm', k: 'ou', n: 'Hostias en el hielo y la nieve', d: 'Caídas completas en todo el viaje.', u: 'caídas', lines: [0.5, 1.5, 3.5], mu: 1.6, l: 0, a: -.4 },
  { id: 'euros', c: 'mm', k: 'ou', n: 'Euros que se gasta de fiesta', d: 'Entradas, copas y taxis. Sin contar la casa ni la compra.', u: 'euros', lines: [59.5, 89.5, 129.5], mu: 85, sd: .4, l: .1, a: .2 },
  { id: 'casi', c: 'mm', k: 'ou', n: 'Veces que casi le atropellan', d: 'Bocinazo, frenazo o salto en el último segundo.', u: 'sustos', lines: [0.5, 1.5, 2.5], mu: .25, l: 0, a: -.5 },
  // ── El grupo (sí o no)
  { id: 'g_urg', c: 'grupo', who: 'g', n: 'Alguien del grupo acaba en urgencias', d: 'Por lo que sea.', b: .18 },
  { id: 'g_fianza', c: 'grupo', who: 'g', n: 'Perdemos la fianza de la casa', d: 'Aunque sea un poco.', b: .12 },
  { id: 'g_vecinos', c: 'grupo', who: 'g', n: 'Vienen a quejarse del ruido', d: 'Vecinos, dueño o cualquier señor en bata.', b: .3 },
  { id: 'g_mossos', c: 'grupo', who: 'g', n: 'Aparecen los Mossos en la casa', d: 'O nos paran a la vuelta de fiesta.', b: .08 },
  { id: 'g_todos', c: 'grupo', who: 'g', n: 'Salimos los 7 todas las noches', d: 'Nadie se raja ni una noche.', b: .2 },
  { id: 'g_super', c: 'grupo', who: 'g', n: 'Hay que volver al súper a por más alcohol', d: 'Nos quedamos cortos con la compra.', b: .75 },
  { id: 'g_shisha', c: 'grupo', who: 'g', n: 'Se rompe la shisha', d: 'Cazoleta, manguera o base: lo que sea.', b: .2 },
  { id: 'g_coche', c: 'grupo', who: 'g', n: 'Alguien no sabe dónde aparcó', d: 'Hay que buscar el coche por Puigcerdà.', b: .25 },
  { id: 'g_cola', c: 'grupo', who: 'g', n: 'Nos quedamos fuera de la disco', d: 'Por llegar tarde, ir muchos tíos o lo que sea.', b: .25 },
  { id: 'g_nieve5', c: 'grupo', who: 'g', n: 'Guerra de nieve a las 5 de la mañana', d: 'Volviendo de fiesta.', b: .4 },
  { id: 'g_foto', c: 'grupo', who: 'g', n: 'Foto de los 7 en la nieve', d: 'Todos en la misma foto, sobrios o no.', b: .6 },
  // ── El grupo (más o menos)
  { id: 'g_shishas', c: 'gmm', who: 'g', k: 'ou', n: 'Shishas que nos fumamos', d: 'Cazoletas cargadas en todo el viaje.', u: 'shishas', lines: [2.5, 4.5, 6.5], mu: 4.5 },
  { id: 'g_botellas', c: 'gmm', who: 'g', k: 'ou', n: 'Botellas vacías al irnos', d: 'Botellas de alcohol duro, contadas el último día.', u: 'botellas', lines: [5.5, 9.5, 14.5], mu: 10 },
  { id: 'g_retraso', c: 'gmm', who: 'g', k: 'ou', n: 'Minutos de retraso para salir de fiesta', d: 'Desde la hora acordada hasta que el último sale por la puerta (la noche gorda).', u: 'minutos', lines: [30.5, 60.5, 90.5], mu: 55, sd: .45 },
  { id: 'g_liados', c: 'gmm', who: 'g', k: 'ou', n: 'Gente del grupo que se lía', d: 'Cuántos de los 7 se lían en el viaje.', u: 'personas', lines: [1.5, 3.5, 5.5], mu: 3 },
  { id: 'g_kebabs', c: 'gmm', who: 'g', k: 'ou', n: 'Kebabs y pizzas de madrugada', d: 'Total del grupo en todo el viaje.', u: 'kebabs', lines: [4.5, 9.5, 14.5], mu: 9 },
  { id: 'g_bpong', c: 'gmm', who: 'g', k: 'ou', n: 'Partidas de beer pong', d: 'Todas las partidas jugadas en la casa.', u: 'partidas', lines: [4.5, 9.5, 14.5], mu: 9 },
  { id: 'g_potas', c: 'gmm', who: 'g', k: 'ou', n: 'Potas totales del grupo', d: 'Suma de todos.', u: 'potas', lines: [1.5, 3.5, 5.5], mu: 3.5 },
  { id: 'g_cama', c: 'gmm', who: 'g', k: 'ou', n: 'Gente que no duerme en su cama', d: 'Sofá, suelo, coche o cama ajena. Cuenta la peor noche.', u: 'personas', lines: [0.5, 1.5, 2.5], mu: 1.6 },
  { id: 'g_gastos', c: 'gmm', who: 'g', k: 'ou', n: 'Euros de la compra del súper', d: 'Ticket total (alcohol incluido).', u: 'euros', lines: [249.5, 349.5, 449.5], mu: 340, sd: .25 },
];
export const M = id => MK.find(m => m.id === id);
export const isOU = m => m && m.k === 'ou';
export const isG = m => m && m.who === 'g';

export const DEF = [
  ['Fran', 5, 3, { bus: 2.2, coma: 1.4, vomita: 1.3, cierra: .8, kebab: 1.2, sofa: 2.2, resaca: 1.6, dormir: 1.25, copas: 1.25, chupitos: 1.2, potas: 1.4, esquia: .7, friega: 1.3 }],
  ['Aleix', 4, 2, { movil: 1.8, echan: 2, coma: 1.9, cierra: 1.5, ex: 1.2, bus: 1.3, llaves: 2.4, desaparece: 2.2, llora: 1.6, calabaza: 1.6, mossos: 1.8, francia: 1.6, dj: 2, copas: 1.4, chupitos: 1.5, potas: 1.6, euros: 1.35, hora: 1.15, karaoke: 1.6 }],
  ['Janse', 8, 4, { lia: 1.1, sexo: 1.3, vomita: 1.1, coma: 1.2, insta: 1.4, francesa: 1.7, primero: 1.6, pija: 1.2, liadas: 1.4, copas: 1.2, chupitos: 1.2, calabaza: 1.1 }],
  ['Uri', 8, 6, { lia: .85, sexo: 1.15, echan: .6, pija: 3, francesa: .8, calabaza: .45, insta: 1.2, primero: 1.1, ducha: .2, mangas: .5, cocina: .7, liadas: .85, esquia: 1.3 }],
  ['Isan', 6, 2, { coma: 1.5, vomita: 1.4, echan: 1.8, puente: 7, casi: 8, cierra: 1.4, urgencias: 2.5, mangas: 2.6, nievecalz: 2.6, hielo: 1.5, caidas: 1.7, bolas: 2, desaparece: 1.5, mossos: 1.5, copas: 1.45, chupitos: 1.6, hora: 1.15, potas: 1.4, francia: 1.6 }],
  ['Pablo', 5, 3, { movil: 1.6, bus: 1.8, puente: 1.5, echan: .5, kebab: 1.3, coma: 1.6, llaves: 1.8, sofa: 1.6, cocina: 2, resaca: 1.4, friega: 1.5, dormir: 1.2, copas: 1.3, chupitos: 1.3, casi: 1.6, llivia: .6 }],
  ['Guillem R', 4, 6, { ex: 3.5, lia: 1.2, sexo: .9, llora: 2.2, primero: .8, calabaza: 1.4, insta: 1.2, liadas: 1.1, poker: 1.4, bpong: 1.3, llivia: 1.8 }],
];
// cuánto le va la fiesta a cada uno: >1 baja sus cuotas de fiesta, bebida y liarla en casa; <1 las sube
export const FIESTA = { Fran: 1.45, Aleix: 1.55, Janse: 1.45, Isan: 1.55, Uri: .8, Pablo: .85, 'Guillem R': .75 };
// mercados de fiesta, bebida y liarla (dormir va al revés: los fiesteros duermen menos)
export const PARTY = ['coma', 'vomita', 'cierra', 'echan', 'kebab', 'desaparece', 'llora', 'mangas', 'francia', 'dj',
  'movil', 'llaves', 'urgencias', 'mossos', 'bus', 'sofa', 'resaca', 'karaoke', 'shisha', 'bpong', 'nievecalz', 'bolas',
  'copas', 'chupitos', 'cervezas', 'noches', 'hora', 'potas', 'euros', 'dormir'];
function withFiesta(name, base) {
  const fi = FIESTA[name] || 1, mod = { ...base };
  for (const id of PARTY) {
    const m = MK.find(q => q.id === id);
    let k = m.k === 'ou' ? 1 + (fi - 1) * .45 : fi;
    if (id === 'dormir') k = 1 / k;
    mod[id] = Math.round((mod[id] || 1) * k * 100) / 100;
  }
  return mod;
}
export const defFriends = () => DEF.map(([name, lig, agu, mod], i) => ({ id: 'p' + i, name, lig, agu, mod: withFiesta(name, mod) }));

export const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const modOf = (f, m) => { const v = +((f && f.mod) || {})[m.id]; return Number.isFinite(v) && v > 0 ? clamp(v, .1, 10) : 1; };

// las cuotas se mueven un poco cada 5 segundos, igual para todos
export function drift(k, t) {
  const b = Math.floor(t / BUCKET), h = hash(k), g = hash(k + 'x');
  return 1 + .14 * Math.sin(b * (.05 + h * .08) + h * 6.28) + .06 * Math.sin(b * (.21 + g * .2) + g * 6.28);
}
function factor(m, f, t) {
  if (isG(m) || !f) return (.85 + hash('grupo' + m.id) * .3) * drift(m.id + 'g', t);
  const h = hash(String(f.name).toLowerCase() + m.id), d = drift(m.id + f.id, t);
  // en los más/menos manda el carácter de cada uno; el azar y el movimiento pesan menos
  const j = isOU(m) ? .92 + h * .16 : .75 + h * .5, dd = isOU(m) ? 1 + (d - 1) * .5 : d;
  return Math.exp((m.l || 0) * (f.lig - 5) / 5 + (m.a || 0) * (f.agu - 5) / 5) * j * dd * modOf(f, m);
}
// sí/no: probabilidad de que pase
export function prob(m, f, t) { return clamp(m.b * factor(m, f, t), .015, .88); }
// más/menos: lo que se espera
export function mean(m, f, t) {
  const x = m.mu * factor(m, f, t);
  // para los grupos no hay más de 7 personas
  return m.id === 'g_liados' || m.id === 'g_cama' ? Math.min(x, 6.5) : x;
}
function phi(z) { // normal acumulada
  const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2);
  const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}
// más/menos: probabilidad de pasar la línea
export function over(m, f, l, t) {
  const mu = mean(m, f, t);
  let p;
  if (m.sd || m.sa) { const sd = m.sa || m.sd * mu; p = 1 - phi((l - mu) / sd); }
  else { let c = 0, term = Math.exp(-mu); for (let k = 0; k <= Math.floor(l); k++) { c += term; term *= mu / (k + 1); } p = 1 - c; }
  return clamp(p, .03, .97);
}
const price = p => Math.max(1.01, Math.round(.92 / p * 100) / 100);
export function odds(m, f, l, t) {
  const p = isOU(m) ? over(m, f, l, t) : prob(m, f, t);
  return { si: price(p), no: price(1 - p) };
}

const nf = n => String(n).replace('.', ',');
export const lineLabel = (m, l) => m.fl ? m.fl(l) : nf(l) + ' ' + m.u;
export function sideLabel(m, s) {
  if (!isOU(m)) return s.side === 'si' ? 'Sí' : 'No';
  return (s.side === 'si' ? 'Más de ' : 'Menos de ') + lineLabel(m, s.l);
}

// resultado de una selección: 'si' / 'no' / undefined si aún no se sabe
export function outcome(res, s) {
  const r = ((res || {})[s.m] || {})[s.f];
  if (r == null) return undefined;
  if (typeof r === 'number') return r > s.l ? 'si' : 'no';
  return r;
}
export function betStatus(res, b) {
  const sels = Array.isArray(b.sels) ? b.sels : [];
  const rs = sels.map(s => outcome(res, s));
  if (sels.some((s, i) => rs[i] && rs[i] !== s.side)) return 'lost';
  return rs.length && rs.every(Boolean) ? 'won' : 'pending';
}
