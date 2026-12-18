/* حارس الأرقام: بيفشل (exit 1) لو ظهر رقم لاتيني أو «:»/«.» جوه رقم في أي شاشة */
import puppeteer from 'puppeteer-core';
import fs from 'fs';
const base=process.argv[2]||'http://127.0.0.1:8080/';
const save=process.argv[3]||'save-egy.json';
const pages=['index.html','world.html','base.html','research.html','campaign.html','alliance.html','settings.html','battle.html'];
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const bad=[];
for(const pg of pages){
  const p=await b.newPage(); await p.setViewport({width:800,height:360,deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument((x)=>{try{localStorage.setItem('occ.save',x);localStorage.setItem('occ.goal.hide','1')}catch(e){}},fs.readFileSync(save,'utf8'));
  try{ await p.goto(base+pg,{waitUntil:'networkidle2',timeout:20000}); }catch(e){ bad.push([pg,'load',e.message]); await p.close(); continue; }
  await new Promise(r=>setTimeout(r,1200));
  const hits=await p.evaluate(()=>{
    let t=document.body.innerText||'';
    t=t.replace(/النسخة[^\n]{0,14}/g,''); t=t.replace(/الإصدار[^\n]{0,14}/g,'');
    const out=[];
    const reLatin=/[0-9]/g; let m;
    while((m=reLatin.exec(t))){ out.push('لاتيني: '+JSON.stringify(t.slice(Math.max(0,m.index-18),m.index+18))); if(out.length>6) break; }
    const reSep=/[\u0660-\u0669][:.][\u0660-\u0669]/g;
    while((m=reSep.exec(t))){ out.push('فاصل غلط: '+JSON.stringify(t.slice(Math.max(0,m.index-18),m.index+18))); if(out.length>12) break; }
    /* قاعدة ٢: أي «٫» وجزؤه العشري ٣ خانات بالظبط = فاصل آلاف متلبس */
    /* قاعدة ٣: أي رقم ٤ خانات وأكتر لازم فيه «٬» (ما عدا السنة جنب اسم شهر) */
    const MONTHS=/يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر/;
    const runs=t.match(/[\u0660-\u0669][\u0660-\u0669\u066B\u066C]*/g)||[];
    for(const r of runs){
      const dp=r.indexOf('\u066B'), th=r.indexOf('\u066C');
      const intp=r.split('\u066B')[0].replace(/\u066C/g,'');
      if(dp>=0){ const dec=r.slice(dp+1).replace(/\u066C/g,''); if(dec.length===3) out.push('عشري ٣ خانات (متلبس بفاصل آلاف): '+r); }
      if(intp.length>=4 && th<0){
        const i=t.indexOf(r); const near=t.slice(Math.max(0,i-22),i+22);
        if(!(intp.length===4 && MONTHS.test(near))) out.push('رقم ≥١٠٠٠ بدون ٬: '+r+' ⟵ '+JSON.stringify(near));
      }
      if(out.length>16) break;
    }
    return out;
  });
  if(hits.length) bad.push([pg,'نص',hits]);
  await p.close();
}
/* فحص سطر العنوان في المعركة (بيحتاج معركة مبنية) */
{
  const p=await b.newPage(); await p.setViewport({width:800,height:360,deviceScaleFactor:1,isMobile:true,hasTouch:true});
  await p.evaluateOnNewDocument((x)=>{try{localStorage.setItem('occ.save',x)}catch(e){}},fs.readFileSync(save,'utf8'));
  await p.goto(base+'world.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1000));
  await p.evaluate(()=>{ var C=window.OCC_COUNTRIES,own=S.owned||[],adj=[];
    for(var k in C){ if(own.indexOf(k)<0&&C[k]&&C[k].power) adj.push(k); }
    adj.sort(function(x,y){return C[y].power-C[x].power;});
    for(var i=0;i<adj.length;i++){ var r=O.reduce(S,{type:'ATTACK',iso:adj[i]},Date.now());
      if(r&&r.ev&&r.ev.rounds){ localStorage.setItem('occ.battle',JSON.stringify({iso:adj[i],ev:r.ev})); break; } } });
  await p.goto(base+'battle.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1200));
  const hits=await p.evaluate(()=>{
    const ids=['sub','atkPw','defPw','atkSt','defSt'];
    const out=[];
    for(const id of ids){ const e=document.getElementById(id); if(!e) continue; const s=e.textContent;
      if(/[0-9]/.test(s)) out.push('لاتيني في '+id+': '+s);
      const runs=s.match(/[\u0660-\u0669][\u0660-\u0669\u066B\u066C]*/g)||[];
      for(const r of runs){ const dp=r.indexOf('\u066B'), th=r.indexOf('\u066C');
        const intp=r.split('\u066B')[0].replace(/\u066C/g,'');
        if(dp>=0 && r.slice(dp+1).replace(/\u066C/g,'').length===3) out.push('عشري ٣ خانات في '+id+': '+r);
        if(intp.length>=4 && th<0) out.push('رقم ≥١٠٠٠ بدون ٬ في '+id+': '+r); }
    }
    return out;
  });
  if(hits.length) bad.push(['battle.html:سطر-العنوان','نص',hits]);
  await p.close();
}
await b.close();
if(bad.length){ console.log(JSON.stringify(bad,null,1)); console.log('FAIL'); process.exit(1); }
console.log('PASS — مفيش أرقام لاتينية ولا فواصل غلط');
