/* Zentynal Hub — extras layer (loaded by polish.js):
   command palette (Ctrl/Cmd+K), game detail modal, favorites, list view,
   live changelog timeline, theme switcher, page transitions, ambient glow. */
(function(){
'use strict';
var d=document;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var LOADER='loadstring(game:HttpGet("https://raw.githubusercontent.com/HopeThisWorkPpp/Beyond-nen/main/loader.lua"))()';
var CHANGELOG_URL='https://raw.githubusercontent.com/HopeThisWorkPpp/Beyond-nen/main/changelog.json';
var DISCORD='https://discord.gg/8nsm67njG';
var DESC={'Beyond Nen':'Auto farm, exam, quests, gathering, ESP','The Forge':'Auto mine, ore ESP, auto forge, mob farm, kill aura','Snipe for Animals':'Key system','Throw Food For Animals':'Key system','Practical Basketball':'Auto play, perfect timing, auto shoot, defense, badge farm','Half Punch':'Kill aura, auto guard, unbreakable balance, fly, movement boost, custom knockup','RoChess!':'Best move arrow, auto play, humanizer and delay options. Uses Lichess cloud and Stockfish','Rob Rush':'Key system','Cast For Sea Monsters':'Smart autofarm: fishing, training, aquarium, upgrades, selling, rewards and eggs','Grow Wings':'Auto grow, auto farm, pets, upgrades, rebirth, teleports, auto sell and webhook','Burn Every Pixel':'Auto burn, auto move, infinite fuel, boss and goblin handling, abilities, upgrades, rebirth, rewards and webhook','Fisch':'Auto fish, auto sell, rewards, travel, ESP, player tools and more. Free and keyless','Fight in a Town':'Anti knockback, anti stun, auto dodge, fast attack, auto aim head, anti lag, movement boost','Urban Reload':'Aimbot with FOV and wall check, player ESP, chams, car ESP, FOV changer, shift boost','Azure Latch':'Auto counter, auto position, anti counter, skill swap, ESP, crosshair, player tools','Tower Defense Simulator':'Smart auto farm: auto place and upgrade, auto join and rematch, best loadout per mode, boss prep, co-op party and auto claims','Forsaken':'Generator, player, visuals, aimbot and combat features','Ability Craft':'KillAura, AFK autofarm, auto upgrades and crafting, movement, ESP and visuals on the Zentynal UI'};
var FALLBACK=[['Ability Craft','100528969248837'],['Azure Latch','94647229517154'],['Beyond Nen','6016716328'],['Burn Every Pixel','80334177393114'],['Cast For Sea Monsters','92217196997060'],['Fight in a Town','8839087061'],['Fisch','16732694052'],['Forsaken','18687417158'],['Grow Wings','135213262003668'],['Half Punch','73547227876007'],['Practical Basketball','124235162470177','premium'],['Rob Rush','134478737307892'],['RoChess!','130878180532794'],['Snipe for Animals','134649509355224'],['The Forge','76558904092080'],['Throw Food For Animals','120219252362013'],['Tower Defense Simulator','3260590327'],['Urban Reload','84448037861644']].map(function(g){return {name:g[0],place_id:g[1],tier:g[2]||'free'}});
var PAGES=[{t:'Home',u:'/',i:'\u2302'},{t:'Games',u:'/games',i:'\u25A6'},{t:'Features',u:'/features',i:'\u2726'},{t:'FAQ',u:'/faq',i:'?'},{t:'Get Key',u:'/go',i:'\u2192'},{t:'Discord',u:DISCORD,i:'\u25C9',ext:true}];
var THEMES=[['Sand','#e7ded1','#d0cac1'],['Mint','#73efa4','#5ccf8c'],['Sky','#7cc4ff','#5aa9e8'],['Violet','#b79cff','#9a7cf0'],['Rose','#ff8fb1','#ee6f96'],['Amber','#ffc766','#efb04a']];

function $(s,r){return (r||d).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function mk(tag,cls,html){var e=d.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
function get(k,def){try{var v=localStorage.getItem(k);return v==null?def:v}catch(e){return def}}
function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function ready(fn){if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',fn);else fn()}

var toastEl,toastT;
function toast(msg){if(!toastEl){toastEl=mk('div','zx-toast');toastEl.setAttribute('role','status');d.body.appendChild(toastEl)}toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){toastEl.classList.remove('show')},1800)}
function copy(text,okMsg){
  function fb(){var a=mk('textarea');a.value=text;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0';d.body.appendChild(a);a.focus();a.select();var ok=false;try{ok=d.execCommand('copy')}catch(e){}d.body.removeChild(a);toast(ok?okMsg:'Copy failed')}
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(function(){toast(okMsg)},fb);else fb();
}

var css=mk('link');css.rel='stylesheet';css.href='/extras.css';d.head.appendChild(css);

/* ---------- data ---------- */
var gp=null;
function games(){
  if(!gp)gp=fetch('/api/games',{headers:{accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){if(!j||!j.games||!j.games.length)throw 0;return j.games}).catch(function(){return FALLBACK});
  return gp;
}
var clp=null;
function changelog(){
  if(!clp)clp=fetch(CHANGELOG_URL).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){return (j&&j.entries)||[]}).catch(function(){return []});
  return clp;
}
function pdate(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function fdate(dt){return dt?dt.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''}
function age(dt){return dt?(Date.now()-dt.getTime())/864e5:999}

/* ---------- favorites ---------- */
function favs(){try{return JSON.parse(get('zx_favs','[]'))||[]}catch(e){return []}}
function isFav(n){return favs().indexOf(n)>=0}
function toggleFav(n){var f=favs(),i=f.indexOf(n);if(i>=0)f.splice(i,1);else f.push(n);set('zx_favs',JSON.stringify(f));decorate();return i<0}

/* ---------- overlays ---------- */
var overlay=null,lastFocus=null;
function closeOverlay(){
  if(!overlay)return;
  overlay.remove();overlay=null;d.body.classList.remove('zx-lock');
  if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}
}
function openOverlay(el){
  closeOverlay();lastFocus=d.activeElement;overlay=el;d.body.appendChild(el);d.body.classList.add('zx-lock');
}
function trap(e,box){
  if(e.key!=='Tab')return;
  var f=$$('button,a[href],input,[tabindex="0"]',box).filter(function(x){return !x.disabled&&x.offsetParent!==null});
  if(!f.length)return;
  var a=f[0],z=f[f.length-1];
  if(e.shiftKey&&d.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&d.activeElement===z){e.preventDefault();a.focus()}
}

/* ---------- game modal ---------- */
function findGame(name,list){for(var i=0;i<list.length;i++)if(list[i].name===name)return list[i];return {name:name,place_id:'',tier:'free'}}
function openGame(g){
  var prem=g.tier==='premium',desc=DESC[g.name]||'Loads automatically when you execute in this game.';
  var el=mk('div','zx-modal');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',g.name);
  var thumb=g.place_id?'<img src="/thumb/'+esc(g.place_id)+'" alt="" width="68" height="68" onerror="this.remove()">':'';
  el.innerHTML='<div class="zx-back"></div><div class="zx-box"><button class="zx-x" type="button" aria-label="Close">\u2715</button>'+
    '<div class="zx-gh"><span class="gi"><b>'+esc(g.name.charAt(0))+'</b>'+thumb+'</span><div><h3>'+esc(g.name)+'</h3><span class="tag '+(prem?'prem':'free')+'">'+(prem?'Premium':'Free')+'</span></div></div>'+
    '<p>'+esc(desc)+'</p>'+
    '<div class="zx-tiles"><div><s>Plan</s><b>'+(prem?'Premium key':'Free key')+'</b></div><div><s>Loader</s><b>Same one line</b></div><div><s>Place ID</s><b>'+esc(g.place_id||'\u2014')+'</b></div></div>'+
    '<div class="zx-acts"><button class="btn" type="button" data-a="copy">Copy loader</button>'+
    (prem?'<a class="btn ghost" href="'+DISCORD+'" target="_blank" rel="noopener">Get Premium</a>':'<a class="btn ghost" href="/go">Get free key</a>')+
    (g.place_id?'<a class="btn ghost" href="https://www.roblox.com/games/'+esc(g.place_id)+'" target="_blank" rel="noopener">Roblox page</a>':'')+
    '<button class="btn ghost'+(isFav(g.name)?' on':'')+'" type="button" data-a="fav">'+(isFav(g.name)?'\u2605 Favorited':'\u2606 Favorite')+'</button></div>'+
    '<p class="zx-hint">Join the game, run the loader, paste your key. The right script loads on its own.</p>'+
    '<div class="zx-recent" hidden></div></div>';
  openOverlay(el);
  var box=$('.zx-box',el);
  $('.zx-x',el).focus();
  $('.zx-back',el).addEventListener('click',closeOverlay);
  $('.zx-x',el).addEventListener('click',closeOverlay);
  el.addEventListener('keydown',function(e){trap(e,box)});
  box.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;
    if(b.getAttribute('data-a')==='copy')copy(LOADER,'Loader copied');
    else{var on=toggleFav(g.name);b.classList.toggle('on',on);b.textContent=on?'\u2605 Favorited':'\u2606 Favorite'}
  });
  changelog().then(function(list){
    var mine=list.filter(function(e){return e.game===g.name}).slice(0,2);
    var r=$('.zx-recent',el);if(!mine.length||!r)return;
    r.innerHTML='<h4>Recent updates</h4>'+mine.map(function(e){return '<div><b>'+esc(e.title)+' \u00B7 '+esc(fdate(pdate(e.date)))+'</b><ul>'+(e.items||[]).slice(0,3).map(function(i){return '<li>'+esc(i)+'</li>'}).join('')+'</ul></div>'}).join('');
    r.hidden=false;
  });
}
function openGameByName(name){games().then(function(l){openGame(findGame(name,l))})}

/* ---------- command palette ---------- */
function openPalette(){
  var el=mk('div','zx-pal');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Search');
  el.innerHTML='<div class="zx-back"></div><div class="zx-pbox"><input class="zx-pin" type="text" placeholder="Search games and pages..." aria-label="Search games and pages" autocomplete="off" spellcheck="false"><ul class="zx-plist" role="listbox"></ul><div class="zx-pfoot"><span><kbd>\u2191</kbd><kbd>\u2193</kbd> navigate</span><span><kbd>\u21B5</kbd> open</span><span><kbd>esc</kbd> close</span></div></div>';
  openOverlay(el);
  var inp=$('.zx-pin',el),ul=$('.zx-plist',el),items=[],act=0,all=[];
  inp.focus();
  $('.zx-back',el).addEventListener('click',closeOverlay);
  function build(list){
    all=PAGES.map(function(p){return {label:p.t,sub:p.ext?'External':'Page',icon:p.i,run:function(){if(p.ext)window.open(p.u,'_blank','noopener');else location.href=p.u}}});
    all.push({label:'Copy loader',sub:'Action',icon:'\u2398',run:function(){copy(LOADER,'Loader copied')}});
    list.forEach(function(g){all.push({label:g.name,sub:g.tier==='premium'?'Premium':'Game',icon:g.tier==='premium'?'\u2605':'\u25B8',run:function(){openGame(g)}})});
    render();
  }
  function render(){
    var q=inp.value.trim().toLowerCase();
    items=all.filter(function(i){return !q||i.label.toLowerCase().indexOf(q)>=0}).sort(function(a,b){
      if(!q)return 0;
      return (a.label.toLowerCase().indexOf(q)===0?0:1)-(b.label.toLowerCase().indexOf(q)===0?0:1);
    });
    act=0;
    ul.innerHTML=items.length?items.map(function(i,n){return '<li role="option" data-i="'+n+'"'+(n===0?' class="on"':'')+'><i>'+i.icon+'</i>'+esc(i.label)+'<small>'+esc(i.sub)+'</small></li>'}).join(''):'<div class="zx-pempty">No results. Try another name.</div>';
  }
  function move(n){
    if(!items.length)return;act=(n+items.length)%items.length;
    $$('li',ul).forEach(function(li,i){li.classList.toggle('on',i===act)});
    var cur=$('li.on',ul);if(cur&&cur.scrollIntoView)cur.scrollIntoView({block:'nearest'});
  }
  function run(n){var it=items[n];if(!it)return;closeOverlay();it.run()}
  inp.addEventListener('input',render);
  el.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();move(act+1)}
    else if(e.key==='ArrowUp'){e.preventDefault();move(act-1)}
    else if(e.key==='Enter'){e.preventDefault();run(act)}
    else trap(e,el);
  });
  ul.addEventListener('mousemove',function(e){var li=e.target.closest('li');if(li){var n=+li.getAttribute('data-i');if(n!==act)move(n)}});
  ul.addEventListener('click',function(e){var li=e.target.closest('li');if(li)run(+li.getAttribute('data-i'))});
  games().then(build);
}

