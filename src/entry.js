// Wraps the key-system Worker (src/index.js) and adds:
//   GET  /api/games            -> public games list for the website
//   GET  /l                    -> loader.lua   (proxied, so the raw GitHub URL is never shown)
//   GET  /hub.lua, /lib.lua    -> ZentynalHub.lua, ZentynalLib.lua (proxied)
//   GET  /games.json           -> games.json (proxied)
//   POST /api/<function>       -> Supabase edge function (get-script, premium-key-check, presence, report-tamper)
// Proxied .lua files have every raw GitHub repo URL rewritten to zentynal.com, so the hub and lib also load through the site.
// It also hides repo internals (src/, supabase/, wrangler.jsonc, *.md) that the assets binding would otherwise serve,
// skins the Worker-rendered key pages (/go, /getkey, /claim) and points the public pages at zentynal.com/l and /key.
import base from './index.js';

const RAW = 'https://raw.githubusercontent.com/HopeThisWorkPpp/Beyond-nen/main/';
const SITE = 'https://zentynal.com/';
const OLD_LOADER = RAW + 'loader.lua';
const NEW_LOADER = 'https://zentynal.com/l';

const LUA = 'text/plain; charset=utf-8';
const FILES = {
  '/l': ['loader.lua', LUA],
  '/loader.lua': ['loader.lua', LUA],
  '/hub.lua': ['ZentynalHub.lua', LUA],
  '/ZentynalHub.lua': ['ZentynalHub.lua', LUA],
  '/lib.lua': ['ZentynalLib.lua', LUA],
  '/ZentynalLib.lua': ['ZentynalLib.lua', LUA],
  '/games.json': ['games.json', 'application/json; charset=utf-8'],
  '/changelog.json': ['changelog.json', 'application/json; charset=utf-8'],
};
const FUNCS = new Set(['get-script', 'premium-key-check', 'presence', 'report-tamper']);
const HIDDEN = /^\/(src|supabase|\.git|\.github|node_modules)(\/|$)|\.(md|jsonc)$/i;
const KEY_PAGES = /^\/(go(\/.*)?|getkey|claim|workink\/return)$/;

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

function plain(status, text) {
  return new Response(text, { status: status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// Proxies one public file from the scripts repo. Short edge cache so a push goes live within a minute.
// Lua files get every raw GitHub repo URL rewritten to zentynal.com.
async function proxyFile(name, type) {
  let r;
  try {
    r = await fetch(RAW + encodeURI(name), { cf: { cacheTtl: 60, cacheEverything: true } });
  } catch (e) {
    return plain(502, 'unavailable');
  }
  if (!r.ok) return plain(502, 'unavailable');
  const headers = { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (/\.lua$/i.test(name)) {
    const text = await r.text();
    return new Response(text.split(RAW).join(SITE), { headers: headers });
  }
  return new Response(r.body, { headers: headers });
}

// Proxies a POST to one Supabase edge function. Only the listed functions are reachable.
async function proxyFn(request, env, name) {
  if (request.method !== 'POST') return plain(405, 'method not allowed');
  const headers = new Headers({ 'Content-Type': request.headers.get('Content-Type') || 'application/json' });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) headers.set('X-Forwarded-For', ip);
  let r;
  try {
    r = await fetch(env.SUPABASE_URL + '/functions/v1/' + name, { method: 'POST', headers: headers, body: request.body });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: 'unreachable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
  }
  return new Response(r.body, {
    status: r.status,
    headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' },
  });
}

const FONTS =
  '<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Fraunces:ital,wght@1,400&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">' +
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/key.css">';

function isHtml(res) {
  return (res.headers.get('Content-Type') || '').indexOf('text/html') >= 0;
}

// Worker-rendered key pages: add the site fonts and key.css.
function skinKeyPage(res) {
  if (!isHtml(res)) return res;
  return new HTMLRewriter()
    .on('head', { element(e) { e.append(FONTS, { html: true }); } })
    .transform(res);
}

// Static site pages: show the proxied loader URL and send Get Key buttons to the designed /key page.
function skinSitePage(res) {
  if (!isHtml(res)) return res;
  return new HTMLRewriter()
    .on('a[href="/go"]', { element(e) { e.setAttribute('href', '/key'); } })
    .on('code', {
      text(t) {
        if (t.text.indexOf(OLD_LOADER) >= 0) t.replace(t.text.split(OLD_LOADER).join(NEW_LOADER));
      },
    })
    .transform(res);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';

    if (HIDDEN.test(p)) return plain(404, 'not found');

    if (request.method === 'GET' && p === '/api/games') {
      try {
        return await gamesApi(env, ctx);
      } catch (e) {
        return new Response(JSON.stringify({ ok: false }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        });
      }
    }

    if (request.method === 'GET' && FILES[p]) return proxyFile(FILES[p][0], FILES[p][1]);

    if (p.indexOf('/api/') === 0) {
      const name = p.slice('/api/'.length);
      if (FUNCS.has(name)) return proxyFn(request, env, name);
      return plain(404, 'not found');
    }

    const res = await base.fetch(request, env, ctx);
    if (request.method !== 'GET') return res;
    if (KEY_PAGES.test(p)) return skinKeyPage(res);
    if (p === '/key') return res;
    return skinSitePage(res);
  },
};
