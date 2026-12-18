/* occ_ui.js — إعدادات مشتركة: الصوت، الاهتزاز، الجودة */
(function(root){
  var KEY='occ.settings';
  var def={sound:true, haptics:true, quality:'high'};
  function load(){ try{ return Object.assign({},def,JSON.parse(LS.get(KEY)||'{}')); }catch(e){ return Object.assign({},def); } }
  function save(o){ try{ LS.set(KEY,JSON.stringify(o)); }catch(e){} }
  var S=load();
  var ctx=null;

  /* ==== محوّل واحد لكل الأرقام: أي رقم لاتيني في نص أي شاشة يتحول لعربي ==== */
  /* قرار main: أرقام لاتينية 0-9 في اللعبة كلها — المحوّل بقى بلا مفعول */
  var ARD='0123456789';
  function toAr(v){ return String(v==null?'':v); }
  function arSweep(root){ /* ملغي: مفيش تحويل لعربي */ }
  var _arT=null, _arBusy=false;
  function arQueue(){
    if(_arT) return;
    _arT=setTimeout(function(){ _arT=null; if(_arBusy) return; _arBusy=true; try{ arSweep(document.body); }finally{ _arBusy=false; } }, 50);
  }
  if(window.MutationObserver){
    try{ new MutationObserver(arQueue).observe(document.body,{childList:true,subtree:true,characterData:true}); }catch(e){}
  }

  function beep(kind){
    if(!S.sound) return;
    try{
      if(!ctx) ctx=new (window.AudioContext||window.webkitAudioContext)();
      var t=ctx.currentTime, o=ctx.createOscillator(), g=ctx.createGain();
      o.type='triangle';
      o.frequency.setValueAtTime(kind==='gold'?520:kind==='bad'?180:360, t);
      o.frequency.exponentialRampToValueAtTime(kind==='gold'?760:kind==='bad'?120:300, t+0.07);
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.09,t+0.008);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.12);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t+0.14);
    }catch(e){}
  }
  function buzz(ms){ if(S.haptics && navigator.vibrate) try{ navigator.vibrate(ms||12); }catch(e){} }
  function applyQuality(){ document.documentElement.classList.toggle('lowq', S.quality==='low'); document.body.classList.toggle('lowq', S.quality==='low'); }
  function init(){
    applyQuality();
    document.addEventListener('click', function(e){
      var t=e.target.closest('button,.btn,.nb,.mi,.dc,.c,.fr,.sw,.tile');
      if(!t || t.disabled) return;
      beep('click'); buzz(10);
    }, true);
  }
  var UI={
    get settings(){ return S; },
    set:function(k,v){ S[k]=v; save(S); if(k==='quality') applyQuality(); },
    beep:beep, buzz:buzz, applyQuality:applyQuality, toAr:toAr, arSweep:arSweep,
    toast:function(m,ms){
      var t=document.getElementById('toast'); if(!t) return;
      t.textContent=m; t.classList.add('on'); clearTimeout(t._x);
      t._x=setTimeout(function(){ t.classList.remove('on'); }, ms||1900);
    },
    fmt:function(n){ return window.NUM? NUM.n(n) : String(Math.floor(Number(n)||0)); },
    /* قاعدة الأرقام (قرار main): mode='exact' للأرقام اللي بتتاخد مرة واحدة،
       mode='compact' لأرصدة الشريط العلوي. الاختصار بيفضل يقرا رقم واحد بمسافة قصيرة. */
    num:function(n,mode){ return window.NUM? NUM.n(n) : String(Math.round(Number(n)||0)); },
    full:function(n){ return window.NUM? NUM.n(n) : String(Math.round(Number(n)||0)); },
    load:function(){ try{ return JSON.parse((window.ST?ST.get('occ.save'):LS.get('occ.save'))||'null'); }catch(e){ return null; } },
    store:function(s){ try{ (window.ST?ST.set('occ.save',JSON.stringify(s)):LS.set('occ.save',JSON.stringify(s))); }catch(e){} }
  };
  root.UI=UI;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})(window);

