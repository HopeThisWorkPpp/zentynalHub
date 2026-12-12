/* Zentynal UI replica animation: cursor clicks through the executor and the hub */
(function(){
  var root=document.getElementById('zu'); if(!root) return;
  var q=function(s){return root.querySelector(s)}, qa=function(s){return [].slice.call(root.querySelectorAll(s))};
  var cur=q('.zu-cur'),win=q('.zu-win'),exec=q('.zu-exec'),ec=q('.zu-ec'),runb=q('.zu-eb .run'),ind=q('.zu-ind'),
      tabs=qa('.zu-tab'),pages=qa('.zu-page'),toast=q('.zu-toast'),btn=q('.zu-play'),cap=q('.zu-cap'),sub=q('.zu-top small');
  var token=0, CODE='loadstring(game:HttpGet("https://raw.githubusercontent.com/HopeThisWorkPpp/Beyond-nen/main/loader.lua"))()';
  function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
  function alive(t){ if(t!==token) throw 0; }
  function mv(el){var r=root.getBoundingClientRect(),e=el.getBoundingClientRect();cur.style.left=(e.left-r.left+e.width/2-4)+'px';cur.style.top=(e.top-r.top+e.height/2-3)+'px';}
  async function click(el,t,fn){mv(el);await sleep(850);alive(t);cur.classList.add('press');el.classList.add('hit');if(fn)fn();await sleep(220);cur.classList.remove('press');el.classList.remove('hit');await sleep(250);alive(t);}
  function say(m){var d=document.createElement('div');d.textContent=m;toast.appendChild(d);setTimeout(function(){d.remove()},2800);}
  function mode(g){tabs.forEach(function(t){var show=g?!!t.dataset.g:!t.dataset.g;t.style.display=show?'':'none';});}
  function goTab(name){var i=0,n=0;tabs.forEach(function(t){if(t.style.display==='none')return;var on=t.dataset.t===name;t.classList.toggle('on',on);if(on)i=n;n++;});
    ind.style.top=(10+i*34)+'px';pages.forEach(function(p){p.classList.toggle('on',p.dataset.p===name)});}
  function reset(){cur.style.opacity=0;win.classList.remove('on');exec.classList.remove('off');root.classList.remove('esp');
    ec.innerHTML='<span class="c"></span>';runb.classList.remove('run');toast.innerHTML='';sub.textContent='';cap.textContent='1 · Execute';
    qa('.zu-row').forEach(function(r){r.classList.remove('on')});qa('.zu-sl i').forEach(function(i){i.style.width='20%'});qa('.zu-val').forEach(function(v){v.textContent='20'});
    var l=q('.zu-load');l.classList.remove('on');l.firstChild.style.transition='none';l.firstChild.style.width='0';mode(false);goTab('home');
    cur.style.left='50%';cur.style.top='85%';}
  async function type(t,s){for(var i=1;i<=s.length;i++){ec.innerHTML=s.slice(0,i).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'<span class="c"></span>';await sleep(14);alive(t);}}
  async function play(){
    var t=++token; root.classList.add('run'); reset(); cur.style.opacity=1;
    try{
      await sleep(500);alive(t);
      await type(t,CODE); runb.classList.add('run'); await sleep(300);
      await click(runb,t); cap.textContent='2 · Hub loads';
      exec.classList.add('off'); await sleep(500); win.classList.add('on'); sub.textContent='Hub'; say('Zentynal loaded'); await sleep(1700);alive(t);
      cap.textContent='3 · Pick a game';
      await click(q('[data-t=games]'),t,function(){goTab('games')}); await sleep(700);alive(t);
      await click(q('.zu-game'),t,function(){q('.zu-load').classList.add('on');q('.zu-load i').style.transition='width 1.2s ease';q('.zu-load i').style.width='100%';});
      say('Loading Beyond Nen…'); await sleep(1500);alive(t);
      sub.textContent='Beyond Nen'; mode(true); cap.textContent='4 · Script running';
      goTab('farm'); say('Game detected: Beyond Nen'); await sleep(900);alive(t);
      var rows=qa('[data-p=farm] .zu-row');
      await click(rows[0],t,function(){rows[0].classList.add('on');say('Auto Farm enabled')});
      await click(q('.zu-sl'),t,function(){q('.zu-sl i').style.width='70%';q('.zu-val').textContent='70'}); await sleep(700);alive(t);
      await click(rows[2],t,function(){rows[2].classList.add('on');say('Auto Quests enabled')});
      await click(q('[data-t=esp]'),t,function(){goTab('esp')});
      var er=qa('[data-p=esp] .zu-row');
      await click(er[0],t,function(){er[0].classList.add('on');root.classList.add('esp');say('ESP enabled')});
      await sleep(1800);alive(t);
      cur.style.opacity=0; cap.textContent='';
    }catch(e){ if(e!==0) throw e; return; }
    root.classList.remove('run'); btn.lastChild.textContent='Replay';
  }
  btn.addEventListener('click',play);
  reset();
})();
