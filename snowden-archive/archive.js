(function(){
'use strict';
// Snowden Archive search. Plain JS, no dependencies. Data is prebuilt by tools/build_site.py:
// docs.json (metadata), idx/<2-char prefix>.json (postings: token -> [[doc, tf, inTitle, [chunks]]]), text/<id>/<n>.txt
var BASE='snowden-archive/',PER=25,meta,docs,shardCache={},textCache={},state={q:'',sort:'rel',page:0,year:{},cls:{},outlet:{},browse:''};
var $=function(id){return document.getElementById(id);};
var STOP={};'the a an and or of to in on for by with at from as is are was were be been this that these those it its not no but if then than into over under about after before can will would should could may might shall do does did has have had i we you he she they them our your their his her which who whom what when where why how all any each other such only own same so too very s t just also there here per via etc'.split(' ').forEach(function(w){STOP[w]=1;});
function fold(s){return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');}
function toks(s){return (fold(s).match(/[a-z0-9]+/g)||[]).filter(function(t){return t.length>=2&&t.length<=24&&!STOP[t];});}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function getJSON(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json();});}
function shard(p){if(meta.shards.indexOf(p)<0)return Promise.resolve({});return shardCache[p]||(shardCache[p]=getJSON(BASE+'idx/'+p+'.json'));}
function chunk(id,n){var k=id+'/'+n;return textCache[k]||(textCache[k]=fetch(BASE+'text/'+k+'.txt').then(function(r){return r.ok?r.text():'';}));}
function parse(q){
  var phrases=[],neg=[],words=[];
  q=q.replace(/"([^"]+)"/g,function(_,p){var t=toks(p);if(t.length)phrases.push({raw:p.trim(),t:t});return ' ';});
  q.split(/\s+/).forEach(function(w){if(!w)return;if(w[0]==='-'&&w.length>1){neg=neg.concat(toks(w.slice(1)));}else words=words.concat(toks(w));});
  return {phrases:phrases,neg:neg,words:words,prefix:/[a-z0-9]$/i.test(q.trim())&&words.length?words[words.length-1]:null};
}
// postings for one term; the trailing term of a query also matches as a prefix (min 3 chars)
function term(t,asPrefix){
  return shard(t.slice(0,2)).then(function(s){
    var m={};
    function add(pl,exact){pl.forEach(function(p){var e=m[p[0]];if(!e)e=m[p[0]]={tf:0,title:0,ch:[]};e.tf+=exact?p[1]:p[1]*.5;e.title=Math.max(e.title,p[2]);if(e.ch.length<24)e.ch=e.ch.concat(p[3]);});}
    if(s[t])add(s[t],true);
    if(asPrefix&&t.length>=3)Object.keys(s).forEach(function(k){if(k!==t&&k.indexOf(t)===0)add(s[k],false);});
    return m;
  });
}
function norm(s){return fold(s).replace(/[^a-z0-9]+/g,' ');}
function search(q){
  var P=parse(q),all=P.words.slice();P.phrases.forEach(function(p){all=all.concat(p.t);});
  if(!all.length)return Promise.resolve(null);
  var uniq=all.filter(function(t,i){return all.indexOf(t)===i;});
  return Promise.all(uniq.map(function(t){return term(t,t===P.prefix&&P.phrases.length===0);})).then(function(maps){
    var cand=null;maps.forEach(function(m){var ks=Object.keys(m);cand=cand?cand.filter(function(d){return m[d];}):ks;});
    return Promise.all(P.neg.map(function(t){return term(t,false);})).then(function(nm){
      nm.forEach(function(m){cand=cand.filter(function(d){return !m[d];});});
      var scored=cand.map(function(d){var s=0,ch=[];maps.forEach(function(m,i){var e=m[d],idf=Math.log(1+meta.count/Object.keys(m).length);s+=(Math.log(1+e.tf)+e.title*3)*idf;ch=ch.concat(e.ch);});
        return {d:+d,s:s,ch:ch};});
      if(!P.phrases.length)return {hits:scored,P:P};
      // phrase check against the text chunks where the phrase's words occur
      return Promise.all(scored.map(function(h){
        var doc=docs[h.d],need=P.phrases.map(function(p){return ' '+p.t.join(' ')+' ';});
        var ttl=' '+norm(doc.title)+' ';if(need.every(function(n){return ttl.indexOf(n)>=0;})){h.s+=10;return h;}
        var cs=h.ch.filter(function(c,i){return h.ch.indexOf(c)===i;}).slice(0,30);
        return Promise.all(cs.map(function(c){return chunk(doc.id,c).then(function(t){return {c:c,t:' '+norm(t)+' '};});})).then(function(ts){
          var ok=need.every(function(n){return ts.some(function(x){return x.t.indexOf(n)>=0;});});
          if(!ok)return null;var first=ts.filter(function(x){return x.t.indexOf(need[0])>=0;})[0];h.ch=[first.c].concat(h.ch);return h;});
      })).then(function(r){return {hits:r.filter(Boolean),P:P};});
    });
  });
}
function filtered(list){
  function on(o){return Object.keys(o).some(function(k){return o[k];});}
  return list.filter(function(h){var d=docs[h.d];
    if(on(state.year)&&!state.year[d.year])return false;
    if(on(state.outlet)&&!state.outlet[d.outlet])return false;
    if(on(state.cls)&&!state.cls[d.highest_classification||'None detected'])return false;return true;});
}
function snippet(h,P){
  var d=docs[h.d],terms=P.phrases.length?P.phrases[0].t:P.words;if(!terms.length)return Promise.resolve('');
  var c=h.ch.length?h.ch[0]:0;
  return chunk(d.id,c).then(function(t){
    var f=fold(t),best=-1;
    if(P.phrases.length){var re=new RegExp(P.phrases[0].t.join('[^a-z0-9]+'));var m=re.exec(f);if(m)best=m.index;}
    for(var i=0;best<0&&i<terms.length;i++){var r=new RegExp('(^|[^a-z0-9])'+terms[i]);var mm=r.exec(f);if(mm)best=mm.index+mm[1].length;}
    if(best<0)return '';
    var a=Math.max(0,best-110),b=Math.min(t.length,best+220),s=t.slice(a,b).replace(/\s+/g,' ');
    var out=esc(s);terms.forEach(function(w){out=out.replace(new RegExp('(^|[^a-z0-9])('+w.split('').join('[\\u0300-\\u036f]?')+'[a-z0-9]*)','gi'),'$1<mark>$2</mark>');});
    return (a?'… ':'')+out+(b<t.length?' …':'');
  });
}
function size(b){return b>=1048576?(b/1048576).toFixed(1)+' MB':Math.round(b/1024)+' KB';}
function updateHash(){var q=state.q.trim();
  var h=[];if(q)h.push('q='+encodeURIComponent(q));if(state.sort!=='rel')h.push('sort='+state.sort);
    ['year','outlet','cls'].forEach(function(k){var v=Object.keys(state[k]).filter(function(x){return state[k][x];});if(v.length)h.push(k+'='+v.map(encodeURIComponent).join(','));});
    if(state.page)h.push('page='+(state.page+1));
    if(state.browse)h.push('browse='+state.browse);
    history.replaceState(null,'',h.length?'#'+h.join('&'):location.pathname);
}
var seq=0;
function render(){
  var my=++seq,q=state.q.trim();
  (q?search(q):Promise.resolve(null)).then(function(r){
    if(my!==seq)return;
    var P=r?r.P:{phrases:[],words:[]},hits=r?r.hits:docs.map(function(d,i){return {d:i,s:0,ch:[]};});
    hits=filtered(hits);
    hits.sort(function(a,b){var da=docs[a.d].pub_date||docs[a.d].year+'-99',db=docs[b.d].pub_date||docs[b.d].year+'-99';
      if(state.sort==='new')return da<db?1:da>db?-1:0;if(state.sort==='old'||!q)return da<db?-1:da>db?1:0;return b.s-a.s;});
    var pages=Math.ceil(hits.length/PER);if(state.page>=pages)state.page=0;
    var pg=hits.slice(state.page*PER,state.page*PER+PER);
    $('stats').textContent=(q?hits.length+(hits.length===1?' document matches':' documents match')+' "'+q+'"':hits.length+(hits.length===1?' document':' documents'))+(hits.length?' · showing '+(state.page*PER+1)+' to '+(state.page*PER+pg.length):'');
    var qs=q?'?q='+encodeURIComponent(q):'';
    $('res').innerHTML=pg.map(function(h,i){var d=docs[h.d];
      return '<li class="arc-hit"><a class="arc-title" href="'+BASE+'doc/'+encodeURIComponent(d.id)+'.html'+qs+'">'+esc(d.title)+'</a>'+
        '<div class="arc-sub">'+esc(d.pub_date||String(d.year))+' · '+esc(d.outlet)+' · '+d.pages+' page'+(d.pages===1?'':'s')+' · '+size(d.size_bytes)+
        (d.highest_classification?' · <span class="arc-cls">'+esc(d.highest_classification)+'</span>':'')+(d.ocr?' · OCR':'')+'</div>'+
        '<p class="arc-snip" id="sn'+my+'_'+i+'"></p></li>';}).join('')||'<li class="muted">No documents match. Try fewer words or clear the filters.</li>';
    if(q)pg.forEach(function(h,i){snippet(h,P).then(function(s){var el=$('sn'+my+'_'+i);if(el)el.innerHTML=s;});});
    var pn='';for(var p=0;p<pages&&pages>1;p++)pn+='<button type="button" class="chip'+(p===state.page?' on':'')+'" data-p="'+p+'" aria-pressed="'+(p===state.page)+'">'+(p+1)+'</button>';
    $('pager').innerHTML=pn;
    updateHash();
  }).catch(function(e){$('stats').textContent='Search failed to load: '+e.message;});
}
function chips(el,key,vals){
  el.innerHTML='';vals.forEach(function(v){var b=document.createElement('button');b.type='button';
    b.className='chip'+(state[key][v[0]]?' on':'');b.setAttribute('aria-pressed',!!state[key][v[0]]);b.innerHTML=esc(v[0])+' <span class="muted">'+v[1]+'</span>';
    b.onclick=function(){state[key][v[0]]=!state[key][v[0]];b.className='chip'+(state[key][v[0]]?' on':'');b.setAttribute('aria-pressed',!!state[key][v[0]]);state.page=0;render();};el.appendChild(b);});
}

