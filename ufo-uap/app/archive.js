/* UFO/UAP Files: hub + collection pages. Needs engine.js. Optional Leaflet for the map. */
(function(){
'use strict';
var K=window.KPSearch,esc=K.esc,B=document.body,BASE=B.getAttribute('data-base')||'',PRE=B.getAttribute('data-coll')||'';
var COLORS={australia:'#F5D76E',brazil:'#34D399',canada:'#FF6B8B',denmark:'#F0ABFC',france:'#FCA5A5',germany:'#D6D3D1',newzealand:'#7EE0A1',spain:'#FB923C',uk:'#818CF8',usa:'#5FD3EF',wargov:'#F55702'};
var NAMES={australia:'Australia',brazil:'Brazil',canada:'Canada',denmark:'Denmark',france:'France',germany:'Germany',newzealand:'New Zealand',spain:'Spain',uk:'United Kingdom',usa:'United States',wargov:'War.gov PURSUE'};
var PAGES={australia:'australia.html',brazil:'brazil.html',canada:'canada.html',denmark:'denmark.html',france:'france.html',germany:'germany.html',newzealand:'newzealand.html',spain:'spain.html',uk:'uk.html',usa:'usa.html',wargov:'wargov.html'};
var ORDER=['australia','brazil','canada','denmark','france','germany','newzealand','spain','uk','usa','wargov'];
var src=new K.Source({base:BASE+'data/',kind:'page'}),docs,meta,PER=20;
var $=function(id){return document.getElementById(id);};
var st={q:'',coll:{},ag:{},ty:{},se:{},y1:'',y2:'',sort:'rel',page:0};
if(PRE)st.coll[PRE]=1;
function on(o){return Object.keys(o).some(function(k){return o[k];});}
function docUrl(i,unit,q){var d=docs[i];return BASE+'doc.html?id='+encodeURIComponent(d.id)+(unit!=null?'&p='+(unit+1):'')+(q?'&q='+encodeURIComponent(q):'');}
function badge(c){return '<span class="u-badge" style="color:'+COLORS[c]+'">'+esc(NAMES[c])+'</span>';}
function yr(d){return d.y?(d.ye&&d.ye!==d.y?d.y+'–'+d.ye:String(d.y)):'';}
function fmt(n){return Number(n).toLocaleString('en-US');}
function thumb(d){return d.th?'<img class="u-th" loading="lazy" alt="" src="'+BASE+'thumbs/'+encodeURIComponent(d.id)+'.jpg">':'<div class="u-th-ph">'+esc(d.ty==='Video'?'VIDEO':d.ty==='Image'?'IMAGE':d.ty==='Audio'?'AUDIO':'TEXT')+'</div>';}
function sub(d){return [d.ag,d.se,yr(d)?(yr(d)+(d.ys&&d.ys!=='file name'&&d.ys!=='incident date'?' ('+d.ys+')':'')):'',d.pl,d.p?fmt(d.p)+' page'+(d.p>1?'s':''):'',d.ty!=='Document'?d.ty:''].filter(Boolean).map(esc).join(' · ');}

/* ---------- hash state ---------- */
function readHash(){var h=location.hash.replace(/^#/,'');if(!h)return;
  h.split('&').forEach(function(kv){var i=kv.indexOf('='),k=kv.slice(0,i),v=decodeURIComponent(kv.slice(i+1));
    if(k==='q')st.q=v;else if(k==='sort')st.sort=v;else if(k==='page')st.page=(+v||1)-1;else if(k==='y1'||k==='y2')st[k]=v;
    else if(st[k]&&typeof st[k]==='object'){st[k]={};v.split(',').forEach(function(x){if(x)st[k][x]=1;});}});}
function writeHash(){var h=[];if(st.q.trim())h.push('q='+encodeURIComponent(st.q.trim()));
  ['coll','ag','ty','se'].forEach(function(k){var v=Object.keys(st[k]).filter(function(x){return st[k][x];});if(k==='coll'&&PRE&&v.length===1&&v[0]===PRE)return;if(v.length)h.push(k+'='+v.map(encodeURIComponent).join(','));});
  if(st.y1)h.push('y1='+st.y1);if(st.y2)h.push('y2='+st.y2);if(st.sort!=='rel')h.push('sort='+st.sort);if(st.page)h.push('page='+(st.page+1));
  history.replaceState(null,'',h.length?'#'+h.join('&'):location.pathname+location.search);}

/* ---------- facets ---------- */
function pass(d,skip){
  if(skip!=='coll'&&on(st.coll)&&!st.coll[d.c])return false;
  if(skip!=='ag'&&on(st.ag)&&!st.ag[d.ag||'Unknown'])return false;
  if(skip!=='ty'&&on(st.ty)&&!st.ty[d.ty])return false;
  if(skip!=='se'&&on(st.se)&&!st.se[d.se||'Other'])return false;
  if(st.y1&&!(d.y&&(d.ye||d.y)>=+st.y1))return false;
  if(st.y2&&!(d.y&&d.y<=+st.y2))return false;
  return true;}
function chips(el,key,list,base){
  if(!el)return;var cnt={};base.forEach(function(i){var d=docs[i];if(!pass(d,key))return;var v=key==='coll'?d.c:key==='ag'?(d.ag||'Unknown'):key==='ty'?d.ty:(d.se||'Other');cnt[v]=(cnt[v]||0)+1;});
  var keys=list||Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a];});
  el.innerHTML='';keys.forEach(function(v){if(!cnt[v]&&!st[key][v])return;var b=document.createElement('button');b.type='button';b.className='chip'+(st[key][v]?' on':'');b.setAttribute('aria-pressed',!!st[key][v]);
    b.innerHTML=(key==='coll'?'<i style="background:'+COLORS[v]+'"></i>'+esc(NAMES[v]):esc(v))+' <small>'+(cnt[v]||0)+'</small>';
    b.onclick=function(){st[key][v]=!st[key][v];st.page=0;run();};el.appendChild(b);});}