/* ---------- card decoration: favorites + a11y ---------- */
function decorate(){
  var f=favs();
  $$('.game').forEach(function(c){
    var s=$('strong',c);if(!s)return;
    if(!c.getAttribute('data-zx')){
      c.setAttribute('data-zx','1');
      if(c.tagName!=='A'){c.setAttribute('tabindex','0');c.setAttribute('role','button')}
      var st=mk('span','zx-star','\u2605');st.setAttribute('role','button');st.setAttribute('aria-label','Toggle favorite');c.appendChild(st);
    }
    c.classList.toggle('is-fav',f.indexOf(s.textContent)>=0);
  });
  var g=$('#games-grid'),n=$('.zx-note');
  if(g&&n)n.hidden=!(g.classList.contains('zx-onlyfav')&&!f.length);
}
function watchGrids(){
  var t=[$('#games-grid'),$('#featured')].filter(Boolean);
  if(!t.length||!('MutationObserver' in window)){decorate();return}
  var busy=false;
  var mo=new MutationObserver(function(){if(busy)return;busy=true;requestAnimationFrame(function(){busy=false;decorate()})});
  t.forEach(function(x){mo.observe(x,{childList:true})});
  decorate();
}
function cardClicks(){
  d.addEventListener('click',function(e){
    var star=e.target.closest&&e.target.closest('.zx-star');
    if(star){e.preventDefault();e.stopPropagation();var c=star.closest('.game'),n=$('strong',c).textContent;var on=toggleFav(n);toast(on?'Added to favorites':'Removed from favorites');return}
    var card=e.target.closest&&e.target.closest('.game');
    if(!card||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;
    var s=$('strong',card);if(!s)return;
    e.preventDefault();openGameByName(s.textContent);
  });
  d.addEventListener('keydown',function(e){
    if(e.key!=='Enter'&&e.key!==' ')return;
    var t=e.target;
    if(t.classList&&t.classList.contains('zx-star')){e.preventDefault();t.click();return}
    if(t.classList&&t.classList.contains('game')&&t.tagName!=='A'){e.preventDefault();var s=$('strong',t);if(s)openGameByName(s.textContent)}
  });
}

/* ---------- games page tools: favorites filter + list view ---------- */
function gameTools(){
  var g=$('#games-grid'),bar=$('.toolbar');if(!g||!bar)return;
  var tools=mk('div','zx-tools');
  var fb=mk('button','chip','\u2605 Favorites');fb.type='button';
  var lb=mk('button','chip','List view');lb.type='button';
  tools.appendChild(fb);tools.appendChild(lb);bar.appendChild(tools);
  var note=mk('p','zx-note','No favorites yet. Click the star on a game to save it here.');note.hidden=true;
  bar.parentNode.insertBefore(note,bar.nextSibling);
  function sync(){fb.classList.toggle('on',g.classList.contains('zx-onlyfav'));lb.classList.toggle('on',g.classList.contains('zx-list'));lb.textContent=g.classList.contains('zx-list')?'Grid view':'List view'}
  if(get('zx_list','0')==='1')g.classList.add('zx-list');
  fb.addEventListener('click',function(){g.classList.toggle('zx-onlyfav');decorate();sync()});
  lb.addEventListener('click',function(){g.classList.toggle('zx-list');set('zx_list',g.classList.contains('zx-list')?'1':'0');sync()});
  sync();
}

/* ---------- changelog timeline + hero news pill ---------- */
function timeline(){
  var hero=$('.hero'),cta=$('.cta');if(!hero||!cta)return;
  changelog().then(function(list){
    if(!list.length)return;
    var latest=list[0],ld=pdate(latest.date);
    var fine=$('.fine',hero);
    if(fine){
      var a=mk('a','zx-news','<b>'+(age(ld)<=7?'New':'Latest')+'</b><span>'+esc(latest.title)+' \u00B7 '+esc(fdate(ld))+'</span><i>\u2192</i>');
      a.href='#whatsnew';fine.parentNode.insertBefore(a,fine.nextSibling);
    }
    var sec=mk('section','section');sec.id='whatsnew';
    var evs=list.map(function(e,i){
      var dt=pdate(e.date);
      return '<article class="zx-ev"'+(i>=3?' hidden data-old="1"':'')+'><span class="zx-dot"></span><div class="zx-card"><div class="zx-meta"><time>'+esc(fdate(dt))+'</time>'+(age(dt)<=7?'<span class="zx-badge">New</span>':'')+(e.game?'<button type="button" class="zx-chip" data-game="'+esc(e.game)+'">'+esc(e.game)+'</button>':'')+'</div><h3>'+esc(e.title)+'</h3><ul>'+(e.items||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div></article>';
    }).join('');
    sec.innerHTML='<div class="sec-head"><div class="tag-line">What&#39;s new</div><h2>Fresh <em>updates.</em></h2><p>Pulled live from the project changelog, so it is always current.</p></div><div class="zx-tl">'+evs+'</div>'+(list.length>3?'<div class="more"><button class="btn ghost" type="button" id="zx-more">Show older updates</button></div>':'');
    cta.parentNode.insertBefore(sec,cta);
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('zx-in');io.unobserve(e.target)}})},{threshold:.15}):null;
    function watch(){$$('.zx-ev:not([hidden])',sec).forEach(function(n){if(io&&!n.classList.contains('zx-in'))io.observe(n);else n.classList.add('zx-in')})}
    watch();
    var more=$('#zx-more',sec);
    if(more)more.addEventListener('click',function(){
      var open=more.getAttribute('data-open')==='1';
      $$('[data-old]',sec).forEach(function(n){n.hidden=open});
      more.setAttribute('data-open',open?'0':'1');more.textContent=open?'Show older updates':'Show fewer';watch();
    });
    sec.addEventListener('click',function(e){var c=e.target.closest&&e.target.closest('.zx-chip');if(c)openGameByName(c.getAttribute('data-game'))});
  });
}

