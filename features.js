(function(){
'use strict';
var d=document,$=function(s){return d.querySelector(s)};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var root=$('#fx');if(!root)return;
var sel=$('#fx-game'),rail=$('#fx-rail'),cols=$('#fx-cols'),crumb=$('#fx-crumb'),q=$('#fx-q'),meta=$('#fx-meta'),ban=$('#fx-ban'),ic=$('#fx-ic'),note=$('#fx-note');
var data=[],game=null,tab=0;
function thumb(g,box,letter){box.innerHTML=(letter?'<b>'+esc(g.name.charAt(0))+'</b>':esc(g.name.charAt(0)))+'<img src="/thumb/'+esc(g.place_id)+'" alt="" onerror="this.remove()">'}
function pick(i){
  game=data[i];tab=0;sel.value=i;
  var url=new URL(location.href);url.searchParams.set('game',game.name);history.replaceState(null,'',url);
  thumb(game,ic,false);thumb(game,ban,true);
  var tabs=game.tabs.length;
  meta.innerHTML='<strong>'+game.count+'</strong> features · <strong>'+tabs+'</strong> '+(tabs===1?'tab':'tabs')+(game.premium?' · <strong style="color:var(--accent)">Premium</strong>':'');
  note.textContent=game.summary?'Highlights from the game description. Open the hub in-game to see every option.':'Pulled from the live script. Options may grow as the script updates.';
  q.value='';renderRail();renderBody();
}
function renderRail(){
  rail.innerHTML='<div class="fx-brand"><b>Zentynal Hub</b><span>'+(game.premium?'Premium':'Free')+'</span></div>'+game.tabs.map(function(t,i){
    var n=t.sections.reduce(function(a,s){return a+s.items.length},0);
    return '<button class="fx-tab'+(i===tab?' on':'')+'" data-i="'+i+'" type="button">'+esc(t.name)+'<i>'+n+'</i></button>'}).join('');
}
function item(it){return '<div class="fx-it">'+esc(it)+'</div>'}
function renderBody(){
  var s=(q.value||'').trim().toLowerCase(),t=game.tabs[tab],list;
  if(!t){crumb.innerHTML='Zentynal Hub';cols.innerHTML='<div class="fx-empty">The feature list for this game is inside the hub. Execute the loader in-game to see it.</div>';return}
  if(s){crumb.innerHTML='Zentynal Hub <span>› Search</span>';list=[];
    game.tabs.forEach(function(tt){tt.sections.forEach(function(sec){var its=sec.items.filter(function(x){return x.toLowerCase().indexOf(s)>=0});if(its.length)list.push({name:tt.name+' · '+sec.name,items:its})})});
  }else{crumb.innerHTML='Zentynal Hub <span>› '+esc(t.name)+'</span>';list=t.sections}
  cols.innerHTML=list.map(function(sec){return '<div class="fx-sec"><h4>'+esc(sec.name)+'<span>'+sec.items.length+'</span></h4>'+sec.items.map(item).join('')+'</div>'}).join('')||'<div class="fx-empty">No features match "'+esc(q.value)+'".</div>';
}
rail.addEventListener('click',function(e){var b=e.target.closest('.fx-tab');if(!b)return;tab=+b.getAttribute('data-i');q.value='';renderRail();renderBody()});
sel.addEventListener('change',function(){pick(+sel.value)});
q.addEventListener('input',renderBody);
fetch('/features-data.json').then(function(r){return r.json()}).then(function(j){
  data=j.sort(function(a,b){return a.name.localeCompare(b.name)});
  sel.innerHTML=data.map(function(g,i){return '<option value="'+i+'">'+esc(g.name)+'</option>'}).join('');
  var want=new URLSearchParams(location.search).get('game'),i=0;
  if(want)data.forEach(function(g,k){if(g.name.toLowerCase()===want.toLowerCase())i=k});
  pick(i);
}).catch(function(){cols.innerHTML='<div class="fx-empty">Could not load the feature list. Try refreshing.</div>'});
})();