/* ---------- search + results ---------- */
var seq=0,last=null;
function run(){
  if(!$('res'))return;var my=++seq;st.q=$('q').value;writeHash();
  var q=st.q.trim();$('count').textContent=q?'Searching…':'';
  (q?src.search(q,function(){$('count').textContent='Searching… checking more pages';}):Promise.resolve({hits:docs.map(function(d,i){return {d:i,s:0,ch:[]};}),P:K.parse(''),all:true})).then(function(r){
    if(my!==seq)return;last=r;render(r);});
}
function render(r){
  var base=r.hits.map(function(h){return h.d;});
  chips($('f-coll'),'coll',ORDER.filter(function(c){return meta.stats[c];}),base);chips($('f-ag'),'ag',null,base);chips($('f-ty'),'ty',null,base);chips($('f-se'),'se',null,base);
  var hits=r.hits.filter(function(h){return pass(docs[h.d]);});
  var srt=st.sort==='rel'&&r.all?'old':st.sort;
  hits.sort(srt==='new'?function(a,b){return (docs[b.d].y||0)-(docs[a.d].y||0)||b.s-a.s;}:srt==='old'?function(a,b){return (docs[a.d].y||9999)-(docs[b.d].y||9999)||b.s-a.s||a.d-b.d;}:function(a,b){return b.s-a.s;});
  var n=hits.length,pages=Math.ceil(n/PER);if(st.page>=pages)st.page=0;
  var cs={};hits.forEach(function(h){var c=docs[h.d].c;cs[c]=(cs[c]||0)+1;});
  $('count').innerHTML=(r.all?fmt(n)+' file'+(n===1?'':'s')+(on(st.coll)||on(st.ag)||on(st.ty)||on(st.se)||st.y1||st.y2?' match the filters':' in the archive')+'. Type in the box to search the full text.'
    :fmt(n)+' file'+(n===1?'':'s')+' match <strong>'+esc(st.q.trim())+'</strong>')+(n?' · '+Object.keys(cs).map(function(c){return esc(NAMES[c])+' '+fmt(cs[c]);}).join(' · '):'');
  var ol=$('res');ol.innerHTML='';
  hits.slice(st.page*PER,st.page*PER+PER).forEach(function(h){
    var d=docs[h.d],li=document.createElement('li');li.className='u-hit';
    li.innerHTML=thumb(d)+'<div><a class="u-title" href="'+docUrl(h.d,null,r.all?'':st.q.trim())+'">'+esc(d.t)+'</a>'+(d.st?'<div class="u-sub">'+esc(d.st)+'</div>':'')+
      '<div class="u-sub">'+badge(d.c)+sub(d)+'</div><p class="u-snip">'+(r.all&&d.sm?esc(d.sm.slice(0,220))+(d.sm.length>220?' …':''):'')+'</p></div>';
    ol.appendChild(li);
    if(!r.all)src.snippet(h,r.P).then(function(s){var p=li.querySelector('.u-snip');p.innerHTML=s.html||'';
      if(s.unit!=null&&d.p>1){var a=document.createElement('a');a.className='u-pg';a.href=docUrl(h.d,s.unit,st.q.trim());a.textContent='p. '+(s.unit+1)+' →';p.appendChild(a);}
      if(s.unit!=null)li.querySelector('.u-title').href=docUrl(h.d,s.unit,st.q.trim());});
  });
  var pg=$('pager');pg.innerHTML='';
  if(pages>1)for(var i=0;i<pages;i++){if(pages>12&&i>1&&i<pages-2&&Math.abs(i-st.page)>2){if(i===2||i===pages-3)pg.insertAdjacentHTML('beforeend','<span class="muted">…</span>');continue;}
    (function(i){var b=document.createElement('button');b.type='button';b.className='chip'+(i===st.page?' on':'');b.textContent=i+1;b.onclick=function(){st.page=i;writeHash();render(last);$('res').scrollIntoView({block:'start'});};pg.appendChild(b);})(i);}
  writeHash();
}

