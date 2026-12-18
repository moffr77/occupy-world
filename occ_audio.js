/* occ_audio.js — موسيقى ومؤثرات «احتل العالم»
   الموسيقى: ملف محمد (audio/war.mp3) — crossfade loop بلا قطع، وفي المعركة نفس الملف بسرعة أعلى + طبقة إيقاع متولّدة.
   المؤثرات: متولّدة بالكود بالكامل (Web Audio) — مفيش ملفات ولا تراخيص.
   كل الإعدادات بتتحفظ في localStorage: occ.audio */
(function(){
  var KEY='occ.audio';
  var cfg={music:0.55, sfx:0.85, muted:false};
  try{ var raw=localStorage.getItem(KEY); if(raw){ var o=JSON.parse(raw); if(o&&typeof o==='object'){ if(typeof o.music==='number')cfg.music=o.music; if(typeof o.sfx==='number')cfg.sfx=o.sfx; if(typeof o.muted==='boolean')cfg.muted=o.muted; } } }catch(e){}
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(cfg)); }catch(e){} }

  var ctx=null, master=null, musicGain=null, sfxGain=null, buf=null;
  var booted=false, wantMusic=false, battleMode=false;
  var loopTimer=null, scheduled=[];           /* مصادر الموسيقى المجدولة */
  var beatTimer=null;
  /* المقطع المشحون من الملف: 22.0 → 59.0 (37 ثانية) — قياس main: هبوط -24dB عند 19–20ث، فبنبدأ بعده */
  var OFF=22.0, W=37.0, F=1.2;
  var MENU_MUL=0.25, BATTLE_MUL=1.0;          /* القوائم -12dB تقريبًا، المعركة بكامل القوة */
  var nextStart=0;

  function ensure(){
    if(ctx) return ctx;
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return null;
    try{ ctx=new AC(); }catch(e){ return null; }
    master=ctx.createGain(); master.gain.value=cfg.muted?0:1; master.connect(ctx.destination);
    musicGain=ctx.createGain(); musicGain.gain.value=cfg.music*MENU_MUL; musicGain.connect(master);
    sfxGain=ctx.createGain(); sfxGain.gain.value=cfg.sfx; sfxGain.connect(master);
    return ctx;
  }
  function loadBuf(cb){
    if(buf){ cb&&cb(); return; }
    if(!ensure()) return;
    if(!ctx.decodeAudioData){ cb&&cb(); return; }
    fetch('audio/war.mp3').then(function(r){ return r.arrayBuffer(); }).then(function(ab){
      return new Promise(function(res,rej){ ctx.decodeAudioData(ab,res,rej); });
    }).then(function(b){ buf=b; cb&&cb(); }).catch(function(){ cb&&cb(); });
  }
  function now(){ return ctx?ctx.currentTime:0; }

  /* مصدر واحد بنافذة [offset, offset+W] وfade في الطرفين */
  function scheduleSource(startAt, offset){
    if(!ctx||!buf) return null;
    var s=ctx.createBufferSource(); s.buffer=buf;
    s.playbackRate.value=battleMode?1.1:1;
    var g=ctx.createGain();
    g.gain.setValueAtTime(0,startAt);
    g.gain.linearRampToValueAtTime(1,startAt+F);
    g.gain.setValueAtTime(1,startAt+W-F);
    g.gain.linearRampToValueAtTime(0,startAt+W);
    s.connect(g); g.connect(musicGain);
    var dur=Math.max(0.1,(buf.duration-offset));
    s.start(startAt,offset,Math.min(W,dur));
    s.onended=function(){ try{ g.disconnect(); }catch(e){} };
    return s;
  }
  function pump(){
    if(!ctx||!buf||!wantMusic) return;
    var t=now();
    /* جدول مصدرين قدام عشان الـcrossfade يشتغل من غير فجوة */
    while(nextStart < t+W){
      scheduleSource(nextStart, OFF);
      nextStart += (W-F);
    }
  }
  function startMusic(){
    if(!ctx) return;
    if(ctx.state==='suspended'){ try{ ctx.resume(); }catch(e){} }
    wantMusic=true;
    loadBuf(function(){
      if(!buf||!wantMusic) return;
      if(!nextStart||nextStart<now()) nextStart=now()+0.08;
      pump();
      if(!loopTimer) loopTimer=setInterval(pump,4000);
      if(battleMode) startBeats(); else stopBeats();
    });
  }
  function stopMusic(){
    wantMusic=false;
    if(loopTimer){ clearInterval(loopTimer); loopTimer=null; }
    stopBeats();
    if(musicGain&&ctx){
      var t=now();
      musicGain.gain.cancelScheduledValues(t);
      musicGain.gain.setValueAtTime(musicGain.gain.value,t);
      musicGain.gain.linearRampToValueAtTime(0,t+0.6);
      setTimeout(function(){ if(!wantMusic&&musicGain) musicGain.gain.value=cfg.music; nextStart=0; },700);
    }
  }
  /* طبقة الإيقاع في المعركة (متولّدة) */
  var beatStep=0;
  function startBeats(){
    if(beatTimer||!ctx) return;
    beatStep=0;
    var spb=0.30;
    beatTimer=setInterval(function(){
      if(!ctx||!battleMode) return;
      var t=now()+0.05, k=beatStep%4;
      if(k===0||k===2) thump(t, k===0?1:0.6);
      if(k===1||k===3) snare(t);
      beatStep++;
    },300);
  }
  function stopBeats(){ if(beatTimer){ clearInterval(beatTimer); beatTimer=null; } }
  function thump(t,amp){
    var o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(45,t+0.18);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.55*amp,t+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t+0.22);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t+0.25);
  }
  function snare(t){
    var n=ctx.createBufferSource(), len=Math.floor(ctx.sampleRate*0.14);
    var b=ctx.createBuffer(1,len,ctx.sampleRate), d=b.getChannelData(0);
    for(var i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);
    n.buffer=b;
    var f=ctx.createBiquadFilter(); f.type='highpass'; f.frequency.value=1600;
    var g=ctx.createGain(); g.gain.value=0.20;
    n.connect(f); f.connect(g); g.connect(musicGain); n.start(t);
  }

  /* ===== المؤثرات ===== */
  function blip(freq,dur,type,vol,slideTo){
    if(!ctx||!sfxGain) return;
    var t=now(), o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type||'triangle'; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol||0.25,t+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t+dur+0.02);
  }
  function noise(dur,vol,hp){
    if(!ctx||!sfxGain) return;
    var t=now(), len=Math.floor(ctx.sampleRate*dur);
    var b=ctx.createBuffer(1,len,ctx.sampleRate), d=b.getChannelData(0);
    for(var i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.2);
    var n=ctx.createBufferSource(); n.buffer=b;
    var f=ctx.createBiquadFilter(); f.type='highpass'; f.frequency.value=hp||600;
    var g=ctx.createGain(); g.gain.value=vol||0.25;
    n.connect(f); f.connect(g); g.connect(sfxGain); n.start(t);
  }
  var SFX={
    click:function(){ blip(520,0.06,'square',0.16,660); },
    tap:function(){ blip(380,0.05,'triangle',0.14); },
    attack:function(){ noise(0.28,0.32,420); blip(160,0.22,'sawtooth',0.22,70); },
    capture:function(){ blip(520,0.10,'triangle',0.22); setTimeout(function(){ blip(780,0.14,'triangle',0.22); },90); },
    win:function(){ [523,659,784,1046].forEach(function(f,i){ setTimeout(function(){ blip(f,0.24,'triangle',0.24); },i*130); }); },
    lose:function(){ [440,370,294,220].forEach(function(f,i){ setTimeout(function(){ blip(f,0.30,'sine',0.22); },i*150); }); },
    gold:function(){ blip(880,0.08,'sine',0.2); setTimeout(function(){ blip(1180,0.10,'sine',0.16); },70); }
  };
  function sfx(name){
    if(!ctx||cfg.muted) return;
    var f=SFX[name]||SFX.click;
    try{ f(); }catch(e){}
  }

  var AUDIO={
    get cfg(){ return cfg; },
    get ready(){ return !!ctx; },
    get musicOn(){ return wantMusic; },
    boot:function(){
      if(booted) return; booted=true;
      ensure();
      document.addEventListener('pointerdown',function once(){
        if(ctx&&ctx.state==='suspended'){ try{ ctx.resume(); }catch(e){} }
      },{passive:true});
      /* نقرة على أي زر = صوت */
      document.addEventListener('visibilitychange',function(){
        if(document.hidden){ try{ AUDIO.pause(); }catch(e){} } else { try{ AUDIO.resume(); }catch(e){} }
      });
      document.addEventListener('pointerdown',function(e){
        var t=e.target;
        if(!t||!t.closest) return;
        if(t.closest('button,[onclick],.bt,.tab,.ib,.nb,.chip,.ph,.rl,.zb,.rb2,.ab')) sfx('click');
      },{passive:true,capture:true});
    },
    music:function(on){ if(on===false) stopMusic(); else startMusic(); },
    /* وضع الصوت: menu (-12dB) أو battle (كامل) */
    mode:function(m){
      var b=(m==='battle');
      if(b===battleMode && ctx){ return; }
      battleMode=b;
      if(ctx&&musicGain){
        var t=now();
        musicGain.gain.cancelScheduledValues(t);
        musicGain.gain.setValueAtTime(musicGain.gain.value,t);
        musicGain.gain.linearRampToValueAtTime(cfg.music*(b?BATTLE_MUL:MENU_MUL), t+1.2);
      }
      if(!wantMusic) return;
      stopBeats();
      if(b) startBeats();
      if(buf){ nextStart=now()+0.05; pump(); }
    },
    /* رفع الموسيقى عند النصر تدريجيًا */
    boost:function(sec){
      if(!ctx||!musicGain) return;
      var t=now();
      musicGain.gain.cancelScheduledValues(t);
      musicGain.gain.setValueAtTime(musicGain.gain.value,t);
      musicGain.gain.linearRampToValueAtTime(Math.min(1,cfg.music*1.0), t+(sec||1.5));
    },
    /* إيقاف مؤقت: بيجمّد السياق فيرجع من نفس المكان بالظبط */
    pause:function(){ if(ctx&&ctx.state==='running'){ try{ ctx.suspend(); }catch(e){} } },
    resume:function(){ if(ctx&&ctx.state==='suspended'){ try{ ctx.resume(); }catch(e){} } },
    battle:function(on){
      battleMode=!!on;
      if(!wantMusic){ return; }
      /* نعيد جدولة المصادر بالسرعة الجديدة */
      stopBeats();
      if(battleMode){ startBeats(); }
      if(buf){ nextStart=now()+0.05; pump(); }
    },
    sfx:sfx,
    setMusic:function(v){ cfg.music=Math.max(0,Math.min(1,+v)); if(musicGain) musicGain.gain.value=cfg.music; save(); },
    setSfx:function(v){ cfg.sfx=Math.max(0,Math.min(1,+v)); if(sfxGain) sfxGain.gain.value=cfg.sfx; save(); },
    mute:function(on){ cfg.muted=!!on; if(master) master.gain.value=cfg.muted?0:1; save(); },
    get muted(){ return cfg.muted; },
    debug:function(){ return { state:ctx?ctx.state:'none', dur:buf?+buf.duration.toFixed(2):0, music:wantMusic, battle:battleMode, next:+(nextStart||0).toFixed(2), t:+(ctx?ctx.currentTime:0).toFixed(2), vol:{m:cfg.music,s:cfg.sfx,mute:cfg.muted} }; }
  };
  window.AUDIO=AUDIO;
})();
