(function(){
'use strict';
var COL={person:'#F55702',org:'#5FD3EF',place:'#7EE0A1',aircraft:'#FFD166'};
var DSCOL=['#1f6f8b','#2a8aa8','#35a3c4','#45bcdc','#5FD3EF','#7EE0A1','#a3e7b6','#FFD166','#F5A623','#F57A02','#F55702','#c94400'];
var D,E=[],byId={},mode='doc',view='orbit',sel=null,pair=null,typeOn={person:1,org:1,place:1,aircraft:1};
var stage=document.getElementById('stage'),panel=document.getElementById('panel'),hint=document.getElementById('hint');
var NS='http://www.w3.org/2000/svg';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function fmt(n){return Number(n).toLocaleString('en-US');}
function pk(a,b){return a<b?a+'|'+b:b+'|'+a;}
function P(a,b){return D.pairs[pk(a.i,b.i)];}
function cnt(a,b){var p=P(a,b);return p?(mode==='doc'?p[0]:p[1]):0;}
function pdf(e){var d=D.docs[e];return 'https://www.justice.gov/epstein/files/DataSet%20'+d[0]+'/'+e+'.pdf';}
function el(t,a,p){var n=document.createElementNS(NS,t);for(var k in a)n.setAttribute(k,a[k]);if(p)p.appendChild(n);return n;}
function svg(w,h){stage.innerHTML='';var s=el('svg',{viewBox:'0 0 '+w+' '+h,role:'img'});stage.appendChild(s);var tip=document.createElement('div');tip.className='xr-tip';stage.appendChild(tip);s._tip=tip;return s;}
function tipOn(s,ev,html){var t=s._tip,r=stage.getBoundingClientRect();t.innerHTML=html;t.style.display='block';t.style.left=Math.min(ev.clientX-r.left+12,r.width-290)+'px';t.style.top=(ev.clientY-r.top+12)+'px';}
function tipOff(s){s._tip.style.display='none';}
function vis(e){return typeOn[e.type];}
function partners(a){return E.filter(function(b){return b!==a&&vis(b)&&cnt(a,b)>0;}).sort(function(x,y){return cnt(a,y)-cnt(a,x);});}
/* ---------- composition strip ---------- */
function drawDS(){
  var tot=D.corpus.pages,h='<div class="bar">';
  D.datasets.forEach(function(d,i){var w=Math.max(d.pages/tot*100,.35);h+='<a class="seg" style="width:'+w+'%;background:'+DSCOL[i]+'" href="'+esc(d.url)+'" rel="noopener noreferrer" title="Data Set '+d.dataset+': '+fmt(d.docs)+' PDFs, '+fmt(d.pages)+' pages ('+d.first+' to '+d.last+')">'+(w>6?'DS '+d.dataset:'')+'</a>';});
  h+='</div><div class="cap"><span>DOJ Data Sets 1 to 12, sized by page count: '+fmt(D.corpus.docs)+' PDFs, '+fmt(D.corpus.pages)+' pages. Data Sets 1 to 8 are under 1.5% of pages; hover or tap a segment for its numbers.</span><span>Counts as indexed by epstein-data.com, '+esc(D.as_of)+'. Source: <a href="'+esc(D.corpus.url)+'" rel="noopener noreferrer">justice.gov/epstein</a></span></div>';
  document.getElementById('ds').innerHTML=h;
}
/* ---------- orbit ---------- */
function orbit(){
  var W=980,H=980,cx=W/2,cy=H/2+12,s=svg(W,H),a=sel,ps=partners(a);
  hint.textContent='Closer and bigger = more shared documents. Click a dot to see the shared files; use “Center on” to pivot.';
  var max=ps.length?cnt(a,ps[0]):1,types=['person','org','place','aircraft'].filter(function(t){return typeOn[t];});
  var order=[];types.forEach(function(t){ps.filter(function(b){return b.type===t;}).sort(function(x,y){return x.label<y.label?-1:1;}).forEach(function(b){order.push(b);});order.push(null);});
  if(order.length)order.pop();
  var n=order.length||1,R0=80,R1=262,RL=280;
  [R0,(R0+R1)/2,R1].forEach(function(r){el('circle',{cx:cx,cy:cy,r:r,fill:'none',stroke:'rgba(148,170,200,.09)','stroke-dasharray':'2 4'},s);});
  var pos=[];
  order.forEach(function(b,k){if(!b)return;var th=-Math.PI/2+2*Math.PI*(k+.5)/n,c=cnt(a,b),rr=R1-(R1-R0)*Math.log(c+1)/Math.log(max+1);pos.push({b:b,x:cx+Math.cos(th)*rr,y:cy+Math.sin(th)*rr,c:c,th:th});});
  pos.forEach(function(p){el('line',{x1:cx,y1:cy,x2:p.x,y2:p.y,stroke:COL[p.b.type],'stroke-opacity':pair===p.b?.95:.15+.55*p.c/max,'stroke-width':pair===p.b?2.5:.5+3.2*Math.log(p.c+1)/Math.log(max+1)},s);
    el('line',{x1:p.x,y1:p.y,x2:cx+Math.cos(p.th)*RL,y2:cy+Math.sin(p.th)*RL,stroke:'rgba(148,170,200,.12)'},s);});
  pos.forEach(function(p){var g=el('g',{class:'hit',tabindex:0},s),rad=3.5+10*Math.sqrt(p.c/max);
    el('circle',{cx:p.x,cy:p.y,r:rad,fill:COL[p.b.type],stroke:pair===p.b?'#fff':'rgba(2,5,14,.85)','stroke-width':pair===p.b?2:1},g);
    var deg=p.th*180/Math.PI,flip=Math.cos(p.th)<0,lx=cx+Math.cos(p.th)*(RL+4),ly=cy+Math.sin(p.th)*(RL+4);
    var t=el('text',{x:lx,y:ly,'font-size':11.5,'dominant-baseline':'middle','text-anchor':flip?'end':'start',transform:'rotate('+(flip?deg+180:deg)+' '+lx+' '+ly+')',fill:pair===p.b?'#fff':'#C9D2DE'},g);t.textContent=p.b.label+'  '+fmt(p.c);
    g.addEventListener('click',function(){showPair(a,p.b);});
    g.addEventListener('keydown',function(ev){if(ev.key==='Enter')showPair(a,p.b);});
    g.addEventListener('mousemove',function(ev){tipOn(s,ev,'<b>'+esc(a.label)+'</b> + <b>'+esc(p.b.label)+'</b><br>'+fmt(p.c)+' '+(mode==='doc'?'documents':'documents with both on one page'));});
    g.addEventListener('mouseleave',function(){tipOff(s);});});
  var g=el('g',{class:'hit'},s);
  el('circle',{cx:cx,cy:cy,r:40,fill:'rgba(2,5,14,.92)',stroke:COL[a.type],'stroke-width':2.5},g);
  el('circle',{cx:cx,cy:cy,r:49,fill:'none',stroke:COL[a.type],'stroke-opacity':.3},g);
  var t2=el('text',{x:cx,y:cy-4,'text-anchor':'middle','font-size':13,'font-family':'JetBrains Mono,monospace',fill:COL[a.type]},g);t2.textContent=fmt(a.docs);
  var t4=el('text',{x:cx,y:cy+12,'text-anchor':'middle','font-size':9.5,fill:'#8B97A8'},g);t4.textContent='documents';
  var t=el('text',{x:24,y:34,'font-size':18,'font-weight':700,fill:'#fff'},s);t.textContent=a.label;
  var t3=el('text',{x:24,y:54,'font-size':12,fill:'#8B97A8'},s);t3.textContent=ps.length+' co-mentioned entities · '+(mode==='doc'?'same document':'same page');
  var lx=W-24,ly=30;types.forEach(function(tp){var tt=el('text',{x:lx,y:ly,'text-anchor':'end','font-size':11,fill:COL[tp]},s);tt.textContent='● '+D.types[tp];ly+=16;});
  g.addEventListener('click',function(){pair=null;showEnt(a);draw();});
}
/* ---------- matrix ---------- */
function matrix(){
  var es=E.filter(vis),n=es.length,L=210,T=210,c=Math.min(14,Math.floor(720/n)),W=L+n*c+170,H=T+n*c+20,s=svg(W,H);
  hint.textContent='Each cell = documents naming both. Brighter = more. Click a cell for the files, a name to select it.';
  var max=1;es.forEach(function(a){es.forEach(function(b){if(a!==b)max=Math.max(max,cnt(a,b));});});
  function color(v){if(!v)return 'rgba(148,170,200,.05)';var t=Math.log(v+1)/Math.log(max+1);var r=Math.round(95+(245-95)*t*t),g=Math.round(211-(211-87)*t*t),b=Math.round(239-(239-2)*t*t);return 'rgba('+r+','+g+','+b+','+(.25+.75*t)+')';}
  es.forEach(function(a,i){
    var on=a===sel;
    var tl=el('text',{x:L-6,y:T+i*c+c*.8,'text-anchor':'end','font-size':Math.min(10.5,c-1),fill:on?'#fff':COL[a.type],class:'hit'},s);tl.textContent=a.label;tl.addEventListener('click',function(){select(a);});
    var tt=el('text',{x:0,y:0,'font-size':Math.min(10.5,c-1),fill:on?'#fff':COL[a.type],class:'hit',transform:'translate('+(L+i*c+c*.75)+','+(T-6)+') rotate(-60)'},s);tt.textContent=a.label;tt.addEventListener('click',function(){select(a);});
    es.forEach(function(b,j){if(a===b){el('rect',{x:L+j*c,y:T+i*c,width:c-1,height:c-1,fill:'rgba(255,255,255,.08)'},s);return;}
      var v=cnt(a,b),hl=(sel&&(a===sel||b===sel)),r=el('rect',{x:L+j*c,y:T+i*c,width:c-1,height:c-1,fill:color(v),class:'cell hit',stroke:(pair&&((a===sel&&b===pair)||(b===sel&&a===pair)))?'#fff':(hl?'rgba(255,255,255,.25)':'none')},s);
      r.addEventListener('mousemove',function(ev){tipOn(s,ev,'<b>'+esc(a.label)+'</b> + <b>'+esc(b.label)+'</b><br>'+fmt(v)+' documents');});
      r.addEventListener('mouseleave',function(){tipOff(s);});
      if(v)r.addEventListener('click',function(){sel=a;showPair(a,b);});});
  });
}
/* ---------- timeline ---------- */
function timeline(){
  var a=sel,ps=partners(a).slice(0,10),lanes=[{e:a,by:a.by_year,self:true}];
  ps.forEach(function(b){var py=(D.pair_years[pk(a.i,b.i)])||{};lanes.push({e:b,by:py});});
  var y0=1998,y1=2025,ny=y1-y0+1,L=230,T=50,c=Math.floor((880-L)/ny),lh=34,W=L+ny*c+10,H=T+lanes.length*lh+40,s=svg(W,H);
  hint.textContent='Dated emails only. Top lane: all dated emails naming the selection. Other lanes: dated emails naming both.';
  var max=1;lanes.forEach(function(l){for(var y in l.by){var v=Array.isArray(l.by[y])?l.by[y][0]:l.by[y];if(!l.self)max=Math.max(max,v);}});
  var smax=1;for(var y in a.by_year)smax=Math.max(smax,a.by_year[y][0]);
  for(var yy=y0;yy<=y1;yy++){if(yy%2===0){var t=el('text',{x:L+(yy-y0)*c+c/2,y:T-12,'text-anchor':'middle','font-size':10,fill:'#8B97A8'},s);t.textContent=yy;}}
  lanes.forEach(function(l,i){var y=T+i*lh;
    var lab=el('text',{x:L-8,y:y+lh/2+4,'text-anchor':'end','font-size':12,fill:l.self?'#fff':COL[l.e.type],'font-weight':l.self?700:400,class:'hit'},s);lab.textContent=(l.self?'':'+ ')+l.e.label;
    lab.addEventListener('click',function(){if(l.self)showEnt(a);else showPair(a,l.e);});
    el('line',{x1:L,y1:y+lh-2,x2:L+ny*c,y2:y+lh-2,stroke:'rgba(148,170,200,.08)'},s);
    for(var yr=y0;yr<=y1;yr++){var raw=l.by[String(yr)];if(!raw)continue;var v=Array.isArray(raw)?raw[0]:raw,m=l.self?smax:max,t2=Math.sqrt(v/m);
      var r=el('rect',{x:L+(yr-y0)*c+1,y:y+lh-4-(lh-10)*Math.max(t2,.08),width:c-2,height:(lh-10)*Math.max(t2,.08),rx:2,fill:l.self?COL[a.type]:COL[l.e.type],opacity:.35+.65*t2,class:'hit'},s);
      (function(l,yr,v){r.addEventListener('mousemove',function(ev){tipOn(s,ev,(l.self?esc(a.label):esc(a.label)+' + '+esc(l.e.label))+'<br>'+yr+': '+fmt(v)+' dated emails');});
        r.addEventListener('mouseleave',function(){tipOff(s);});
        r.addEventListener('click',function(){if(l.self)showYear(a,yr);else showPair(a,l.e,yr);});})(l,yr,v);}
  });
  var n=el('text',{x:L,y:H-12,'font-size':10.5,fill:'#8B97A8'},s);n.textContent='Bar height is relative within the top lane and within the co-mention lanes. Dates are parsed from email headers in the files.';
}
/* ---------- map ---------- */
function map(){
  var W=900,H=560,lo0=-112,lo1=8,la0=12,la1=54,s=svg(W,H);
  function X(lo){return (lo-lo0)/(lo1-lo0)*W;}function Y(la){return (la1-la)/(la1-la0)*H;}
  hint.textContent=sel.type==='place'?'Places sized by documents naming them. Click one to select it.':'Places sized by documents naming both them and '+sel.label+'.';
  el('path',{d:D.land,fill:'rgba(95,211,239,.07)',stroke:'rgba(95,211,239,.25)','stroke-width':.7},s);
  var pl=E.filter(function(e){return e.geo;}),max=1;
  function val(p){return sel.type==='place'?p.docs:(cnt(sel,p));}
  pl.forEach(function(p){max=Math.max(max,val(p));});
  var cl={};
  pl.sort(function(a,b){return val(b)-val(a);}).forEach(function(p){var x=X(p.geo[1]),y=Y(p.geo[0]),v=val(p),r=v?5+22*Math.sqrt(v/max):3,g=el('g',{class:'hit'},s);
    el('circle',{cx:x,cy:y,r:r,fill:COL.place,'fill-opacity':v?.35:.1,stroke:p===sel?'#fff':COL.place,'stroke-width':p===sel?2.5:1},g);
    var k=Math.round(x/40)+','+Math.round(y/40),off=(cl[k]=(cl[k]||0)+1)-1;
    var right=x<W-200,t=el('text',{x:x+(right?r+5:-r-5),y:y+4+off*14,'font-size':11.5,'text-anchor':right?'start':'end'},g);t.textContent=p.label+(v?' · '+fmt(v):'');
    g.addEventListener('click',function(){if(sel.type==='place'||!v)select(p);else showPair(sel,p);});
    g.addEventListener('mousemove',function(ev){tipOn(s,ev,'<b>'+esc(p.label)+'</b><br>'+esc(p.role)+'<br>'+fmt(v)+(sel.type==='place'?' documents':' documents with '+esc(sel.label)));});
    g.addEventListener('mouseleave',function(){tipOff(s);});});
  var n=el('text',{x:10,y:H-10,'font-size':10.5,fill:'#8B97A8'},s);n.textContent='Approximate locations. Map: Natural Earth (public domain).';
}
/* ---------- panel ---------- */
function docLi(e,skip){var d=D.docs[e];if(!d)return '';var others=d[2].filter(function(i){return skip.indexOf(i)<0;}).map(function(i){return E[i];});
  var h='<li class="doc"><a href="'+esc(pdf(e))+'" rel="noopener noreferrer">'+esc(e)+'</a> <span class="muted">Data Set '+d[0]+(d[1]?' · '+esc(d[1]):'')+(d[3]?' · '+d[3]+' p.':'')+'</span>';
  if(others.length)h+='<span class="tags">Also matches: '+others.slice(0,8).map(function(o){return '<button type="button" class="lnk" data-sel="'+esc(o.id)+'">'+esc(o.label)+'</button>';}).join(', ')+(others.length>8?' +'+(others.length-8):'')+'</span>';
  return h+'</li>';}
function bind(){[].forEach.call(panel.querySelectorAll('[data-sel]'),function(b){b.onclick=function(){select(byId[b.getAttribute('data-sel')]);};});
  [].forEach.call(panel.querySelectorAll('[data-pair]'),function(b){b.onclick=function(){showPair(sel,byId[b.getAttribute('data-pair')]);};});}
function head(a){return '<h3>'+esc(a.label)+'</h3><p class="role"><i style="display:inline-block;width:.6rem;height:.6rem;border-radius:50%;background:'+COL[a.type]+'"></i> '+esc(D.types[a.type])+' · '+esc(a.role)+'</p>';}
function showEnt(a){pair=null;
  var ps=partners(a),max=ps.length?cnt(a,ps[0]):1;
  var h=head(a)+'<div class="kv"><span>'+fmt(a.docs)+' documents</span><span>'+fmt(a.pages)+' pages</span></div><p class="muted" style="font-size:.8rem">Matched phrase'+(a.query.indexOf(' OR ')>0?'s':'')+': '+esc(a.query.replace(/"/g,'').split(' OR ').join(' · '))+'</p>';
  h+='<h4>Most often in the same '+(mode==='doc'?'document':'page')+'</h4>';
  ps.slice(0,15).forEach(function(b){var v=cnt(a,b);h+='<div class="rk"><span class="nm"><button type="button" class="lnk" data-pair="'+esc(b.id)+'">'+esc(b.label)+'</button><span class="b" style="width:'+Math.max(3,v/max*100)+'%;background:'+COL[b.type]+'"></span></span><span class="n">'+fmt(v)+'</span></div>';});
  h+='<h4>By data set</h4><p class="muted" style="font-size:.85rem">'+Object.keys(a.by_ds).map(function(k){return 'DS '+k+': '+fmt(a.by_ds[k]);}).join(' · ')+'</p>';
  h+='<h4>Example documents on justice.gov</h4><ul>'+a.sample.map(function(e){return docLi(e,[a.i]);}).join('')+'</ul>';
  panel.innerHTML=h;bind();}
function showPair(a,b,yr){sel=a;pair=b;var p=P(a,b)||[0,0,[]];
  var docs=p[2];if(yr)docs=docs.filter(function(e){return (D.docs[e][1]||'').slice(0,4)===String(yr);});
  var h='<button type="button" class="lnk back" data-sel="'+esc(a.id)+'">← '+esc(a.label)+'</button><div class="pairhead"><strong>'+esc(a.label)+'</strong> + <strong>'+esc(b.label)+'</strong><div class="kv"><span>'+fmt(p[0])+' same document</span><span>'+fmt(p[1])+' same page</span></div><span class="muted" style="font-size:.8rem">Co-mention only. Not evidence of a relationship or of any wrongdoing.</span></div>';
  h+='<p><button type="button" class="chip on" data-sel="'+esc(b.id)+'">Center on '+esc(b.label)+'</button></p>';
  h+='<h4>'+(yr?'Examples dated '+yr:'Example documents')+' ('+docs.length+' of '+fmt(p[0])+')</h4>';
  if(yr&&!docs.length)h+='<p class="muted">None of the stored examples carry this date. Open the pair without a year filter, or search the Library.</p>';
  h+='<ul>'+docs.map(function(e){return docLi(e,[a.i,b.i]);}).join('')+'</ul>';
  panel.innerHTML=h;bind();draw();}
function showYear(a,yr){var y=a.by_year[String(yr)];var h='<button type="button" class="lnk back" data-sel="'+esc(a.id)+'">← '+esc(a.label)+'</button>'+head(a)+'<h4>Dated '+yr+': '+fmt(y[0])+' emails (examples)</h4><ul>'+y[1].map(function(e){return docLi(e,[a.i]);}).join('')+'</ul>';panel.innerHTML=h;bind();}
/* ---------- control ---------- */
function draw(){if(view==='orbit')orbit();else if(view==='matrix')matrix();else if(view==='timeline')timeline();else map();
  try{history.replaceState(null,'','#e='+encodeURIComponent(sel.id)+(pair?'&w='+encodeURIComponent(pair.id):'')+'&v='+view);}catch(e){}}
function select(a){if(!a)return;sel=a;pair=null;showEnt(a);draw();}
function init(d){D=d;E=d.entities;E.forEach(function(e,i){e.i=i;byId[e.id]=e;});
  document.getElementById('xr-asof').textContent='Counts as of '+d.as_of+'.';
  drawDS();
  var lg=document.getElementById('legend');Object.keys(d.types).forEach(function(t){var b=document.createElement('button');b.type='button';b.className='chip on';b.setAttribute('aria-pressed','true');b.innerHTML='<i style="background:'+COL[t]+'"></i>'+d.types[t];b.onclick=function(){typeOn[t]=!typeOn[t];b.className='chip'+(typeOn[t]?' on':'');b.setAttribute('aria-pressed',!!typeOn[t]);draw();if(!pair)showEnt(sel);};lg.appendChild(b);});
  var dl=document.getElementById('xr-names');E.forEach(function(e){var o=document.createElement('option');o.value=e.label;dl.appendChild(o);});
  document.getElementById('q').addEventListener('change',function(ev){var v=ev.target.value.trim().toLowerCase();var m=E.filter(function(e){return e.label.toLowerCase().indexOf(v)>=0||e.role.toLowerCase().indexOf(v)>=0;});if(m.length)select(m[0]);});
  document.getElementById('q').addEventListener('input',function(ev){var v=ev.target.value.trim().toLowerCase();var m=E.filter(function(e){return e.label.toLowerCase()===v;});if(m.length)select(m[0]);});
  [].forEach.call(document.querySelectorAll('[data-mode]'),function(b){b.onclick=function(){mode=b.getAttribute('data-mode');[].forEach.call(document.querySelectorAll('[data-mode]'),function(o){var on=o===b;o.className='chip'+(on?' on':'');o.setAttribute('aria-pressed',on);});if(pair)showPair(sel,pair);else showEnt(sel);draw();};});
  [].forEach.call(document.querySelectorAll('[data-view]'),function(b){b.onclick=function(){view=b.getAttribute('data-view');[].forEach.call(document.querySelectorAll('[data-view]'),function(o){var on=o===b;o.className='xr-tab'+(on?' on':'');o.setAttribute('aria-selected',on);});draw();};});
  var pe=E.reduce(function(s,e){return s+e.docs;},0);
  document.getElementById('stats').textContent=E.length+' entities · '+Object.keys(d.pairs).length+' co-mentioned pairs · '+fmt(d.matched_docs)+' of '+fmt(d.corpus.docs)+' DOJ PDFs mention at least one entity · as of '+d.as_of;
  var h=location.hash,m=h.match(/e=([^&]+)/),w=h.match(/w=([^&]+)/),v=h.match(/v=([a-z]+)/);
  if(v&&['orbit','matrix','timeline','map'].indexOf(v[1])>=0){view=v[1];[].forEach.call(document.querySelectorAll('[data-view]'),function(o){var on=o.getAttribute('data-view')===view;o.className='xr-tab'+(on?' on':'');o.setAttribute('aria-selected',on);});}
  sel=(m&&byId[decodeURIComponent(m[1])])||byId['l:lsj']||E[0];
  if(w&&byId[decodeURIComponent(w[1])])showPair(sel,byId[decodeURIComponent(w[1])]);else select(sel);
}
fetch('epstein-files-xref/xref.json').then(function(r){return r.json();}).then(init).catch(function(){panel.textContent='Could not load data.';});
})();
