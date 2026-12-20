// Wraps the key-system Worker (src/index.js) and adds the public games API for the website.
//   GET /api/games -> { ok, count, games: [{ name, place_id, tier, places }] }
import base from './index.js';

// Premium games have no name column in Supabase, so map their main place id to a display name.
const PREMIUM_NAMES = { '124235162470177': 'Practical Basketball' };

async function rest(env, path) {
  const r = await fetch(env.SUPABASE_URL + '/rest/v1/' + path, {
    headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY },
  });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  return r.json();
}

async function buildGames(env) {
  const [free, prem] = await Promise.all([
    rest(env, 'zentkey_games?enabled=eq.true&game_name=not.is.null&select=place_id,game_name&order=game_name.asc'),
    rest(env, 'zent_premium_games?enabled=eq.true&script_place_id=is.null&select=place_id'),
  ]);
  const byName = new Map();
  for (const g of free) {
    const name = String(g.game_name || '').trim();
    if (!name) continue;
    const cur = byName.get(name);
    if (cur) cur.places += 1;
    else byName.set(name, { name: name, place_id: String(g.place_id), tier: 'free', places: 1 });
  }
  for (const g of prem) {
    const id = String(g.place_id);
    const name = PREMIUM_NAMES[id] || 'Premium game';
    if (byName.has(name)) continue;
    byName.set(name, { name: name, place_id: id, tier: 'premium', places: 1 });
  }
  const games = Array.from(byName.values()).sort((a, b) => a.name.localeCompare(b.name));
  return { ok: true, count: games.length, games: games };
}

async function gamesApi(env, ctx) {
  const cache = caches.default;
  const key = new Request('https://zentynal-games.cache/v1');
  const hit = await cache.match(key);
  if (hit) return hit;
  const body = JSON.stringify(await buildGames(env));
  const res = new Response(body, {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=60' },
  });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname.replace(/\/+$/, '') === '/api/games') {
      try {
        return await gamesApi(env, ctx);
      } catch (e) {
        return new Response(JSON.stringify({ ok: false }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
    }
    return base.fetch(request, env, ctx);
  },
};