/* ---------- theme switcher ---------- */
function applyTheme(i){var t=THEMES[i]||THEMES[0],r=d.documentElement.style;r.setProperty('--accent',t[1]);r.setProperty('--accent2',t[2])}
function themes(){
  var cur=parseInt(get('zx_theme','0'),10)||0;applyTheme(cur);
  var w=mk('div','zx-theme');
  w.innerHTML='<button class="zx-tbtn" type="button" aria-label="Change accent color" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="15.5" cy="10" r="1"/><path d="M12 21a3 3 0 0 1 0-6h2a2 2 0 0 0 0-4"/></svg></button><div class="zx-tpanel">'+THEMES.map(function(t,i){return '<button class="zx-sw" type="button" style="background:'+t[1]+'" aria-label="'+t[0]+'" aria-pressed="'+(i===cur)+'" data-i="'+i+'"></button>'}).join('')+'</div>';
  d.body.appendChild(w);
  var btn=$('.zx-tbtn',w);
  btn.addEventListener('click',function(e){e.stopPropagation();var o=w.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
  w.addEventListener('click',function(e){
    var s=e.target.closest&&e.target.closest('.zx-sw');if(!s)return;
    cur=+s.getAttribute('data-i');set('zx_theme',cur);applyTheme(cur);
    $$('.zx-sw',w).forEach(function(x){x.setAttribute('aria-pressed',x===s)});
  });
  d.addEventListener('click',function(e){if(!w.contains(e.target)){w.classList.remove('open');btn.setAttribute('aria-expanded','false')}});
}

/* ---------- nav search button ---------- */
function navSearch(){
  var links=$('#links');if(!links)return;
  var mac=/Mac|iPhone|iPad/.test(navigator.platform||'');
  var b=mk('button','zx-search','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>Search <kbd>'+(mac?'\u2318K':'Ctrl K')+'</kbd>');
  b.type='button';b.setAttribute('aria-label','Search games and pages');
  var cta=$('a.btn',links);links.insertBefore(b,cta||null);
  b.addEventListener('click',function(){var burger=$('.burger'),open=links.classList.contains('open');if(open){links.classList.remove('open');if(burger)burger.setAttribute('aria-expanded','false')}openPalette()});
}

/* ---------- page transitions ---------- */
function transitions(){
  if(reduce)return;
  d.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button>0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download'))return;
    var u;try{u=new URL(a.href,location.href)}catch(x){return}
    if(u.origin!==location.origin||(u.pathname===location.pathname&&u.search===location.search))return;
    e.preventDefault();d.body.classList.add('zx-leave');
    setTimeout(function(){location.href=u.href},200);
  });
  window.addEventListener('pageshow',function(e){if(e.persisted)d.body.classList.remove('zx-leave')});
}

/* ---------- ambient cursor glow ---------- */
function glow(){
  if(reduce||!(window.matchMedia&&matchMedia('(hover: hover) and (pointer: fine)').matches))return;
  var g=mk('div','zx-glow');g.setAttribute('aria-hidden','true');d.body.appendChild(g);
  var tx=innerWidth/2,ty=innerHeight/3,x=tx,y=ty,raf=0;
  function loop(){x+=(tx-x)*.12;y+=(ty-y)*.12;g.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';raf=(Math.abs(tx-x)>.5||Math.abs(ty-y)>.5)?requestAnimationFrame(loop):0}
  d.addEventListener('pointermove',function(e){tx=e.clientX;ty=e.clientY;g.classList.add('on');if(!raf)raf=requestAnimationFrame(loop)},{passive:true});
}

/* ---------- global keys ---------- */
function keys(){
  d.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&overlay){closeOverlay();return}
    var t=e.target,typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();overlay&&$('.zx-pal',d)?closeOverlay():openPalette();return}
    if(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('#game-search')&&!overlay){e.preventDefault();openPalette()}
  });
}

ready(function(){
  themes();navSearch();watchGrids();cardClicks();gameTools();timeline();transitions();glow();keys();
});
})();
