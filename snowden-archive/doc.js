(function(){
'use strict';
// Highlights the search words (?q=) in the extracted text and jumps to the first match.
document.querySelectorAll('[data-prev],[data-next]').forEach(function(a){if(!a.getAttribute('href'))a.style.visibility='hidden';});
var q=new URLSearchParams(location.search).get('q');if(!q)return;
var words=(q.toLowerCase().replace(/"/g,' ').match(/[^\s-][^\s]*/g)||[]).map(function(w){return w.replace(/[^a-z0-9\u00c0-\u024f]/g,'');}).filter(function(w){return w.length>1;});
var pre=document.getElementById('t');if(!pre||!words.length)return;
var re=new RegExp('('+words.map(function(w){return w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}).join('|')+')','gi');
pre.innerHTML=pre.innerHTML.replace(/(^|>)([^<]+)/g,function(_,a,b){return a+b.replace(re,'<mark>$1</mark>');});
var m=pre.querySelector('mark');if(m)m.scrollIntoView({block:'center'});
document.querySelectorAll('a[data-prev],a[data-next]').forEach(function(a){if(a.getAttribute('href'))a.href+='?q='+encodeURIComponent(q);});
})();
