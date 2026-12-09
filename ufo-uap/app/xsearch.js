/* Search every Korvix Prime archive at once: UFO/UAP Files + NASA + Snowden Archive (full text), USAID Files and ARTEX graphs (entities and source titles). */
(function(){
'use strict';
var K=window.KPSearch,esc=K.esc,$=function(i){return document.getElementById(i);};
var UFO=new K.Source({base:'ufo-uap/data/',kind:'page'}),SNO=new K.Source({base:'snowden-archive/',kind:'chunk'}),NAS=new K.Source({base:'nasa/data/',kind:'page'});
var NN={apollo11:'NASA: Apollo 11',apollo13:'NASA: Apollo 13',reports:'NASA: reports and studies',hubble:'NASA: Hubble images'};
var UN={australia:'UFO: Australia',brazil:'UFO: Brazil',canada:'UFO: Canada',denmark:'UFO: Denmark',france:'UFO: France',germany:'UFO: Germany',newzealand:'UFO: New Zealand',spain:'UFO: Spain',uk:'UFO: United Kingdom',usa:'UFO: United States',wargov:'War.gov PURSUE'},UC={australia:'#F5D76E',brazil:'#34D399',canada:'#FF6B8B',denmark:'#F0ABFC',france:'#FCA5A5',germany:'#D6D3D1',newzealand:'#7EE0A1',spain:'#FB923C',uk:'#818CF8',usa:'#5FD3EF',wargov:'#F55702'};
var GROUPS=[{k:'ufo',name:'UFO/UAP Files',href:'ufo-uap.html',color:'#5FD3EF'},{k:'nasa',name:'NASA',href:'nasa.html',color:'#F5D76E'},{k:'snowden',name:'Snowden Archive',href:'snowden-archive.html',color:'#C7B8FF'},
  {k:'usaid',name:'USAID Files',href:'usaid-files-graph.html',color:'#FFD166'},{k:'artex',name:'ARTEX graph',href:'artex-graph.html',color:'#FF9E6B'},{k:'guides',name:'Guides',href:'guides.html',color:'#7EE7B0'}];
var graphs={};function g(k,u){return graphs[k]||(graphs[k]=K.getJSON(u).catch(function(){return k==='guides'?[]:{nodes:[]};}));}
var seq=0,SHOW=8,open={};
function graphHits(k,u,P,linkBase){return g(k,u).then(function(G){var ts=P.words.concat.apply(P.words,P.phrases.map(function(p){return p.t;}));if(!ts.length)return [];
  var out=[],seen={};
  G.nodes.forEach(function(n){var hay=' '+K.fold([n.label,n.detail||''].join(' ')).replace(/[^a-z0-9]+/g,' ')+' ';
    if(ts.every(function(t){return hay.indexOf(' '+t)>=0;}))out.push({t:n.label,u:linkBase+'#node='+encodeURIComponent(n.id),sub:'Entity in the graph'+(n.docs?' · named in '+n.docs+' files':''),snip:n.detail?K.hilite(n.detail.slice(0,220),ts):''});
    (n.sources||[]).forEach(function(s){if(seen[s.u])return;var h=' '+K.fold(s.t).replace(/[^a-z0-9]+/g,' ')+' ';if(ts.every(function(t){return h.indexOf(' '+t)>=0;})){seen[s.u]=1;out.push({t:s.t,u:s.u,sub:'Source file cited in the graph',ext:1});}});});
  return out;});}
function guideHits(P){return g('guides','guides/data/index.json').then(function(G){var ts=P.words.concat.apply(P.words,P.phrases.map(function(p){return p.t;}));if(!ts.length||!G.map)return [];
  var out=[];G.forEach(function(n){var hay=' '+K.fold(n.t+' '+n.x).replace(/[^a-z0-9]+/g,' ')+' ';
    if(ts.every(function(t){return hay.indexOf(' '+t)>=0;})){var i=n.x.toLowerCase().indexOf(ts[0]);i=i<0?0:Math.max(0,i-90);
      out.push({t:n.t,u:n.u,sub:'Grok API walkthrough · '+n.c.replace(/^\d+\.\s*/,''),snip:K.hilite((i?'… ':'')+n.x.slice(i,i+220),ts)});}});
  return out;});}
function run(){var my=++seq,q=$('q').value.trim();history.replaceState(null,'',q?'#q='+encodeURIComponent(q):location.pathname);
  var box=$('xres');if(!q){box.innerHTML='';$('xcount').textContent='Type a word, name or "exact phrase" to search every archive on the site.';return;}
  $('xcount').textContent='Searching all archives…';
  var P=K.parse(q);
  Promise.all([UFO.search(q).catch(function(){return {hits:[],P:P};}),NAS.search(q).catch(function(){return {hits:[],P:P};}),SNO.search(q).catch(function(){return {hits:[],P:P};}),
    graphHits('usaid','usaid-files-graph/graph-public.json',P,'usaid-files-graph.html'),graphHits('artex','artex-graph/graph-public.json',P,'artex-graph.html'),guideHits(P)]).then(function(r){
    if(my!==seq)return;
    r[0].hits.sort(function(a,b){return b.s-a.s;});r[1].hits.sort(function(a,b){return b.s-a.s;});r[2].hits.sort(function(a,b){return b.s-a.s;});
    var counts=[r[0].hits.length,r[1].hits.length,r[2].hits.length,r[3].length,r[4].length,r[5].length],tot=counts.reduce(function(a,b){return a+b;},0);
    $('xcount').innerHTML=tot?'<strong>'+tot.toLocaleString('en-US')+'</strong> results for <strong>'+esc(q)+'</strong> across '+counts.filter(Boolean).length+' archive'+(counts.filter(Boolean).length>1?'s':'')+'.':'Nothing found for <strong>'+esc(q)+'</strong> in any archive.';
    var tabs=$('xtabs');tabs.innerHTML=GROUPS.map(function(G,i){return '<a class="chip'+(counts[i]?' on':'')+'" href="#x-'+G.k+'"><i style="background:'+G.color+'"></i>'+esc(G.name)+' <small>'+counts[i]+'</small></a>';}).join('');
    box.innerHTML='';
    GROUPS.forEach(function(G,gi){if(!counts[gi])return;var sec=document.createElement('section');sec.className='x-group';sec.id='x-'+G.k;
      var byc={};if(gi===0)r[0].hits.forEach(function(h){var c=UFO.docs[h.d].c;byc[c]=(byc[c]||0)+1;});
      sec.innerHTML='<h3><i style="display:inline-block;width:.7rem;height:.7rem;border-radius:50%;background:'+G.color+'"></i>'+esc(G.name)+' <span class="muted" style="font-size:.9rem;font-weight:400">'+counts[gi]+' result'+(counts[gi]>1?'s':'')+
        (gi===0?' · '+Object.keys(byc).map(function(c){return esc(UN[c])+' '+byc[c];}).join(' · '):'')+'</span></h3><ol class="u-res"></ol>';
      box.appendChild(sec);var ol=sec.querySelector('ol'),lim=open[G.k]?999:SHOW;
      if(gi<3){var S=gi===2?SNO:gi===1?NAS:UFO;r[gi].hits.slice(0,lim).forEach(function(h){var d=S.docs[h.d],li=document.createElement('li');li.className='u-hit';li.style.gridTemplateColumns='1fr';
          var href=gi===2?'snowden-archive/doc/'+encodeURIComponent(d.id)+'.html':(gi===1?'nasa':'ufo-uap')+'/doc.html?id='+encodeURIComponent(d.id)+'&q='+encodeURIComponent(q);
          var lab=gi===1?'<span class="u-badge" style="color:#F5D76E">'+esc(NN[d.c])+'</span>'+esc([d.y,d.p&&d.ty==='Document'?d.p+' pages':d.ty].filter(Boolean).join(' · ')):gi?'<span class="u-badge" style="color:#C7B8FF">Snowden Archive</span>'+esc([d.outlet,d.pub_date,d.pages?d.pages+' pages':''].filter(Boolean).join(' · ')):'<span class="u-badge" style="color:'+UC[d.c]+'">'+esc(UN[d.c])+'</span>'+esc([d.ag,d.y,d.p?d.p+' pages':''].filter(Boolean).join(' · '));
          li.innerHTML='<div><a class="u-title" href="'+href+'">'+esc(d.t||d.title)+'</a><div class="u-sub">'+lab+'</div><p class="u-snip"></p></div>';ol.appendChild(li);
          S.snippet(h,r[gi].P).then(function(s){li.querySelector('.u-snip').innerHTML=s.html;if(gi<2&&s.unit!=null){li.querySelector('.u-title').href=href+'&p='+(s.unit+1);if(d.p>1)li.querySelector('.u-snip').insertAdjacentHTML('beforeend',' <a class="u-pg" href="'+href+'&p='+(s.unit+1)+'">p. '+(s.unit+1)+' →</a>');}});});}
      else r[gi].slice(0,lim).forEach(function(h){var li=document.createElement('li');li.className='u-hit';li.style.gridTemplateColumns='1fr';
          li.innerHTML='<div><a class="u-title" href="'+esc(h.u)+'"'+(h.ext?' rel="noopener noreferrer" target="_blank"':'')+'>'+esc(h.t)+'</a><div class="u-sub"><span class="u-badge" style="color:'+G.color+'">'+esc(G.name)+'</span>'+esc(h.sub)+'</div><p class="u-snip">'+(h.snip||'')+'</p></div>';ol.appendChild(li);});
      if(counts[gi]>lim){var b=document.createElement('button');b.type='button';b.className='chip x-more';b.textContent='Show all '+counts[gi]+' '+G.name+' results';b.onclick=function(){open[G.k]=1;run();};sec.appendChild(b);}
      sec.insertAdjacentHTML('beforeend','<p class="u-help"><a href="'+G.href+(gi<3?'#q='+encodeURIComponent(q):'')+'">Open '+esc(G.name)+' →</a></p>');});
  });}
var m=location.hash.match(/q=([^&]+)/);if(m)$('q').value=decodeURIComponent(m[1]);
var tm;$('q').addEventListener('input',function(){clearTimeout(tm);open={};tm=setTimeout(run,300);});
document.querySelectorAll('[data-try]').forEach(function(b){b.onclick=function(){$('q').value=b.getAttribute('data-try');open={};run();};});
window.addEventListener('hashchange',function(){var m=location.hash.match(/q=([^&]+)/);if(m&&decodeURIComponent(m[1])!==$('q').value){$('q').value=decodeURIComponent(m[1]);open={};run();}});
Promise.all([UFO.load(),NAS.load().catch(function(){}),SNO.load().catch(function(){})]).then(run);
})();