/* ---------- hub: stats + cards ---------- */
function hero(){var el=$('u-stats');if(!el)return;var S=meta.stats,ks=PRE?[PRE]:Object.keys(S),dc=0,pc=0;ks.forEach(function(k){dc+=S[k].docs;pc+=S[k].pages;});
  var yrs=[];ks.forEach(function(k){if(S[k].years[0])yrs.push(S[k].years[0],S[k].years[1]);});
  el.innerHTML='<div class="u-stat"><b>'+fmt(dc)+'</b><span>files</span></div><div class="u-stat"><b>'+fmt(pc)+'</b><span>pages of searchable text</span></div>'+
    (PRE?'':'<div class="u-stat"><b>'+ks.length+'</b><span>collections</span></div>')+(yrs.length?'<div class="u-stat"><b>'+Math.min.apply(null,yrs)+'–'+Math.max.apply(null,yrs)+'</b><span>years covered</span></div>':'');}
function cards(){var el=$('u-cards');if(!el)return;var S=meta.stats;
  el.innerHTML=ORDER.filter(function(c){return S[c];}).map(function(c){var s=S[c],th=docs.filter(function(d){return d.c===c&&d.th;});
    var pick=[th[Math.floor(th.length*.1)],th[Math.floor(th.length*.5)],th[Math.floor(th.length*.85)]].filter(Boolean);
    return '<a class="u-card" href="'+BASE+PAGES[c]+'" style="border-top:3px solid '+COLORS[c]+'"><div class="u-card-img">'+pick.map(function(d){return '<img loading="lazy" alt="" src="'+BASE+'thumbs/'+encodeURIComponent(d.id)+'.jpg">';}).join('')+
      '</div><span class="u-card-flag">'+(c==='wargov'?'OFFICIAL · 2026':esc(s.name.toUpperCase()))+'</span><div class="u-card-body"><h3>'+esc(s.name)+'</h3><span class="u-nums">'+fmt(s.docs)+' files · '+fmt(s.pages)+' pages'+(s.years[0]?' · '+s.years[0]+'–'+s.years[1]:'')+
      '</span><p>'+esc(s.blurb)+'</p><span class="u-go">Open collection →</span></div></a>';}).join('');}

