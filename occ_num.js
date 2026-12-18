/* occ_num.js — الحارس الوحيد للأرقام في اللعبة كلها.
   قرار main 18/12 (5:44 ص): أرقام لاتينية 0-9 مع فاصلة آلاف «,» — عشان الخط بيرسم 0 و٬ كمعيّن
   وده بيلخبط «9,000» مع «90000». النصوص العربية العادية زي ما هي. */
(function(){
  var TH=',', DP='.', MINUS='-';
  function group(s){ return String(s).replace(/\B(?=(\d{3})+(?!\d))/g, TH); }
  function trimZeros(s){ if(s.indexOf('.')<0) return s; s=s.replace(/0+$/,''); if(s.slice(-1)==='.') s=s.slice(0,-1); return s; }

  /* عدد صحيح بمجموعات: 11096 -> 11,096 */
  function n(x){
    var v=Number(x);
    if(!isFinite(v)) return '—';
    if(Math.round(v)===0) return '0';
    var neg=v<0, a=Math.abs(Math.round(v));
    return (neg?MINUS:'')+group(String(a));
  }
  /* عدد عشري: نقطة عشرية وفاصلة آلاف */
  function d(x,p){
    var v=Number(x);
    if(!isFinite(v)) return '—';
    if(v===0) return '0';
    var neg=v<0, a=Math.abs(v);
    var s=(p==null)? trimZeros(a.toFixed(2)) : a.toFixed(p);
    var parts=s.split('.');
    return (neg?MINUS:'')+group(parts[0])+(parts[1]?DP+parts[1]:'');
  }
  /* الرقم كامل دايماً (قرار main: مفيش «90 ألف» — نكتب 90,000) */
  function k(x){ return n(x); }
  function pct(x,p){ return d(x,p==null?0:p)+'%'; }
  /* أي نص فيه أرقام هندية أو فواصل عربية -> نسخة لاتينية سليمة */
  function txt(s){
    if(s==null) return s;
    return String(s)
      .replace(/[\u0660-\u0669]/g,function(c){ return String(c.charCodeAt(0)-0x0660); })
      .replace(/\u066C/g,',').replace(/\u066B/g,'.');
  }
  window.NUM={n:n,d:d,k:k,pct:pct,txt:txt,AR:'0123456789',TH:TH,DP:DP};
})();
