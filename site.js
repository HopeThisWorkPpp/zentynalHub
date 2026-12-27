// Polish layer (animations + extras). Remove this block to disable it.
(function(){var h=document.head,l=document.createElement('link');l.rel='stylesheet';l.href='/polish.css';h.appendChild(l);var s=document.createElement('script');s.src='/polish.js';s.defer=true;h.appendChild(s)})();
(function(){
'use strict';
var d=document;
var DESC={
'Beyond Nen':'Auto farm, exam, quests, gathering, ESP',
'The Forge':'Auto mine, ore ESP, auto forge, mob farm, kill aura',
'Snipe for Animals':'Key system',
'Throw Food For Animals':'Key system',
'Practical Basketball':'Auto play, perfect timing, auto shoot, defense, badge farm',
'Half Punch':'Kill aura, auto guard, unbreakable balance, fly, movement boost, custom knockup',
'RoChess!':'Best move arrow, auto play, humanizer and delay options. Uses Lichess cloud and Stockfish',
'Rob Rush':'Key system',
'Cast For Sea Monsters':'Smart autofarm: fishing, training, aquarium, upgrades, selling, rewards and eggs',
'Grow Wings':'Auto grow, auto farm, pets, upgrades, rebirth, teleports, auto sell and webhook',
'Burn Every Pixel':'Auto burn, auto move, infinite fuel, boss and goblin handling, abilities, upgrades, rebirth, rewards and webhook',
'Fisch':'Auto fish, auto sell, rewards, travel, ESP, player tools and more. Free and keyless',
'Fight in a Town':'Anti knockback, anti stun, auto dodge, fast attack, auto aim head, anti lag, movement boost',
'Urban Reload':'Aimbot with FOV and wall check, player ESP, chams, car ESP, FOV changer, shift boost',
'Azure Latch':'Auto counter, auto position, anti counter, skill swap, ESP, crosshair, player tools',
'Tower Defense Simulator':'Smart auto farm: auto place and upgrade, auto join and rematch, best loadout per mode, boss prep, co-op party and auto claims',
'Forsaken':'Generator, player, visuals, aimbot and combat features',
'Ability Craft':'KillAura, AFK autofarm, auto upgrades and crafting, movement, ESP and visuals on the Zentynal UI'
};
// Used only if /api/games cannot be reached.
var FALLBACK=[['Ability Craft','100528969248837'],['Azure Latch','94647229517154'],['Beyond Nen','6016716328'],['Burn Every Pixel','80334177393114'],['Cast For Sea Monsters','92217196997060'],['Fight in a Town','8839087061'],['Fisch','16732694052'],['Forsaken','18687417158'],['Grow Wings','135213262003668'],['Half Punch','73547227876007'],['Practical Basketball','124235162470177','premium'],['Rob Rush','134478737307892'],['RoChess!','130878180532794'],['Snipe for Animals','134649509355224'],['The Forge','76558904092080'],['Throw Food For Animals','120219252362013'],['Tower Defense Simulator','3260590327'],['Urban Reload','84448037861644']].map(function(g){return {name:g[0],place_id:g[1],tier:g[2]||'free'}});
var FEATURED=['Practical Basketball','The Forge','Fisch','Tower Defense Simulator','Forsaken','Beyond Nen'];

function $(s,r){return (r||d).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

var toastT;
function toast(msg){var t=$('#toast');if(!t){t=d.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');d.body.appendChild(t)}t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show')},1800)}
function copyText(text,cb){
  function fb(){var a=d.createElement('textarea');a.value=text;a.setAttribute('readonly','');a.style.cssText='position:fixed;top:0;left:0;opacity:0';d.body.appendChild(a);a.focus();a.select();a.setSelectionRange(0,99999);var ok=false;try{ok=d.execCommand('copy')}catch(e){}d.body.removeChild(a);cb(ok)}
  if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(function(){cb(true)},fb)}else{fb()}
}
window.copyLoader=function(btn){
  var el=$('#loader');if(!el)return;
  copyText(el.textContent.trim(),function(ok){
    if(ok){toast('Loader copied');if(btn){btn.classList.add('ok');setTimeout(function(){btn.classList.remove('ok')},1600)}}
    else{toast('Press and hold the loader to copy');try{var r=d.createRange();r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}}
  });
};

// Nav
(function(){
  var top=$('.top'),b=$('.burger'),l=$('#links');
  if(top){var f=function(){top.classList.toggle('scrolled',window.scrollY>8)};f();addEventListener('scroll',f,{passive:true})}
  if(b&&l){b.addEventListener('click',function(){var o=l.classList.toggle('open');b.setAttribute('aria-expanded',o?'true':'false')});
    $$('a',l).forEach(function(a){a.addEventListener('click',function(){l.classList.remove('open');b.setAttribute('aria-expanded','false')})})}
})();