/* ---------- timeline ---------- */
function timeline(){var box=$('u-tl');if(!box)return;var svg=box.querySelector('svg'),tip=box.querySelector('.u-tip'),cl=PRE?[PRE]:ORDER.filter(function(c){return docs.some(function(d){return d.c===c;});}),off={};
  var by={},mn=9999,mx=0;docs.forEach(function(d){if(!d.y||(PRE&&d.c!==PRE))return;var y=d.y;(by[y]=by[y]||{})[d.c]=(by[y][d.c]||0)+1;mn=Math.min(mn,y);mx=Math.max(mx,y);});
  if(mn>mx){box.style.display='none';return;}
  mn=Math.floor(mn/5)*5;var W=1000,H=230,pad=28,n=mx-mn+1,bw=(W-pad*2)/n,top=0;
  function draw(){var max=1;for(var y=mn;y<=mx;y++){var t=0;cl.forEach(function(c){if(!off[c])t+=(by[y]&&by[y][c])||0;});max=Math.max(max,t);}
    var s='';for(var g=0;g<=4;g++){var gy=H-pad-(H-pad*2)*g/4;s+='<line x1="'+pad+'" x2="'+(W-pad)+'" y1="'+gy+'" y2="'+gy+'" stroke="rgba(148,170,200,.12)"/><text x="2" y="'+(gy+4)+'">'+Math.round(max*g/4)+'</text>';}
    for(var y2=mn;y2<=mx;y2++){var x=pad+(y2-mn)*bw,acc=0;
      cl.forEach(function(c){if(off[c])return;var v=(by[y2]&&by[y2][c])||0;if(!v)return;var h=(H-pad*2)*v/max;s+='<rect class="b" data-y="'+y2+'" data-c="'+c+'" data-v="'+v+'" x="'+(x+.5)+'" y="'+(H-pad-acc-h)+'" width="'+Math.max(bw-1,1)+'" height="'+h+'" fill="'+COLORS[c]+'"/>';acc+=h;});
      if(y2%10===0)s+='<text x="'+(x)+'" y="'+(H-8)+'">'+y2+'</text>';}
    svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.innerHTML=s;}
  draw();
  svg.addEventListener('mousemove',function(e){var t=e.target;if(t.tagName!=='rect'){tip.style.display='none';return;}var y=t.getAttribute('data-y'),r=box.getBoundingClientRect();
    tip.innerHTML='<strong>'+y+'</strong><br>'+cl.map(function(c){var v=by[y]&&by[y][c];return v?esc(NAMES[c])+': '+v:'';}).filter(Boolean).join('<br>')+'<br><span class="muted">Click to list these files</span>';
    tip.style.display='block';tip.style.left=Math.min(e.clientX-r.left+12,r.width-180)+'px';tip.style.top=(e.clientY-r.top-10)+'px';});
  svg.addEventListener('mouseleave',function(){tip.style.display='none';});
  svg.addEventListener('click',function(e){var t=e.target;if(t.tagName!=='rect')return;var y=t.getAttribute('data-y');st.y1=st.y2=y;if($('y1')){$('y1').value=y;$('y2').value=y;}st.page=0;run();$('u-search').scrollIntoView({behavior:'smooth'});});
  var lg=box.querySelector('.u-legend');if(lg&&!PRE)cl.forEach(function(c){var b=document.createElement('button');b.type='button';b.className='chip on';b.innerHTML='<i style="background:'+COLORS[c]+'"></i>'+esc(NAMES[c]);
    b.onclick=function(){off[c]=!off[c];b.className='chip'+(off[c]?'':' on');draw();};lg.appendChild(b);});
  var note=box.querySelector('.u-tl-note');if(note){var nd=docs.filter(function(d){return (!PRE||d.c===PRE)&&!d.y;}).length;note.textContent=nd?nd+' file'+(nd>1?'s have':' has')+' no date we could confirm and '+(nd>1?'are':'is')+' left off the chart.':'';}
}

