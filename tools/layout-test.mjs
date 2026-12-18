import puppeteer from 'puppeteer-core';
import fs from 'fs';
const base=process.argv[2];
const PAGES=['index.html','campaign.html','world.html','base.html','research.html','alliance.html','settings.html','battle.html'];
const SIZES=[[360,800],[800,360],[1366,768]];
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage']});
const bad=[];
for(const [w,h] of SIZES){
  for(const pg of PAGES){
    const p=await b.newPage(); await p.setViewport({width:w,height:h,deviceScaleFactor:1,isMobile:w<600,hasTouch:true});
    await p.evaluateOnNewDocument((x)=>{try{localStorage.setItem('occ.save',x);localStorage.setItem('occ.goal.hide','1')}catch(e){}},fs.readFileSync('save-egy.json','utf8'));
    if(pg==='battle.html') await p.evaluateOnNewDocument(()=>{ try{ localStorage.setItem('occ.battle', JSON.stringify({iso:'LBY',ev:{atk:5000,def:1200,total0:400,army0:{inf:300,armor:60},rounds:[{t:'الضربة الجوية',k:'air',aw:900,dw:200,al:10,dl:120}],win:true,control:1.2,defUnits:[{n:200,k:'inf'}],plunder:{gold:1000,oil:500,steel:300},defLost:120,losses:{inf:10}}}) ); }catch(e){} });
    try{ await p.goto(base+pg,{waitUntil:'networkidle2',timeout:20000}); }catch(e){ bad.push([pg,w,h,'load',e.message]); await p.close(); continue; }
    await new Promise(r=>setTimeout(r,900));
    const r=await p.evaluate(()=>{
      const d=document.documentElement;
      const sw=Math.max(d.scrollWidth, document.body.scrollWidth), cw=d.clientWidth;
      const offenders=[];
      if(sw>cw+1){
        const all=document.querySelectorAll('*');
        for(const el of all){
          const b=el.getBoundingClientRect();
          if(b.width>cw+1 || b.right>cw+1 || b.left<-1){
            if(b.width<8&&b.height<8) continue;
            offenders.push((el.id?'#'+el.id:el.tagName.toLowerCase())+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:'')+' w='+Math.round(b.width)+' right='+Math.round(b.right));
            if(offenders.length>6) break;
          }
        }
      }
      return {sw,cw,offenders};
    });
    if(r.sw>r.cw+1) bad.push([pg,w,h,r.sw+'/'+r.cw,r.offenders]);
    await p.close();
  }
}
await b.close();
if(bad.length){ console.log(JSON.stringify(bad,null,1)); console.log('FAIL layout'); process.exit(1); }
console.log('PASS — مفيش سكرول أفقي على ٣٦٠/٨٠٠/١٣٦٦');
