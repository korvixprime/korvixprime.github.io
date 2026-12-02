/* Korvix Prime archive search engine. Plain JS, no dependencies, works on any prebuilt static index:
   docs.json + idx/<2-char prefix>.json, postings token -> [[doc, tf, inTitle, [pages or chunks]]].
   kind 'page': text/<id>/<n>.json holds pages n*pg..; kind 'chunk': text/<id>/<n>.txt (Snowden archive). */
(function(){
'use strict';
var STOP={};'the a an and or of to in on for by with at from as is are was were be been this that these those it its not no but if then than into over under about after before can will would should could may might shall do does did has have had i we you he she they them our your their his her which who whom what when where why how all any each other such only own same so too very s t just also there here per via etc'.split(' ').forEach(function(w){STOP[w]=1;});
function fold(s){return String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');}
function toks(s){return (fold(s).match(/[a-z0-9]+/g)||[]).filter(function(t){return t.length>=2&&t.length<=24&&!STOP[t];});}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function gzUrl(u){var i=u.indexOf('?');return i<0?u+'.gz':u.slice(0,i)+'.gz'+u.slice(i);}
function getJSON(u){
  function plain(){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+' '+r.status);return r.json();});}
  return fetch(gzUrl(u)).then(function(r){
    if(!r.ok)return plain();
    if(typeof DecompressionStream!=='function')return plain();
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json().catch(function(){return plain();});
  }, function(){return plain();});
}
function parse(q){
  var phrases=[],neg=[],words=[];
  q=q.replace(/"([^"]+)"/g,function(_,p){var t=toks(p);if(t.length)phrases.push({raw:p.trim(),t:t});return ' ';});
  q.split(/\s+/).forEach(function(w){if(!w)return;if(w[0]==='-'&&w.length>1){neg=neg.concat(toks(w.slice(1)));}else words=words.concat(toks(w));});
  return {phrases:phrases,neg:neg,words:words,prefix:/[a-z0-9]$/i.test(q.trim())&&words.length?words[words.length-1]:null};
}
function norm(s){return ' '+fold(s).replace(/[^a-z0-9]+/g,' ')+' ';}
function Source(cfg){this.cfg=cfg;this.base=cfg.base;this.kind=cfg.kind||'page';this.shardCache={};this.textCache={};this.meta=null;}
Source.prototype.load=function(){var me=this;return this._l||(this._l=getJSON(this.base+'docs.json?v=4').then(function(m){me.meta=m;me.docs=m.docs;me.sh={};m.shards.forEach(function(s){me.sh[s]=1;});return me;}));};
Source.prototype.shard=function(p){if(!this.sh[p])return Promise.resolve({});return this.shardCache[p]||(this.shardCache[p]=getJSON(this.base+'idx/'+p+'.json'));};
// page (kind page) or chunk (kind chunk) text
Source.prototype.unit=function(id,n){
  var me=this;
  if(this.kind==='chunk'){var k=id+'/'+n;return this.textCache[k]||(this.textCache[k]=fetch(this.base+'text/'+k+'.txt').then(function(r){return r.ok?r.text():'';}));}
  var pg=this.meta.pg,g=Math.floor(n/pg),key=id+'/'+g;
  var p=this.textCache[key]||(this.textCache[key]=getJSON(this.base+'text/'+key+'.json').catch(function(){return [];}));
  return p.then(function(a){return a[n%pg]||'';});
};
Source.prototype.term=function(t,asPrefix){
  return this.shard(t.slice(0,2)).then(function(s){
    var m={};
    function add(pl,exact){pl.forEach(function(p){var e=m[p[0]];if(!e)e=m[p[0]]={tf:0,title:0,ch:[]};e.tf+=exact?p[1]:p[1]*.5;e.title=Math.max(e.title,p[2]);if(e.ch.length<24)e.ch=e.ch.concat(p[3]);});}
    if(s[t])add(s[t],true);
    if(asPrefix&&t.length>=3)Object.keys(s).forEach(function(k){if(k!==t&&k.indexOf(t)===0)add(s[k],false);});
    return m;
  });
};
// returns {hits:[{d,s,ch}],P}; ch[0] is the best page/chunk to show
Source.prototype.search=function(q){
  var me=this,P=parse(q),all=P.words.slice();P.phrases.forEach(function(p){all=all.concat(p.t);});
  if(!all.length)return Promise.resolve({hits:[],P:P,empty:true});
  var uniq=all.filter(function(t,i){return all.indexOf(t)===i;});
  return this.load().then(function(){return Promise.all(uniq.map(function(t){return me.term(t,t===P.prefix&&P.phrases.length===0);}));}).then(function(maps){
    var cand=null;maps.forEach(function(m){var ks=Object.keys(m);cand=cand?cand.filter(function(d){return m[d];}):ks;});
    return Promise.all(P.neg.map(function(t){return me.term(t,false);})).then(function(nm){
      nm.forEach(function(m){cand=cand.filter(function(d){return !m[d];});});
      var N=me.meta.count;
      var scored=cand.map(function(d){var s=0,inter=null,any=[];
        maps.forEach(function(m){var e=m[d],idf=Math.log(1+N/Object.keys(m).length);s+=(Math.log(1+e.tf)+e.title*3)*idf;
          inter=inter?inter.filter(function(c){return e.ch.indexOf(c)>=0;}):e.ch.slice();any=any.concat(e.ch);});
        return {d:+d,s:s,ch:inter.concat(any).filter(function(c,i,a){return a.indexOf(c)===i;})};});
      if(!P.phrases.length)return {hits:scored,P:P};
      return Promise.all(scored.map(function(h){
        var doc=me.docs[h.d],need=P.phrases.map(function(p){return ' '+p.t.join(' ')+' ';});
        var ttl=norm([doc.t||doc.title,doc.st,doc.desc].join(' '));if(need.every(function(n){return ttl.indexOf(n)>=0;})){h.s+=10;return h;}
        var cs=h.ch.slice(0,30);
        return Promise.all(cs.map(function(c){return me.unit(doc.id,c).then(function(t){return {c:c,t:norm(t)};});})).then(function(ts){
          var ok=need.every(function(n){return ts.some(function(x){return x.t.indexOf(n)>=0;});});
          if(ok){var first=ts.filter(function(x){return x.t.indexOf(need[0])>=0;})[0];h.ch=[first.c].concat(h.ch.filter(function(c){return c!==first.c;}));h.s+=2;return h;}
          // postings keep at most 24 pages per word; for longer page-indexed docs scan the whole text before giving up
          if(me.kind!=='page'||h.ch.length<24||!(doc.p>24))return null;
          var all=[];for(var i=0;i<doc.p;i++)all.push(i);
          return Promise.all(all.map(function(c){return me.unit(doc.id,c).then(function(t){return {c:c,t:norm(t)};});})).then(function(ts2){
            var ok2=need.every(function(n){return ts2.some(function(x){return x.t.indexOf(n)>=0;});});if(!ok2)return null;
            var f2=ts2.filter(function(x){return x.t.indexOf(need[0])>=0;})[0];h.ch=[f2.c].concat(h.ch);h.s+=2;return h;});});
      })).then(function(r){return {hits:r.filter(Boolean),P:P};});
    });
  });
};
function hilite(s,terms){var out=esc(s);terms.forEach(function(w){out=out.replace(new RegExp('(^|[^a-z0-9])('+w.split('').join('[\\u0300-\\u036f]?')+'[a-z0-9]*)','gi'),'$1<mark>$2</mark>');});return out;}
// snippet from the best page; resolves {html, unit}
Source.prototype.snippet=function(h,P){
  var me=this,d=this.docs[h.d],terms=P.phrases.length?P.phrases[0].t:P.words;
  if(!terms.length||!h.ch.length){var fb=d.sm||d.desc||'';return Promise.resolve({html:fb?hilite(fb.slice(0,260),terms)+(fb.length>260?' …':''):'',unit:null});}
  var tries=h.ch.slice(0,3);
  function at(i){if(i>=tries.length)return Promise.resolve({html:'',unit:null});
    return me.unit(d.id,tries[i]).then(function(t){
      var f=fold(t),best=-1;
      if(P.phrases.length){var m=new RegExp(P.phrases[0].t.join('[^a-z0-9]+')).exec(f);if(m)best=m.index;}
      for(var j=0;best<0&&j<terms.length;j++){var mm=new RegExp('(^|[^a-z0-9])'+terms[j]).exec(f);if(mm)best=mm.index+mm[1].length;}
      if(best<0)return at(i+1);
      var a=Math.max(0,best-110),b=Math.min(t.length,best+220),s=t.slice(a,b).replace(/\s+/g,' ');
      return {html:(a?'… ':'')+hilite(s,terms)+(b<t.length?' …':''),unit:tries[i]};
    });}
  return at(0);
};
window.KPSearch={Source:Source,parse:parse,toks:toks,fold:fold,esc:esc,hilite:hilite,getJSON:getJSON};
})();
