(function(){
'use strict';
var data,metric='median',MIN=30;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function fmt(m,v){if(v==null)return 'n/a';if(m==='median')return Math.round(v).toLocaleString('en-US');return Math.round(v*100)+'%';}
var LABEL={median:'median views',p100:'reached 100+ views',liked:'got at least one like'};
function chart(d){
  var max=0;d.groups.forEach(function(g){max=Math.max(max,g[metric]||0);});
  var best=d.groups.filter(function(g){return g.n>=MIN;}).reduce(function(a,g){return !a||g[metric]>a[metric]?g:a;},null);
  var h='<figure class="pb-card"><figcaption>'+esc(d.title)+'</figcaption><div class="pb-bars" role="list">';
  d.groups.forEach(function(g){var small=g.n<MIN,w=max?(g[metric]/max*100):0;
    h+='<div class="pb-row'+(g===best?' best':'')+(small?' small':'')+'" role="listitem" aria-label="'+esc(g.label)+': '+fmt(metric,g[metric])+' '+LABEL[metric]+', '+g.n+' replies'+(small?', small group':'')+'"><span class="pb-l">'+esc(g.label)+'</span><span class="pb-track"><span class="pb-fill" style="width:'+w+'%"></span></span><span class="pb-v">'+fmt(metric,g[metric])+'</span><span class="pb-n">n='+g.n+(small?' \u00b7 small':'')+'</span></div>';});
  return h+'</div></figure>';
}
function render(){
  var o=data.overall;
  document.getElementById('summary').innerHTML='<div class="pb-stat"><b>'+o.n+'</b><span>replies, '+esc(data.range.label)+'</span></div><div class="pb-stat"><b>'+o.median+'</b><span>median views per reply</span></div><div class="pb-stat"><b>'+o.mean.toLocaleString('en-US')+'</b><span>average views, pulled up by a few big ones</span></div><div class="pb-stat"><b>'+Math.round(o.top10_share*100)+'%</b><span>of all reply views came from the top 10 replies</span></div>';
  var h='';['size','lag','length','hour'].forEach(function(k){h+=chart(data.dims[k]);});
  document.getElementById('charts').innerHTML=h;
  var c=data.cross,t='<table class="risk-table pb-cross"><thead><tr><th>Followers of the account</th>';
  c.cols.forEach(function(col){t+='<th>Reply '+esc(col.toLowerCase())+'</th>';});t+='</tr></thead><tbody>';
  c.rows.forEach(function(r){t+='<tr><th scope="row">'+esc(r)+'</th>';c.cols.forEach(function(col){var x=c.cells[r+'|'+col];t+='<td><b>'+fmt(metric,x[metric])+'</b> <span class="muted">'+LABEL[metric]+' \u00b7 n='+x.n+'</span></td>';});t+='</tr>';});
  document.getElementById('cross').innerHTML=t+'</tbody></table>';
}
[].forEach.call(document.querySelectorAll('[data-metric]'),function(b){b.onclick=function(){metric=b.getAttribute('data-metric');[].forEach.call(document.querySelectorAll('[data-metric]'),function(o){var on=o===b;o.className='chip'+(on?' on':'');o.setAttribute('aria-pressed',on);});render();};});
fetch('reply-playbook/stats.json').then(function(r){return r.json();}).then(function(d){data=d;render();}).catch(function(){document.getElementById('charts').textContent='Could not load the data.';});
})();