// Browse view: year > outlet > documents, as nested <details> folders.
function buildTree(){
  var by={};docs.forEach(function(d,i){var y=by[d.year]||(by[d.year]={});(y[d.outlet]=y[d.outlet]||[]).push(i);});
  var html=Object.keys(by).sort().map(function(y){
    var outs=by[y],n=0;Object.keys(outs).forEach(function(o){n+=outs[o].length;});
    return '<details class="arc-year" data-year="'+y+'"><summary><span class="arc-folder" aria-hidden="true"></span>'+y+' <span class="muted">'+n+' files</span></summary>'+
      Object.keys(outs).sort(function(a,b){return outs[b].length-outs[a].length||a.localeCompare(b);}).map(function(o){
        return '<details class="arc-outlet"><summary><span class="arc-folder" aria-hidden="true"></span>'+esc(o)+' <span class="muted">'+outs[o].length+'</span></summary><ul>'+
          outs[o].map(function(i){var d=docs[i];return '<li><span class="muted">'+esc(d.pub_date||'')+'</span> <a href="'+BASE+'doc/'+encodeURIComponent(d.id)+'.html">'+esc(d.title)+'</a> <span class="muted">'+d.pages+' p</span> <a class="arc-pdfl" href="'+BASE+'pdfs/'+d.path.split('documents/')[1]+'">PDF</a></li>';}).join('')+'</ul></details>';
      }).join('')+'</details>';}).join('');
  $('browse').innerHTML=html;
  $('browse').addEventListener('toggle',function(e){var t=e.target;if(!t.classList||!t.classList.contains('arc-year'))return;
    var open=[].slice.call(document.querySelectorAll('.arc-year[open]')).map(function(x){return x.dataset.year;});
    state.browse=open.length?open.join(','):'';updateHash();},true);
  $('b-open').onclick=function(){document.querySelectorAll('.arc-year').forEach(function(x){x.open=true;});};
  $('b-close').onclick=function(){document.querySelectorAll('.arc-year,.arc-outlet').forEach(function(x){x.open=false;});state.browse='';updateHash();};
}
function openBrowse(scroll){
  if(!state.browse)return;var ys=state.browse.split(',');
  document.querySelectorAll('.arc-year').forEach(function(x){if(ys.indexOf(x.dataset.year)>=0||state.browse==='all')x.open=true;});
  if(scroll){var first=state.browse==='all'?$('browse-sec'):document.querySelector('.arc-year[open]')||$('browse-sec');first.scrollIntoView({block:'start'});}
}
function count(f){var c={};docs.forEach(function(d){var k=f(d);c[k]=(c[k]||0)+1;});return c;}
getJSON(BASE+'docs.json').then(function(m){
  meta=m;docs=m.docs;$('n-docs').textContent=m.count;
  $('ocr-note').textContent=m.ocr+' of '+m.count+' files had no embedded text and were read with OCR.';
  function fromHash(){var hs=new URLSearchParams(location.hash.slice(1));
    state.q=hs.get('q')||'';state.sort=hs.get('sort')||'rel';state.page=Math.max(0,(+hs.get('page')||1)-1);
    ['year','outlet','cls'].forEach(function(k){state[k]={};(hs.get(k)||'').split(',').filter(Boolean).forEach(function(v){state[k][v]=true;});});
    state.browse=hs.get('browse')||'';
    $('q').value=state.q;$('sort').value=state.sort;}
  fromHash();
  var y=count(function(d){return d.year;}),o=count(function(d){return d.outlet;}),c=count(function(d){return d.highest_classification||'None detected';});
  chips($('fy'),'year',Object.keys(y).sort().map(function(k){return [k,y[k]];}));
  chips($('fo'),'outlet',Object.keys(o).sort(function(a,b){return o[b]-o[a];}).map(function(k){return [k,o[k]];}));
  chips($('fc'),'cls',['TOP SECRET','SECRET','CONFIDENTIAL','UNCLASSIFIED','None detected'].filter(function(k){return c[k];}).map(function(k){return [k,c[k]];}));
  var t;$('q').addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){state.q=$('q').value;state.page=0;render();},220);});
  $('sort').onchange=function(){state.sort=this.value;render();};
  $('pager').onclick=function(e){var b=e.target.closest('[data-p]');if(b){state.page=+b.dataset.p;render();$('stats').scrollIntoView({block:'start'});}};
  $('clear').onclick=function(keep){if(keep!==true){state.year={};state.outlet={};state.cls={};}chips($('fy'),'year',Object.keys(y).sort().map(function(k){return [k,y[k]];}));
    chips($('fo'),'outlet',Object.keys(o).sort(function(a,b){return o[b]-o[a];}).map(function(k){return [k,o[k]];}));
    chips($('fc'),'cls',['TOP SECRET','SECRET','CONFIDENTIAL','UNCLASSIFIED','None detected'].filter(function(k){return c[k];}).map(function(k){return [k,c[k]];}));state.page=0;render();};
  buildTree();
  window.addEventListener('hashchange',function(){fromHash();openBrowse(true);$('clear').onclick.call(null,true);});
  render();openBrowse(true);
}).catch(function(e){$('stats').textContent='Could not load the archive: '+e.message;});
// exported for tests
window.__arc={search:search,parse:parse,docs:function(){return docs;}};
})();
