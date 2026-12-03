// PavaBet: estado compartido de la partida, guardado en Vercel Blob.
// El servidor es quien manda: comprueba saldos, quién es quién y que un resultado no se cambie.
import { put, head, BlobNotFoundError } from '@vercel/blob';

const START = 100;
const KEY = 'pavabet/state.json';
const MARKETS = ['lia', 'sexo', 'coma', 'puente', 'vomita', 'movil', 'ex', 'echan', 'kebab', 'cierra', 'bus'];
const DEF = [['Fran', 7, 6], ['Aleix', 6, 8], ['Janse', 8, 4], ['Uri', 5, 7], ['Isan', 4, 5], ['Pablo', 7, 3], ['Guillem R', 3, 9]];

const fresh = () => ({
  ev: 'Fiesta del sábado', round: 1,
  friends: DEF.map(([name, lig, agu], i) => ({ id: 'p' + i, name, lig, agu })),
  res: {}, devs: {},
});

let mem = null, memAt = 0, url = null, chain = Promise.resolve();

async function load(force) {
  if (!force && mem && Date.now() - memAt < 2000) return mem;
  if (!url) {
    try { url = (await head(KEY)).url; }
    catch (e) {
      if (e instanceof BlobNotFoundError || (e && /not.?found|does not exist/i.test(e.name + ' ' + e.message))) { await save(mem || fresh()); return mem; }
      throw e;
    }
  }
  const r = await fetch(url + '?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('blob ' + r.status);
  const got = await r.json();
  // una copia atrasada de la CDN nunca sustituye a una más nueva que ya tenemos
  if (!mem || (got.v || 0) >= (mem.v || 0)) mem = got;
  memAt = Date.now();
  return mem;
}
async function save(s) {
  s.v = (s.v || 0) + 1;
  const r = await put(KEY, JSON.stringify(s), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json', cacheControlMaxAge: 60,
  });
  url = r.url; mem = s; memAt = Date.now();
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const okDev = d => typeof d === 'string' && /^[a-z0-9]{8,40}$/i.test(d);
const curList = (s, d) => (d && d.round === s.round && Array.isArray(d.list)) ? d.list : [];

function betStatus(s, b) {
  const rs = b.sels.map(x => (s.res[x.m] || {})[x.f]);
  if (b.sels.some((x, i) => rs[i] && rs[i] !== x.side)) return 'lost';
  return rs.every(Boolean) ? 'won' : 'pending';
}
function balance(s, player) {
  let v = START;
  for (const d of Object.values(s.devs)) {
    if (d.player !== player) continue;
    for (const b of curList(s, d)) { v -= b.stake; if (betStatus(s, b) === 'won') v += Math.round(b.stake * b.o); }
  }
  return v;
}

function view(s, dev) {
  const mine = s.devs[dev];
  const bets = Object.entries(s.devs).filter(([k, d]) => k !== dev && d.player)
    .map(([, d]) => ({ player: d.player, round: d.round, list: curList(s, d) }));
  return {
    ev: s.ev, round: s.round, friends: s.friends, res: s.res, bets,
    me: mine ? { player: mine.player, round: mine.round, list: curList(s, mine) } : null,
  };
}

function apply(s, dev, b) {
  const fail = m => { const e = new Error(m); e.status = 400; throw e; };
  const ids = new Set(s.friends.map(f => f.id));
  const claimedBy = p => Object.entries(s.devs).find(([k, d]) => k !== dev && d.player === p);
  const mine = s.devs[dev];
  switch (b.op) {
    case 'claim': {
      if (!ids.has(b.player)) fail('Esa persona no existe.');
      if (claimedBy(b.player)) fail('Esa persona ya la ha elegido otro móvil.');
      if (mine && mine.player !== b.player && curList(s, mine).length) fail('Ya tienes apuestas esta noche: no puedes cambiar de persona.');
      s.devs[dev] = { player: b.player, round: s.round, list: curList(s, mine) };
      return;
    }
    case 'bet': {
      if (!mine || !mine.player) fail('Elige primero quién eres.');
      const x = b.bet || {};
      const stake = Math.floor(+x.stake);
      if (!Array.isArray(x.sels) || !x.sels.length || x.sels.length > 12) fail('Boleto vacío.');
      const seen = new Set();
      const sels = x.sels.map(t => {
        if (!MARKETS.includes(t.m) || !ids.has(t.f) || (t.side !== 'si' && t.side !== 'no')) fail('Selección no válida.');
        if ((s.res[t.m] || {})[t.f]) fail('Ese mercado ya está resuelto.');
        const k = t.m + t.f; if (seen.has(k)) fail('Selección repetida.'); seen.add(k);
        return { m: t.m, f: t.f, side: t.side, o: Math.round(clamp(+t.o || 1.01, 1.01, 100) * 100) / 100 };
      });
      if (!(stake >= 1) || stake > balance(s, mine.player)) fail('No te llega el saldo.');
      const o = Math.round(clamp(sels.reduce((a, t) => a * t.o, 1), 1.01, 100000) * 100) / 100;
      mine.list = curList(s, mine).concat([{ id: Math.random().toString(36).slice(2, 9), sels, stake, o, t: Date.now() }]);
      mine.round = s.round;
      return;
    }
    case 'res': {
      if (!MARKETS.includes(b.m) || !ids.has(b.f) || (b.v !== 'si' && b.v !== 'no')) fail('Resultado no válido.');
      s.res[b.m] = s.res[b.m] || {};
      if (s.res[b.m][b.f]) fail('Ese resultado ya estaba marcado.');
      s.res[b.m][b.f] = b.v;
      return;
    }
    case 'cfg': {
      if (typeof b.ev === 'string') s.ev = b.ev.slice(0, 40);
      if (Array.isArray(b.friends) && b.friends.length && b.friends.length <= 30) {
        const next = b.friends.filter(f => f && typeof f.id === 'string' && /^[a-z0-9]{1,20}$/i.test(f.id)).map(f => ({
          id: f.id, name: String(f.name || '?').slice(0, 20) || '?',
          lig: clamp(Math.round(+f.lig) || 0, 0, 10), agu: clamp(Math.round(+f.agu) || 0, 0, 10),
        }));
        // nadie que ya juega o tiene apuestas puede desaparecer
        const keep = new Set(next.map(f => f.id));
        for (const d of Object.values(s.devs)) if (d.player && !keep.has(d.player)) { const f = s.friends.find(q => q.id === d.player); if (f) next.push(f); }
        s.friends = next;
      }
      return;
    }
    case 'reset': {
      s.round += 1; s.res = {};
      return;
    }
    default: fail('Operación desconocida.');
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const dev = String(req.headers['x-dev'] || (req.query && req.query.dev) || '');
  if (!okDev(dev)) return res.status(400).json({ error: 'Falta el identificador del móvil.' });
  try {
    if (req.method === 'GET') return res.status(200).json(view(await load(false), dev));
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido.' });
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const run = chain.then(async () => {
      const s = structuredClone(await load(true));
      apply(s, dev, body);
      await save(s);
      return view(s, dev);
    });
    chain = run.catch(() => {});
    return res.status(200).json(await run);
  } catch (e) {
    if (!e.status) console.error('pavabet', e && e.name, e && e.message);
    return res.status(e.status || 500).json({ error: e.status ? e.message : 'Error del servidor, prueba otra vez.' });
  }
}
