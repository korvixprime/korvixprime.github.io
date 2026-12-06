/* NASA files document viewer: doc.html?id=<id>&p=<page>&q=<terms> */
(function(){
'use strict';
var K=window.KPSearch,esc=K.esc,$=function(i){return document.getElementById(i);};
var NAMES={apollo11:'Apollo 11',apollo13:'Apollo 13',reports:'NASA reports and studies',hubble:'Hubble images'},PAGES={apollo11:'apollo11.html',apollo13:'apollo13.html',reports:'reports.html',hubble:'hubble.html'};
var src=new K.Source({base:'data/',kind:'page'}),qs=new URLSearchParams(location.search),id=qs.get('id'),q=qs.get('q')||'',cur=Math.max(0,(+qs.get('p')||1)-1),d,di,n;
function fmt(x){return Number(x).toLocaleString('en-US');}
function size(b){return b>=1048576?(b/1048576).toFixed(1)+' MB':Math.round(b/1024)+' KB';}
function terms(){var P=K.parse(q);var t=P.words.slice();P.phrases.forEach(function(p){t=t.concat(p.t);});return t;}
function show(p){cur=Math.min(Math.max(p,0),Math.max(n-1,0));$('v-pn').value=cur+1;
  var u=new URL(location.href);u.searchParams.set('p',cur+1);history.replaceState(null,'',u);
  $('v-page').textContent='Loading…';
  src.unit(d.id,cur).then(function(t){var ts=terms();$('v-page').innerHTML=t.trim()?(ts.length?K.hilite(t,ts):esc(t)):'<span class="muted">(No text could be read from this page. It may be a photo, a drawing or a blank page; open the original to see it.)</span>';
    var m=$('v-page').querySelector('mark');if(m&&ts.length)m.scrollIntoView({block:'center'});});}
function findAll(){var ts=terms(),out=$('v-hits');out.innerHTML='';if(!ts.length||!n){$('v-hitnote').textContent='';return;}
  $('v-hitnote').textContent='Looking through all '+n+' pages…';var found=[],done=0,G=Math.ceil(n/src.meta.pg);
  for(var g=0;g<G;g++)(function(g){K.getJSON('data/text/'+encodeURIComponent(d.id)+'/'+g+'.json').catch(function(){return [];}).then(function(a){
    a.forEach(function(t,i){var f=' '+K.fold(t).replace(/[^a-z0-9]+/g,' ')+' ';if(ts.every(function(w){return f.indexOf(' '+w)>=0;}))found.push(g*src.meta.pg+i);});
    if(++done===G){found.sort(function(a,b){return a-b;});$('v-hitnote').textContent=found.length?'“'+q+'” is on '+found.length+' page'+(found.length>1?'s':'')+':':'No page has all of “'+q+'”.';
      found.slice(0,300).forEach(function(p){var b=document.createElement('button');b.type='button';b.className='chip'+(p===cur?' on':'');b.textContent='p. '+(p+1);b.onclick=function(){out.querySelectorAll('.chip').forEach(function(x){x.className='chip';});b.className='chip on';show(p);};out.appendChild(b);});}});})(g);}
src.load().then(function(){
  di=src.docs.findIndex(function(x){return x.id===id;});if(di<0){$('v-title').textContent='Document not found';return;}
  d=src.docs[di];n=d.p||0;document.title=d.t+' · NASA · Korvix Prime';
  $('v-title').textContent=d.t;$('v-crumb').innerHTML='<a href="../nasa.html">NASA</a> › <a href="'+PAGES[d.c]+'">'+esc(NAMES[d.c])+'</a>'+(d.se?' › '+esc(d.se):'');
  $('v-sub').textContent=d.st||'';
  if(d.th&&!d.pv)$('v-th').innerHTML='<img class="v-th" alt="First page of '+esc(d.t)+'" src="thumbs/'+encodeURIComponent(d.id)+'.jpg">';
  function dur(x){x=Math.round(x);var h=Math.floor(x/3600),m=Math.floor(x%3600/60),s=x%60;return (h?h+' h ':'')+m+' min '+s+' s';}
  var rows=[['Collection',NAMES[d.c]],['Series',d.se],['Date',d.y?(d.ye&&d.ye!==d.y?d.y+'–'+d.ye:d.y):'Unknown'],['Date from',d.y?d.ys:null],
    ['Type',d.ty],['Report number',d.rid],['NASA link',d.nb],['Pages',n&&d.ty==='Document'?fmt(n):null],['Parts',n&&d.ty==='Transcript'?fmt(n):null],['Length',d.du?dur(d.du):null],['Size',d.wh],
    ['Text',n&&d.ty==='Document'?(d.o?fmt(d.o)+' page'+(d.o>1?'s':'')+' read by OCR (scanned)':'Embedded text'):null],['File size',d.sz?size(d.sz):null],
    ['Original file name',d.fn],['Note',d.note],['Keywords',d.kw?d.kw.join(', '):null]];
  $('v-meta').innerHTML=rows.filter(function(r){return r[1]!=null&&r[1]!=='';}).map(function(r){return '<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>';}).join('');
  var b=[];if(d.ou)b.push('<a class="btn btn-sm" href="'+esc(d.ou)+'" rel="noopener">'+(d.ty==='Audio'?(d.fm==='wav'?'Download the WAV':'Download the MP3'):d.ty==='Image'?'Download the full TIFF':'Download original')+' ('+esc(d.uu?'UFO/UAP Files mirror':(src.meta.host_label||'mirror'))+')</a>');
  if(d.pr){var pd=src.docs.filter(function(x){return x.id===d.pr;})[0];if(pd)b.push('<a class="btn btn-sm btn-ghost" href="doc.html?id='+encodeURIComponent(pd.id)+'">'+(pd.ty==='Audio'?'Listen to the audio':'Read the transcript')+'</a>');}
  if(d.al){var ad=src.docs.filter(function(x){return x.id===d.al;})[0];if(ad)b.push('<a class="btn btn-sm btn-ghost" href="doc.html?id='+encodeURIComponent(ad.id)+'">'+(ad.fm==='wav'?'WAV version (download)':'MP3 version (play here)')+'</a>');}
  if(d.uu)b.push('<a class="btn btn-sm btn-ghost" href="'+esc(d.uu)+'">Same file in the UFO/UAP Files</a>');
  $('v-btns').innerHTML=b.join('');
  var vd=$('v-desc'),h='';
  if(d.ty==='Audio'&&d.ou&&d.fm==='wav')h+='<p style="margin:0">This is a WAV recording of mission day '+esc(d.t.replace(/^.*Day (\d+).*$/,'$1'))+', '+(d.sz?size(d.sz)+', ':'')+'so it is offered as a download only. Use the download button above; the MP3 version of the same day plays on its own page.</p><p class="u-help">Audio from the Apollo 11 folder; '+(d.pr?'the transcript of the same day is linked above.':'no transcript in the folder.')+'</p>';
  else if(d.ty==='Audio'&&d.ou)h+='<audio controls preload="none" style="width:100%;max-width:40rem" src="'+esc(d.ou)+'"></audio><p class="u-help">Streams from the mirror. Audio from the Apollo 11 folder; '+(d.pr?'the transcript of the same day is linked above.':'no transcript in the folder.')+'</p>';
  if(d.ty==='Image'&&d.pv)h+='<a href="'+esc(d.pv)+'" target="_blank" rel="noopener"><img src="'+esc(d.pv)+'" alt="'+esc(d.t)+'" style="max-width:100%;height:auto;border-radius:8px;border:1px solid var(--line-strong)"></a><p class="u-help">Reduced JPEG preview'+(d.wh?' of the '+esc(d.wh)+' original':'')+'. Use the download button for the full TIFF.</p>';
  if(d.desc)h+='<h2 style="margin:.8rem 0 .4rem;font-size:1.1rem">'+esc(d.dl||'Description')+'</h2><p style="white-space:pre-wrap;margin:0">'+esc(d.desc)+'</p>';
  if(h)vd.innerHTML=h;else vd.remove();
  $('v-credit').textContent=d.uu?'This file is also part of the UFO/UAP Files.':'';
  $('v-q').value=q;$('v-n').textContent=fmt(n);
  if(!n){$('v-reader').innerHTML='<p class="muted">This '+esc(d.ty.toLowerCase())+' file has no text to show.'+(d.pr?' Its transcript is linked above.':'')+'</p>';return;}
  $('v-prev').onclick=function(){show(cur-1);};$('v-next').onclick=function(){show(cur+1);};
  $('v-pn').onchange=function(){show((+this.value||1)-1);};
  $('v-qf').onsubmit=function(e){e.preventDefault();q=$('v-q').value.trim();var u=new URL(location.href);if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');history.replaceState(null,'',u);show(cur);findAll();};
  document.addEventListener('keydown',function(e){if(e.target.tagName==='INPUT')return;if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1);});
  var pr=src.docs[di-1],nx=src.docs[di+1];
  $('v-adj').innerHTML=(pr&&pr.c===d.c?'<a href="doc.html?id='+encodeURIComponent(pr.id)+'">← '+esc(pr.t)+'</a>':'<span></span>')+(nx&&nx.c===d.c?'<a href="doc.html?id='+encodeURIComponent(nx.id)+'">'+esc(nx.t)+' →</a>':'');
  show(cur);findAll();
}).catch(function(e){$('v-title').textContent='Could not load ('+e.message+')';});
})();
