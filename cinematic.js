/* Zentynal Hub — cinematic layer */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

  /* ---- Hero entrance ---- */
  function heroIn(){ document.body.classList.add('zc-hero-in'); }

  /* ---- Intro ---- */
  function intro(){
    var seen = false;
    try{ seen = sessionStorage.getItem('zc_intro') === '1'; }catch(e){}
    if(reduce || seen){ heroIn(); return; }
    try{ sessionStorage.setItem('zc_intro','1'); }catch(e){}
    var el = document.createElement('div');
    el.id = 'zc-intro';
    el.innerHTML = '<div class="glow"></div><div class="sweep"></div><div class="bar t"></div><div class="bar b"></div>' +
      '<div class="stack"><div class="kicker">A Zentynal production</div>' +
      '<div class="title">Zentynal <em>Hub</em></div>' +
      '<div class="tag">One loader. Every game.</div></div>' +
      '<button class="skip" type="button">Skip intro</button>';
    document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    var timers = [], finished = false;
    function at(ms,fn){ timers.push(setTimeout(fn,ms)); }
    function finish(){
      if(finished) return; finished = true;
      timers.forEach(clearTimeout);
      el.classList.add('done');
      document.documentElement.style.overflow = '';
      heroIn();
      setTimeout(function(){ el.remove(); },1000);
    }
    $('.skip',el).addEventListener('click',finish);
    document.addEventListener('keydown',function k(e){ if(e.key==='Escape'||e.key==='Enter'||e.key===' '){ finish(); document.removeEventListener('keydown',k);} });
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add('on'); }); });
    at(500,function(){ $('.kicker',el).classList.add('in'); });
    at(1100,function(){ $('.title',el).classList.add('in'); });
    at(3000,function(){ $('.tag',el).classList.add('in'); });
    at(4800,finish);
  }

  /* ---- Cursor-follow light on hero ---- */
  function heroLight(){
    var card = $('.hero-card'); if(!card || reduce) return;
    card.addEventListener('mousemove',function(e){
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');
      card.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');
    });
  }

  /* ---- Scroll reveal ---- */
  function reveal(){
    var items = $$('.stat,.step,.feat,.section h2,.section .tag-line,.section .row,.trailer');
    items.forEach(function(n){ n.classList.add('zc-reveal'); });
    if(!('IntersectionObserver' in window)){ items.forEach(function(n){ n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{threshold:.15});
    items.forEach(function(n){ io.observe(n); });
  }

  /* ---- Trailer ---- */
  function trailer(){
    var box = $('#zc-trailer'); if(!box) return;
    var scene = $('.scene',box), big = $('.big',box), small = $('.small',box), code = $('.code-line',box), prog = $('.prog',box);
    var scenes = [
      {big:'Another game.<br><em>Another script.</em>', small:'Sound familiar?', ms:3200},
      {big:'Not anymore.', small:'Introducing', ms:2600},
      {big:'One <em>loader.</em>', small:'Paste one line', code:'loadstring(game:HttpGet("...loader.lua"))()', ms:3400},
      {big:'Every game<br><em>you play.</em>', small:'Auto-detected. Always current.', ms:3400},
      {big:'Free 12-hour keys.', small:'Premium never expires', ms:3000},
      {big:'Zentynal <em>Hub</em>', small:'Get your key', ms:3600}
    ];
    var total = scenes.reduce(function(a,s){ return a+s.ms+600; },0);
    var running = false;
    function play(){
      if(running) return; running = true;
      box.classList.add('playing');
      var t0 = Date.now();
      var tick = setInterval(function(){ prog.style.width = Math.min(100,(Date.now()-t0)/total*100)+'%'; },80);
      var i = 0;
      (function next(){
        if(i >= scenes.length){
          clearInterval(tick); prog.style.width = '0';
          box.classList.remove('playing'); running = false;
          $('.play',box).lastChild.textContent = 'Watch again';
          return;
        }
        var s = scenes[i++];
        big.innerHTML = s.big; small.textContent = s.small; code.textContent = s.code || '';
        scene.classList.remove('show'); void scene.offsetWidth; scene.classList.add('show');
        setTimeout(function(){ scene.classList.remove('show'); setTimeout(next,600); }, s.ms);
      })();
    }
    $('.play',box).addEventListener('click',play);
  }

  document.addEventListener('DOMContentLoaded',function(){
    reveal(); heroLight(); trailer(); intro();
  });
})();
