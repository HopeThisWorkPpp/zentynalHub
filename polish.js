/* Zentynal Hub — polish layer: progress bar, back-to-top, nav auto-hide, card spotlight/tilt,
   hero particles, game marquee, copy confetti, keyboard shortcuts. Loaded by site.js. */
(function(){var s=document.createElement('script');s.src='/extras.js';s.defer=true;document.head.appendChild(s)})();
(function(){
'use strict';
var d=document;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(s,r){return (r||d).querySelector(s)}
function ready(fn){if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',fn);else fn()}

ready(function(){
  scrollUi();
  cards();
  particles();
  marquee();
  confetti();
  shortcuts();
});

/* Scroll progress + back-to-top + nav auto-hide (one rAF-throttled handler) */
function scrollUi(){
  var bar=d.createElement('div');bar.className='zp-progress';bar.setAttribute('aria-hidden','true');d.body.appendChild(bar);
  var up=d.createElement('button');up.type='button';up.className='zp-top';up.setAttribute('aria-label','Back to top');
  up.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  d.body.appendChild(up);
  up.addEventListener('click',function(){window.scrollTo({top:0,behavior:reduce?'auto':'smooth'})});
  var top=$('.top'),links=$('#links'),last=window.scrollY||0,tick=false;
  function update(){
    tick=false;
    var y=window.scrollY||0,h=d.documentElement.scrollHeight-window.innerHeight;
    bar.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')';
    up.classList.toggle('show',y>600);
    if(top){
      var menuOpen=links&&links.classList.contains('open');
      if(y>320&&y>last+6&&!menuOpen)top.classList.add('zp-hide');
      else if(y<last-6||y<=320||menuOpen)top.classList.remove('zp-hide');
    }
    last=y;
  }
  window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(update)}},{passive:true});
  window.addEventListener('resize',update);
  update();
}

/* Cursor spotlight on all cards, 3D tilt on non-stat cards (mouse/trackpad only) */
function cards(){
  if(!(window.matchMedia&&matchMedia('(hover: hover) and (pointer: fine)').matches))return;
  var SEL='.feat,.s3,.game,.plan,.stat',TILT='.feat,.s3,.game,.plan';
  d.addEventListener('pointermove',function(e){
    var c=e.target.closest&&e.target.closest(SEL);if(!c)return;
    var r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    c.style.setProperty('--mx',x+'px');c.style.setProperty('--my',y+'px');
    if(!reduce&&c.matches(TILT)){
      c.style.setProperty('--rx',((.5-y/r.height)*6).toFixed(2)+'deg');
      c.style.setProperty('--ry',((x/r.width-.5)*8).toFixed(2)+'deg');
    }
  },{passive:true});
  d.addEventListener('pointerout',function(e){
    var c=e.target.closest&&e.target.closest(TILT);
    if(c&&!c.contains(e.relatedTarget)){c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg')}
  });
}

/* Floating dust particles behind the hero (pauses off-screen / hidden tab) */
function particles(){
  var hero=$('.hero');if(!hero||reduce)return;
  var cv=d.createElement('canvas');cv.className='zp-particles';cv.setAttribute('aria-hidden','true');
  hero.insertBefore(cv,hero.firstChild);
  var ctx=cv.getContext('2d');if(!ctx)return;
  var dpr=Math.min(window.devicePixelRatio||1,2),w=0,h=0,ps=[],raf=0,visible=true;
  function mk(init){return {x:Math.random()*w,y:init?Math.random()*h:h+10,r:Math.random()*1.6+.4,vx:(Math.random()-.5)*.15,vy:-(Math.random()*.25+.08),a:Math.random()*6.283,s:Math.random()*.02+.005}}
  function size(){
    w=hero.clientWidth;h=hero.clientHeight;cv.width=w*dpr;cv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    var n=Math.round(Math.min(70,w/18));ps=[];for(var i=0;i<n;i++)ps.push(mk(true));
  }
  function frame(){
    ctx.clearRect(0,0,w,h);
    for(var i=0;i<ps.length;i++){
      var p=ps[i];p.x+=p.vx;p.y+=p.vy;p.a+=p.s;
      if(p.y<-10||p.x<-10||p.x>w+10)ps[i]=p=mk(false);
      ctx.fillStyle='rgba(231,222,209,'+(.15+.35*(Math.sin(p.a)+1)/2).toFixed(3)+')';
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();
    }
    raf=requestAnimationFrame(frame);
  }
  function start(){if(!raf&&visible&&!d.hidden)raf=requestAnimationFrame(frame)}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
  size();start();
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(size,150)});
  d.addEventListener('visibilitychange',function(){d.hidden?stop():start()});
  if('IntersectionObserver' in window){new IntersectionObserver(function(es){visible=es[0].isIntersecting;visible?start():stop()}).observe(hero)}
}

