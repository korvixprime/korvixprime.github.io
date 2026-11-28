(function(){
'use strict';
var COLORS={
  tool:'#F55702',
  actor:'#FF9E6B',
  claimed_owner:'#FFD166',
  technique:'#2CB4D6',
  cve:'#C7B8FF',
  product:'#5FD3EF',
  sector:'#7EE0A1',
  campaign:'#E07A9A',
  count:'#E8C547',
  event:'#9AA3B2',
  source:'#7EB8FF'
};
var EDGECOL={confirmed:'rgba(44,180,214,.55)',claimed:'rgba(255,209,102,.7)',disputed:'rgba(245,87,2,.6)'};
var cv=document.getElementById('g'),ctx=cv.getContext('2d'),panel=document.getElementById('panel'),legend=document.getElementById('legend');
var W=0,H=0,dpr=window.devicePixelRatio||1,data,nodes=[],links=[],byId={},sel=null,hover=null,typeOn={},q='';
var view={x:0,y:0,k:.7},alpha=1,drag=null,pan=null;
function resize(){var r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
function rad(n){return 5+Math.sqrt(Math.max(1,n.docs))*1.5;}
function vis(n){return typeOn[n.type]&&(!q||n.label.toLowerCase().indexOf(q)>=0);}
function init(d){
  data=d;
  d.nodes.forEach(function(n,i){var a=i/d.nodes.length*6.283;n.x=Math.cos(a)*280+Math.random();n.y=Math.sin(a)*280+Math.random();n.vx=0;n.vy=0;nodes.push(n);byId[n.id]=n;typeOn[n.type]=true;});
  d.edges.forEach(function(e){if(!byId[e.s]||!byId[e.t])return;links.push({s:byId[e.s],t:byId[e.t],w:e.w||1,label:e.label||'',confidence:e.confidence||'confirmed',sources:e.sources||[]});});
  Object.keys(d.types).forEach(function(t){if(!typeOn.hasOwnProperty(t))return;
    var b=document.createElement('button');b.type='button';b.className='chip on';b.setAttribute('aria-pressed','true');
    b.innerHTML='<i style="background:'+COLORS[t]+'"></i>'+d.types[t];
    b.onclick=function(){typeOn[t]=!typeOn[t];b.className='chip'+(typeOn[t]?' on':'');b.setAttribute('aria-pressed',typeOn[t]);alpha=.3;draw();};
    legend.appendChild(b);});
  var conf=Counter(links,'confidence');
  document.getElementById('stats').textContent=nodes.length+' entities · '+links.length+' links · '+conf.confirmed+' confirmed, '+conf.claimed+' claimed, '+conf.disputed+' disputed';
  resize();tick();
}
function Counter(arr,key){var o={confirmed:0,claimed:0,disputed:0};arr.forEach(function(x){o[x[key]]=(o[x[key]]||0)+1;});return o;}
function step(){
  var i,j,a,b,dx,dy,d2,d,f;
  for(i=0;i<nodes.length;i++){a=nodes[i];
    for(j=i+1;j<nodes.length;j++){b=nodes[j];dx=a.x-b.x;dy=a.y-b.y;d2=dx*dx+dy*dy+.01;if(d2>280000)continue;f=10000/d2;d=Math.sqrt(d2);dx/=d;dy/=d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f;}
    a.vx-=a.x*.003;a.vy-=a.y*.003;}
  links.forEach(function(l){dx=l.t.x-l.s.x;dy=l.t.y-l.s.y;d=Math.sqrt(dx*dx+dy*dy)+.01;f=(d-110)*.014;dx/=d;dy/=d;l.s.vx+=dx*f;l.s.vy+=dy*f;l.t.vx-=dx*f;l.t.vy-=dy*f;});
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
    var col=on?EDGECOL[l.confidence]:(nb?'rgba(148,170,200,.06)':EDGECOL[l.confidence]);
    ctx.strokeStyle=col;ctx.lineWidth=on?2:1.15;ctx.setLineDash(l.confidence==='disputed'?[5,4]:[]);
    ctx.beginPath();ctx.moveTo(tx(l.s.x),ty(l.s.y));ctx.lineTo(tx(l.t.x),ty(l.t.y));ctx.stroke();ctx.setLineDash([]);});
  nodes.forEach(function(n){if(!vis(n))return;var dim=nb&&!nb[n.id],r=rad(n)*Math.max(view.k,.55);
    ctx.globalAlpha=dim?.15:1;ctx.fillStyle=COLORS[n.type]||'#9AA3B2';ctx.beginPath();ctx.arc(tx(n.x),ty(n.y),r,0,6.283);ctx.fill();
    if(n===sel){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();}
    if(!dim&&(n.degree>=6||n===focus||(nb&&nb[n.id])||view.k>1.5)){ctx.fillStyle='#E8ECF2';ctx.font='12px Inter,system-ui,sans-serif';ctx.fillText(n.label,tx(n.x)+r+3,ty(n.y)+4);}
    ctx.globalAlpha=1;});
}
function pick(px,py){var p=inv(px,py),best=null,bd=1e9;nodes.forEach(function(n){if(!vis(n))return;var dx=n.x-p.x,dy=n.y-p.y,d=Math.sqrt(dx*dx+dy*dy),r=rad(n)+4/view.k;if(d<r&&d<bd){bd=d;best=n;}});return best;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function srcList(arr){var h='<ul>';(arr||[]).forEach(function(s){h+='<li><a href="'+esc(s.u)+'" rel="noopener noreferrer">'+esc(s.t)+'</a></li>';});return h+'</ul>';}
function show(n){
  if(!n){panel.innerHTML='<p class="muted">Select an entity to read the sourced detail, see how it is linked, and open the original reporting.</p>';return;}
  var rel=links.filter(function(l){return l.s===n||l.t===n;}).map(function(l){return{o:l.s===n?l.t:l.s,label:l.label,confidence:l.confidence,sources:l.sources};});
  var order={disputed:0,claimed:1,confirmed:2};
  rel.sort(function(a,b){return (order[a.confidence]-order[b.confidence])||a.o.label.localeCompare(b.o.label);});
  var typ=data.types[n.type]||n.type;
  var meta=typ+(n.date?' · '+esc(n.date):'');
  var h='<h3>'+esc(n.label)+'</h3><p class="muted">'+meta+'</p>';
  if(n.detail) h+='<p>'+esc(n.detail)+'</p>';
  h+='<h4>Sources</h4>'+srcList(n.sources);
  h+='<h4>Links</h4><ul>';
  rel.forEach(function(r){
    h+='<li><span class="conf '+r.confidence+'">'+r.confidence+'</span> <button type="button" class="lnk" data-id="'+esc(r.o.id)+'">'+esc(r.o.label)+'</button>';
    if(r.label) h+=' <span class="muted">'+esc(r.label)+'</span>';
    h+='</li>';
  });
  h+='</ul>';
  panel.innerHTML=h;
  [].forEach.call(panel.querySelectorAll('.lnk'),function(b){b.onclick=function(){select(byId[b.getAttribute('data-id')]);};});
}
function select(n){sel=n;show(n);draw();}
function ptr(e){var r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
cv.addEventListener('pointerdown',function(e){var p=ptr(e),n=pick(p.x,p.y);cv.setPointerCapture(e.pointerId);if(n){drag=n;alpha=.4;}else pan={x:p.x,y:p.y,vx:view.x,vy:view.y,moved:false};});
cv.addEventListener('pointermove',function(e){var p=ptr(e);
  if(drag){var q2=inv(p.x,p.y);drag.x=q2.x;drag.y=q2.y;alpha=.4;}
  else if(pan){view.x=pan.vx+p.x-pan.x;view.y=pan.vy+p.y-pan.y;pan.moved=true;}
  else{var h=pick(p.x,p.y);if(h!==hover){hover=h;cv.style.cursor=h?'pointer':'grab';}}});
cv.addEventListener('pointerup',function(){if(drag){select(drag);drag=null;}else if(pan&&!pan.moved){select(null);}pan=null;});
cv.addEventListener('wheel',function(e){e.preventDefault();var p=ptr(e),b=inv(p.x,p.y),k=Math.max(.3,Math.min(4,view.k*(e.deltaY<0?1.12:.9)));view.k=k;view.x=p.x-W/2-b.x*k;view.y=p.y-H/2-b.y*k;},{passive:false});
document.getElementById('q').addEventListener('input',function(e){q=e.target.value.trim().toLowerCase();var m=nodes.filter(vis);if(q&&m.length===1)select(m[0]);draw();});
window.addEventListener('resize',resize);
fetch('artex-graph/graph-public.json').then(function(r){return r.json();}).then(init).catch(function(){panel.textContent='Could not load graph data.';});
})();
