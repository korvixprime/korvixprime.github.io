(function(){
'use strict';
var COLORS={vendor:'#F55702',gov:'#5FD3EF',ngo:'#2CB4D6',university:'#C7B8FF',program:'#FFD166',country:'#7EE0A1',usaid_unit:'#FF9E6B',media:'#9AA3B2'};
var cv=document.getElementById('g'),ctx=cv.getContext('2d'),panel=document.getElementById('panel'),legend=document.getElementById('legend');
var W=0,H=0,dpr=window.devicePixelRatio||1,data,nodes=[],links=[],byId={},sel=null,hover=null,typeOn={},q='';
var view={x:0,y:0,k:.7},alpha=1,drag=null,pan=null,money=null,sizeBy='money';
function resize(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
function mval(n){var m=money&&money.nodes[n.id];return m&&m.amount!=null&&m.amount>0?m.amount:null;}
function rad(n){if(sizeBy==='money'&&money){var v=mval(n);return v?3+Math.sqrt(v/1e6)*.22:4;}return 4+Math.sqrt(n.docs)*1.7;}
function vis(n){return typeOn[n.type]&&(!q||n.label.toLowerCase().indexOf(q)>=0);}
function init(d){
  data=d;
  d.nodes.forEach(function(n,i){var a=i/d.nodes.length*6.283;n.x=Math.cos(a)*250+Math.random();n.y=Math.sin(a)*250+Math.random();n.vx=0;n.vy=0;nodes.push(n);byId[n.id]=n;typeOn[n.type]=true;});
  d.edges.forEach(function(e){links.push({s:byId[e.s],t:byId[e.t],w:e.w,ev:e.ev});});
  Object.keys(d.types).forEach(function(t){if(!typeOn.hasOwnProperty(t))return;
    var b=document.createElement('button');b.type='button';b.className='chip on';b.setAttribute('aria-pressed','true');
    b.innerHTML='<i style="background:'+COLORS[t]+'"></i>'+d.types[t];
    b.onclick=function(){typeOn[t]=!typeOn[t];b.className='chip'+(typeOn[t]?' on':'');b.setAttribute('aria-pressed',typeOn[t]);alpha=.3;draw();};
    legend.appendChild(b);});
  document.getElementById('stats').textContent=nodes.length+' entities · '+links.length+' links · '+d.files_read+' of '+d.files_listed+' published files read';
  resize();tick();
  var hs=location.hash.match(/node=([^&]+)/);if(hs){var hn=byId[decodeURIComponent(hs[1])];if(hn)setTimeout(function(){select(hn);},0);}
}
function step(){
  var i,j,a,b,dx,dy,d2,d,f;
  for(i=0;i<nodes.length;i++){a=nodes[i];
    for(j=i+1;j<nodes.length;j++){b=nodes[j];dx=a.x-b.x;dy=a.y-b.y;d2=dx*dx+dy*dy+.01;if(d2>250000)continue;f=6000/d2;d=Math.sqrt(d2);dx/=d;dy/=d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f;}
    a.vx-=a.x*.003;a.vy-=a.y*.003;}
  links.forEach(function(l){dx=l.t.x-l.s.x;dy=l.t.y-l.s.y;d=Math.sqrt(dx*dx+dy*dy)+.01;f=(d-70-20/Math.min(l.w,8))*.012;dx/=d;dy/=d;l.s.vx+=dx*f;l.s.vy+=dy*f;l.t.vx-=dx*f;l.t.vy-=dy*f;});
  nodes.forEach(function(n){if(n===drag){n.vx=n.vy=0;return;}n.vx*=.82;n.vy*=.82;n.x+=n.vx*alpha;n.y+=n.vy*alpha;});
  alpha*=.992;if(alpha<.02)alpha=.02;
}
function tick(){step();draw();requestAnimationFrame(tick);}
function tx(x){return x*view.k+W/2+view.x;}function ty(y){return y*view.k+H/2+view.y;}
function inv(px,py){return{x:(px-W/2-view.x)/view.k,y:(py-H/2-view.y)/view.k};}
function nbrs(n){var s={};s[n.id]=1;links.forEach(function(l){if(l.s===n)s[l.t.id]=1;if(l.t===n)s[l.s.id]=1;});return s;}
function draw(){
  ctx.clearRect(0,0,W,H);var focus=sel||hover,nb=focus?nbrs(focus):null;
  links.forEach(function(l){if(!vis(l.s)||!vis(l.t))return;var on=nb&&nb[l.s.id]&&nb[l.t.id]&&(l.s===focus||l.t===focus);
    ctx.strokeStyle=on?'rgba(95,211,239,.85)':(nb?'rgba(148,170,200,.05)':'rgba(148,170,200,'+Math.min(.1+l.w*.03,.35)+')');
    ctx.lineWidth=on?1.6:Math.min(.5+l.w*.15,2);ctx.beginPath();ctx.moveTo(tx(l.s.x),ty(l.s.y));ctx.lineTo(tx(l.t.x),ty(l.t.y));ctx.stroke();});
  nodes.forEach(function(n){if(!vis(n))return;var dim=nb&&!nb[n.id],r=rad(n)*Math.max(view.k,.6);
    ctx.globalAlpha=dim?.15:1;ctx.beginPath();ctx.arc(tx(n.x),ty(n.y),r,0,6.283);
    if(sizeBy==='money'&&money&&!mval(n)){ctx.strokeStyle=COLORS[n.type];ctx.lineWidth=1.5;ctx.stroke();}else{ctx.fillStyle=COLORS[n.type];ctx.fill();}
    if(n===sel){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();}
    if(!dim&&((sizeBy==='money'&&money?(mval(n)||0)>=1e9:n.docs>=25)||n===focus||(nb&&nb[n.id])||view.k>1.6)){ctx.fillStyle='#E8ECF2';ctx.font='12px Inter,system-ui,sans-serif';ctx.fillText(n.label,tx(n.x)+r+3,ty(n.y)+4);}
    ctx.globalAlpha=1;});
}
function pick(px,py){var p=inv(px,py),best=null,bd=1e9;nodes.forEach(function(n){if(!vis(n))return;var dx=n.x-p.x,dy=n.y-p.y,d=Math.sqrt(dx*dx+dy*dy),r=rad(n)+4/view.k;if(d<r&&d<bd){bd=d;best=n;}});return best;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function show(n){
  if(!n){panel.innerHTML='<p class="muted">Select an entity to see where it appears and what it is mentioned alongside.</p>';return;}
  var rel=links.filter(function(l){return l.s===n||l.t===n;}).map(function(l){return{o:l.s===n?l.t:l.s,w:l.w,ev:l.ev};}).sort(function(a,b){return b.w-a.w;});
  var h='<h3>'+esc(n.label)+'</h3><p class="muted">'+esc(data.types[n.type])+' · appears in '+n.docs+' files</p>'+moneyBlock(n)+'<h4>Most often mentioned alongside</h4><ul>';
  rel.slice(0,10).forEach(function(r){h+='<li><button type="button" class="lnk" data-id="'+esc(r.o.id)+'">'+esc(r.o.label)+'</button> <span class="muted">'+r.w+' files</span></li>';});
  h+='</ul><h4>Source files on usaid.gov</h4><ul>';
  n.sources.forEach(function(s){h+='<li><a href="'+esc(s.u)+'" rel="noopener noreferrer">'+esc(s.t)+'</a></li>';});
  panel.innerHTML=h+'</ul>';
  [].forEach.call(panel.querySelectorAll('.lnk'),function(b){b.onclick=function(){select(byId[b.getAttribute('data-id')]);};});
}
function select(n){sel=n;show(n);draw();}
function ptr(e){var r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
cv.addEventListener('pointerdown',function(e){var p=ptr(e),n=pick(p.x,p.y);cv.setPointerCapture(e.pointerId);if(n){drag=n;alpha=.4;}else pan={x:p.x,y:p.y,vx:view.x,vy:view.y,moved:false};});
cv.addEventListener('pointermove',function(e){var p=ptr(e);
  if(drag){var q2=inv(p.x,p.y);drag.x=q2.x;drag.y=q2.y;alpha=.4;}
  else if(pan){view.x=pan.vx+p.x-pan.x;view.y=pan.vy+p.y-pan.y;pan.moved=true;}
  else{var h=pick(p.x,p.y);if(h!==hover){hover=h;cv.style.cursor=h?'pointer':'grab';}}});
cv.addEventListener('pointerup',function(e){var p=ptr(e);if(drag){select(drag);drag=null;}else if(pan&&!pan.moved){select(null);}pan=null;});
cv.addEventListener('wheel',function(e){e.preventDefault();var p=ptr(e),b=inv(p.x,p.y),k=Math.max(.3,Math.min(4,view.k*(e.deltaY<0?1.12:.9)));view.k=k;view.x=p.x-W/2-b.x*k;view.y=p.y-H/2-b.y*k;},{passive:false});
document.getElementById('q').addEventListener('input',function(e){q=e.target.value.trim().toLowerCase();var m=nodes.filter(vis);if(q&&m.length===1)select(m[0]);draw();});
window.addEventListener('resize',resize);
function usd(v){var a=Math.abs(v),s=v<0?'\u2212$':'$';if(a>=1e9)return s+(a/1e9).toFixed(2)+' billion';if(a>=1e6)return s+(a/1e6).toFixed(1)+' million';if(a>=1e3)return s+Math.round(a/1e3).toLocaleString('en-US')+' thousand';return s+Math.round(a).toLocaleString('en-US');}
function etTime(iso){try{return new Date(iso).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})+' ET';}catch(e){return iso;}}
function moneyBlock(n){
  if(!money)return '';var m=money.nodes[n.id],h='<h4>USAID award dollars, FY2020 to FY2024</h4>';
  if(!m) return h+'<p class="muted">Not sized. USAID units, programs and most government bodies in the graph are not award recipients, so they have no USAspending recipient total.</p>';
  if(m.kind==='country'){h+='<p><strong>'+usd(m.amount)+'</strong> in USAID prime award obligations with '+esc(m.usaspending_name)+' as the primary place of performance.</p>';if(m.note)h+='<p class="muted">'+esc(m.note)+'</p>';return h+'<p class="muted">Place-of-performance totals overlap with recipient totals; do not add them together.</p>';}
  if(m.amount==null) return h+'<p class="muted">No USAID prime award recipient found on USAspending.gov under \u201c'+esc(m.search)+'\u201d for these years. That does not rule out subawards, or awards under another legal name.</p>';
  h+='<p><strong>'+usd(m.amount)+'</strong> net obligated to this organization on USAID prime awards.'+(m.amount<=0?' A net amount at or below zero means deobligations outweighed new obligations in this window.':'')+'</p><ul>';
  Object.keys(m.by_fy).forEach(function(k){h+='<li>FY'+esc(k)+': '+usd(m.by_fy[k])+'</li>';});
  h+='</ul><p class="muted">USAspending recipient record'+(m.recipients.length>1?'s':'')+': ';
  h+=m.recipients.map(function(r){return '<a href="'+esc(r.url)+'" rel="noopener noreferrer">'+esc(r.name)+'</a> (UEI '+esc(r.uei)+')';}).join('; ')+'</p>';
  if(n.id==='ngo:cepps') h+='<p class="muted">CEPPS is a consortium of IFES, IRI and NDI. Awards made to CEPPS are counted here, not under its members.</p>';
  return h;
}
function renderMoney(){
  var el=document.getElementById('money');if(!el||!money)return;
  var rows=nodes.filter(function(n){var m=money.nodes[n.id];return m&&m.kind==='recipient';}).sort(function(a,b){return (money.nodes[b.id].amount||-1e18)-(money.nodes[a.id].amount||-1e18);});
  var h='<table class="risk-table"><thead><tr><th>Organization in the files</th><th>USAspending recipient</th><th>Net USAID obligations, FY2020 to FY2024</th><th>Files mentioning it</th></tr></thead><tbody>';
  rows.forEach(function(n){var m=money.nodes[n.id];h+='<tr><td><button type="button" class="lnk" data-id="'+esc(n.id)+'">'+esc(n.label)+'</button></td><td>'+(m.recipients?m.recipients.map(function(r){return '<a href="'+esc(r.url)+'" rel="noopener noreferrer">'+esc(r.name)+'</a>';}).join('<br>'):'<span class="muted">None found under \u201c'+esc(m.search)+'\u201d</span>')+'</td><td>'+(m.amount==null?'<span class="muted">n/a</span>':usd(m.amount))+'</td><td>'+n.docs+'</td></tr>';});
  h+='</tbody></table>';
  var cs=nodes.filter(function(n){var m=money.nodes[n.id];return m&&m.kind==='country';}).sort(function(a,b){return money.nodes[b.id].amount-money.nodes[a.id].amount;});
  h+='<h3 class="risk-h">Countries in the files, by USAID obligations with that country as place of performance</h3><table class="risk-table"><thead><tr><th>Country</th><th>Net USAID obligations, FY2020 to FY2024</th><th>Files mentioning it</th></tr></thead><tbody>';
  cs.forEach(function(n){var m=money.nodes[n.id];h+='<tr><td><button type="button" class="lnk" data-id="'+esc(n.id)+'">'+esc(n.label)+'</button>'+(m.note?' <span class="muted">*</span>':'')+'</td><td>'+usd(m.amount)+'</td><td>'+n.docs+'</td></tr>';});
  h+='</tbody></table><p class="muted">* '+esc(money.nodes['country:congo'].note)+' '+esc(money.nodes['country:burma'].note)+' '+esc(money.nodes['country:macedonia'].note)+'</p>';
  var s=money.source;
  h+='<h3 class="risk-h">Source and query</h3><ul class="risk-src"><li><a href="'+esc(s.site)+'" rel="noopener noreferrer">USAspending.gov</a> API, fetched '+esc(etTime(money.fetched))+'.</li><li>Measure: '+esc(s.measure)+'</li><li>Filters: awarding agency (top tier) = Agency for International Development; action date 2019-10-01 to 2024-09-30; spending level = prime award transactions.</li><li>Endpoints: '+s.endpoints.map(function(e){return '<code>'+esc(e.replace('https://api.usaspending.gov',''))+'</code>';}).join(', ')+'. Recipients were found by name search and kept only on an exact UEI match, listed above. Anyone can rerun the same filters in <a href="'+esc(s.search_url)+'" rel="noopener noreferrer">Advanced Search</a>.</li></ul>';
  el.innerHTML=h;
  [].forEach.call(el.querySelectorAll('.lnk'),function(b){b.onclick=function(){select(byId[b.getAttribute('data-id')]);document.getElementById('g').scrollIntoView({behavior:'smooth',block:'center'});};});
}
[].forEach.call(document.querySelectorAll('[data-size]'),function(b){b.onclick=function(){sizeBy=b.getAttribute('data-size');[].forEach.call(document.querySelectorAll('[data-size]'),function(o){var on=o===b;o.className='chip'+(on?' on':'');o.setAttribute('aria-pressed',on);});alpha=.3;draw();};});
Promise.all([fetch('usaid-files-graph/graph-public.json').then(function(r){return r.json();}),fetch('usaid-files-graph/money-layer.json').then(function(r){return r.json();}).catch(function(){return null;})])
  .then(function(v){money=v[1];if(!money){sizeBy='docs';}init(v[0]);renderMoney();}).catch(function(){panel.textContent='Could not load graph data.';});
})();
