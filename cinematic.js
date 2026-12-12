/* Zentynal Hub — cinematic layer */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

  function heroIn(){ document.body.classList.add('zc-hero-in'); }

  /* ---- Intro (plays once per session, home only) ---- */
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

  function heroLight(){
    var card = $('.hero-card'); if(!card || reduce) return;
    card.addEventListener('mousemove',function(e){
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');
      card.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');
    });
  }

  function reveal(){
    var items = $$('.stat,.step,.feat,.section h2,.section .tag-line,.section .row,.trailer,.gp');
    items.forEach(function(n){ n.classList.add('zc-reveal'); });
    if(!('IntersectionObserver' in window)){ items.forEach(function(n){ n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{threshold:.15});
    items.forEach(function(n){ io.observe(n); });
  }

  /* ---- Synthesized trailer score (no audio files) ---- */
  var AC = null, master = null, nodes = [], sndOn = true;
  function audioStart(){
    if(!sndOn) return;
    try{
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if(AC.state === 'suspended') AC.resume();
      master = AC.createGain(); master.gain.value = 0; master.connect(AC.destination);
      master.gain.linearRampToValueAtTime(.45, AC.currentTime + 1.5);
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.connect(master);
      var g = AC.createGain(); g.gain.value = .5; g.connect(lp);
      [[55,'sawtooth'],[55.6,'sawtooth'],[27.5,'sine']].forEach(function(p){
        var o = AC.createOscillator(); o.type = p[1]; o.frequency.value = p[0]; o.connect(g); o.start(); nodes.push(o);
      });
    }catch(e){ AC = null; }
  }
  function audioHit(){
    if(!AC || !sndOn || !master) return;
    var t = AC.currentTime;
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110,t); o.frequency.exponentialRampToValueAtTime(34,t+.7);
    g.gain.setValueAtTime(.9,t); g.gain.exponentialRampToValueAtTime(.001,t+.9);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+1);
    var len = AC.sampleRate * .9, buf = AC.createBuffer(1,len,AC.sampleRate), d = buf.getChannelData(0);
    for(var i=0;i<len;i++) d[i] = Math.random()*2-1;
    var n = AC.createBufferSource(); n.buffer = buf;
    var bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(200,t); bp.frequency.exponentialRampToValueAtTime(2400,t+.8);
    var ng = AC.createGain(); ng.gain.setValueAtTime(.0001,t); ng.gain.linearRampToValueAtTime(.18,t+.4); ng.gain.exponentialRampToValueAtTime(.001,t+.9);
    n.connect(bp); bp.connect(ng); ng.connect(master); n.start(t);
  }
  function audioStop(){
    if(!AC || !master) return;
    var m = master, ns = nodes; nodes = [];
    m.gain.cancelScheduledValues(AC.currentTime);
    m.gain.setValueAtTime(m.gain.value, AC.currentTime);
    m.gain.linearRampToValueAtTime(0, AC.currentTime + .8);
    setTimeout(function(){ ns.forEach(function(o){ try{o.stop()}catch(e){} }); },1000);
  }

  /* ---- Trailer ---- */
  function trailer(){
    var box = $('#zc-trailer'); if(!box) return;
    var scene = $('.scene',box), big = $('.big',box), small = $('.small',box), code = $('.code-line',box), prog = $('.prog',box), snd = $('.snd',box);
    var games = ['Beyond Nen','The Forge','Fisch','Half Punch','RoChess!','Grow Wings','Burn Every Pixel','Cast For Sea Monsters','Practical Basketball'];
    var scenes = [
      {big:'Another game.<br><em>Another script.</em>', small:'Sound familiar?', ms:3200},
      {big:'Not anymore.', small:'Introducing', ms:2600},
      {big:'One <em>loader.</em>', small:'Paste one line', code:'loadstring(game:HttpGet("...loader.lua"))()', ms:3400},
      {ticker:true, small:'Auto-detected. Always current.', ms:4200},
      {big:'Free 12-hour keys.', small:'Premium never expires', ms:3000},
      {big:'Zentynal <em>Hub</em>', small:'Get your key', ms:3600}
    ];
    var total = scenes.reduce(function(a,s){ return a+s.ms+600; },0);
    var running = false;
    snd.addEventListener('click',function(){
      sndOn = !sndOn;
      snd.textContent = sndOn ? 'Sound on' : 'Sound off';
      if(AC && master){ master.gain.cancelScheduledValues(AC.currentTime); master.gain.setValueAtTime(sndOn?.45:0, AC.currentTime); }
    });
    function play(){
      if(running) return; running = true;
      box.classList.add('playing');
      audioStart();
      var t0 = Date.now();
      var tick = setInterval(function(){ prog.style.width = Math.min(100,(Date.now()-t0)/total*100)+'%'; },80);
      var i = 0, tk = null;
      (function next(){
        if(tk){ clearInterval(tk); tk = null; }
        if(i >= scenes.length){
          clearInterval(tick); prog.style.width = '0';
          box.classList.remove('playing'); running = false;
          $('.play',box).lastChild.textContent = 'Watch again';
          audioStop();
          return;
        }
        var s = scenes[i++];
        big.classList.toggle('tick', !!s.ticker);
        if(s.ticker){
          var g = 0; big.innerHTML = '<em>'+games[0]+'</em>';
          tk = setInterval(function(){ g = (g+1)%games.length; big.innerHTML = '<em>'+games[g]+'</em>'; },420);
        } else { big.innerHTML = s.big; }
        small.textContent = s.small; code.textContent = s.code || '';
        scene.classList.remove('show'); void scene.offsetWidth; scene.classList.add('show');
        audioHit();
        setTimeout(function(){ scene.classList.remove('show'); setTimeout(next,600); }, s.ms);
      })();
    }
    $('.play',box).addEventListener('click',play);
  }

  /* ---- In-game preview (illustrative mock, no real game footage) ---- */
  function preview(){
    var box = $('#zc-preview'); if(!box) return;
    var code = $('.gp-code',box), run = $('.gp-run',box), key = $('.gp-key',box), inp = $('.gp-input',box), st = $('.gp-status',box),
        menu = $('.gp-menu',box), rows = $$('.gp-row',box), log = $('.gp-log',box), btn = $('.gp-play',box);
    var busy = false;
    function typeInto(el,text,speed,done){ var i=0; (function n(){ el.textContent = text.slice(0,++i); if(i<text.length) setTimeout(n,speed); else if(done) done(); })(); }
    function logLine(t){ var d = document.createElement('div'); d.textContent = t; log.appendChild(d); }
    function go(){
      if(busy) return; busy = true;
      box.classList.add('playing'); box.classList.remove('esp');
      key.classList.remove('on'); menu.classList.remove('on');
      rows.forEach(function(r){ r.classList.remove('on'); });
      log.innerHTML = ''; code.textContent = ''; inp.textContent = ''; st.textContent = ''; st.className = 'gp-status';
      typeInto(code,'loadstring(game:HttpGet("https://raw.githubusercontent.com/.../loader.lua"))()',24,function(){
        setTimeout(function(){
          run.classList.add('hit'); setTimeout(function(){ run.classList.remove('hit'); },250);
          logLine('[Zentynal] loader executed');
          setTimeout(function(){
            key.classList.add('on');
            typeInto(inp,'ZENT-XXXXX-XXXXX-XXXXX',55,function(){
              st.textContent = 'Checking key...';
              setTimeout(function(){
                st.textContent = 'Key valid \u2014 12h left'; st.className = 'gp-status ok';
                logLine('[Zentynal] key accepted');
                setTimeout(function(){
                  key.classList.remove('on');
                  logLine('[Zentynal] game detected: Beyond Nen');
                  menu.classList.add('on');
                  var i = 0;
                  (function t(){
                    if(i < rows.length){
                      var r = rows[i++]; r.classList.add('on');
                      if(r.getAttribute('data-esp')) box.classList.add('esp');
                      logLine('[Zentynal] '+r.getAttribute('data-n')+' enabled');
                      setTimeout(t,650);
                    } else {
                      busy = false; box.classList.remove('playing');
                      btn.lastChild.textContent = 'Replay';
                    }
                  })();
                },1100);
              },1000);
            });
          },700);
        },500);
      });
    }
    btn.addEventListener('click',go);
  }

  document.addEventListener('DOMContentLoaded',function(){
    reveal(); heroLight(); trailer(); preview(); intro();
  });
})();
