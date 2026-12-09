/* Guide page: copy buttons, table of contents highlight, back to top. No dependencies. */
(function(){
'use strict';
document.querySelectorAll('.code-copy').forEach(function(b){
  b.addEventListener('click',function(){
    var code=b.closest('.code').querySelector('code').textContent;
    var done=function(){var t=b.textContent;b.textContent='Copied';b.classList.add('done');setTimeout(function(){b.textContent='Copy';b.classList.remove('done');},1600);};
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(code).then(done,fallback);}else fallback();
    function fallback(){var ta=document.createElement('textarea');ta.value=code;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done();}catch(e){b.textContent='Press Ctrl+C';}document.body.removeChild(ta);}
  });
});
var links=[].slice.call(document.querySelectorAll('.gd-toc a'));
var map={};links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
var heads=[].slice.call(document.querySelectorAll('.gd-body h1[id],.gd-body h2[id]'));
function setOn(id){
  links.forEach(function(a){a.classList.remove('on');});
  var a=map[id];if(!a)return;a.classList.add('on');
  var li=a.parentNode,chap=li.classList.contains('l1')?li:li.previousElementSibling;
  while(chap&&!chap.classList.contains('l1'))chap=chap.previousElementSibling;
  document.querySelectorAll('.gd-toc .l2').forEach(function(x){x.classList.remove('show');});
  if(chap){var n=chap.nextElementSibling;while(n&&n.classList.contains('l2')){n.classList.add('show');n=n.nextElementSibling;}}
  var box=document.querySelector('.gd-toc');
  if(box&&box.scrollHeight>box.clientHeight){var r=a.getBoundingClientRect(),br=box.getBoundingClientRect();if(r.top<br.top||r.bottom>br.bottom)box.scrollTop+=r.top-br.top-br.height/3;}
}
var ticking=false;
function onScroll(){
  if(ticking)return;ticking=true;
  requestAnimationFrame(function(){
    ticking=false;var cur=heads[0];
    for(var i=0;i<heads.length;i++){if(heads[i].getBoundingClientRect().top<=(window.innerWidth<=760?210:130))cur=heads[i];else break;}
    if(cur)setOn(cur.id);
    var t=document.getElementById('gd-top');if(t)t.classList.toggle('show',window.scrollY>1200);
  });
}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
document.querySelectorAll('.gd-toc-m a').forEach(function(a){a.addEventListener('click',function(){document.querySelector('.gd-toc-m').removeAttribute('open');});});
})();
