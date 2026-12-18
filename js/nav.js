/* تنقل ناعم بين الشاشات: تلاشي 220 مللي بدل القطع، ومفيش وميض أبيض */
(function(){
  var css = 'html{background:#04090f}body{opacity:0;transition:opacity .22s ease}'
    + 'body.nav-in{opacity:1}body.nav-out{opacity:0}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  function show(){ document.body.classList.add('nav-in'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else requestAnimationFrame(show);

  function leave(url){
    if (!url) return;
    document.body.classList.remove('nav-in');
    document.body.classList.add('nav-out');
    setTimeout(function(){ location.href = url; }, 190);
  }
  window.occGo = leave;

  /* أي عنصر onclick بتاعه مجرد location.href يتحوّل لتنقل ناعم */
  function wire(){
    var els = document.querySelectorAll('[onclick]');
    for (var i = 0; i < els.length; i++){
      var el = els[i], code = el.getAttribute('onclick') || '';
      var m = code.replace(/\s+/g, '').match(/^location\.href=['"]([^'"]+)['"];?$/);
      if (m){
        el.removeAttribute('onclick');
        (function(u){ el.addEventListener('click', function(e){ e.preventDefault(); leave(u); }); })(m[1]);
      }
    }
    var gos = document.querySelectorAll('[data-go]');
    for (var k = 0; k < gos.length; k++){
      (function(el){
        el.addEventListener('click', function(e){ e.preventDefault(); leave(el.getAttribute('data-go')); });
      })(gos[k]);
    }
    var links = document.querySelectorAll('a[href$=".html"]');
    for (var j = 0; j < links.length; j++){
      (function(a){
        a.addEventListener('click', function(e){ e.preventDefault(); leave(a.getAttribute('href')); });
      })(links[j]);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