/* Scrolling strip of supported games under the home stats */
function marquee(){
  var stats=$('.stats');if(!stats)return;
  var fallback=['Ability Craft','Azure Latch','Beyond Nen','Burn Every Pixel','Cast For Sea Monsters','Fight in a Town','Fisch','Forsaken','Grow Wings','Half Punch','Practical Basketball','Rob Rush','RoChess!','Snipe for Animals','The Forge','Throw Food For Animals','Tower Defense Simulator','Urban Reload'];
  function build(names){
    if(!names||!names.length)names=fallback;
    var wrap=d.createElement('div');wrap.className='zp-marquee';wrap.setAttribute('aria-hidden','true');
    var track=d.createElement('div');track.className='zp-track';
    for(var k=0;k<2;k++)names.forEach(function(n){var s=d.createElement('span');s.textContent=n;track.appendChild(s)});
    wrap.appendChild(track);stats.parentNode.insertBefore(wrap,stats.nextSibling);
  }
  fetch('/api/games',{headers:{accept:'application/json'}})
    .then(function(r){if(!r.ok)throw 0;return r.json()})
    .then(function(j){return (j.games||[]).map(function(g){return g.name})})
    .catch(function(){return fallback})
    .then(build);
}

/* Confetti burst when the loader is copied */
function confetti(){
  if(reduce)return;
  d.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.loader .icon-btn[aria-label="Copy loader"]');if(!b)return;
    var r=b.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2);
  });
  function burst(x,y){
    var cv=d.createElement('canvas');cv.className='zp-confetti';cv.setAttribute('aria-hidden','true');
    cv.width=window.innerWidth;cv.height=window.innerHeight;d.body.appendChild(cv);
    var c=cv.getContext('2d'),cols=['#e7ded1','#73efa4','#f4f1ec','#d0cac1'],ps=[];
    for(var i=0;i<38;i++){var a=Math.random()*6.283,s=Math.random()*5+2;ps.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-3,r:Math.random()*3+2,c:cols[i%cols.length],l:1})}
    (function f(){
      c.clearRect(0,0,cv.width,cv.height);var alive=false;
      ps.forEach(function(p){
        p.vy+=.18;p.x+=p.vx;p.y+=p.vy;p.vx*=.99;p.l-=.017;
        if(p.l>0){alive=true;c.globalAlpha=Math.max(p.l,0);c.fillStyle=p.c;c.fillRect(p.x,p.y,p.r*1.6,p.r)}
      });
      if(alive)requestAnimationFrame(f);else cv.remove();
    })();
  }
}

/* Keyboard shortcuts: "/" focuses game search */
function shortcuts(){
  d.addEventListener('keydown',function(e){
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey)return;
    var t=e.target,tag=t&&t.tagName;
    if(tag==='INPUT'||tag==='TEXTAREA'||(t&&t.isContentEditable))return;
    var s=$('#game-search');if(s){e.preventDefault();s.focus();s.select()}
  });
}
})();