/* ---------- map ---------- */
function map(){var el=$('u-map');if(!el)return;if(!window.L){el.innerHTML='<p class="muted" style="padding:1rem">The map could not load.</p>';return;}
  var VIEW={australia:[-25,134,4],brazil:[-14,-51,4],canada:[55,-95,3],denmark:[56,10,6],france:[46.5,2.5,5],germany:[51,10,5],newzealand:[-41,173,5],spain:[40.2,-3.7,5],uk:[54.5,-3,5],usa:[39,-97,3],wargov:[20,10,2]};
  var vw=VIEW[PRE]||[20,10,2];
  var m=L.map(el,{worldCopyJump:true,scrollWheelZoom:false}).setView([vw[0],vw[1]],vw[2]);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',{maxZoom:16,attribution:'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors · places: <a href="https://www.geonames.org/">GeoNames</a>'}).addTo(m);
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',{maxZoom:16}).addTo(m);
  var pts={};docs.forEach(function(d,i){if(!d.geo||(PRE&&d.c!==PRE))return;d.geo.forEach(function(g){var k=d.c+'|'+g.lat.toFixed(2)+','+g.lon.toFixed(2);(pts[k]=pts[k]||{g:g,c:d.c,ds:[]}).ds.push(i);});});
  Object.keys(pts).forEach(function(k){var p=pts[k],n=p.ds.length;
    var mk=L.circleMarker([p.g.lat,p.g.lon],{radius:Math.min(4+Math.sqrt(n)*2.2,18),color:COLORS[p.c],weight:1.5,fillColor:COLORS[p.c],fillOpacity:.45}).addTo(m);
    mk.bindPopup(function(){return '<strong>'+esc(p.g.name)+'</strong><br><span class="muted">'+esc(NAMES[p.c])+' · '+n+' file'+(n>1?'s':'')+' · '+esc(p.g.how)+'</span><ul style="padding-left:1rem;margin:.4rem 0 0">'+
      p.ds.slice(0,15).map(function(i){return '<li><a href="'+docUrl(i)+'">'+esc(docs[i].t)+'</a></li>';}).join('')+(n>15?'<li class="muted">and '+(n-15)+' more</li>':'')+'</ul>';});});
  var c=Object.keys(pts).length,note=$('u-map-note');if(note)note.textContent=c+' places plotted.';
}

