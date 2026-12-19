// Zentynal Hub key system backend (Cloudflare Worker + Supabase).
// Secrets (Cloudflare > Worker > Settings > Variables and Secrets > Runtime):
//   SUPABASE_SERVICE_KEY, POSTBACK_SECRET
// Var in wrangler.jsonc: SUPABASE_URL
//
// Get Key flow (device id never appears in a link):
//   1. Loader:  POST /start {hwid}      -> {ok, ticket}
//   2. Browser: GET  /getkey?t=<ticket> -> sets cookie, redirects to clean /getkey
//   3. LootLabs postback creates the key, /claim shows it.
//   4. Loader:  POST /check {key, hwid, place_id}
//   Website: GET /thumb/<placeId> -> game icon (Roblox thumbnails API, cached).
//   Website: GET /go -> new session (no device yet) -> key progress page -> LootLabs. The key binds to the first device that uses it.

const DISCORD = 'https://discord.gg/8nsm67njG';
const LOOT = 'https://loot-link.com/s?RZhdNgsF';
const KEY_HOURS = 6;
// Ad network scripts (Adsterra Popunder + Social Bar). Added to every page the Worker renders
// (/go, /getkey, /claim, errors). Empty string = no ads.
const AD_SNIPPET =
  '<script data-cfasync="false" src="https://capitalhospitals.org/1/4eff073a70b03e1d74917d6de5abfa0b"></script>' +
  '<script data-cfasync="false" src="https://czernik.org/14/27381da0edf977f44be92a0d38e09382"></script>';
const COOKIE_ATTRS = '; Max-Age=86400; Path=/; Secure; HttpOnly; SameSite=Lax';
const PUID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';

function rand(len, chars) {
  const a = new Uint8Array(len);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => chars[b % chars.length]).join('');
}

function sb(env, path, init) {
  init = init || {};
  return fetch(env.SUPABASE_URL + '/rest/v1/' + path, {
    method: init.method || 'GET',
    body: init.body,
    headers: Object.assign(
      {
        apikey: env.SUPABASE_SERVICE_KEY,
        Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY,
        'Content-Type': 'application/json',
      },
      init.headers || {}
    ),
  });
}

async function sbRows(env, path, init) {
  const r = await sb(env, path, init);
  if (!r.ok) throw new Error('Supabase ' + r.status + ': ' + (await r.text()));
  return r.json();
}

function page(title, inner, status, headers) {
  const html =
    '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
    '<title>' + title + ' \u2014 Zentynal Hub</title><meta name="robots" content="noindex">' +
    '<meta name="referrer" content="no-referrer">' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=JetBrains+Mono&display=swap" rel="stylesheet">' +
    '<link rel="stylesheet" href="/style.css">' + AD_SNIPPET + '</head><body>' +
    '<nav class="nav"><a href="/" class="logo">Zentynal <span>Hub</span></a></nav>' +
    '<div class="wrap"><div class="card">' + inner + '</div></div></body></html>';
  return new Response(html, {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, headers || {}),
  });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function readJson(request) {
  try {
    const b = await request.json();
    return b && typeof b === 'object' ? b : {};
  } catch (e) {
    return {};
  }
}

function getCookiePuid(request) {
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)puid=([a-z0-9]+)/);
  return m ? m[1] : '';
}

function sessionCookieRedirect(puid) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: '/getkey',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': 'puid=' + puid + COOKIE_ATTRS,
    },
  });
}

async function createSession(env, hwid) {
  const puid = rand(24, PUID_CHARS);
  const r = await sb(env, 'zentkey_sessions', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ puid: puid, hwid: hwid }),
  });
  return r.ok ? puid : null;
}

// Ad blocker notice, shown only when a bait element gets hidden.
const ADBLOCK_NOTICE =
  '<p id="abn" style="display:none;color:#ff6b6b"><strong>Ad blocker detected.</strong> Ads keep this key system free. Please turn your ad blocker off for this site, then refresh.</p>' +
  '<script>(function(){var b=document.createElement("div");b.className="adsbox ad-banner";b.style.cssText="position:absolute;height:10px;width:10px;left:-999px";document.body.appendChild(b);setTimeout(function(){if(b.offsetHeight===0||getComputedStyle(b).display==="none"){document.getElementById("abn").style.display="block"}},1500)})()</script>';

