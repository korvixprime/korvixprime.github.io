/* UFO/UAP Files document viewer: doc.html?id=<id>&p=<page>&q=<terms> */
(function(){
'use strict';
var K=window.KPSearch,esc=K.esc,$=function(i){return document.getElementById(i);};
var NAMES={australia:'Australia',brazil:'Brazil',canada:'Canada',denmark:'Denmark',france:'France',germany:'Germany',newzealand:'New Zealand',spain:'Spain',uk:'United Kingdom',usa:'United States',wargov:'War.gov PURSUE'},PAGES={australia:'australia.html',brazil:'brazil.html',canada:'canada.html',denmark:'denmark.html',france:'france.html',germany:'germany.html',newzealand:'newzealand.html',spain:'spain.html',uk:'uk.html',usa:'usa.html',wargov:'wargov.html'};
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
  d=src.docs[di];n=d.p||0;document.title=d.t+' · UFO/UAP Files · Korvix Prime';
  $('v-title').textContent=d.t;$('v-crumb').innerHTML='<a href="../ufo-uap.html">UFO/UAP Files</a> › <a href="'+PAGES[d.c]+'">'+esc(NAMES[d.c])+'</a>'+(d.se?' › '+esc(d.se):'');
  $('v-sub').textContent=d.st||'';
  if(d.th)$('v-th').innerHTML='<img class="v-th" alt="First page of '+esc(d.t)+'" src="thumbs/'+encodeURIComponent(d.id)+'.jpg">';
  var rows=[['Collection',NAMES[d.c]],['Agency',d.ag],['Series',d.se],['Date',d.d||(d.y?(d.ye&&d.ye!==d.y?d.y+'–'+d.ye:d.y):'Unknown')],['Date from',d.y?d.ys:null],['Place',d.pl],
    ['Type',d.ty],['Pages',n?fmt(n):null],['Text',n?(d.o?fmt(d.o)+' page'+(d.o>1?'s':'')+' read by OCR (scanned)':'Embedded text'):null],['File size',d.sz?size(d.sz):null],
    ['Record ID',d.code||d.cia],['Released',d.rd?d.rd+(d.rel?' (PURSUE Release '+d.rel+')':''):null],['Original file name',d.f?d.f.split('/').pop():null],['Keywords',d.kw?d.kw.join(', '):null]];
  $('v-meta').innerHTML=rows.filter(function(r){return r[1]!=null&&r[1]!=='';}).map(function(r){return '<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>';}).join('');
  var b=[];if(d.url)b.push('<a class="btn btn-sm" href="'+esc(d.url)+'" rel="noopener noreferrer" target="_blank">'+(d.c==='wargov'?(d.ty==='Video'&&!/\.pdf/i.test(d.url)?'Watch on DVIDS':'Open on war.gov'):'Official copy: '+esc(d.ul||'source'))+'</a>');
  if(d.vid&&d.vid!==d.url)b.push('<a class="btn btn-sm btn-ghost" href="'+esc(d.vid)+'" rel="noopener noreferrer" target="_blank">Watch the video (DVIDS)</a>');
  if(d.ou)b.push('<a class="btn btn-sm btn-ghost" href="'+esc(d.ou)+'" rel="noopener">Download original ('+esc(src.meta.host_label||'mirror')+')</a>');
  if(d.ru)b.push('<a class="btn btn-sm btn-ghost" href="'+esc(d.ru)+'" rel="noopener noreferrer" target="_blank">Release announcement</a>');
  $('v-btns').innerHTML=b.join('');
  if(d.desc)$('v-desc').innerHTML='<h2 style="margin:0 0 .4rem;font-size:1.1rem">Official description (war.gov)</h2><p style="white-space:pre-wrap;margin:0">'+esc(d.desc)+'</p>';else $('v-desc').remove();
  if(d.c!=='wargov')$('v-credit').textContent=d.url?'An official copy of this record is linked above.':'';
  $('v-q').value=q;$('v-n').textContent=fmt(n);
  if(!n){$('v-reader').innerHTML='<p class="muted">This record is a '+esc(d.ty.toLowerCase())+' with no document text. The description and official link are above.</p>';return;}
  $('v-prev').onclick=function(){show(cur-1);};$('v-next').onclick=function(){show(cur+1);};
  $('v-pn').onchange=function(){show((+this.value||1)-1);};
  $('v-qf').onsubmit=function(e){e.preventDefault();q=$('v-q').value.trim();var u=new URL(location.href);if(q)u.searchParams.set('q',q);else u.searchParams.delete('q');history.replaceState(null,'',u);show(cur);findAll();};
  document.addEventListener('keydown',function(e){if(e.target.tagName==='INPUT')return;if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1);});
  var pr=src.docs[di-1],nx=src.docs[di+1];
  $('v-adj').innerHTML=(pr&&pr.c===d.c?'<a href="doc.html?id='+encodeURIComponent(pr.id)+'">← '+esc(pr.t)+'</a>':'<span></span>')+(nx&&nx.c===d.c?'<a href="doc.html?id='+encodeURIComponent(nx.id)+'">'+esc(nx.t)+' →</a>':'');
  show(cur);findAll();
}).catch(function(e){$('v-title').textContent='Could not load ('+e.message+')';});
})();
