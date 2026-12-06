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
Source.prototype.load=function(){var me=this;return this._l||(this._l=getJSON(this.base+'docs.json?v=1.0').then(function(m){me.meta=m;me.docs=m.docs;me.sh={};m.shards.forEach(function(s){me.sh[s]=1;});return me;}));};
Source.prototype.shard=function(p){if(!this.sh[p])return Promise.resolve({});return this.shardCache[p]||(this.shardCache[p]=getJSON(this.base+'idx/'+p+'.json'));};
function pool(items,n,fn){
  var i=0,out=new Array(items.length);
  function next(){if(i>=items.length)return Promise.resolve();var k=i++;return Promise.resolve(fn(items[k],k)).then(function(v){out[k]=v;return next();});}
  var rs=[],k;for(k=0;k<Math.min(n,items.length);k++)rs.push(next());
  return Promise.all(rs).then(function(){return out;});
}
Source.prototype.group=function(id,g){
  if(this.kind==='chunk'){var k=id+'/'+g;return this.textCache[k]||(this.textCache[k]=fetch(this.base+'text/'+k+'.txt').then(function(r){return r.ok?r.text().then(function(t){return [t];}):[''];}));}
  var key=id+'/'+g;
  return this.textCache[key]||(this.textCache[key]=getJSON(this.base+'text/'+key+'.json').catch(function(){return [];}));
};
// page (kind page) or chunk (kind chunk) text
Source.prototype.unit=function(id,n){
  if(this.kind==='chunk')return this.group(id,n).then(function(a){return a[0]||'';});
  var pg=this.meta.pg;
  return this.group(id,Math.floor(n/pg)).then(function(a){return a[n%pg]||'';});
};
Source.prototype._pages=function(id,cs){
  var me=this;
  return Promise.all(cs.map(function(c){return me.unit(id,c).then(function(t){return {c:c,t:norm(t)};});}));
};
// Scan pages [from, to) for a phrase. Batches text shards; stops at the first hit.
Source.prototype._scan=function(id,from,to,need){
  var me=this,pg=this.meta.pg||20,kind=this.kind,i=from,found=-1;
  function batch(){
    if(found>=0||i>=to)return Promise.resolve(found);
    if(kind==='chunk'){
      var cs=[];for(var k=0;k<8&&i<to;k++,i++)cs.push(i);
      return me._pages(id,cs).then(function(ts){
        for(var j=0;j<ts.length;j++)if(need.every(function(n){return ts[j].t.indexOf(n)>=0;})){found=ts[j].c;break;}
        return batch();
      });
    }
    var g0=Math.floor(i/pg),gs=[],k;
    for(k=0;k<4&&g0<=Math.floor((to-1)/pg);k++,g0++)gs.push(g0);
    i=(gs[gs.length-1]+1)*pg;
    return Promise.all(gs.map(function(g){return me.group(id,g).then(function(a){return {g:g,a:a};});})).then(function(rows){
      rows.sort(function(a,b){return a.g-b.g;});
      for(var r=0;r<rows.length&&found<0;r++){
        var a=rows[r].a,base=rows[r].g*pg,p;
        for(p=0;p<a.length;p++){
          var c=base+p;if(c<from||c>=to)continue;
          var t=norm(a[p]||'');
          if(need.every(function(n){return t.indexOf(n)>=0;})){found=c;break;}
        }
      }
      return batch();
    });
  }
  return batch();
};
Source.prototype.term=function(t,asPrefix){
  return this.shard(t.slice(0,2)).then(function(s){
    var m={};
    function add(pl,exact){pl.forEach(function(p){var e=m[p[0]];if(!e)e=m[p[0]]={tf:0,title:0,ch:[]};e.tf+=exact?p[1]:p[1]*.5;e.title=Math.max(e.title,p[2]);e.ch=e.ch.concat(p[3]);});}
    if(s[t])add(s[t],true);
    if(asPrefix&&t.length>=3)Object.keys(s).forEach(function(k){if(k!==t&&k.indexOf(t)===0)add(s[k],false);});
    return m;
  });
};
// returns {hits:[{d,s,ch}],P}; ch[0] is the best page/chunk to show
// onProg('more') is optional; called once if a capped posting list needs a tail scan.
Source.prototype.search=function(q,onProg){
  var me=this,P=parse(q),all=P.words.slice();P.phrases.forEach(function(p){all=all.concat(p.t);});
  if(!all.length)return Promise.resolve({hits:[],P:P,empty:true});
  var uniq=all.filter(function(t,i){return all.indexOf(t)===i;});
  return this.load().then(function(){return Promise.all(uniq.map(function(t){return me.term(t,t===P.prefix&&P.phrases.length===0);}));}).then(function(maps){
    var cand=null,by={};uniq.forEach(function(t,i){by[t]=maps[i];});
    maps.forEach(function(m){var ks=Object.keys(m);cand=cand?cand.filter(function(d){return m[d];}):ks;});
    return Promise.all(P.neg.map(function(t){return me.term(t,false);})).then(function(nm){
      nm.forEach(function(m){cand=cand.filter(function(d){return !m[d];});});
      var N=me.meta.count;
      var scored=cand.map(function(d){var s=0,inter=null,any=[];
        maps.forEach(function(m){var e=m[d],idf=Math.log(1+N/Object.keys(m).length);s+=(Math.log(1+e.tf)+e.title*3)*idf;
          inter=inter?inter.filter(function(c){return e.ch.indexOf(c)>=0;}):e.ch.slice();any=any.concat(e.ch);});
        return {d:+d,s:s,ch:inter.concat(any).filter(function(c,i,a){return a.indexOf(c)===i;})};});
      if(!P.phrases.length)return {hits:scored,P:P};
      // Phrase confirm: if any term's page list is complete, only fetch those pages.
      // If every term was capped at build time (chCap, default 24), also scan pages after the earliest cap.
      // chCap 0 (set by build_site.py after uncapping) means lists are complete — no tail scan.
      var cap=me.meta.chCap==null?24:me.meta.chCap,told=0;
      function confirm(h){
        var doc=me.docs[h.d],need=P.phrases.map(function(p){return ' '+p.t.join(' ')+' ';});
        var ttl=norm([doc.t||doc.title,doc.st,doc.desc].join(' '));
        if(need.every(function(n){return ttl.indexOf(n)>=0;})){h.s+=10;return h;}
        var docp=doc.p||0;
        function one(pi){
          if(pi>=P.phrases.length)return Promise.resolve(h);
          var phr=P.phrases[pi],n=' '+phr.t.join(' ')+' ';
          var lists=phr.t.map(function(t){var e=by[t]&&by[t][h.d];return (e&&e.ch)||[];});
          var complete=[],i,L=Infinity,anyTrunc=false;
          for(i=0;i<lists.length;i++){
            var ch=lists[i],tr=cap>0&&ch.length>=cap&&(ch.length?ch[ch.length-1]:-1)<docp-1;
            if(tr){anyTrunc=true;if(ch.length)L=Math.min(L,ch[ch.length-1]);}
            else complete.push(ch);
          }
          var pages;
          if(complete.length){
            pages=complete[0].slice();
            for(i=1;i<complete.length;i++)pages=pages.filter(function(c){return complete[i].indexOf(c)>=0;});
          }else{
            pages=lists.length?lists[0].slice():[];
            for(i=1;i<lists.length;i++)pages=pages.filter(function(c){return lists[i].indexOf(c)>=0;});
          }
          function hit(c){h.ch=[c].concat(h.ch.filter(function(x){return x!==c;}));h.s+=2;return h;}
          return me._pages(doc.id,pages).then(function(ts){
            var m=null,j;
            for(j=0;j<ts.length;j++)if(ts[j].t.indexOf(n)>=0){m=ts[j].c;break;}
            if(m!=null)return hit(m);
            if(complete.length||!anyTrunc||!(L+1<docp))return null;
            if(!told&&typeof onProg==='function'){told=1;onProg('more');}
            return me._scan(doc.id,L+1,docp,[n]).then(function(c){return c>=0?hit(c):null;});
          }).then(function(res){return res?one(pi+1):null;});
        }
        return one(0);
      }
      return pool(scored,8,confirm).then(function(r){return {hits:r.filter(Boolean),P:P};});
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