// Premium upsell. Premium is bought / redeemed through the Discord bot.
const PREMIUM_BOX =
  '<div style="margin:18px 0 6px;padding:14px 16px;border:1px solid #3a3a3a;border-radius:14px">' +
  '<div style="font-weight:800">Skip the wait with <em>Premium</em></div>' +
  '<div style="font-size:.9em;opacity:.75;margin:4px 0 10px">No checkpoints, no ads. Buy or redeem Premium with the bot in our Discord.</div>' +
  '<a class="btn ghost" href="' + DISCORD + '" target="_blank">Get Premium</a></div>';

// Copy button for the claim page (clipboard API with a fallback for mobile / non-secure browsers).
const COPY_BUTTON =
  '<button type="button" id="cp" class="btn" style="margin-top:14px;width:100%;cursor:pointer">Copy key</button>' +
  '<script>(function(){var b=document.getElementById("cp"),k=document.getElementById("k");' +
  'function ok(){b.textContent="Copied!";setTimeout(function(){b.textContent="Copy key"},2000)}' +
  'function fb(){var a=document.createElement("textarea");a.value=k.textContent;a.setAttribute("readonly","");a.style.cssText="position:fixed;top:0;left:0;opacity:0";document.body.appendChild(a);a.focus();a.select();a.setSelectionRange(0,99999);try{document.execCommand("copy");ok()}catch(e){b.textContent="Press and hold the key to copy"}document.body.removeChild(a)}' +
  'b.onclick=function(){var t=k.textContent;if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(ok,fb)}else{fb()}}})()</script>';

// One row of the progress list. state: 'done' | 'active' | 'todo'
function stepRow(n, state, title, text) {
  const dot =
    state === 'done' ? '#4ade80' : state === 'active' ? '#e9dfd2' : '#3a3a3a';
  const fg = state === 'active' ? '#111' : state === 'done' ? '#111' : '#aaa';
  const mark = state === 'done' ? '\u2713' : String(n);
  const dim = state === 'todo' ? 'opacity:.55;' : '';
  return (
    '<div style="display:flex;gap:14px;align-items:flex-start;margin:14px 0;' + dim + '">' +
    '<div style="flex:none;width:30px;height:30px;border-radius:50%;background:' + dot + ';color:' + fg + ';font-weight:800;display:flex;align-items:center;justify-content:center">' + mark + '</div>' +
    '<div><div style="font-weight:700">' + title + '</div><div style="font-size:.9em;opacity:.7">' + text + '</div></div></div>'
  );
}

// Key progress page: step 1 Discord, step 2 checkpoint, step 3 claim.
function keyPage(puid, headers) {
  const inner =
    '<h1>Key <em>progress</em></h1>' +
    '<div style="height:8px;border-radius:8px;background:#2a2a2a;overflow:hidden;margin:6px 0 4px"><div style="width:33%;height:100%;background:#e9dfd2"></div></div>' +
    '<p style="font-size:.85em;opacity:.7;margin:0 0 8px">Step 1 of 3 \u00b7 Your key lasts ' + KEY_HOURS + ' hours</p>' +
    stepRow(1, 'active', 'Join the Discord', 'Get updates and support.') +
    stepRow(2, 'todo', 'Complete the checkpoint', 'Finish the short link to unlock your key.') +
    stepRow(3, 'todo', 'Claim your key', 'Your key shows up here when the checkpoint is done.') +
    ADBLOCK_NOTICE +
    '<div class="row"><a class="btn ghost" href="' + DISCORD + '" target="_blank">1. Join Discord</a>' +
    '<a class="btn" href="' + LOOT + '&puid=' + puid + '">2. Continue to checkpoint</a></div>' +
    PREMIUM_BOX;
  return page('Key Progress', inner, 200, headers);
}

function openFromGamePage() {
  return page(
    'Get Key',
    '<h1>Open this from the <em>game</em></h1><p>Run the loader, then press <strong>Get Key</strong> in the key screen.</p><a class="btn" href="/">Back to home</a>'
  );
}

