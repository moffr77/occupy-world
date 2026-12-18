/* دليل أول حملة — خطوات على الشاشات الحقيقية، سهم وإضاءة على الزرار، نقاط تقدم وتخطي */
(function(){
  var K = 'occ.guide';
  var STEPS = [
    {p:'index.html',    s:'#cta',                       t:'دي شاشتك الرئيسية. زرار واحد كبير بيبدأ حملتك — دوس عليه.'},
    {p:'campaign.html', s:'#grid',                      t:'اختار الدولة اللي هتحكمها من هنا. مصر أول كارت وسهلة كبداية.'},
    {p:'campaign.html', s:'#doc',                       t:'اختار عقيدتك — كل واحدة بتديك ميزة مختلفة.'},
    {p:'campaign.html', s:'#go #btnnext',               t:'وبعدها دوس «ابدأ الحملة» عشان تبدأ فعليًا.'},
    {p:'base.html',     s:'#bld',                       t:'دي قاعدتك. من هنا تبني الوزارات والقطاعات اللي بتزوّد إنتاجك.'},
    {p:'world.html',    s:'#mapwrap',                   t:'ودي خريطة العالم. كل دولة بلوك لوحده واسمها تحتها، والأخضر اللي بتسيطره.'},
    {p:'world.html',    s:'#top #res',                  t:'فوق: ذهبك ونفطك وحديدك، وتحتها الزيادة في الساعة.'},
    {p:'world.html',    s:'#bottom .tab',               t:'الشريط ده لبناء جيشك. اضغط «الجيش» وبعدها «تصنيع وحدات جديدة» عشان تجنّد أول وحدة.'},
    {p:'world.html',    s:'#land path[data-id="LBY"]',  focus:'LBY', t:'اهجم على جارة: دي ليبيا. اضغط عليها واختار «هجوم» — هتشوف نسبة النجاح قبل ما تتحرك.'},
    {p:'battle.html',   s:'#log',                       t:'المعركة بتمشي جولات. كل جولة بتكتب ضربتك وردهم وخسائر الطرفين.'}
  ];
  var page = (location.pathname.split('/').pop() || 'index.html');

  function idx(){ var v = parseInt(localStorage.getItem(K), 10); return isNaN(v) ? 0 : v; }
  function setIdx(v){ try{ localStorage.setItem(K, String(v)); }catch(e){} }
  function off(){ try{ localStorage.setItem(K,'off'); }catch(e){} }

  function visible(el){
    if(!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }
  function findStep(from){
    for(var i=from; i<STEPS.length; i++){
      if(STEPS[i].p === page){
        var el = document.querySelector(STEPS[i].s);
        if(visible(el)) return i;
      }
    }
    return -1;
  }
  function nextPage(from){
    for(var i=from; i<STEPS.length; i++) if(STEPS[i].p !== page) return STEPS[i].p;
    return null;
  }

  var box, hole, arrow, dots;

  function build(){
    if(document.getElementById('gdwrap')) return;
    var st = document.createElement('style');
    st.textContent = '#gdwrap{position:fixed;inset:0;z-index:9997;pointer-events:none}'
      + '#gdhole{position:fixed;border:2px solid #f0d894;border-radius:10px;box-shadow:0 0 0 9999px rgba(2,6,11,.70),0 0 22px rgba(240,216,148,.55);transition:all .18s ease;pointer-events:none}'
      + '#gdbub{position:fixed;width:min(430px,86vw);border-radius:12px;padding:11px 13px 10px;pointer-events:none;'
      + 'background:linear-gradient(180deg,rgba(14,40,62,.99),rgba(6,18,30,.99));border:1.5px solid rgba(240,216,148,.75);'
      + 'box-shadow:0 16px 40px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.08);transition:all .18s ease}'
      + '#gdbub .gt{font-size:12.5px;line-height:1.55;color:#f2f6fa;font-weight:700}'
      + '#gdbub .gf{display:flex;align-items:center;gap:8px;margin-top:9px}'
      + '#gdbub .gd{display:flex;gap:5px;margin-right:auto;align-items:center}'
      + '#gdbub .gd i{width:7px;height:7px;border-radius:50%;background:rgba(226,189,99,.28);display:block}'
      + '#gdbub .gd i.on{background:#f0d894;box-shadow:0 0 8px rgba(240,216,148,.8)}'
      + '#gdbub button{pointer-events:auto;height:30px;padding:0 14px;border-radius:7px;font-family:inherit;font-size:11.5px;font-weight:800;cursor:pointer;'
      + 'border:1px solid rgba(226,189,99,.55);background:linear-gradient(180deg,#17395a,#0b2136);color:#eaf1f8}'
      + '#gdbub button.pri{background:linear-gradient(180deg,#f6e3a6,#e2bd63 45%,#a8792a);border-color:#f6e3a6;color:#1c1505}'
      + '#gdarr{position:fixed;width:0;height:0;pointer-events:none;transition:all .18s ease}';
    document.head.appendChild(st);
    var wrap = document.createElement('div');
    wrap.id = 'gdwrap';
    wrap.innerHTML = '<div id="gdhole"></div><div id="gdbub"><div class="gt" id="gdt"></div>'
      + '<div class="gf"><button class="pri" id="gdn">التالي</button><button id="gds">تخطي</button>'
      + '<div class="gd" id="gdd"></div></div></div>';
    document.body.appendChild(wrap);
    box = document.getElementById('gdbub');
    hole = document.getElementById('gdhole');
    dots = document.getElementById('gdd');
    document.getElementById('gdn').addEventListener('click', advance);
    document.getElementById('gds').addEventListener('click', function(){ off(); hide(); });
  }

  function hide(){
    var w = document.getElementById('gdwrap');
    if(w) w.style.display = 'none';
  }

  var watch = null, lastFocus = -1;
  function paint(i){
    var step = STEPS[i], el = document.querySelector(step.s);
    if(!el){ hide(); return; }
    if(step.focus && lastFocus !== i && window.occFocusCountry){ window.occFocusCountry(step.focus); lastFocus = i; }
    var r = el.getBoundingClientRect();
    var shown = r.width > 4 && r.height > 4;
    if(!shown){
      hole.style.display = 'none';
      document.getElementById('gdt').textContent = step.t;
      var d0=''; for(var k0=0;k0<STEPS.length;k0++) d0 += '<i class="'+(k0===i?'on':'')+'"></i>';
      dots.innerHTML = d0;
      box.style.left = Math.round((innerWidth - box.offsetWidth)/2) + 'px';
      box.style.top = '58px';
      var w0 = document.getElementById('gdwrap'); if(w0) w0.style.display = 'block';
      if(!watch) watch = setInterval(function(){ paint(idx()); }, 600);
      return;
    }
    hole.style.display = 'block';
    var pad = 6;
    hole.style.left = (r.left - pad) + 'px';
    hole.style.top = (r.top - pad) + 'px';
    hole.style.width = (r.width + pad*2) + 'px';
    hole.style.height = (r.height + pad*2) + 'px';
    document.getElementById('gdt').textContent = step.t;
    var d = '';
    for(var k=0;k<STEPS.length;k++) d += '<i class="'+(k===i?'on':'')+'"></i>';
    dots.innerHTML = d;
    var w = box.offsetWidth, h = box.offsetHeight;
    var below = r.bottom + 14 + h < innerHeight - 6;
    var top = below ? (r.bottom + 14) : Math.max(6, r.top - h - 14);
    var left = Math.min(Math.max(8, r.left + r.width/2 - w/2), innerWidth - w - 8);
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    var w2 = document.getElementById('gdwrap');
    if(w2) w2.style.display = 'block';
  }

  function advance(){
    var i = idx();
    var n = i + 1;
    while(n < STEPS.length && STEPS[n].p === page && !document.querySelector(STEPS[n].s)) n++;
    if(n >= STEPS.length){ off(); hide(); return; }
    setIdx(n);
    if(STEPS[n].p === page){ paint(n); return; }
    if(window.occGo) window.occGo(STEPS[n].p);
    else location.href = STEPS[n].p;
  }

  function start(){
    try{ localStorage.setItem('occ.tut2','1'); }catch(e){}   /* الدليل ده بدل التوتوريال القديم */
    if(localStorage.getItem(K) === 'off') return;
    if(page === 'world.html' && !window.__mapReady){ window.__guideKick = function(){ window.__guideKick = null; start(); }; return; }
    var i = idx();
    if(i < STEPS.length && STEPS[i].p !== page){
      for(var j=i; j<STEPS.length; j++){ if(STEPS[j].p === page){ i = j; setIdx(i); break; } }
    }
    i = findStep(i);
    if(i < 0) return;
    build();
    if(i !== idx()) setIdx(i);
    setTimeout(function(){ paint(i); }, 420);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
