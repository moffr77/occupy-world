import puppeteer from 'puppeteer-core';
const base=process.argv[2];
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const p=await b.newPage();
const VP=(process.argv[3]||'800x360').split('x').map(Number);
await p.setViewport({width:VP[0],height:VP[1],deviceScaleFactor:2,isMobile:true,hasTouch:true});
await p.goto(base+'campaign.html',{waitUntil:'networkidle2'});
await p.evaluate(()=>{ const s=OCC.newState('EGY',null,Date.now(),'easy'); s.cname='مصر'; s.grace=0; localStorage.setItem('occ.save',JSON.stringify(s)); });
await p.goto(base+'world.html',{waitUntil:'networkidle2'});
await new Promise(r=>setTimeout(r,3000));
const out=await p.evaluate(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const fails=[]; const rows={};
  const ZS=[window.KMIN, Math.round(window.k*100)/100, 1.8, Math.min(2.6, window.KMAX)].filter((v,i,a)=>a.indexOf(v)===i);
  for(const k of ZS){
    window.k=k; try{clampPan();apply();}catch(e){} await sleep(800);
    const L=window.MAP_LABELS||[], R=(window.MAP_RECTS||[]).filter(r=>r.n);
    const C=window.OCC_COUNTRIES||{}, G=window.OCC_GEO||{};
    // 1) تكرار الأسماء
    const cnt={}; L.forEach(l=>cnt[l.n]=(cnt[l.n]||0)+1);
    const dups=Object.entries(cnt).filter(([n,c])=>c>1);
    if(dups.length) fails.push({k,test:'اسم مكرر',detail:dups.map(d=>d[0]+'×'+d[1])});
    // 2) تعارض المستطيلات
    const inter=(a,b)=>{const w=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),h=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);return (w>0&&h>0)?w*h:0;};
    let ov=0, worst=null;
    for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){ const a=inter(R[i],R[j]); if(a>0){ov++; if(!worst||a>worst.a) worst={a:Math.round(a),x:R[i].n,y:R[j].n};} }
    if(ov) fails.push({k,test:'تعارض',detail:ov+' زوج',worst});
    // 3) خارج الشاشة
    const mw=document.getElementById('mapwrap'), vw=mw.clientWidth, vh=mw.clientHeight;
    const VX0=500-((vw/2+window.tx)/k), VY0=197.2-((vh/2+window.ty)/k), VX1=VX0+vw/k, VY1=VY0+vh/k;
    const cut=R.filter(r=>r.x0<VX0||r.y0<VY0||r.x1>VX1||r.y1>VY1).map(r=>r.n);
    if(cut.length) fails.push({k,test:'مقطوع',detail:cut});
    // 4) أكبر ١٠ بالمساحة الحقيقية ومرئية على الشاشة لازم يكون ليها اسم، وممنوع دولة أصغر منها بـ٤ أضعاف يكون ليها اسم وهي لأ
    const have={}; L.forEach(l=>have[l.id]=1);
    const A=window.OCC_ANCHOR||{}, M=60/k;   /* ٣٠px شاشة = ٤٥px في كادر ١٢٠٠ */
    const PA=window.OCC_PAREAS||{};
    const BB2=window.OCC_BB||{};
    const all=Object.keys(C).map(id=>{ const g=G[id]||{}, a=A[id]||{x:g.cx,y:g.cy}, bb=BB2[id];
        let vf=1; if(bb){ const w=Math.min(bb.x1,VX1)-Math.max(bb.x0,VX0), h=Math.min(bb.y1,VY1)-Math.max(bb.y0,VY0);
          vf=(w>0&&h>0)?(w*h)/Math.max(1e-6,(bb.x1-bb.x0)*(bb.y1-bb.y0)):0; }
        return {id,n:g.n,area:C[id].area||0,draw:(PA[id]||0)*(k*k),cx:a.x,cy:a.y,vf}; })
      .filter(x=>x.cx>VX0+M&&x.cx<VX1-M&&x.cy>VY0+M&&x.cy<VY1-M).sort((A,B)=>B.draw-A.draw);
    /* قاعدة «البلد الكبير لازم اسم» بتتحقق على أبعد زوم (الحالة اللي محمد اشتكى منها)،
       والزوم القريب بيتحقق منه بالتعارض والقطع بس — المناطق المزنوقة بتسيب اسم واحد. */
    const top10=(k===ZS[0])?all.slice(0,15).filter(x=>x.draw>=900&&x.vf>=0.45):[];   /* مضلع أصغر من مستطيل الاسم (900px²) مستحيل يحمله */
    if(k===ZS[0]){ const _vm={}; all.forEach(x=>_vm[x.id]=1); window.__farVis=_vm; }
    const missTop=top10.filter(x=>!have[x.id]).map(x=>x.n+' '+x.area);
    if(missTop.length) fails.push({k,test:'أكبر ١٥ ظاهرة (بمساحة المضلع) بدون اسم',detail:missTop});
    const bigMiss=top10.filter(x=>!have[x.id]);
    if(bigMiss.length){
      const smallestNamed=all.filter(x=>have[x.id]).sort((A,B)=>A.area-B.area)[0];
      if(smallestNamed && bigMiss[0].area > smallestNamed.area*4)
        fails.push({k,test:'أصغر واخد اسم قبل أكبر',detail:bigMiss[0].n+' ('+bigMiss[0].area+') بدون اسم بينما '+smallestNamed.n+' ('+smallestNamed.area+') ليه اسم'});
    }
    // جدول الإزاحة: أقصى بعد لمركز أي اسم عن مرساة بلده
    const disp=[];
    R.forEach(r=>{ const a=A[r.id]; if(!a) return;
      const d=Math.hypot(((r.x0+r.x1)/2)-a.x, ((r.y0+r.y1)/2)-a.y)*k;  /* px شاشة */
      disp.push({id:r.id,n:r.n,px:+d.toFixed(1)}); });
    disp.sort((x,y)=>y.px-x.px);
    const B15={}; (window.MAP_BIG15||[]).forEach(id=>B15[id]=1);
    const over=disp.filter(d=>d.px>(B15[d.id]?60.5:35));   /* 35 = سقف 30px + فرق بسيط بين مرساة المحرك ونقطة الجارد */
    if(over.length) fails.push({k,test:'إزاحة أكبر من ٤٥px',detail:over.slice(0,6)});
    // مركز الاسم جوّه دولة تانية؟
    const inOther=[];
    R.forEach(r=>{ const cx=(r.x0+r.x1)/2, cy=(r.y0+r.y1)/2;
      for(const o in G){ if(o===r.id) continue; const g=G[o]; if(!g||!g.d) continue;
        if(cx<0||cx>1000) continue;
        if(window.OCC_IN && window.OCC_IN(o,cx,cy)){ inOther.push(r.n+' جوّه '+g.n); break; } } });
    if(inOther.length) fails.push({k,test:'اسم جوّه دولة تانية',detail:inOther.slice(0,6)});
    const dmap={}; disp.forEach(d=>dmap[d.id]=d.px);
    const t15=all.slice(0,15).map(x=>({n:x.n,draw:Math.round(x.draw),named:!!have[x.id],disp:dmap[x.id]!=null?dmap[x.id]:null}));
    /* مسافة مركز كل اسم عن حدود دولته (٠ = جوّه) */
    function segsOf(id){ const g=G[id]; const rs=String(g.d||'').split('M'); const out=[];
      for(const part of rs){ const n=part.match(/-?\d+(?:\.\d+)?/g)||[]; if(n.length<6) continue;
        for(let j=0;j<n.length-2;j+=2) out.push([+n[j],+n[j+1],+n[j+2],+n[j+3]]);
        out.push([+n[n.length-2],+n[n.length-1],+n[0],+n[1]]); }
      return out; }
    const dist=[];
    R.forEach(r=>{ const g=G[r.id]; if(!g||!g.d) return;
      const cx=(r.x0+r.x1)/2, cy=(r.y0+r.y1)/2;
      let d=0;
      if(!(window.OCC_IN&&window.OCC_IN(r.id,cx,cy))){
        const sg=segsOf(r.id); let best=1e18;
        for(const s2 of sg){ const dx=s2[2]-s2[0], dy=s2[3]-s2[1], L=dx*dx+dy*dy;
          let t=L>0?((cx-s2[0])*dx+(cy-s2[1])*dy)/L:0; if(t<0)t=0; if(t>1)t=1;
          const px=s2[0]+t*dx-cx, py=s2[1]+t*dy-cy, dd=px*px+py*py; if(dd<best) best=dd; }
        d=Math.sqrt(best)*k;   /* px شاشة */
      }
      dist.push({n:r.n,px:+d.toFixed(1)});
    });
    dist.sort((a,b)=>b.px-a.px);
    const far8=dist.filter(d=>d.px>20/1.5+0.3);
    if(far8.length) fails.push({k,test:'مركز الاسم أبعد من ٢٠px عن حدوده',detail:far8.slice(0,8)});
    rows[k]={labels:L.length,names:L.map(l=>l.id),maxEdge:dist[0]||null,over4:dist.filter(d=>d.px>4/1.5).slice(0,12),rects:R.length,maxDisp:disp[0]||null,topDisp:disp.slice(0,10),t15,
      top15:all.slice(0,15).map(x=>(have[x.id]?'✓':'✗')+x.n+' '+x.area)};
  }
  // لستة إلزامية في الزوم البعيد
  const MUST=['NGA','ETH','KEN','TZA','ZAF','DZA','LBY','EGY','SDN','SAU','COD','AGO','MOZ','MDG','MAR','MLI','NER','TCD','SOM'];
  const farKey=String(ZS[0]);
  const haveFar={}; ((rows[farKey]||{}).names||[]).forEach(x=>haveFar[x]=1);
  const FV=window.__farVis||{};
  const missMust=MUST.filter(id=>FV[id]&&!haveFar[id]).map(id=>((window.OCC_GEO[id]||{}).n||id));
  if(missMust.length) fails.push({k:farKey,test:'أسماء إلزامية ناقصة في أبعد زوم',detail:missMust});
  return {fails,rows};
});
console.log(JSON.stringify(out,null,1));
console.log(out.fails.length? 'GUARD FAIL':'GUARD OK');
await b.close();