// GET /go -> used by the website Get Key buttons. Starts a session with no device
// (the key binds to the first device that uses it), shows the progress page, then the user continues to LootLabs.
// Sets the puid cookie so /claim reads THIS session (not an older one).
async function go(env) {
  const puid = await createSession(env, null);
  if (!puid) return page('Error', '<h1>Something <em>broke</em></h1><p>Could not start your session. Try again in a minute.</p>', 500);
  return keyPage(puid, { 'Set-Cookie': 'puid=' + puid + COOKIE_ATTRS });
}

// POST /start {hwid} -> {ok, ticket}. Called by the loader, so the device id
// travels in a request body and never in a link the user copies.
async function start(request, env) {
  const body = await readJson(request);
  const hwid = String(body.hwid || '').slice(0, 200);
  if (!hwid) return json({ ok: false, reason: 'missing_hwid' }, 400);
  const puid = await createSession(env, hwid);
  if (!puid) return json({ ok: false, reason: 'server_error' }, 500);
  return json({ ok: true, ticket: puid });
}

// GET /getkey?t=<ticket>  -> sets cookie, redirects to clean /getkey
// GET /getkey             -> shows the page for the session in the cookie
// GET /getkey?hwid=...    -> legacy (old loaders only); remove once nobody uses it
async function getKey(request, url, env) {
  const ticket = (url.searchParams.get('t') || '').replace(/[^a-z0-9]/g, '').slice(0, 24);
  if (ticket) {
    const rows = await sbRows(env, 'zentkey_sessions?puid=eq.' + ticket + '&select=puid&limit=1');
    if (!rows[0]) {
      return page('Get Key', '<h1>Link <em>expired</em></h1><p>Press <strong>Get Key</strong> in the game again for a new link.</p>');
    }
    return sessionCookieRedirect(ticket);
  }

  const hwid = (url.searchParams.get('hwid') || '').slice(0, 200);
  if (hwid) {
    const puid = await createSession(env, hwid);
    if (!puid) return page('Error', '<h1>Something <em>broke</em></h1><p>Could not start your session. Try again in a minute.</p>', 500);
    return sessionCookieRedirect(puid);
  }

  const puid = getCookiePuid(request);
  if (puid) {
    const rows = await sbRows(env, 'zentkey_sessions?puid=eq.' + puid + '&select=puid&limit=1');
    if (rows[0]) return keyPage(puid);
  }
  return openFromGamePage();
}

// GET /claim  (uses the browser cookie from /go or /getkey)
async function claim(request, url, env) {
  const puid = getCookiePuid(request);
  if (!puid) {
    return page('Claim Key', '<h1>No session <em>found</em></h1><p>Open this page in the same browser you pressed Get Key from.</p>');
  }
  const rows = await sbRows(env, 'zentkey_sessions?puid=eq.' + puid + '&select=*&limit=1');
  const s = rows[0];
  if (!s) return page('Claim Key', '<h1>No session <em>found</em></h1><p>Press Get Key in the game again to start a new one.</p>');
  if (s.status === 'done' && s.key) {
    return page('Claim Key', '<h1>Your <em>key</em></h1><p>Valid for ' + KEY_HOURS + ' hours. Copy it and paste it into the script.</p><div class="code" id="k" style="user-select:all">' + s.key + '</div>' + COPY_BUTTON);
  }
  return page('Claim Key', '<h1>Not finished <em>yet</em></h1><p>Complete the link first, then refresh this page.</p>');
}

// GET /postback/<POSTBACK_SECRET>?click_id=...  (called by LootLabs)
async function postback(secret, url, env) {
  if (!env.POSTBACK_SECRET || secret !== env.POSTBACK_SECRET) return new Response('not found', { status: 404 });
  const puid = (url.searchParams.get('click_id') || '').replace(/[^a-z0-9]/g, '');
  if (!puid) return new Response('ignored', { status: 200 });
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const key = 'ZENT-' + rand(5, chars) + '-' + rand(5, chars) + '-' + rand(5, chars);
  const updated = await sbRows(env, 'zentkey_sessions?puid=eq.' + puid + '&status=eq.pending', {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ status: 'done', key: key }),
  });
  if (!updated.length) return new Response('ignored', { status: 200 });
  const expires = new Date(Date.now() + KEY_HOURS * 3600 * 1000).toISOString();
  await sb(env, 'zentkey_keys', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ key: key, hwid: updated[0].hwid, tier: 'free', expires_at: expires }),
  });
  return new Response('ok', { status: 200 });
}