// Games data (live from the Worker, cached for a minute)
var gp=null;
function loadGames(){
  if(!gp){gp=fetch('/api/games',{headers:{accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){if(!j||!j.games||!j.games.length)throw 0;return j.games}).catch(function(){return FALLBACK})}
  return gp;
}
function card(g,tag){
  var desc=DESC[g.name]||'Loads automatically when you execute in this game.';
  var prem=g.tier==='premium';
  var open=tag==='a'?'<a class="game" href="/games?game='+encodeURIComponent(g.name)+'">':'<div class="game">';
  var close=tag==='a'?'</a>':'</div>';
  return open+'<span class="gi"><b>'+esc(g.name.charAt(0))+'</b><img src="/thumb/'+esc(g.place_id)+'" alt="" loading="lazy" width="56" height="56" onerror="this.remove()"></span>'+
    '<div class="gt"><strong>'+esc(g.name)+'</strong><span class="gd">'+esc(desc)+'</span></div>'+
    '<span class="tag '+(prem?'prem':'free')+'">'+(prem?'Premium':'Free')+'</span>'+close;
}

// Count-up numbers
function countTo(el,to){
  var from=parseInt(el.textContent,10)||0;if(from===to){el.textContent=to;return}
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){el.textContent=to;return}
  var t0=null;function step(t){if(!t0)t0=t;var p=Math.min((t-t0)/900,1),e=1-Math.pow(1-p,3);el.textContent=Math.round(from+(to-from)*e);if(p<1)requestAnimationFrame(step)}requestAnimationFrame(step);
}
var counters=$$('[data-count]');
if(counters.length){
  var seen=new WeakSet();
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!seen.has(e.target)){seen.add(e.target);io.unobserve(e.target);countTo(e.target,parseInt(e.target.getAttribute('data-count'),10)||0)}})},{threshold:.4}):null;
  counters.forEach(function(c){if(io){c.textContent='0';io.observe(c)}else c.textContent=c.getAttribute('data-count')});
}
function setGameTotal(n){
  $$('.game-total').forEach(function(el){el.setAttribute('data-count',n);if(typeof seen!=='undefined'&&seen.has(el))countTo(el,n);else if(!counters.length||!(el.hasAttribute('data-count')))el.textContent=n});
}

// Scroll reveal
(function(){
  var els=$$('.reveal');if(!els.length)return;
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
  var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}})},{threshold:.12});
  els.forEach(function(e){o.observe(e)});
})();

// Home: rotating game name + featured games
var rot=$('#rot-word'),feat=$('#featured');
if(rot||feat||$('.game-total')){
  loadGames().then(function(games){
    setGameTotal(games.length);
    if(rot){
      var names=games.map(function(g){return g.name}),i=0;rot.textContent=names[0];
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches){setInterval(function(){rot.classList.add('out');setTimeout(function(){i=(i+1)%names.length;rot.textContent=names[i];rot.classList.remove('out')},300)},2400)}
    }
    if(feat){
      var pick=[];FEATURED.forEach(function(n){games.forEach(function(g){if(g.name===n)pick.push(g)})});
      if(pick.length<6)games.forEach(function(g){if(pick.length<6&&pick.indexOf(g)<0)pick.push(g)});
      feat.innerHTML=pick.slice(0,6).map(function(g){return card(g,'a')}).join('');
    }
  });
}

// Games page: search + filter
var grid=$('#games-grid');
if(grid){
  var q=$('#game-search'),cnt=$('#game-count'),empty=$('#empty'),chips=$$('.chip'),all=[],f='all';
  var pre=new URLSearchParams(location.search).get('game');if(pre&&q)q.value=pre;
  function render(){
    var s=(q.value||'').trim().toLowerCase();
    var list=all.filter(function(g){return (f==='all'||(f==='premium'?g.tier==='premium':g.tier!=='premium'))&&(!s||g.name.toLowerCase().indexOf(s)>=0)});
    grid.innerHTML=list.map(function(g){return card(g,'div')}).join('');
    empty.hidden=list.length>0;
    cnt.textContent=list.length+(list.length===1?' game':' games')+(list.length!==all.length?' of '+all.length:'');
  }
  loadGames().then(function(g){all=g;setGameTotal(g.length);render()});
  q.addEventListener('input',render);
  chips.forEach(function(c){c.addEventListener('click',function(){chips.forEach(function(x){x.classList.remove('on')});c.classList.add('on');f=c.getAttribute('data-f');render()})});
}
})();
