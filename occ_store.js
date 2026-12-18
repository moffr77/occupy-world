/* ===== طبقة التخزين =====
   الترتيب: مخزن التطبيق الأصلي (NativeStore) → localStorage → الذاكرة.
   لو كله فشل، اللعبة بتكمل في الجلسة وبتقول للمستخدم مرة واحدة إن التقدم مش هيتحفظ. */
(function(){
  var mem={}, mode='mem', warned=false, NAT=null;
  try{ if(typeof NativeStore!=='undefined' && NativeStore && NativeStore.load) NAT=NativeStore; }catch(e){ NAT=null; }
  if(NAT){
    try{ var raw=NAT.load(); if(raw) mem['occ.save']=raw; mode='native'; }catch(e){ NAT=null; }
  }
  if(!NAT){
    try{ localStorage.setItem('__occ_t','1'); localStorage.removeItem('__occ_t'); mode='local'; }
    catch(e){ mode='mem'; }
  }
  (function(){
    var m=(location.hash||'').match(/[#&]s=([^&]+)/);
    if(m){ try{ mem['occ.save']=decodeURIComponent(m[1]); }catch(e){} }
  })();
  function banner(msg){
    if(warned) return; warned=true;
    try{
      var d=document.createElement('div');
      d.setAttribute('dir','rtl');
      d.style.cssText='position:fixed;left:8px;right:8px;bottom:64px;z-index:99999;background:linear-gradient(180deg,#3a2a10,#1a1206);border:1px solid #e8c877;border-radius:10px;padding:9px 12px;font-family:NotoAr,sans-serif;font-size:11px;line-height:1.6;color:#f4e6c4;box-shadow:0 8px 24px rgba(0,0,0,.6)';
      d.textContent=msg;
      var x=document.createElement('span');
      x.textContent=' تمام';
      x.style.cssText='color:#f0d894;font-weight:800;cursor:pointer;margin-inline-start:6px';
      x.onclick=function(){ d.parentNode&&d.parentNode.removeChild(d); };
      d.appendChild(x);
      (document.body||document.documentElement).appendChild(d);
      setTimeout(function(){ d.parentNode&&d.parentNode.removeChild(d); }, 14000);
    }catch(e){}
  }

  window.LS={
    get:function(k){ try{ return localStorage.getItem(k); }catch(e){ return (k in mem)?mem[k]:null; } },
    set:function(k,v){ try{ localStorage.setItem(k,v); return true; }catch(e){ mem[k]=v; return false; } },
    del:function(k){ try{ localStorage.removeItem(k); }catch(e){} }
  };
  /* ===== نسخة احتياطية + تحقق (قرار main 18/12): occ.save + occ.save.bak ===== */
  function validSave(txt){ if(!txt) return null; try{ var o=JSON.parse(txt); return (o&&o.iso&&o.owned)?o:null; }catch(e){ return null; } }
  function rawGet(k){
    if(mode==='native') return (k in mem)?mem[k]:null;
    if(mode==='local'){ try{ return localStorage.getItem(k); }catch(e){ mode='mem'; } }
    return (k in mem)?mem[k]:null;
  }
  function rawSet(k,v){
    mem[k]=v;
    if(mode==='native'){ try{ NAT.save(v); return true; }catch(e){ mode='local'; } }
    if(mode==='local'){ try{ localStorage.setItem(k,v); return true; }catch(e){ mode='mem'; } }
    return false;
  }
  window.ST={
    mode:mode,
    validSave:validSave,
    ready:function(){ if(mode==='mem') banner('مفيش مساحة تخزين على الجهاز — اللعبة هتشتغل عادي، بس تقدمك مش هيتحفظ بعد ما تقفلها.'); },
    get:function(k){
      var v=rawGet(k);
      if(k!=='occ.save') return v;
      if(validSave(v)) return v;
      /* الملف الأساسي تالف أو ناقص → نرجع للنسخة الاحتياطية ونصلّح الأساسي */
      var b=rawGet('occ.save.bak');
      if(validSave(b)){ try{ rawSet('occ.save',b); }catch(e){} return b; }
      return null;
    },
    set:function(k,v){
      if(k==='occ.save'){
        var prev=rawGet('occ.save');
        if(prev && validSave(prev)){ try{ rawSet('occ.save.bak',prev); }catch(e){} }
      }
      mem[k]=v;
      if(mode==='native'){ try{ NAT.save(v); return true; }catch(e){ mode='local'; } }
      if(mode==='local'){ try{ localStorage.setItem(k,v); return true; }catch(e){ mode='mem'; } }
      banner('مفيش مساحة تخزين على الجهاز — اللعبة هتشتغل عادي، بس تقدمك مش هيتحفظ بعد ما تقفلها.');
      return false;
    },
    del:function(k){ delete mem[k];
      if(mode==='native'){ try{ NAT.clear(); }catch(e){} return; }
      try{ localStorage.removeItem(k); }catch(e){} },
    go:function(url){ location.href=url+(mode==='mem'?('#s='+encodeURIComponent(mem['occ.save']||'')):''); },
    banner:banner
  };
  function boot(){ try{ window.ST.ready(); }catch(e){} }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(boot,350); });
  else setTimeout(boot,350);
})();
