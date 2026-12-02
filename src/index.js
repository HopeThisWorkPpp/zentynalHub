// Zentynal Hub key system backend (Cloudflare Worker + Supabase).
// Secrets (Cloudflare > Worker > Settings > Variables and Secrets > Runtime):
//   SUPABASE_SERVICE_KEY, POSTBACK_SECRET
// Var in wrangler.jsonc: SUPABASE_URL

const DISCORD = 'https://discord.gg/8nsm67njG';
const LOOT = 'https://loot-link.com/s?RZhdNgsF';
const KEY_HOURS = 24;
const COOKIE_ATTRS = '; Max-Age=86400; Path=/; Secure; HttpOnly; SameSite=Lax';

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
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=JetBrains+Mono&display=swap" rel="stylesheet">' +
    '<link rel="stylesheet" href="/style.css"></head><body>' +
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

function getCookiePuid(request) {
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)puid=([a-z0-9]+)/);
  return m ? m[1] : '';
}

function keyPage(puid) {
  const inner =
    '<h1>Get your <em>key</em></h1><p>Step 1: join the Discord. Step 2: finish the link to get your 24 hour key. You can finish the link on another device. Then open the claim page and enter your claim code. The key still goes into the script on your game device.</p>' +
    '<p>Your claim code:</p><div class="code" style="user-select:all">' + puid + '</div>' +
    '<div class="row"><a class="btn ghost" href="' + DISCORD + '" target="_blank">1. Join Discord</a>' +
    '<a class="btn" href="' + LOOT + '&puid=' + puid + '">2. Continue to get key</a></div>';
  return page('Get Key', inner);
}

// GET /getkey?hwid=...  -> creates session, sets cookie, redirects to clean /getkey
// GET /getkey           -> shows the page for the session in the cookie
async function getKey(request, url, env) {
  const hwid = (url.searchParams.get('hwid') || '').slice(0, 200);
  if (!hwid) {
    const puid = getCookiePuid(request);
    if (puid) {
      const rows = await sbRows(env, 'zentkey_sessions?puid=eq.' + puid + '&select=puid&limit=1');
      if (rows[0]) return keyPage(puid);
    }
    return page(
      'Get Key',
      '<h1>Open this from the <em>game</em></h1><p>Run the loader, then press <strong>Get Key</strong> in the key screen.</p><a class="btn" href="/">Back to home</a>'
    );
  }
  const puid = rand(24, 'abcdefghijklmnopqrstuvwxyz0123456789');
  const r = await sb(env, 'zentkey_sessions', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ puid: puid, hwid: hwid }),
  });
  if (!r.ok) return page('Error', '<h1>Something <em>broke</em></h1><p>Could not start your session. Try again in a minute.</p>', 500);
  return new Response(null, {
    status: 302,
    headers: {
      Location: '/getkey',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'puid=' + puid + COOKIE_ATTRS,
    },
  });
}

// GET /claim  (cookie, or ?code= / the code form)
async function claim(request, url, env) {
  const typed = (url.searchParams.get('code') || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const puid = typed || getCookiePuid(request);
  const form =
    '<form method="GET" action="/claim"><input name="code" placeholder="Claim code" autocomplete="off" style="width:100%;padding:12px;margin:12px 0;border-radius:8px;border:1px solid #444;background:#111;color:#fff;font-family:JetBrains Mono,monospace"><button class="btn" type="submit">Show my key</button></form>';
  if (!puid) {
    return page('Claim Key', '<h1>Enter your claim <em>code</em></h1><p>The code is shown on the Get Key page. Finish the link first, then enter it here.</p>' + form);
  }
  const rows = await sbRows(env, 'zentkey_sessions?puid=eq.' + puid + '&select=*&limit=1');
  const s = rows[0];
  if (!s) return page('Claim Key', '<h1>Code not <em>found</em></h1><p>Check the claim code and try again.</p>' + form);
  if (s.status === 'done' && s.key) {
    return page('Claim Key', '<h1>Your <em>key</em></h1><p>Valid for 24 hours. Copy it and paste it into the script on your game device.</p><div class="code" style="user-select:all">' + s.key + '</div>');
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

// GET /check?key=&hwid=&place_id=  (called by the loader, not a browser page)
async function check(url, env) {
  const key = url.searchParams.get('key') || '';
  const hwid = url.searchParams.get('hwid') || '';
  const place = url.searchParams.get('place_id') || '';
  if (!key) return json({ ok: false, reason: 'Key not found' });
  const keys = await sbRows(env, 'zentkey_keys?key=eq.' + encodeURIComponent(key) + '&select=*&limit=1');
  const k = keys[0];
  if (!k) return json({ ok: false, reason: 'Key not found' });
  if (k.hwid && k.hwid !== hwid) return json({ ok: false, reason: 'Key is bound to another device' });
  if (k.expires_at && new Date(k.expires_at) < new Date()) return json({ ok: false, reason: 'Key expired' });
  const games = await sbRows(env, 'zentkey_games?place_id=eq.' + encodeURIComponent(place) + '&select=*&limit=1');
  const g = games[0];
  if (!g || g.enabled === false || !g.script_url) return json({ ok: false, reason: 'This game is not supported' });
  if (!k.hwid && hwid) {
    await sb(env, 'zentkey_keys?key=eq.' + encodeURIComponent(key), {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ hwid: hwid }),
    });
  }
  const sr = await fetch(g.script_url);
  if (!sr.ok) return json({ ok: false, reason: 'Could not load the game script' });
  const script = await sr.text();
  return json({ ok: true, tier: k.tier || 'free', expires_at: k.expires_at || null, game: g.game_name || null, script: script });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (request.method === 'GET') {
        if (p === '/getkey') return await getKey(request, url, env);
        if (p === '/claim') return await claim(request, url, env);
        if (p === '/check') return await check(url, env);
        if (p.indexOf('/postback/') === 0) return await postback(p.slice('/postback/'.length), url, env);
      }
    } catch (e) {
      if (p === '/check') return json({ ok: false, reason: 'Server error' }, 500);
      return page('Error', '<h1>Something <em>broke</em></h1><p>Try again in a minute.</p>', 500);
    }
    return env.ASSETS.fetch(request);
  },
};
