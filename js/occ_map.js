/* ===== محرّك خريطة العالم — نسخة الأداء (طبقة واحدة + صفر شغل أثناء السحب) =====
   الخريطة نفسها صورة واحدة (img/mapbase.png) جوه #world، بتتحرك بالـtransform بس.
   الليبلات (علم + اسم + عواصم) على canvas واحد بنفس مقاس الخريطة (1000×394.4) جوه #world،
   فبتتحرك وتتكبّر مع الخريطة من غير أي إعادة رسم. الرسم بيحصل بس بعد نهاية الإيماءة أو تغيّر الحالة.
   - البلوك وحدة التصادم: يا يبان كامل يا يتشال كامل.
   - الترتيب: بلدك > أراضيك/المختار > اللي عليه نجمة > الأكبر مساحة. */
(function(){
  var ARD='0123456789';
  function arD(n){ return String(n).replace(/[0-9]/g,function(d){ return ARD[+d]; }); }

  var GEO=window.OCC_GEO||{}, CNT=window.OCC_COUNTRIES||{}, CITIES=window.OCC_CITIES||{}, PATHS=window.OCC_PATHS||{};

  /* اسم البلد مصدره واحد: occ_countries.js (CNT[id].name). أي اسم ناقص في occ_geo
     بيتاخد منه هنا — فتغيير أي اسم (منها إسرائيل) سطر واحد في مكان واحد. */
  (function(){ for(var id in GEO){ if(!GEO[id].n && CNT[id] && CNT[id].name) GEO[id].n=CNT[id].name; } })();

  var MW=1000, MH=394.4;

  /* ---- الأعلام ---- */
  var FLG={};
  (function(){ for(var id in GEO){ var im=new Image(); im.decoding='async'; im.src='img/flags/'+id+'.svg'; FLG[id]=im; } })();

  /* ---- حدود اليابسة (لدالة الملاءمة) ---- */
  var LAND=[1e9,1e9,-1e9,-1e9];
  (function(){
    for(var id in PATHS){
      var nums=String(PATHS[id]).match(/-?\d+(?:\.\d+)?/g)||[];
      if(nums.length<4) continue;
      for(var i=0;i+1<nums.length;i+=2){
        var x=+nums[i], y=+nums[i+1];
        if(x<LAND[0])LAND[0]=x; if(x>LAND[2])LAND[2]=x;
        if(y<LAND[1])LAND[1]=y; if(y>LAND[3])LAND[3]=y;
      }
    }
    var X0=Math.max(0,LAND[0]), Y0=Math.max(0,LAND[1]), X1=Math.min(MW,LAND[2]), Y1=Math.min(MH,LAND[3]);
    window.OCC_LANDBOX={x0:X0,y0:Y0,x1:X1,y1:Y1,w:X1-X0,h:Y1-Y0};
  })();

  /* صندوق كل بلد من مسارها — عشان الاسم مايخرجش بره بلده */
  var BB={};
  (function(){ for(var id in GEO){ var g=GEO[id]; if(!g||!g.d) continue;
    var n=String(g.d).match(/-?\d+(?:\.\d+)?/g)||[]; if(n.length<4) continue;
    var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(var i=0;i+1<n.length;i+=2){ var x=+n[i],y=+n[i+1]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
    BB[id]={x0:x0,y0:y0,x1:x1,y1:y1,w:x1-x0,h:y1-y0};
  } })();

  /* حلقات المضلعات + اختبار نقطة جوّه البلد */
  var RINGS={}, PAREA={};
  function polyArea(id){
    if(PAREA[id]!=null) return PAREA[id];
    var rs=rings(id), tot=0;
    for(var i=0;i<rs.length;i++){ var r=rs[i], a=0;
      for(var j=0,k2=r.length-2;j<r.length;k2=j,j+=2){ a+=r[k2]*r[j+1]-r[j]*r[k2+1]; }
      tot+=Math.abs(a/2); }
    return (PAREA[id]=tot);
  }
  function rings(id){
    if(RINGS[id]) return RINGS[id];
    var g=GEO[id], out=[];
    if(g&&g.d){ var ps=String(g.d).split('M');
      for(var i=0;i<ps.length;i++){ var n=ps[i].match(/-?\d+(?:\.\d+)?/g)||[];
        if(n.length<6) continue; var r=[];
        for(var j=0;j+1<n.length;j+=2){ r.push(+n[j],+n[j+1]); }
        out.push(r); } }
    RINGS[id]=out; return out;
  }
  var _BBS=null;
  function bbsAll(){
    if(_BBS) return _BBS;
    _BBS=[];
    for(var id in GEO){ var g=GEO[id]; if(!g||!g.d) continue;
      var bb=BB[id]; if(!bb) continue;
      _BBS.push({id:id,x0:bb.x0,y0:bb.y0,x1:bb.x1,y1:bb.y1}); }
    return _BBS;
  }
  /* نقطة جوّه دولة تانية غير id؟ — بترفض الاسم اللي بيقع على جاره */
  function inAnyOther(id,x,y){
    var L=bbsAll();
    for(var i=0;i<L.length;i++){ var b=L[i];
      if(b.id===id) continue;
      if(x<b.x0||x>b.x1||y<b.y0||y>b.y1) continue;
      if(inCountry(b.id,x,y)) return b.id; }
    return null;
  }
  function inCountry(id,x,y){
    var rs=rings(id), ins=false;
    for(var i=0;i<rs.length;i++){ var r=rs[i], c=false;
      for(var j=0,k=r.length-2;j<r.length;k=j,j+=2){
        var xi=r[j],yi=r[j+1],xj=r[k],yj=r[k+1];
        if(((yi>y)!=(yj>y)) && (x < (xj-xi)*(y-yi)/(yj-yi)+xi)) c=!c;
      }
      if(c) ins=!ins;
    }
    return ins;
  }

  var CV=null, CX=null, SC=3;
  var GAP=2;
  var FSMIN=7.2;

  function KW(){ return window.k||1; }
  function TXW(){ return window.tx||0; }
  function TYW(){ return window.ty||0; }
  function MWP(){ return document.getElementById('mapwrap'); }

  function ensure(){
    if(!CV){ CV=document.getElementById('lblc'); if(!CV) return false; CX=CV.getContext('2d'); }
    return true;
  }

  /* مناطق الواجهة اللي ممنوع أي بلوك يركب عليها — بالكوردينات بتاعة الخريطة */
  function uiRects(){
    var mw=MWP(); if(!mw) return [];
    var base=mw.getBoundingClientRect(), k=KW()||1, out=[];
    var cxw=mw.clientWidth/2, cyh=mw.clientHeight/2;
    var ids=['top','bottom','railL','zoomctl','ccard','objchip','maplegend','goalcard'];
    for(var i=0;i<ids.length;i++){
      var el=document.getElementById(ids[i]); if(!el) continue;
      if(el.offsetWidth===0&&el.offsetHeight===0) continue;
      var cs=null; try{ cs=getComputedStyle(el); }catch(e){}
      if(cs && (cs.visibility==='hidden' || +cs.opacity===0)) continue;   /* المخفي مش بيحجز مكان */
      if(el.id==='ccard' && !el.classList.contains('on')) continue;
      var r=el.getBoundingClientRect();
      if(!r.width||!r.height) continue;
      var x0=(r.left-base.left-cxw-TXW())/k+500, x1=(r.right-base.left-cxw-TXW())/k+500;
      var y0=(r.top-base.top-cyh-TYW())/k+197.2, y1=(r.bottom-base.top-cyh-TYW())/k+197.2;
      if(x1<0||x0>MW||y1<0||y0>MH) continue;
      out.push({x0:x0,y0:y0,x1:x1,y1:y1});
    }
    return out;
  }

  var SHORT={USA:'أمريكا',PNG:'بابوا غينيا',NCL:'كاليدونيا',MKD:'مقدونيا',TTO:'ترينيداد',GNQ:'غينيا الاستوائية',CAF:'أفريقيا الوسطى'};

  function prio(id){
    var S=window.S||null, sel=window.sel||null;
    if(S && id===S.iso) return 100;
    if(sel && id===sel) return 97;
    if(S && S.owned && S.owned.indexOf(id)>=0) return 92;
    if(CITIES[id] && CITIES[id].p) return 50;
    return 10;
  }

  /* لون اسم البلد = حالة أرضه بالظبط، صفر استثناء:
     أرضك ذهبي · معاهدة رمادي · على حدودك أحمر · الباقي أبيض.
     اللون مربوط بحالة الأرض من نفس الستيت اللي بيترسم بيها الحدود (path.mine/pact)،
     مش بأولوية الليبل — عشان الاسم مايتلوّنش كأنه أرضك وهو مش أرضك. */
  var LNB={};                       /* جيران أراضيك — بيتبني مرة كل رسمة */
  var COLS={mine:'#ffeab4', pact:'#c6bfb1', border:'#ff9a8a', none:'#fff8e6'};
  function landState(id){
    var S=window.S||null;
    if(!S) return 'none';
    try{ if(id===S.iso || (S.owned&&S.owned.indexOf(id)>=0)) return 'mine'; }catch(e){}
    try{ if(window.OCC&&window.OCC.isPacted&&window.OCC.isPacted(S,id)) return 'pact'; }catch(e){}
    if(LNB[id]) return 'border';
    return 'none';
  }
  function colOf(id){ return COLS[landState(id)]; }

  /* حجم الخط بالبكسل على الشاشة (بعد التحويل لمقاس الخريطة بنقسم على k) */
  function fontFor(sc,k){
    var t=(sc>=2.5)?2:((sc>=0.8)?1:0);          /* 3 مستويات حسب أهمية البلد */
    var base=[9.6,12.4,15.8][t];
    /* قرار main 18/12: الاسم لازم يصغّر مع الخريطة — مش يبقى أكبر من القارة اللي هو عليها */
    var zf=(k<0.85)?Math.pow(Math.max(0.18,k/0.85),1.35):Math.pow(Math.min(2.4,k),0.10);
    return base*zf;
  }

  function measure(fs,txt){ CX.font='700 '+fs.toFixed(2)+'px NotoAr, sans-serif'; return CX.measureText(txt).width; }

  var FGAP=1.5;   /* العلم لازق في اسمه: الفجوة الكلية على الشاشة ≤4px */
  function dims(fs,tw,kk){
    kk=kk||1;
    var gap=FGAP/kk;                     /* فجوة العلم/الاسم ببكسل شاشة ثابت */
    var fh=Math.max(4.6/kk,fs*0.52), fw=fh*1.35;
    var th=fs*1.28;
    var bw=Math.max(tw,fw)+3/kk, bh=fh+gap+th;
    return {fh:fh,fw:fw,bw:bw,bh:bh,th:th,gap:gap};
  }

  /* مقاس الاسم لوحده (من غير علم) — بنستخدمه في العرض الكامل */
  function dimsT(fs,tw,kk){
    kk=kk||1;
    return {fh:0,fw:0,bw:tw+2.2/kk,bh:fs*1.62,th:fs*1.5,gap:0};
  }

  /* 0.9.44: حالة كل ولاية على حدودك — أخضر = تقدر تهاجمها، باهت = أقوى منك.
     المصدر window.OCC_ODDS اللي world.html بيحسبه من OCC.attackOdds (مفيش أرقام مخترعة هنا). */
  function oddCol(id,def){
    /* 0.9.54: ولاية مهددة (العدو بيجمع قواته عليها) — أحمر مهما كانت حالتها */
    var th=window.OCC_THREAT;
    if(th && th[id]!=null) return '#FF6B5A';
    var m=window.OCC_ODDS; if(!m) return def;
    var v=m[id]; if(v==null) return def;
    /* تلات حالات مش حالتين: أخضر = مضمونة، برتقالي = مخاطرة حقيقية (30-60%)، باهت = متجربش */
    return v>=0.60 ? '#7BE495' : (v>=0.30 ? '#F5B34A' : '#93a3b3');
  }
  function oddDot(id,x,y){
    /* نقطة تحذير حمراء أكبر للولاية المهددة */
    var th=window.OCC_THREAT;
    if(th && th[id]!=null){
      CX.beginPath(); CX.arc(x,y,2.6,0,6.2832);
      CX.fillStyle='#FF6B5A'; CX.fill();
      CX.lineWidth=0.8; CX.strokeStyle='rgba(60,8,0,.9)'; CX.stroke();
      return;
    }
    var m=window.OCC_ODDS; if(!m) return;
    var v=m[id]; if(v==null||v<0.60) return;
    CX.beginPath(); CX.arc(x,y,1.7,0,6.2832);
    CX.fillStyle='#7BE495'; CX.fill();
    CX.lineWidth=0.5; CX.strokeStyle='rgba(3,12,20,.85)'; CX.stroke();
  }

  function drawBlock(s,it,col){
    col=col||colOf(it.id);
    var d=s.d, fs=s.fs, x=s.cx;
    if(s.noflag){
      CX.font='700 '+fs.toFixed(2)+'px NotoAr, sans-serif';
      CX.textAlign='center'; CX.textBaseline='middle'; CX.lineJoin='round';
      CX.lineWidth=Math.max(1.2,fs*0.2); CX.strokeStyle='rgba(3,12,20,.9)';
      CX.strokeText(it.n,x,s.cy); CX.fillStyle=oddCol(it.id,col); CX.fillText(it.n,x,s.cy);
      oddDot(it.id,x+CX.measureText(it.n).width/2+2.6,s.cy);
      return;
    }
    var kk=KW()||1;
    var fh=Math.max(5.4/kk,fs*0.66), fw=fh*1.5, gap=FGAP/kk;
    var bh=fh+gap+fs*1.5, y0=s.cy-bh/2;
    var fy=y0+0.6/kk;
    var img=FLG[it.id];
    if(img&&img.complete&&img.naturalWidth){
      try{ CX.drawImage(img, x-fw/2, fy, fw, fh); }catch(e){}
      CX.strokeStyle='rgba(4,14,24,.92)'; CX.lineWidth=0.7;
      CX.strokeRect(x-fw/2, fy, fw, fh);
    }
    CX.font='700 '+fs.toFixed(2)+'px NotoAr, sans-serif';
    /* الفجوة بتتحسب من حبر الاسم نفسه (actualBoundingBox) — مش من صندوق الخط:
       أسماء زي «مصر» مفيهاش حروف طويلة، فصندوق الخط بيسيب فجوة أكبر من المسموح */
    var _mt=CX.measureText(it.n), _asc=(_mt.actualBoundingBoxAscent||fs*0.56);
    var ty=fy+fh+gap+_asc-0.3/kk;
    CX.textAlign='center'; CX.textBaseline='middle'; CX.lineJoin='round';
    CX.lineWidth=Math.max(1.4,fs*0.21); CX.strokeStyle='rgba(3,12,20,.92)';
    CX.strokeText(it.n, x, ty);
    CX.fillStyle=oddCol(it.id,col);
    CX.fillText(it.n, x, ty);
    oddDot(it.id, x+CX.measureText(it.n).width/2+2.8, ty);
  }

  function segCross(x1,y1,x2,y2,segs){
    for(var i=0;i<segs.length;i++){ var s=segs[i];
      var d1=(x2-x1)*(s[1]-y1)-(y2-y1)*(s[0]-x1);
      var d2=(x2-x1)*(s[3]-y1)-(y2-y1)*(s[2]-x1);
      var d3=(s[2]-s[0])*(y1-s[1])-(s[3]-s[1])*(x1-s[0]);
      var d4=(s[2]-s[0])*(y2-s[1])-(s[3]-s[1])*(x2-s[0]);
      if(((d1>0)!=(d2>0))&&((d3>0)!=(d4>0))) return true;
    }
    return false;
  }
  /* اسم بخط رفيع بره البلد الصغير جدًا، بخط واصل من مركزه */
  function drawLeader(it,fs,cx,cy,bh,col,noText){
    col=col||colOf(it.id);
    var gx=it.x, gy=it.y;
    /* خط طويل قافز عبر البحر بيبان كأنه شرطة غلط على الخريطة — لو بعيد، الاسم يتشال أحسن */
    var _d=Math.sqrt((cx-gx)*(cx-gx)+(cy-gy)*(cy-gy))*k;
    if(_d>46) return;
    var ey=cy + (cy>gy? -bh/2 : bh/2);
    CX.strokeStyle='rgba(255,255,255,.35)'; CX.lineWidth=1/k;
    CX.beginPath(); CX.moveTo(gx,gy); CX.lineTo(cx,ey); CX.stroke();
    CX.beginPath(); CX.arc(gx,gy,1.0/k,0,6.2832); CX.fillStyle='rgba(255,255,255,.55)'; CX.fill();
    if(noText) return;   /* البلوك رسم اسمه بالفعل — ممنوع اسم تاني لنفس الدولة */
    CX.font='700 '+fs.toFixed(2)+'px NotoAr, sans-serif';
    CX.textAlign='center'; CX.textBaseline='middle'; CX.lineJoin='round';
    CX.lineWidth=Math.max(1.3,fs*0.22); CX.strokeStyle='rgba(3,12,20,.92)';
    CX.strokeText(it.n,cx,cy); CX.fillStyle=oddCol(it.id,col); CX.fillText(it.n,cx,cy);
  }

  function drawChip(gr,fs){
    var txt='+'+arD(Math.min(gr.n,99));
    var fh=Math.max(7,fs*0.8), fw=fh*1.5;
    CX.font='800 '+fs.toFixed(1)+'px NotoAr, sans-serif';
    var tw=CX.measureText(txt).width;
    var w=fw+tw+8, h=Math.max(12,fs*1.5);
    var x=gr.cx-w/2, y=gr.cy-h/2;
    CX.fillStyle='rgba(6,20,34,.92)';
    var r=Math.min(4,h/2);
    CX.beginPath();
    CX.moveTo(x+r,y); CX.lineTo(x+w-r,y); CX.quadraticCurveTo(x+w,y,x+w,y+r);
    CX.lineTo(x+w,y+h-r); CX.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    CX.lineTo(x+r,y+h); CX.quadraticCurveTo(x,y+h,x,y+h-r);
    CX.lineTo(x,y+r); CX.quadraticCurveTo(x,y,x+r,y); CX.closePath();
    CX.fill();
    CX.strokeStyle='rgba(226,189,99,.65)'; CX.lineWidth=0.8; CX.stroke();
    var img=FLG[gr.id];
    if(img&&img.complete&&img.naturalWidth){ try{ CX.drawImage(img,x+2,y+(h-fh)/2,fw,fh); }catch(e){} }
    CX.font='800 '+fs.toFixed(1)+'px NotoAr, sans-serif';
    CX.textAlign='left'; CX.textBaseline='middle';
    CX.fillStyle='#f0d894'; CX.fillText(txt, x+fw+5, y+h/2+0.5);
  }

  function chipProbe(gr,fs){
    var txt='+'+arD(Math.min(gr.n,99));
    var fh=Math.max(7,fs*0.8), fw=fh*1.5;
    CX.font='800 '+fs.toFixed(1)+'px NotoAr, sans-serif';
    var tw=CX.measureText(txt).width;
    var w=fw+tw+8, h=Math.max(12,fs*1.5);
    return {x0:gr.cx-w/2,y0:gr.cy-h/2,x1:gr.cx+w/2,y1:gr.cy+h/2};
  }

  function starPath(ctx,x,y,r){
    ctx.beginPath();
    for(var i=0;i<10;i++){ var ang=-Math.PI/2+i*Math.PI/5, rr=(i%2?r*0.42:r);
      var px=x+Math.cos(ang)*rr, py=y+Math.sin(ang)*rr; if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py); }
    ctx.closePath();
  }

  /* الرسم كله بكوردينات الخريطة: مرة واحدة بعد نهاية الإيماءة */
  window.OCC_IN=inCountry; window.OCC_BB=BB;
  window.MAPDRAW=function(){
    if(!ensure()) return;
    var k=KW(), mw=MWP();
    var vw=(mw&&mw.clientWidth||780)/k;      /* عرض الشاشة بمقاس الخريطة */
    var vh=(mw&&mw.clientHeight||360)/k;
    /* حدود الشاشة بكوردينات الخريطة: أي ليبل مايدخلش جواها بالكامل مايتـرسمش */
    var VX0=500-(((mw&&mw.clientWidth||780)/2)+TXW())/k, VY0=197.2-(((mw&&mw.clientHeight||360)/2)+TYW())/k;
    var VX1=VX0+vw, VY1=VY0+vh;
    /* الكانفس بس بحجم الشاشة (بهامش) — دقته دايمًا بكسل جهاز واحد لكل بكسل شاشة، فمفيش ضبابية عند ×4 ولا تكلفة كبيرة */
    var PAD=0.18;
    var RX0=VX0-vw*PAD, RX1=VX1+vw*PAD, RY0=VY0-vh*PAD, RY1=VY1+vh*PAD;
    var DPR=Math.min(3,window.devicePixelRatio||2);
    var PXU=((mw&&mw.clientWidth||780)*DPR)/Math.max(1,vw);
    var bw=Math.max(64,Math.round((RX1-RX0)*PXU)), bh=Math.max(64,Math.round((RY1-RY0)*PXU));
    if(CV.width!==bw||CV.height!==bh){ CV.width=bw; CV.height=bh; }
    CV.style.left=RX0.toFixed(2)+'px'; CV.style.top=RY0.toFixed(2)+'px';
    CV.style.width=(RX1-RX0).toFixed(2)+'px'; CV.style.height=(RY1-RY0).toFixed(2)+'px';
    SC=PXU;
    CX.setTransform(PXU,0,0,PXU,-RX0*PXU,-RY0*PXU);
    CX.clearRect(RX0,RY0,RX1-RX0,RY1-RY0);

    var S=window.S||null, sel=window.sel||null;
    /* ===== أنوار المدن + نقط المحافظات (بكوردينات الخريطة) ===== */
    try{
      if(window.OCC_CITIES){
        var u=1/Math.max(0.2,k);                       /* وحدات الخريطة لكل بكسل شاشة */
        if(!window.__GLOWS){
          var gc=document.createElement('canvas'); gc.width=gc.height=48;
          var gx=gc.getContext('2d');
          var rg=gx.createRadialGradient(24,24,0,24,24,24);
          rg.addColorStop(0,'rgba(255,236,186,0.30)');
          rg.addColorStop(0.30,'rgba(255,206,112,0.11)');
          rg.addColorStop(1,'rgba(255,190,80,0)');
          gx.fillStyle=rg; gx.fillRect(0,0,48,48);
          window.__GLOWS=gc;
        }
        var GS=window.__GLOWS, gr=8*u;
        var rel={};
        try{ (window.O.borders(S)||[]).forEach(function(x){rel[x]=1;}); }catch(e){}
        try{ (S&&S.owned||[]).forEach(function(x){rel[x]=1;}); }catch(e){}
        try{ for(var pk in (S&&S.prov||{})) rel[pk]=1; }catch(e){}
        var ci,cj,ce,ccl,cc0,cx0,cy0;
        for(ci in window.OCC_CITIES){
          ce=window.OCC_CITIES[ci]; ccl=ce.c; if(!ccl) continue;
          for(cj=0;cj<ccl.length;cj++){
            cc0=ccl[cj]; if(!cc0[2]) continue;
            cx0=cc0[0]; cy0=cc0[1];
            if(cx0<VX0-6||cx0>VX1+6||cy0<VY0-6||cy0>VY1+6) continue;
            CX.drawImage(GS, cx0-gr, cy0-gr, gr*2, gr*2);
          }
        }
        for(ci in rel){
          var e2=window.OCC_CITIES[ci]; if(!e2||!e2.c) continue;
          var tot=(window.O&&O.provTotal)?O.provTotal(ci):e2.c.length;
          if(tot<2) continue;
          var own=((S&&S.owned||[]).indexOf(ci)>=0), held=(window.O&&O.provHeld)?O.provHeld(S,ci):0;
          var capx=(e2.p&&e2.p[0]!=null)?e2.p[0]:null;
          for(cj=0;cj<e2.c.length;cj++){
            cc0=e2.c[cj]; if(!cc0[2]) continue;
            cx0=cc0[0]; cy0=cc0[1];
            if(cx0<VX0-6||cx0>VX1+6||cy0<VY0-6||cy0>VY1+6) continue;
            var tk=own||cj<held, rr=(own?2.1:2.7)*u;
            if(!tk){                                  /* هالة حمراء خفيفة للباقي عليك */
              var hg=CX.createRadialGradient(cx0,cy0,0,cx0,cy0,rr*3.4);
              hg.addColorStop(0,'rgba(226,96,72,.26)'); hg.addColorStop(1,'rgba(226,96,72,0)');
              CX.fillStyle=hg; CX.beginPath(); CX.arc(cx0,cy0,rr*3.4,0,6.2832); CX.fill();
            }
            CX.beginPath(); CX.arc(cx0,cy0,rr,0,6.2832);
            CX.fillStyle=tk?'#f7e3a6':'#d95642'; CX.fill();
            CX.lineWidth=1.0*u; CX.strokeStyle=tk?'#3a2a08':'#3a120c'; CX.stroke();
          }
          if(capx!=null){                             /* العاصمة: نقطة أكبر */
            var cyy=e2.p[1];
            if(capx>=VX0-6&&capx<=VX1+6&&cyy>=VY0-6&&cyy<=VY1+6){
              var tk2=own||held>0, r2=2.9*u;
              CX.beginPath(); CX.arc(capx,cyy,r2,0,6.2832);
              CX.fillStyle=tk2?'#ffe9b0':'#e2604a'; CX.fill();
              CX.lineWidth=1.1*u; CX.strokeStyle=tk2?'#4a3608':'#3f150d'; CX.stroke();
            }
          }
        }
      }
    }catch(e){}
    var ui=uiRects(); window.MAP_UI=ui;
    var placed=[];
    var MAXW=0.15*vw;
    var FMAX=0.072*vw;
    var FMIN=((k<2.6)?8.0:(k>=3?6.4:FSMIN))/k;   /* أدنى حجم خط على الشاشة */
    var FMINP=((k<2.6)?8.0:6.6)/k;
    var BIGA=300000;   /* كم²: فوق كده الاسم ممنوع يسقط عشان العلم */     /* سقف أدنى لبلدك/أراضيك: اسمها يبان دايماً */

    /* قاعدة main 18/12: الأسماء لازم يكون بينها «نفس» — مسافة المركزين ≥ ارتفاع الخط ×1.6.
       بنحوّلها لهامش إضافي حوالي كل ليبل = 0.6 من ارتفاعه، فوق GAP الأصلي. */
    function free(r,gf){
      if(r.x0<VX0+0.4||r.y0<VY0+0.4||r.x1>VX1-0.4||r.y1>VY1-0.4) return false;
      var i, pad=Math.max(0,(r.y1-r.y0))*0.06, g=GAP*(gf||1)/k;   /* نفس تنفّس أقل = أسماء أكتر من غير تعارض */
      for(i=0;i<ui.length;i++){ var u=ui[i];
        if(r.x0<u.x1+g+pad&&r.x1>u.x0-g-pad&&r.y0<u.y1+g+pad&&r.y1>u.y0-g-pad) return false; }
      for(i=0;i<placed.length;i++){ var p=placed[i];
        if(r.x0<p.x1+g+pad&&r.x1>p.x0-g-pad&&r.y0<p.y1+g+pad&&r.y1>p.y0-g-pad) return false; }
      return true;
    }

    var items=[];
    for(var id in GEO){
      var g=GEO[id]; if(!g||!g.n) continue;
      var cc=CNT[id]||{};
      var sc=Math.max((cc.area||0)/1e6,(cc.pop||0)/1e8,(cc.gdp||0)/1e12);
      var imp=((cc.area||0)>=300000)||((cc.pop||0)>=25e6)||((cc.gdp||0)>=5e11)||((cc.pop||0)>=5e6&&(cc.gdp||0)>=2e11);
      items.push({id:id, x:g.cx, y:g.cy, a:g.a||1, ak:(cc.area||0), n:SHORT[id]||g.n, p:prio(id), sc:sc, imp:imp});
    }
    var FULL=(k<1.5), ZOOMED=!FULL;
    var FULL_MAX=30;
    /* الأولوية: بلدك > المختار > المهم (مساحة/سكان/اقتصاد) > الباقي
       العرض الكامل: الأكبر مساحة بس (زي ما اتطلب) */
    function tier(it){ return (it.p>=92)?3:((it.imp)?2:1); }
    /* العرض الكامل: بلدك الأول، وبعده المهم (مساحة أو سكان أو اقتصاد) بالأهمية، والباقي بره */
    /* قرار main 19/12: الترتيب بالمساحة تنازليًا — أكبر دولة في العالم أولًا،
       مهما كانت أهميتها. بلدك وأراضيك والمختار ليهم الأولوية فوق الكل. */
    /* دول لازم يكون اسمها ظاهر مهما كان (قرار main 19/12) — بتتحجز أول قبل الزحمة */
    var MUSTSET={'NGA':1,'ETH':1,'KEN':1,'TZA':1,'ZAF':1,'DZA':1,'LBY':1,'EGY':1,'SDN':1,'SAU':1,
              'COD':1,'AGO':1,'MOZ':1,'MDG':1,'MAR':1,'MLI':1,'NER':1,'TCD':1,'SOM':1};
    items.sort(function(A,B){
      var pa=(A.p>=90?3:(MUSTSET[A.id]?2:1)), pb=(B.p>=90?3:(MUSTSET[B.id]?2:1));
      if(pa!==pb) return pb-pa;
      return ((B.ak||0)-(A.ak||0))||(B.a-A.a)||(B.sc-A.sc);
    });
    var SEGS=[];
    /* قرار main 19/12: مركز الاسم مايبعدش أكتر من ٣٠px شاشة (٤٥px في كادر ١٢٠٠) عن مركز الدولة،
       وممنوع مركز الاسم يقف جوّه يابسة دولة تانية. */
    var DMAX=30, DMAXB=60, _BBL=null;   /* ٤٥px و٩٠px في كادر ١٢٠٠ */
    function bbList(){ if(_BBL) return _BBL; _BBL=[]; for(var _i in BB){ _BBL.push({id:_i,b:BB[_i]}); } return _BBL; }
    function inOther(x,y,self){
      var L=bbList();
      for(var _i=0;_i<L.length;_i++){ var e=L[_i]; if(e.id===self) continue; var b=e.b;
        if(x<b.x0||x>b.x1||y<b.y0||y>b.y1) continue;
        if(inCountry(e.id,x,y)) return e.id; }
      return null;
    }
    /* مرساة البلد: مركزه لو واقف على أرضه، وإلا أقرب نقطة على أرضه جوّه حدوده.
       (روسيا وكندا والنرويج مراكزهم بتقع على مية/جزر، فالقياس لازم يكون من أرضهم) */
    var ANCH={};
    function anchorOf(id){
      if(ANCH[id]) return ANCH[id];
      var g=GEO[id]||{}, b=BB[id], p={x:g.cx,y:g.cy};
      if(b && !inCountry(id,p.x,p.y)){
        var f=null;
        for(var gy=0;gy<=10 && !f;gy++) for(var gx=0;gx<=10 && !f;gx++){
          var x=b.x0+(b.x1-b.x0)*gx/10, y=b.y0+(b.y1-b.y0)*gy/10;
          if(inCountry(id,x,y)) f={x:x,y:y};
        }
        if(f) p=f;
      }
      return (ANCH[id]=p);
    }
    var BIG15={};
    var _SEGS={};
    function segsOf(id){
      if(_SEGS[id]) return _SEGS[id];
      var rs=rings(id), out=[];
      for(var i=0;i<rs.length;i++){ var r=rs[i];
        for(var j=0;j<r.length-2;j+=2) out.push([r[j],r[j+1],r[j+2],r[j+3]]);
        if(r.length>=4) out.push([r[r.length-2],r[r.length-1],r[0],r[1]]); }
      return (_SEGS[id]=out);
    }
    function nearestRing(id,x,y){
      var sg=segsOf(id), best=1e18, bx=x, by=y;
      for(var i=0;i<sg.length;i++){ var s=sg[i];
        var dx=s[2]-s[0], dy=s[3]-s[1], L=dx*dx+dy*dy;
        var t=L>0?((x-s[0])*dx+(y-s[1])*dy)/L:0; if(t<0)t=0; if(t>1)t=1;
        var qx=s[0]+t*dx, qy=s[1]+t*dy, px=qx-x, py=qy-y, d=px*px+py*py;
        if(d<best){ best=d; bx=qx; by=qy; } }
      return {d:Math.sqrt(best), x:bx, y:by};
    }
    /* قرار main 19/12 (نهائي): مركز الاسم ≤٢٠px في كادر ١٢٠٠ (١٣.٣px شاشة) من حدود دولته،
       وصندوق الاسم لازم يلامس مضلع دولته — ممنوع يغرق في البحر. وممنوع جوّه الجار. */
    var EDGE=20/1.5;   /* px شاشة = ٢٠px في كادر ١٢٠٠ */
    function onOwnLand(id,x,y,r){
      if(inCountry(id,x,y)) return true;
      var nr=nearestRing(id,x,y);
      if(nr.d*k>EDGE) return false;
      if(!r) return true;
      return nr.x>=r.x0&&nr.x<=r.x1&&nr.y>=r.y0&&nr.y<=r.y1;
    }
    function okSpot(cx,cy,it,cap,r){ var a=anchorOf(it.id), dx=cx-a.x, dy=cy-a.y;
      cap=cap||(BIG15[it.id]?DMAXB:DMAX);
      return Math.sqrt(dx*dx+dy*dy)*k<=cap && !inOther(cx,cy,it.id) && onOwnLand(it.id,cx,cy,r); }

    var dropped=[], DRP=[];
    (function(){
      var m=60/k, vis=[];
      for(var i=0;i<items.length;i++){ var it=items[i], g=GEO[it.id]; if(!g) continue;
        if(g.cx>VX0+m&&g.cx<VX1-m&&g.cy>VY0+m&&g.cy<VY1-m) vis.push(it); }
      vis.sort(function(A,B){ return polyArea(B.id)-polyArea(A.id); });
      for(var i2=0;i2<vis.length&&i2<15;i2++) BIG15[vis[i2].id]=1;
      /* + أي دولة مساحتها الحقيقية ≥٥٠٠ ألف كم²: دي دول كبيرة لازم اسم ظاهر
         حتى لو مساحة مضلعها على الشاشة صغيرة (نيجيريا، باكستان، تركيا، إثيوبيا...) */
      for(var id2 in GEO){ var c2=CNT[id2]; if(c2&&(c2.area||0)>=500000) BIG15[id2]=1; }
      window.MAP_BIG15=Object.keys(BIG15); window.OCC_PAREAS=PAREA;
    })();
    var CAPN=(k<2.6)?90:1e9;
    var _nb={}; try{ var _S=window.S; if(_S&&window.OCC&&window.OCC.borders){ window.OCC.borders(_S).forEach(function(x){_nb[x]=1;}); } }catch(e){}
    LNB=_nb;
    var LBL=[];
    /* ترتيب الوضع: الدول الكبيرة (بالمساحة الحقيقية) الأول — عشان تاخد مكانها قبل الصغيرة.
       قرار main 21/12: الجزائر والكونغو وليبيا وتشاد وأنغولا والنيجر قبل أيرلندا. */
    var _ord=items.slice().sort(function(A,B){
      var aA=(CNT[A.id]&&CNT[A.id].area)||0, aB=(CNT[B.id]&&CNT[B.id].area)||0;
      if(BIG15[A.id]!==BIG15[B.id]) return (BIG15[B.id]?1:0)-(BIG15[A.id]?1:0);
      /* قرار main 22/12: بين الدول الكبيرة، اللي مساحتها على الخريطة أصغر بتاخد مكانها الأول —
         عشان المزنوقة (أفغانستان) ماتلاقيش جارها الكبير واخد نص أرضها. */
      if(BIG15[A.id]){
        var dA=(PAREA[A.id]||0), dB=(PAREA[B.id]||0);
        if(dA!==dB) return dA-dB;
      }
      if(aA!==aB) return aB-aA;
      return (B[A.id]?1:0)-(A[A.id]?1:0);
    });
    for(var i2=0;i2<_ord.length;i2++){
      var it=_ord[i2];
      if(!_nb[it.id] && it.p<90 && placed.length>=CAPN){ dropped.push(it); DRP.push({id:it.id,n:it.n,a:it.a,p:it.p,why:'cap'}); continue; }
      /* العرض الكامل: أكبر 30 دولة بس، من غير خطوط واصلة */
      if(FULL && it.p<90 && placed.length>=90){ dropped.push(it); DRP.push({id:it.id,n:it.n,a:it.a,p:it.p,why:'fullmax'}); continue; }
      var fsA=fontFor(it.sc,k)/k;
      var FSOFT=(k<1.2)?12.6:((k<1.45)?15.5:1e9);   /* الزوم البعيد: خط أصغر = أسماء أكتر من غير زحمة */
      var fs0=Math.min(fsA,FMAX,FSOFT);
      var tw0=measure(fs0,it.n);
      if(tw0>MAXW && tw0>0) fs0=Math.max(fs0*(MAXW/tw0), fsA*0.62);
      fs0=Math.min(fs0,FMAX*1.35);
      var steps=[1,0.86,0.74,0.64,0.56], spot=null;
      var bb=BB[it.id];
      /* العرض الكامل: الاسم لازم يفضل جنب بلده — ممنوع يقفز فوق بلد تاني */
      var nearM=(it.p>=92?24:12)/k;   /* أرضك وأراضيك: مساحة حركة أوسع عشان اسمها مايتشالش */
      function near(cx,cy){ if(!bb) return true;
        return cx>=bb.x0-nearM && cx<=bb.x1+nearM && cy>=bb.y0-nearM && cy<=bb.y1+nearM; }
      function inside(r){
        if(!bb) return true;
        var px=Math.max(1.2/k,Math.min(bb.w*0.30,bb.h*0.30));
        return (r.x0>=bb.x0-px && r.x1<=bb.x1+px && r.y0>=bb.y0-px && r.y1<=bb.y1+px);
      }
      for(var si=0;si<steps.length && !spot;si++){
        var fs=fs0*steps[si];
        if(fs<(it.p>=90?FMINP:FMIN)) break;
        var twm=Math.min(measure(fs,it.n),MAXW);
        var d=dims(fs,twm,k);   /* سياسة 18/12: كل اسم ظاهر معاه علم — مفيش «اسم بس» في العرض الكامل */
        var mdx=Math.min(9/k,Math.max(2.5/k,d.bw*0.32)), mdy=Math.min(11/k,Math.max(2.5/k,d.bh*0.62));
        var offs=[[0,0],[0,-mdy],[0,mdy],[-mdx,0],[mdx,0],[-mdx,-mdy],[mdx,-mdy],[-mdx,mdy],[mdx,mdy]];
        for(var oi=0;oi<offs.length;oi++){
          var cx0=it.x+offs[oi][0], cy0=it.y+offs[oi][1];
          var r={x0:cx0-d.bw/2,y0:cy0-d.bh/2,x1:cx0+d.bw/2,y1:cy0+d.bh/2};
          if(free(r)&&inside(r)&&inCountry(it.id,cx0,cy0)&&!inAnyOther(it.id,cx0,cy0)&&okSpot(cx0,cy0,it,null,r)){ spot={r:r,fs:fs,cx:cx0,cy:cy0,d:d,id:it.id,noflag:false}; break; }
        }
      }
      /* بحث حلزوني: الأول جوه ٣٠px، وبعدين للدول الكبيرة جوه ٦٠px —
         كده الاسم بيفضل قريب من بلده قد ما يقدر (قرار main 19/12) */
      function spiralFor(it2,fs02,cap,mustIn){
        var _a=anchorOf(it2.id), maxR=cap/k, _R=0;
        for(var sg=0;sg<steps.length;sg++){
          var fsg=fs02*steps[sg];
          var _fmin=(it2.p>=90?FMINP:FMIN)*(BIG15[it2.id]?0.62:1);   /* الكبيرة تنزّل خطوة كمان */
          if(fsg<_fmin) break;
          var twg=Math.min(measure(fsg,it2.n),MAXW), dg=dims(fsg,twg,k);
          for(_R=0;_R<=maxR+0.01;_R+=(_R<6/k?2/k:3/k)){
            var nA=(_R<1?1:Math.max(8,Math.round(2*Math.PI*_R/(5/k))));
            for(var ai=0;ai<nA;ai++){
              var ang=(ai*2*Math.PI)/nA;
              var cxg=_a.x+Math.cos(ang)*_R, cyg=_a.y+Math.sin(ang)*_R;
              var rg={x0:cxg-dg.bw/2,y0:cyg-dg.bh/2,x1:cxg+dg.bw/2,y1:cyg+dg.bh/2};
              if(free(rg)&&!inAnyOther(it2.id,cxg,cyg)&&okSpot(cxg,cyg,it2,cap,rg)) return {r:rg,fs:fsg,cx:cxg,cy:cyg,d:dg,id:it2.id,noflag:false};
            }
          }
        }
        return null;
      }
      if(!spot && bb){
        spot=spiralFor(it,fs0,DMAX,false);
        if(!spot && (it.ak||0)>=500000) spot=spiralFor(it,fs0,DMAXB,false);
      }
      /* مرحلة تالتة: الاسم بره حدود البلد شوية مع خط واصل — بس للدول اللي ليها مساحة ظاهرة معقولة */
      if(!spot && bb && bb.w*bb.h>=70 && (k<1.35||(it.ak||0)>=BIGA) && (it.ak||0)>=BIGA){
        var offs3=null;
        for(var sn=0; sn<steps.length && !spot; sn++){
          var fsn=fs0*steps[sn];
          if(fsn<(it.p>=90?FMINP:FMIN)) break;
          var twn=Math.min(measure(fsn,it.n),MAXW);
          var dn=dims(fsn,twn,k);
          var g6=6/k, rr=((it.ak||0)>=BIGA?[1,1.6,2.4,3.4,4.6,6]:[1,1.9,2.8]), offs3=[];
          for(var ri=0;ri<rr.length;ri++){
            var R=ri?rr[ri]*(dn.bh*0.5+g6):(dn.bh*0.5+g6);
            offs3.push([0,-R],[0,R],[-dn.bw*0.55*ri,-R],[dn.bw*0.55*ri,-R],[-dn.bw*0.55*ri,R],[dn.bw*0.55*ri,R],[-dn.bw*0.6*ri,0],[dn.bw*0.6*ri,0]);
          }
          for(var on=0;on<offs3.length;on++){
            var cxn=it.x+offs3[on][0], cyn=it.y+offs3[on][1];
            var rn={x0:cxn-dn.bw/2,y0:cyn-dn.bh/2,x1:cxn+dn.bw/2,y1:cyn+dn.bh/2};
            var nm3=((it.p>=92?34:30)+((it.ak||0)>=BIGA?34:0))/k;   /* دولة كبيرة: مساحة حركة أوسع للخط الواصل */
            var near3=!bb||(cxn>=bb.x0-nm3-dn.bw*0.5&&cxn<=bb.x1+nm3+dn.bw*0.5&&cyn>=bb.y0-nm3-dn.bh*0.5&&cyn<=bb.y1+nm3+dn.bh*0.5);
            if(free(rn)&&near3&&okSpot(cxn,cyn,it,null,rn)){ spot={r:rn,fs:fsn,cx:cxn,cy:cyn,d:dn,id:it.id,noflag:false,lead:true}; break; }
          }
        }
      }
      /* مفيش مكان للعلم+الاسم جوه البلد؟ الاسم لوحده بخط أصغر، وبرضه جوه البلد */
      if(!spot && bb){
        for(var si2=0;si2<steps.length && !spot;si2++){
          var fs2=fs0*steps[si2]*0.92;
          if(fs2<FMIN*0.85) break;
          var tw2=measure(fs2,it.n), bw2=tw2+1.6/k, bh2=fs2*1.5;
          var d2={fh:0,fw:0,bw:bw2,bh:bh2,th:bh2,gap:0};
          var offs2=[[0,0],[0,-bh2*0.9],[0,bh2*0.9],[-bw2*0.5,0],[bw2*0.5,0]];
          for(var oi2=0;oi2<offs2.length;oi2++){
            var cx2=it.x+offs2[oi2][0], cy2=it.y+offs2[oi2][1];
            var r2={x0:cx2-bw2/2,y0:cy2-bh2/2,x1:cx2+bw2/2,y1:cy2+bh2/2};
            if(free(r2)&&okSpot(cx2,cy2,it,null,r2)){ spot={r:r2,fs:fs2,cx:cx2,cy:cy2,d:d2,id:it.id,noflag:true}; break; }
          }
        }
      }
      /* آخر فرصة (قرار main 22/12): بلد كبير (فوق ٥٠٠ ألف كم²) مالوش مكان جوه نفسه —
         أصغر خط + فجوة أضيق + خط واصل، بس بشرط الاسم مايقفش على أرض بلد تانية. */
      if(!spot && bb && (it.ak||0)>=500000){
        var fsL=Math.max(FMIN*0.60, 6.2/k);
        var twL=Math.min(measure(fsL,it.n),MAXW), dL=dims(fsL,twL,k), RmaxL=12/k;
        for(var _RL=0;_RL<=RmaxL+0.01 && !spot;_RL+=(_RL<8/k?2/k:4/k)){
          var nAL=(_RL<1?1:Math.max(8,Math.round(2*Math.PI*_RL/(5/k))));
          for(var aL=0;aL<nAL;aL++){
            var angL=(aL*2*Math.PI)/nAL;
            var cxL=it.x+Math.cos(angL)*_RL, cyL=it.y+Math.sin(angL)*_RL;
            var rL={x0:cxL-dL.bw/2,y0:cyL-dL.bh/2,x1:cxL+dL.bw/2,y1:cyL+dL.bh/2};
            if(free(rL,0.45)&&!inAnyOther(it.id,cxL,cyL)&&cxL>bb.x0-dL.bw*0.5&&cxL<bb.x1+dL.bw*0.5&&cyL>bb.y0-dL.bh*0.5&&cyL<bb.y1+dL.bh*0.5){ spot={r:rL,fs:fsL,cx:cxL,cy:cyL,d:dL,id:it.id,noflag:false,lead:true}; break; }
          }
        }
      }
      if(!spot){ dropped.push(it); DRP.push({id:it.id,n:it.n,a:it.a,p:it.p,why:'nofree'}); continue; }
      /* حارس الحافة (main 19/12): أي بلوك طرفه أقرب من 4px لحافة الشاشة يتزحزح لجوه،
         ولو مالقاش مكان يتزحزح له من غير تعارض يتشال — ممنوع اسم مقطوع. */
      var M4=4/k, sdx=0, sdy=0;
      if(spot.r.x0<VX0+M4) sdx=(VX0+M4)-spot.r.x0; else if(spot.r.x1>VX1-M4) sdx=(VX1-M4)-spot.r.x1;
      if(spot.r.y0<VY0+M4) sdy=(VY0+M4)-spot.r.y0; else if(spot.r.y1>VY1-M4) sdy=(VY1-M4)-spot.r.y1;
      if(sdx||sdy){
        /* الزحزحة للداخل ممنوع ترمي الاسم جوّه بلد تانية (مالي كانت بتنزل بوركينا) */
        var _cands=[[sdx,sdy],[sdx,sdy*0.5],[sdx*0.5,sdy],[sdx*0.5,sdy*0.5],[0,sdy],[sdx,0]], _ok=false;
        for(var _ci=0;_ci<_cands.length;_ci++){
          var _dx=_cands[_ci][0], _dy=_cands[_ci][1];
          var rs={x0:spot.r.x0+_dx,y0:spot.r.y0+_dy,x1:spot.r.x1+_dx,y1:spot.r.y1+_dy};
          if(free(rs)&&!inAnyOther(it.id,spot.cx+_dx,spot.cy+_dy)){ spot.r=rs; spot.cx+=_dx; spot.cy+=_dy; _ok=true; break; }
        }
        if(!_ok){ dropped.push(it); DRP.push({id:it.id,n:it.n,a:it.a,p:it.p,why:'edge'}); continue; }
      }
      /* قرار main 18/12: الأعلام لكل الأسماء. لو العلم نفسه مش لاقي مكان، الاسم يتشال
         (ويرجع مع التقريب) — إلا بلدك/أراضيك/المختار فبيظهر بلا علم. */
      if(spot.noflag){
        var _pri=false; try{ var _S=window.S; _pri=!!(_S&&(it.id===_S.iso||it.id===window.sel||(_S.owned||[]).indexOf(it.id)>=0)); }catch(e){}
        /* دولة كبيرة: اسمها يفضل حتى لو العلم مالوش مكان — الاسم أهم من العلم */
        if(!_pri && (it.ak||0)<BIGA){ dropped.push(it); DRP.push({id:it.id,n:it.n,a:it.a,p:it.p,why:'noflag'}); continue; }
      }
      spot.r.id=it.id; spot.r.n=it.n; spot.r.fs=spot.fs; placed.push(spot.r);
      var _col=colOf(it.id), _st=landState(it.id);
      drawBlock(spot,it,_col);
      if(spot.lead) drawLeader(it,spot.fs,spot.cx,spot.cy,spot.d.bh,_col,true);
      LBL.push({id:it.id,n:it.n,st:_st,col:_col,lead:!!spot.lead,fs:+(spot.fs||0).toFixed(2)});
    }

    /* دول صغيرة جدًا: اسمها بيتكتب بره البلد بخط رفيع (إسرائيل، فلسطين، قبرص، مقدونيا...) */
    if(ZOOMED){
      var tinies=[];
      for(var ti=0;ti<dropped.length;ti++){ var dt=dropped[ti];
        if(!(dt.x>VX0+2&&dt.x<VX1-2&&dt.y>VY0+2&&dt.y<VY1-2)) continue;
        tinies.push(dt);
      }
      tinies.sort(function(A,B){ return (B.a||0)-(A.a||0); });
      var TL=Math.min(tinies.length,16);
      for(var t2=0;t2<TL;t2++){
        var it3=tinies[t2];
        var fs3=Math.max(6.4,Math.min(8.6,6.4*Math.pow(k/2,0.22)))/k;
        var tw3=measure(fs3,it3.n), bw3=tw3+2/k, bh3=fs3*1.5;
        var found=null, radii=[9,14,20,27,35,44,58,74];
        for(var ri=0;ri<radii.length&&!found;ri++){
          var R=radii[ri]/k;
          for(var ai=0;ai<12;ai++){
            var ang=(-Math.PI/2)+(ai*Math.PI/6);
            var cx3=it3.x+Math.cos(ang)*R, cy3=it3.y+Math.sin(ang)*R;
            var r3={x0:cx3-bw3/2,y0:cy3-bh3/2,x1:cx3+bw3/2,y1:cy3+bh3/2};
            if(free(r3)&&okSpot(cx3,cy3,it3,null,r3)){ found={r:r3,cx:cx3,cy:cy3}; break; }
          }
        }
        if(!found) continue;
        found.r.id=it3.id; found.r.n=it3.n; found.r.fs=fs3; placed.push(found.r);
        var _c3=colOf(it3.id);
        drawLeader(it3,fs3,found.cx,found.cy,bh3,_c3);
        LBL.push({id:it3.id,n:it3.n,st:landState(it3.id),col:_c3,lead:true,fs:+fs3.toFixed(2)});
      }
    }

    /* البلدان اللي اتشالت: على الزوم الواسع تتلم في عناقيد */
    if(k<0.7 && dropped.length){   /* العناقيد بس على الزوم البعيد جدًا */
      dropped.sort(function(A,B){ return B.a-A.a; });
      var groups=[];
      for(var dj=0;dj<dropped.length;dj++){
        var dit=dropped[dj], hit=-1;
        for(var gj=0;gj<groups.length;gj++){
          var dx=dit.x-groups[gj].cx, dy=dit.y-groups[gj].cy;
          if(dx*dx+dy*dy<30*30/(k*k)){ hit=gj; break; }
        }
        if(hit>=0){ var gr=groups[hit];
          gr.cx=(gr.cx*gr.n+dit.x)/(gr.n+1); gr.cy=(gr.cy*gr.n+dit.y)/(gr.n+1); gr.n++;
          if(dit.a>gr.a){ gr.a=dit.a; gr.id=dit.id; }
        } else groups.push({cx:dit.x,cy:dit.y,n:1,a:dit.a,id:dit.id});
      }
      groups.sort(function(A,B){ return B.a-A.a; });
      for(var gj2=0;gj2<groups.length;gj2++){
        var gr2=groups[gj2];
        if(gr2.n<2) continue;
        var cfs=Math.max(8,Math.min(11,8.4*k*0.9))/k;
        var probe=chipProbe(gr2,cfs);
        if(free(probe)){ placed.push(probe); drawChip(gr2,cfs); }
      }
    }

    /* العواصم والمدن على التقريب القريب */
    var CT=CITIES||{};
    if(k>=1.55){
      for(var iso in CT){
        var e=CT[iso]; if(!e||!e.p) continue;
        var ps=[e.p[0],e.p[1]];
        var sr=Math.max(2.6,Math.min(4.2,2.2*k*0.7))/k;
        var rr={x0:ps[0]-sr,y0:ps[1]-sr,x1:ps[0]+sr,y1:ps[1]+sr};
        if(!free(rr)) continue;
        placed.push(rr);
        CX.fillStyle='#f0d894'; CX.strokeStyle='#3a2a08'; CX.lineWidth=0.8/k;
        starPath(CX,ps[0],ps[1],sr); CX.fill(); CX.stroke();
        if(k>=2.5 && e.n && e.n!==((GEO[iso]||{}).n)){
          var kfs=Math.max(7.6,Math.min(10,4.6*k*0.62))/k;
          CX.font='700 '+kfs.toFixed(2)+'px NotoAr, sans-serif';
          var kw=CX.measureText(e.n).width;
          var cand=[9,-9,15,-15,21], ksp=null;
          for(var ci=0;ci<cand.length;ci++){
            var ky=ps[1]+cand[ci]*Math.min(k,2.4)*0.5/k;
            var kr={x0:ps[0]-kw/2,y0:ky-kfs*0.62,x1:ps[0]+kw/2,y1:ky+kfs*0.62};
            if(free(kr)){ ksp=ky; placed.push(kr); break; }
          }
          if(ksp!==null){
            CX.textAlign='center'; CX.textBaseline='middle'; CX.lineJoin='round';
            CX.lineWidth=Math.max(1.5,kfs*0.32); CX.strokeStyle='rgba(3,12,20,.94)';
            CX.strokeText(e.n, ps[0], ksp); CX.fillStyle='#fff6dd'; CX.fillText(e.n, ps[0], ksp);
          }
        }
      }
    }

    /* مستطيلات الليبلات بكوردينات الخريطة (للدليل) */
    window.MAP_LEADS=SEGS.slice();
    window.MAP_RECTS=placed.map(function(r){ return {x0:r.x0,y0:r.y0,x1:r.x1,y1:r.y1,id:r.id||'',n:r.n||'',fs:r.fs||0}; });
    window.MAP_LABELS=LBL; window.MAP_DROP=DRP; window.OCC_ANCHOR=ANCH;
    window.MAP_DEBUG={placed:placed.length,dropped:dropped.length,k:k};
  };

  try{ if(document.fonts&&document.fonts.load){
    document.fonts.load('700 12px NotoAr').then(function(){ try{ window.MAPDRAW&&window.MAPDRAW(); }catch(e){} });
  } }catch(e){}
})();