/* ==== أيقونات الوحدات الخطية (8) — SVG داخلي: حاد على أي مقاس، مفيش صور ==== */
(function(){
  var ICONS={
    inf:'<circle cx="12" cy="6.2" r="2.3"/><path d="M6.5 20v-1.6a3.2 3.2 0 0 1 3.2-3.2h4.6a3.2 3.2 0 0 1 3.2 3.2V20"/><path d="M9.4 20v-4.4M14.6 20v-4.4"/><path d="M8.6 11.2l7.2-3.4"/>',
    armor:'<path d="M3.2 16.5h17.6"/><path d="M4.6 16.5v-3.1a1.6 1.6 0 0 1 1.6-1.6h8.2l2.4 2.2h2.4"/><path d="M8.4 11.8V9.4h5.4v2.4"/><path d="M13.8 10.2h7.4"/><circle cx="7.4" cy="18.2" r="1.7"/><circle cx="12" cy="18.2" r="1.7"/><circle cx="16.6" cy="18.2" r="1.7"/>',
    air:'<path d="M12 3.2l2.2 6.4 6.6 3.4v2.1l-6.6-1.6v3.2l2.4 1.7v1.6L12 19.2l-4.6.8v-1.6l2.4-1.7v-3.2L3.2 15.1v-2.1l6.6-3.4z"/>',
    navy:'<path d="M3.4 15.4h17.2l-2.2 4.2H5.6z"/><path d="M7.6 15.4V9.6h8.8v5.8"/><path d="M12 9.6V4.8"/><path d="M12 6.4h3.4"/>',
    aa:'<path d="M3.6 15.6h13.2"/><path d="M5 15.6v-3.4h7.4l1.8 1.6"/><path d="M9 12.2V9.4h4.2"/><path d="M13.2 9.4l6.6-3.6M14.6 11.2l6.4-2.6"/><circle cx="6.6" cy="17.8" r="1.5"/><circle cx="11" cy="17.8" r="1.5"/><circle cx="15.4" cy="17.8" r="1.5"/>',
    art:'<path d="M3.2 16.2h12.4"/><path d="M4.4 16.2v-3.6h7.8l2 2"/><path d="M10.6 12.6l8.4-6.4"/><path d="M19 6.2l1.8-1.4"/><circle cx="6.6" cy="18" r="1.5"/><circle cx="10.8" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>',
    apc:'<path d="M3.4 15.2h17.2"/><path d="M4.6 15.2v-3.6h11.2l3.6 2.4v1.2"/><path d="M9.6 11.6V9.2h4.2v2.4"/><path d="M13.8 10.4h3.2"/><circle cx="6.4" cy="17.6" r="1.5"/><circle cx="10.4" cy="17.6" r="1.5"/><circle cx="14.4" cy="17.6" r="1.5"/><circle cx="18.4" cy="17.6" r="1.5"/>',
    sub:'<ellipse cx="12" cy="14.8" rx="9" ry="2.6"/><path d="M10.2 12.6V9.2h3.6v3.4"/><path d="M12 9.2V5.8h2.2"/>',
  };
  function iconSvg(id,size,color){
    var p=ICONS[id]||ICONS.inf, s=size||20;
    return '<svg class="uic" viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="'+(color||'currentColor')+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
  }
  window.ICONS=ICONS; window.iconSvg=iconSvg;
})();

/* ==== عدّ عربي صح: 1 واحدة · 2 اثنتان · 3–10 جمع قلة · 11+ مفرد ==== */
(function(){
  var ARD='0123456789';
  function toAr(v){ return String(v==null?'':v); }   /* قرار main: أرقام لاتينية دايماً */
  function arCount(n,f){
    n=Math.round(Number(n)||0);
    if(n===0) return f.zero||('ولا '+f.one);
    if(n===1) return f.one;
    if(n===2) return f.two;
    if(n>=3&&n<=10) return toAr(n)+' '+f.few;
    return toAr(n)+' '+f.many;
  }
  window.arCount=arCount;
  window.FORM={
    wilaya:{zero:'ولا ولاية',one:'ولاية واحدة',two:'ولايتان',few:'ولايات',many:'ولاية'},
    country:{zero:'ولا دولة',one:'دولة واحدة',two:'دولتان',few:'دول',many:'دولة'},   /* S.owned.length = عدد الدول مش المحافظات */
    unit:{zero:'ولا وحدة',one:'وحدة واحدة',two:'وحدتان',few:'وحدات',many:'وحدة'},
    soldier:{zero:'ولا جندي',one:'جندي واحد',two:'جنديان',few:'جنود',many:'جندي'},
    day:{zero:'ولا يوم',one:'يوم واحد',two:'يومان',few:'أيام',many:'يوم'},
    level:{zero:'ولا مستوى',one:'مستوى واحد',two:'مستويان',few:'مستويات',many:'مستوى'}
  };
})();
