// PavaBet: estado compartido de la partida, guardado en Vercel Blob.
// El servidor es quien manda: comprueba saldos, quién es quién y que un resultado no se cambie.
import { put, head, BlobNotFoundError } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';

import { START, DEFV, BUCKET, MK, M, isOU, isG, defFriends, odds, betStatus as bstat } from '../lib.js';

const KEY = 'pavabet/state.json';
const OLD_EV = 'Fiesta del sábado', NEW_EV = 'Viaje a la Cerdanya';

const fresh = () => ({
  ev: NEW_EV, round: 1,
  defv: DEFV, friends: defFriends(),
  res: {}, players: {}, devs: {},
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
  migrate(got);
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

const betStatus = (s, b) => bstat(s.res, b);
function balance(s, player) {
  let v = START;
  for (const b of curList(s, s.players[player])) { v -= b.stake; if (betStatus(s, b) === 'won') v += Math.round(b.stake * b.o); }
  return v;
}

// aplica los perfiles nuevos (notas y ajustes por mercado) a una partida ya empezada
function migrate(s) {
  if (s.defv === DEFV) return;
  const d = defFriends();
  s.friends = s.friends.map(f => { const x = d.find(q => q.id === f.id); return x ? { id: f.id, name: f.name, lig: x.lig, agu: x.agu, mod: x.mod } : f; });
  // v4: las apuestas pasan a ser de la persona, no del móvil, y hay que volver a entrar con código
  if (!s.players) {
    s.players = {};
    for (const x of Object.values(s.devs || {})) {
      if (!x.player || x.round !== s.round) continue;
      const p = s.players[x.player] || (s.players[x.player] = { round: s.round, list: [] });
      p.list = p.list.concat(curList(s, x));
    }
    s.devs = {};
  }
  if (s.ev === OLD_EV) s.ev = NEW_EV;
  // v6: 200 créditos y partida desde cero (se mantienen las sesiones abiertas)
  if ((s.defv || 0) < 6) {
    s.round = (s.round || 0) + 1; s.res = {};
    for (const p of Object.values(s.players)) { p.round = s.round; p.list = []; }
  }
  // v8: a Pablo se le borran las apuestas (la combinada repetía mercados) y vuelve a 200
  if ((s.defv || 0) < 8 && s.players.p5) s.players.p5.list = [];
  s.defv = DEFV;
}

// códigos secretos de cada persona (variable de entorno PAVABET_CODES = {"p0":"ABCDE",...})
let codes = null;
function codeOf(pid) {
  if (!codes) { try { codes = JSON.parse(process.env.PAVABET_CODES || '{}'); } catch { codes = {}; } }
  return typeof codes[pid] === 'string' && codes[pid] ? codes[pid] : null;
}
const hash = c => createHash('sha256').update('pavabet:' + String(c || '').trim().toUpperCase()).digest();
const same = (a, b) => timingSafeEqual(hash(a), hash(b));
const sameHash = (c, h) => typeof h === 'string' && timingSafeEqual(hash(c), Buffer.from(h, 'hex'));

// freno a quien prueba códigos a lo loco
const fails = new Map();
function throttled(key, max) {
  const now = Date.now(), f = fails.get(key);
  return f && now - f.t < 10 * 60e3 && f.n >= max;
}
function failed(key) {
  const now = Date.now(), f = fails.get(key);
  if (!f || now - f.t >= 10 * 60e3) fails.set(key, { t: now, n: 1 }); else f.n++;
  if (fails.size > 5000) fails.clear();
}

function view(s, dev) {
  const pid = (s.devs[dev] || {}).player;
  const on = new Set(Object.values(s.devs).map(d => d.player));
  const ids = new Set([...Object.keys(s.players), ...on]);
  const bets = [...ids].filter(p => p && p !== pid)
    .map(p => ({ player: p, round: s.round, list: curList(s, s.players[p]), claimed: on.has(p) }));
  return {
    ev: s.ev, round: s.round, friends: s.friends, res: s.res, bets, now: Date.now(),
    me: pid ? { player: pid, round: s.round, list: curList(s, s.players[pid]) } : null,
  };
}

function apply(s, dev, b, ip) {
  const fail = m => { const e = new Error(m); e.status = 400; throw e; };
  const ids = new Set(s.friends.map(f => f.id));
  const pid = (s.devs[dev] || {}).player;
  if (b.op !== 'claim' && !pid) fail('Entra primero con tu nombre y tu código.');
  const mine = pid && (s.players[pid] || (s.players[pid] = { round: s.round, list: [] }));
  switch (b.op) {
    case 'claim': {
      if (!ids.has(b.player)) fail('Esa persona no existe.');
      if (throttled(dev, 8) || throttled(ip, 40)) fail('Demasiados intentos, espera un rato.');
      const code = String(b.code || '').trim();
      const p = s.players[b.player] || (s.players[b.player] = { round: s.round, list: [] });
      const real = codeOf(b.player);
      let ok;
      if (real) ok = same(code, real);
      else if (p.pin) ok = sameHash(code, p.pin);
      else { if (code.length < 4) fail('Pon un código de al menos 4 letras o números (lo necesitarás para volver a entrar).'); p.pin = hash(code).toString('hex'); ok = true; }
      if (!ok) { failed(dev); failed(ip); fail('Código incorrecto.'); }
      // solo un móvil a la vez por persona
      for (const [k, d] of Object.entries(s.devs)) if (d.player === b.player) delete s.devs[k];
      s.devs[dev] = { player: b.player };
      return;
    }
    case 'logout': {
      delete s.devs[dev];
      return;
    }
    case 'bet': {
      const x = b.bet || {};
      const stake = Math.floor(+x.stake);
      if (!Array.isArray(x.sels) || !x.sels.length || x.sels.length > 20) fail('Boleto vacío.');
      const seen = new Set(), now = Date.now();
      let moved = false;
      const sels = x.sels.map(t => {
        const m = M(t && t.m);
        if (!m || (t.side !== 'si' && t.side !== 'no')) fail('Selección no válida.');
        if (isG(m) ? t.f !== 'g' : !ids.has(t.f)) fail('Selección no válida.');
        if (isOU(m) && !m.lines.includes(+t.l)) fail('Línea no válida.');
        if ((s.res[t.m] || {})[t.f] != null) fail('Ese mercado ya está resuelto.');
        if (seen.has(t.m)) fail('Solo puedes meter una selección de cada mercado en el boleto.'); seen.add(t.m);
        // la cuota la pone la casa: tiene que coincidir con la de los últimos segundos
        const f = s.friends.find(q => q.id === t.f), l = isOU(m) ? +t.l : undefined;
        let ok = null;
        for (let i = 0; i <= 12 && ok == null; i++) { const v = odds(m, f, l, now - i * BUCKET)[t.side]; if (Math.abs(v - (+t.o)) < .006) ok = v; }
        if (ok == null) moved = true;
        const sel = { m: t.m, f: t.f, side: t.side, o: ok || 1.01 };
        if (isOU(m)) sel.l = l;
        return sel;
      });
      if (moved) fail('Las cuotas se han movido. Revisa el boleto y vuelve a apostar.');
      if (!(stake >= 1) || stake > balance(s, pid)) fail('No te llega el saldo.');
      const o = Math.round(clamp(sels.reduce((a, t) => a * t.o, 1), 1.01, 100000) * 100) / 100;
      mine.list = curList(s, mine).concat([{ id: Math.random().toString(36).slice(2, 9), sels, stake, o, t: Date.now() }]);
      mine.round = s.round;
      return;
    }
    case 'res': {
      const m = M(b.m);
      if (!m || (isG(m) ? b.f !== 'g' : !ids.has(b.f))) fail('Resultado no válido.');
      let v = b.v;
      if (isOU(m)) { v = Math.round(+v * 10) / 10; if (!Number.isFinite(v) || v < 0 || v > 100000) fail('Pon un número válido.'); }
      else if (v !== 'si' && v !== 'no') fail('Resultado no válido.');
      s.res[b.m] = s.res[b.m] || {};
      if (s.res[b.m][b.f] != null) fail('Ese resultado ya estaba marcado.');
      s.res[b.m][b.f] = v;
      return;
    }
    case 'cfg': {
      if (typeof b.ev === 'string') s.ev = b.ev.slice(0, 40);
      if (Array.isArray(b.friends) && b.friends.length && b.friends.length <= 30) {
        const next = b.friends.filter(f => f && typeof f.id === 'string' && /^[a-z0-9]{1,20}$/i.test(f.id)).map(f => ({
          id: f.id, name: String(f.name || '?').slice(0, 20) || '?',
          lig: clamp(Math.round(+f.lig) || 0, 0, 10), agu: clamp(Math.round(+f.agu) || 0, 0, 10),
          // los ajustes por mercado no se tocan desde los móviles
          mod: (s.friends.find(q => q.id === f.id) || {}).mod || {},
        }));
        // nadie que ya juega o tiene apuestas puede desaparecer
        const keep = new Set(next.map(f => f.id));
        const busy = new Set([...Object.values(s.devs).map(d => d.player), ...Object.keys(s.players).filter(p => curList(s, s.players[p]).length || s.players[p].pin)]);
        for (const p of busy) if (p && !keep.has(p)) { const f = s.friends.find(q => q.id === p); if (f) next.push(f); }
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
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'ip?';
    const run = chain.then(async () => {
      const s = structuredClone(await load(true));
      apply(s, dev, body, ip);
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
