/* «هدفك الجاي» — شريط هدف واحد دايم على الشاشة، بيتغيّر لوحده لما يخلص.
   بيشتغل على أي شاشة فيها المحرك + الحفظ: OCC_NEXT.mount('معرّف-العنصر') */
(function () {
  if (window.OCC_NEXT) return;

  function $(id) { return document.getElementById(id); }

  function fmt(n) { return window.NUM && NUM.n ? NUM.n(n) : String(Math.round(Number(n) || 0)); }

  /* أقرب حاجة مفيدة للاعب دلوقتي — بترتيب أولوية واضح */
  function compute(S) {
    if (!S || !window.OCC) return null;
    var O = window.OCC, C = window.C || {};

    /* ١) مكافأة اليوم — أقوى سبب يرجّعه */
    if (O.dailyInfo) {
      var d = O.dailyInfo(S, Date.now());
      if (d.available) {
        return {
          img: 'img/ui/r-gold.png',
          title: 'مكافأة اليوم ' + (d.dayIndex + 1) + ' مستنية',
          sub: fmt(d.gold) + ' ذهب' + (d.weekBonus ? ' + وحدة مجانية' : '') + ' · السلسلة ' + (d.streak || 0) + ' يوم',
          pct: 100,
          act: 'daily'
        };
      }
    }

    /* ٢) بناء تحت المستوى ٣ — التقدّم الأساسي */
    var best = null, bestPct = -1;
    for (var i = 0; i < O.BLD.length; i++) {
      var b = O.BLD[i], lv = O.bldLevel(S, b.id);
      if (lv >= 3 || lv >= b.max) continue;
      var c = O.bldCost(S, b.id);
      if (!c) continue;
      var have = 0, need = 0, k;
      for (k in c) { have += Math.min(S.res[k] || 0, c[k]); need += c[k]; }
      var pct = need > 0 ? Math.min(100, Math.round((have / need) * 100)) : 100;
      if (pct > bestPct) { bestPct = pct; best = { id: b.id, name: b.name, lv: lv, pct: pct, cost: c }; }
    }
    if (best) {
      return {
        img: 'img/bld/' + best.id + '.png',
        title: 'طوّر ' + best.name + ' للمستوى ' + (best.lv + 1),
        sub: best.pct >= 100 ? 'الموارد جاهزة — دوّس الكارت' : 'محتاج ' + best.pct + '% من الموارد',
        pct: best.pct,
        act: 'base'
      };
    }

    /* ٣) بحث متاح */
    if (O.RND) {
      for (var r = 0; r < O.RND.length; r++) {
        var rd = O.RND[r], rl = O.rndLevel(S, rd.id);
        if (rl >= O.RND_MAX) continue;
        var rc = O.rndCost(S, rd.id);
        if (rc && O.canPay(S, rc)) {
          return { img: 'img/ui/flask.png', title: 'ابحث: ' + rd.name, sub: 'المستوى ' + (rl + 1) + ' جاهز', pct: 100, act: 'research' };
        }
      }
    }

    /* ٤) جيش صغير — جنّد */
    var total = 0;
    for (var u in S.army) total += S.army[u] || 0;
    if (total < 60) {
      return { img: 'img/br/inf.png', title: 'جنّد وحدات', sub: 'جيشك ' + fmt(total) + ' وحدة — هدف ٦٠', pct: Math.min(100, Math.round(total / 60 * 100)), act: 'base' };
    }

    /* ٥) اهدف جارة */
    var tgt = (O.borders ? O.borders(S) : (O.targets ? O.targets(S) : null));
    if (tgt && tgt.length) {
      tgt = tgt.slice().sort(function(a,b){ return (O.attackOdds?O.attackOdds(S,b):0)-(O.attackOdds?O.attackOdds(S,a):0); });
      var t = tgt[0], nm = (C[t] && C[t].name) || t;
      return { img: 'img/flags/' + t + '.svg', title: 'اهجم على ' + nm, sub: 'فرصتك ' + (O.attackOdds ? Math.round(O.attackOdds(S, t) * 100) : 0) + '%', pct: 100, act: 'world' };
    }

    /* ٦) آخر حل: وسّع سيطرتك */
    return { img: 'img/ui/globe760.png', title: 'وسّع سيطرتك', sub: 'اضغط أي دولة على الخريطة', pct: 100, act: 'world' };
  }


  /* ستايل الشريط — بيتحقن مرة واحدة على أي شاشة */
  var CSS = '.nxbar{flex:0 0 auto;margin:6px 0 8px;border-radius:10px;overflow:hidden;cursor:pointer;' +
    'background:linear-gradient(180deg,#FFF6DC,#FFE3AE);border:1.5px solid #E2BD63;box-shadow:0 2px 6px rgba(0,0,0,.16)}' +
    '.nxin{display:flex;align-items:center;gap:8px;padding:4px 8px;height:auto;min-height:38px;box-sizing:border-box;position:relative}' +
    '.nximg{width:26px;height:26px;object-fit:contain;flex:0 0 auto}' +
    '.nxtx{flex:1 1 auto;min-width:0;text-align:right}' +
    '.nxttl{font-size:12.5px;font-weight:900;color:#5A3B00;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.nxsub{font-size:10px;color:#8A6A22;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.nxpv{position:absolute;left:0;bottom:0;height:3px;width:100%;background:rgba(0,0,0,.07)}' +
    '.nxpv i{display:block;height:100%;background:linear-gradient(90deg,#3FB27F,#7BD9A5);transition:width .4s}' +
    '@media (max-height:520px){.nxin{height:auto;min-height:30px;padding:2px 7px}.nxttl{font-size:11px}.nxsub{font-size:9px}' +
    '.nximg{width:20px;height:20px}.nxbar{margin:2px 8px 1px}}';
  function injectCSS(){
    if(document.getElementById('nxstyle')) return;
    var st=document.createElement('style'); st.id='nxstyle'; st.textContent=CSS;
    (document.head||document.documentElement).appendChild(st);
  }

  var HOST = null, LAST = '';

  function paint() {
    if (!HOST) return;
    var S = window.S;
    var n = compute(S);
    if (!n) return;
    var key = n.img + '|' + n.title + '|' + n.sub + '|' + n.pct;
    if (key === LAST) return;
    LAST = key;
    HOST.innerHTML =
      '<div class="nxin">' +
      '<img class="nximg" src="' + n.img + '" alt="">' +
      '<div class="nxtx"><div class="nxttl">' + n.title + '</div><div class="nxsub">' + n.sub + '</div></div>' +
      '<div class="nxpv"><i style="width:' + Math.max(2, Math.min(100, n.pct)) + '%"></i></div>' +
      '</div>';
    HOST.onclick = function () {
      try {
        if (n.act === 'daily' && window.claimDaily) return window.claimDaily();
        if (n.act === 'research') return ST.go('research.html');
        if (n.act === 'base') return ST.go('base.html');
        if (n.act === 'world' && location.pathname.indexOf('world') < 0) return ST.go('world.html');
      } catch (e) {}
    };
  }

  function mount(hostId) {
    injectCSS();
    var h = $(hostId);
    if (!h) return false;
    HOST = h;
    HOST.className = 'nxbar';
    paint();
    if (!mount._t) mount._t = setInterval(paint, 1000);
    return true;
  }

  window.OCC_NEXT = { compute: compute, mount: mount, paint: paint };
})();