/* ---------- entity graph ---------- */
function graph(){var cv=$('u-graph-cv');if(!cv)return;var panel=$('u-panel');
  K.getJSON(BASE+'data/graph.json').then(function(G){
    var TC={program:'#FFD166',agency:'#5FD3EF',group:'#C7B8FF',case:'#F55702',phenomenon:'#7EE0A1',country:'#FF9E6B'};
    var nodes=G.nodes.filter(function(n){if(!PRE)return true;n.di=n.di.filter(function(i){return docs[i].c===PRE;});n.docs=n.di.length;return n.docs>=2;}),by={};
    nodes.forEach(function(n,i){var a=i/nodes.length*6.283;n.x=Math.cos(a)*220;n.y=Math.sin(a)*220;n.vx=n.vy=0;by[n.id]=n;});
    var links=G.edges.filter(function(e){return by[e.s]&&by[e.t];}).map(function(e){return {s:by[e.s],t:by[e.t],w:e.w};});
    var ctx=cv.getContext('2d'),W,H,dpr=window.devicePixelRatio||1,view={x:0,y:0,k:.85},sel=null,hov=null,alpha=1,drag=null,pan=null,typeOn={};
    Object.keys(G.types).forEach(function(t){typeOn[t]=true;});
    var lg=$('u-graph-legend');Object.keys(G.types).forEach(function(t){if(!nodes.some(function(n){return n.type===t;}))return;var b=document.createElement('button');b.type='button';b.className='chip on';b.innerHTML='<i style="background:'+TC[t]+'"></i>'+esc(G.types[t]);
      b.onclick=function(){typeOn[t]=!typeOn[t];b.className='chip'+(typeOn[t]?' on':'');};lg.appendChild(b);});
    function rs(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
    function rad(n){return 3.5+Math.sqrt(n.docs)*1.1;}
    function vis(n){return typeOn[n.type];}
    function step(){for(var i=0;i<nodes.length;i++){var a=nodes[i];for(var j=i+1;j<nodes.length;j++){var b=nodes[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy+.01;if(d2>200000)continue;var f=5000/d2,d=Math.sqrt(d2);dx/=d;dy/=d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f;}a.vx-=a.x*.004;a.vy-=a.y*.004;}
      links.forEach(function(l){var dx=l.t.x-l.s.x,dy=l.t.y-l.s.y,d=Math.sqrt(dx*dx+dy*dy)+.01,f=(d-90)*.004*Math.min(Math.log(1+l.w),3);dx/=d;dy/=d;l.s.vx+=dx*f;l.s.vy+=dy*f;l.t.vx-=dx*f;l.t.vy-=dy*f;});
      nodes.forEach(function(n){if(n===drag){n.vx=n.vy=0;return;}n.vx*=.8;n.vy*=.8;n.x+=n.vx*alpha;n.y+=n.vy*alpha;});alpha=Math.max(alpha*.993,.03);}
    function X(x){return x*view.k+W/2+view.x;}function Y(y){return y*view.k+H/2+view.y;}
    function nb(n){var s={};s[n.id]=1;links.forEach(function(l){if(l.s===n)s[l.t.id]=1;if(l.t===n)s[l.s.id]=1;});return s;}
    function draw(){ctx.clearRect(0,0,W,H);var f=sel||hov,N=f?nb(f):null;
      links.forEach(function(l){if(!vis(l.s)||!vis(l.t))return;var o=N&&(l.s===f||l.t===f);ctx.strokeStyle=o?'rgba(95,211,239,.85)':N?'rgba(148,170,200,.04)':'rgba(148,170,200,'+Math.min(.06+l.w*.004,.3)+')';ctx.lineWidth=o?1.6:Math.min(.4+l.w*.02,2);ctx.beginPath();ctx.moveTo(X(l.s.x),Y(l.s.y));ctx.lineTo(X(l.t.x),Y(l.t.y));ctx.stroke();});
      nodes.forEach(function(n){if(!vis(n))return;ctx.globalAlpha=N&&!N[n.id]?.15:1;ctx.beginPath();ctx.arc(X(n.x),Y(n.y),rad(n)*Math.max(view.k,.6),0,6.283);ctx.fillStyle=TC[n.type];ctx.fill();if(n===sel){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();}
        if(n.docs>=25||(N&&N[n.id])||n===f){ctx.fillStyle='#E6EDF7';ctx.font='12px Inter,sans-serif';ctx.fillText(n.label,X(n.x)+rad(n)+3,Y(n.y)+4);}});ctx.globalAlpha=1;}
    function tick(){step();draw();requestAnimationFrame(tick);}
    function hit(px,py){var best=null,bd=1e9;nodes.forEach(function(n){if(!vis(n))return;var dx=X(n.x)-px,dy=Y(n.y)-py,d=dx*dx+dy*dy,r=rad(n)*Math.max(view.k,.6)+4;if(d<r*r&&d<bd){bd=d;best=n;}});return best;}
    function pos(e){var r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
    cv.addEventListener('mousedown',function(e){var p=pos(e),n=hit(p.x,p.y);if(n){drag=n;alpha=.3;}else pan={x:p.x-view.x,y:p.y-view.y};});
    window.addEventListener('mousemove',function(e){var p=pos(e);if(drag){drag.x=(p.x-W/2-view.x)/view.k;drag.y=(p.y-H/2-view.y)/view.k;}else if(pan){view.x=p.x-pan.x;view.y=p.y-pan.y;}else if(e.target===cv){hov=hit(p.x,p.y);cv.style.cursor=hov?'pointer':'grab';}});
    window.addEventListener('mouseup',function(e){if(drag){var d=drag;drag=null;if(e.target===cv)select(d);}pan=null;});
    cv.addEventListener('wheel',function(e){e.preventDefault();var k=Math.min(Math.max(view.k*(e.deltaY<0?1.1:.9),.3),3);view.k=k;},{passive:false});
    function select(n){sel=n;var N=nb(n),rel=links.filter(function(l){return l.s===n||l.t===n;}).sort(function(a,b){return b.w-a.w;}).slice(0,10);
      panel.innerHTML='<h3>'+esc(n.label)+'</h3><p class="muted">'+esc(G.types[n.type])+' · named in '+n.docs+' files</p><p><button type="button" class="chip on" id="u-g-search">Search the files for “'+esc(n.label)+'”</button></p>'+
        '<h4>Often in the same files as</h4><ul>'+rel.map(function(l){var o=l.s===n?l.t:l.s;return '<li><button type="button" class="lnk" data-n="'+esc(o.id)+'">'+esc(o.label)+'</button> <span class="muted">'+l.w+' files</span></li>';}).join('')+'</ul>'+
        '<h4>Files</h4><ul>'+n.di.slice(0,25).map(function(i){return '<li>'+badge(docs[i].c)+'<a href="'+docUrl(i)+'">'+esc(docs[i].t)+'</a></li>';}).join('')+(n.di.length>25?'<li class="muted">and '+(n.di.length-25)+' more (use search)</li>':'')+'</ul>';
      $('u-g-search').onclick=function(){$('q').value='"'+n.label.replace(/[^\w .\-]/g,' ').trim()+'"';st.page=0;run();$('u-search').scrollIntoView({behavior:'smooth'});};
      panel.querySelectorAll('[data-n]').forEach(function(b){b.onclick=function(){select(by[b.getAttribute('data-n')]);};});}
    window.addEventListener('resize',rs);rs();tick();
    var big=nodes.slice().sort(function(a,b){return b.docs-a.docs;})[0];if(big&&panel)panel.innerHTML='<p class="muted">Click a dot to see which files name it and what it shows up with. Drag to move, scroll to zoom. The biggest dot here is <button type="button" class="lnk" id="u-g-big">'+esc(big.label)+'</button>.</p>';
    if($('u-g-big'))$('u-g-big').onclick=function(){select(big);};
  });}

/* ---------- browse tree: series > year > files ---------- */
function browse(){var el=$('u-browse');if(!el)return;var t={};
  docs.forEach(function(d,i){if(PRE&&d.c!==PRE)return;var a=PRE?(d.se||'Other'):NAMES[d.c],b=d.y?String(d.y):'Undated';((t[a]=t[a]||{})[b]=t[a][b]||[]).push(i);});
  el.innerHTML=Object.keys(t).sort().map(function(a){var ys=Object.keys(t[a]).sort(),n=ys.reduce(function(s,y){return s+t[a][y].length;},0);
    return '<details class="lv1"><summary><span class="u-folder"></span>'+esc(a)+' <span class="muted">'+n+'</span></summary>'+ys.map(function(y){
      return '<details class="lv2"><summary><span class="u-folder"></span>'+esc(y)+' <span class="muted">'+t[a][y].length+'</span></summary><ul>'+t[a][y].map(function(i){var d=docs[i];
        return '<li><a href="'+docUrl(i)+'">'+esc(d.t)+'</a> <span class="muted">'+(d.p?d.p+' pp.':esc(d.ty))+'</span></li>';}).join('')+'</ul></details>';}).join('')+'</details>';}).join('');
  if($('b-open'))$('b-open').onclick=function(){el.querySelectorAll('details').forEach(function(d){d.open=true;});};
  if($('b-close'))$('b-close').onclick=function(){el.querySelectorAll('details').forEach(function(d){d.open=false;});};}

/* ---------- boot ---------- */
src.load().then(function(){meta=src.meta;docs=src.docs;readHash();
  hero();cards();timeline();map();graph();browse();
  if($('q')){$('q').value=st.q;if($('y1')){$('y1').value=st.y1;$('y2').value=st.y2;}if($('sort'))$('sort').value=st.sort;
    var tm;$('q').addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(function(){st.page=0;run();},250);});
    if($('sort'))$('sort').onchange=function(){st.sort=this.value;st.page=0;render(last);};
    ['y1','y2'].forEach(function(k){if($(k))$(k).addEventListener('change',function(){st[k]=this.value.replace(/\D/g,'');st.page=0;run();});});
    if($('clear'))$('clear').onclick=function(){st.coll={};if(PRE)st.coll[PRE]=1;st.ag={};st.ty={};st.se={};st.y1=st.y2='';if($('y1')){$('y1').value='';$('y2').value='';}st.page=0;run();};
    document.querySelectorAll('[data-try]').forEach(function(b){b.onclick=function(){$('q').value=b.getAttribute('data-try');st.page=0;run();$('u-search').scrollIntoView({behavior:'smooth'});};});
    run();}
}).catch(function(e){if($('count'))$('count').textContent='The archive could not load ('+e.message+').';});
})();