// POST /check {key, hwid, place_id}  (loader). GET /check?key=&hwid=&place_id= still works for old loaders.
// Valid key + unsupported game still returns ok:true with supported:false and no script.
async function check(params, env) {
  const key = String(params.key || '');
  const hwid = String(params.hwid || '');
  const place = String(params.place_id || '');
  if (!key) return json({ ok: false, reason: 'Key not found' });
  const keys = await sbRows(env, 'zentkey_keys?key=eq.' + encodeURIComponent(key) + '&select=*&limit=1');
  const k = keys[0];
  if (!k) return json({ ok: false, reason: 'Key not found' });
  if (k.hwid && k.hwid !== hwid) return json({ ok: false, reason: 'Key is bound to another device' });
  if (k.expires_at && new Date(k.expires_at) < new Date()) return json({ ok: false, reason: 'Key expired' });
  if (!k.hwid && hwid) {
    await sb(env, 'zentkey_keys?key=eq.' + encodeURIComponent(key), {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ hwid: hwid }),
    });
  }
  const base = { ok: true, tier: k.tier || 'free', expires_at: k.expires_at || null };
  const games = await sbRows(env, 'zentkey_games?place_id=eq.' + encodeURIComponent(place) + '&select=*&limit=1');
  const g = games[0];
  if (!g || g.enabled === false || !g.script_url) {
    return json(Object.assign(base, { supported: false, game: null, script: null }));
  }
  const sr = await fetch(g.script_url);
  if (!sr.ok) return json(Object.assign(base, { supported: false, game: g.game_name || null, script: null }));
  const script = await sr.text();
  return json(Object.assign(base, { supported: true, game: g.game_name || null, script: script }));
}

// GET /thumb/<placeId> -> the game's Roblox icon, cached for a day at the edge.
async function thumb(placeId, ctx) {
  if (!/^[0-9]{1,20}$/.test(placeId)) return new Response('bad id', { status: 400 });
  const cache = caches.default;
  const cacheKey = new Request('https://zentynal-thumb.cache/' + placeId);
  const hit = await cache.match(cacheKey);
  if (hit) return hit;
  const api = 'https://thumbnails.roblox.com/v1/places/gameicons?placeIds=' + placeId + '&returnPolicy=PlaceHolder&size=256x256&format=Png&isCircular=false';
  const r = await fetch(api);
  const j = r.ok ? await r.json() : null;
  const src = j && j.data && j.data[0] && j.data[0].imageUrl;
  if (!src) return new Response('not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const img = await fetch(src);
  if (!img.ok) return new Response('not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const res = new Response(img.body, {
    headers: { 'Content-Type': img.headers.get('Content-Type') || 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
  ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (request.method === 'POST') {
        if (p === '/start') return await start(request, env);
        if (p === '/check') return await check(await readJson(request), env);
      }
      if (request.method === 'GET') {
        if (p === '/go') return await go(env);
        if (p === '/getkey') return await getKey(request, url, env);
        if (p === '/claim') return await claim(request, url, env);
        if (p === '/check') {
          return await check(
            { key: url.searchParams.get('key'), hwid: url.searchParams.get('hwid'), place_id: url.searchParams.get('place_id') },
            env
          );
        }
        if (p.indexOf('/thumb/') === 0) return await thumb(p.slice('/thumb/'.length), ctx);
        if (p.indexOf('/postback/') === 0) return await postback(p.slice('/postback/'.length), url, env);
      }
    } catch (e) {
      if (p === '/check' || p === '/start') return json({ ok: false, reason: 'Server error' }, 500);
      return page('Error', '<h1>Something <em>broke</em></h1><p>Try again in a minute.</p>', 500);
    }
    return env.ASSETS.fetch(request);
  },
};
