/* احتل العالم — engine.js
   محرّك حتمي: كل فعل أمر (command) عبر reduce(state,cmd)، وكل العشوائية من state.rng.
   نفس الحالة + نفس الأمر = نفس النتيجة. */
(function (root) {
  'use strict';
  var C = root.OCC_COUNTRIES;

  var UNITS = [
    { id:'inf',   name:'مشاة',        icon:'inf',   atk:3,  def:4.5, cost:{gold:40,  oil:0,  steel:0,  uranium:0} },
    { id:'armor', name:'مدرعات',      icon:'armor', atk:7,  def:5.5, cost:{gold:95,  oil:30, steel:45, uranium:0} },
    { id:'air',   name:'طيران',       icon:'air',   atk:11, def:3,   cost:{gold:160, oil:65, steel:20, uranium:0} },
    { id:'navy',  name:'بحرية',       icon:'navy',  atk:8,  def:6.5, cost:{gold:140, oil:45, steel:65, uranium:0} },
    { id:'aa',    name:'دفاع جوي',    icon:'aa',    atk:4,  def:9.5, cost:{gold:120, oil:0,  steel:55, uranium:0} },
    { id:'art',   name:'مدفعية',      icon:'art',   atk:9,  def:4,   cost:{gold:120, oil:20, steel:70, uranium:0} },
    { id:'apc',   name:'ناقلات الأفراد', icon:'apc', atk:5, def:8,   cost:{gold:110, oil:35, steel:55, uranium:0} },
    { id:'sub',   name:'غواصة',       icon:'sub',   atk:10, def:5,   cost:{gold:180, oil:50, steel:80, uranium:0} }
  ];
  var RES = [
    { id:'gold',    name:'الذهب',  cls:'gold' },
    { id:'oil',     name:'النفط',  cls:'oil' },
    { id:'steel',   name:'الحديد', cls:'steel' },
    { id:'uranium', name:'اليورانيوم', cls:'ur' }
  ];

  /* القطاعات في القاعدة */
  var BLD = [
    { id:'def',  name:'وزارة الدفاع',        sec:'gov',   desc:'ترفع كفاءة القوات وتنظّم الدفاع الجوي الوطني', eff:'قوة قتال أعلى 3% لكل مستوى', base:{gold:900, steel:120}, grow:1.55, max:12 },
    { id:'eco',  name:'وزارة الاقتصاد',      sec:'gov',   desc:'الضرائب والميزانية وتوليد الذهب',              eff:'ذهب أعلى 18% لكل مستوى',     base:{gold:700, steel:80},  grow:1.5,  max:12 },
    { id:'int',  name:'وزارة الاستخبارات',   sec:'gov',   desc:'تكشف خطط العدو وتقلّل خسائرك في المعارك',      eff:'خسائر أقل 2% لكل مستوى',    base:{gold:800, oil:60},    grow:1.5,  max:12 },
    { id:'ind',  name:'وزارة الصناعة والطاقة', sec:'gov', desc:'ترفع كفاءة إنتاج الموارد',                     eff:'نفط وحديد أعلى 15%',          base:{gold:750, steel:90},  grow:1.5,  max:12 },
    { id:'bar',  name:'ثكنة المشاة',         sec:'mil',   desc:'تدريب المشاة والقوات الخاصة',                  eff:'فتح المشاة · تدريب أسرع', base:{gold:600, steel:60},  grow:1.5,  max:12 },
    { id:'fac',  name:'مصنع المدرعات',       sec:'mil',   desc:'الدبابات والمدرعات والمدفعية الذاتية',          eff:'فتح المدرعات',            base:{gold:1100, steel:180}, grow:1.6, max:12 },
    { id:'airf', name:'مصنع الطائرات',       sec:'mil',   desc:'المقاتلات والقاذفات والمروحيات',                eff:'فتح الطيران',             base:{gold:1400, steel:200, oil:120}, grow:1.62, max:12 },
    { id:'yard', name:'حوض السفن',           sec:'mil',   desc:'الغواصات والمدمرات وحاملات الطائرات',           eff:'فتح البحرية',             base:{gold:1500, steel:260, oil:140}, grow:1.62, max:12 },
    { id:'acad', name:'أكاديمية الضباط',     sec:'mil',   desc:'الجنرالات وتطوير القيادة: هجوم ودفاع وسرعة وحصار', eff:'سرعة أعلى 1% · جنرال كل 3 مستويات', base:{gold:1000, steel:100}, grow:1.55, max:12 },
    { id:'lab',  name:'مختبرات البحث',       sec:'rnd',   desc:'شجرة البحث: نووي، فضاء، سيبراني، أسلحة متقدمة',  eff:'نقاط بحث + اليورانيوم',   base:{gold:1200, steel:120, oil:80}, grow:1.55, max:12 },
    { id:'ref',  name:'مصافي الطاقة',        sec:'ind',   desc:'تكرير النفط ومصانع الصلب والمخازن الاستراتيجية', eff:'نفط وحديد أعلى 12%',          base:{gold:900, steel:140}, grow:1.52, max:12 }
  ];

  /* العقائد العسكرية */
  var DOC = [
    { id:'armor', name:'هجوم مدرع', tag:'قوة الضربة', icon:'armor',
      desc:'المدرعات في المقدمة: هجوم أعلى وتكلفة أقل وغنائم أكبر.',
      buffs:['هجوم المدرعات +25%','تكلفة المدرعات أقل 10%','غنائم الحرب +15%'], mul:{armorAtk:1.25, armorCost:0.9, plunder:1.15} },
    { id:'def', name:'دفاع تقني', tag:'الحصن', icon:'aa',
      desc:'دفاع محصّن وشبكات رصد: تصمد أطول وتخسر أقل.',
      buffs:['دفاع كل الوحدات +30%','دفاع جوي +20%','الخسائر أقل 25%'], mul:{defense:1.30, aaAtk:1.2, losses:0.75} },
    { id:'navy', name:'لوجستيات بحرية', tag:'الإمداد', icon:'navy',
      desc:'خطوط إمداد وموانئ: اقتصاد أقوى وبحرية أرخص.',
      buffs:['نفط وذهب +30%','تكلفة البحرية أقل 20%','إنتاج الحديد +15%'], mul:{oilMul:1.3, goldMul:1.3, navyCost:0.8, steelMul:1.15} },
    { id:'air', name:'هجوم جوي خاطف', tag:'السرعة', icon:'air',
      desc:'ضربة جوية سريعة تكسر الدفاعات قبل أن تتحرك.',
      buffs:['هجوم الطيران +30%','تكلفة الطيران أقل 15%','سرعة الهجوم +20%'], mul:{airAtk:1.30, airCost:0.85, speed:1.2} }
  ];


  /* مسارات البحث */
  var RND = [
    { id:'nuc',   name:'الطاقة النووية',  icon:'nuc',   eff:'قوة الهجوم +8% لكل مستوى',  unit:'uranium', base:{uranium:15, gold:1500, steel:200}, grow:2.0,
    levels:['مفاعل بحثي','تخصيب اليورانيوم','محطة طاقة نووية','سلاح نووي تكتيكي','رأس استراتيجي'] },
    { id:'space', name:'الفضاء والأقمار', icon:'space', eff:'إنتاج الموارد +6% لكل مستوى', unit:'uranium', base:{uranium:12, gold:1800, steel:260}, grow:1.9,
    levels:['قمر استطلاع','شبكة أقمار','محطة فضائية','إطلاق مداري ثقيل','درع مداري'] },
    { id:'cyber', name:'الحرب السيبرانية', icon:'cyber', eff:'الخسائر أقل 4% لكل مستوى',   unit:'uranium', base:{uranium:10, gold:1400, steel:150}, grow:1.85,
    levels:['وحدة تشفير','اختراق الشبكات','حرب معلومات','تعطيل الأقمار','سيطرة إلكترونية'] },
    { id:'adv',   name:'أسلحة متقدمة',    icon:'adv',   eff:'الدفاع +6% والهجوم +4% لكل مستوى', unit:'uranium', base:{uranium:18, gold:2200, steel:300}, grow:2.0,
    levels:['رشاش ثقيل','دبابة متقدمة','صاروخ موجه','طائرة شبحية','دفاع ذكي'] },
    { id:'intel', name:'الاستخبارات',      icon:'intel', eff:'نجاح التجسس +5% وكشف الهجمات لكل مستوى', unit:'uranium', base:{uranium:8, gold:1200, steel:120}, grow:1.8,
    levels:['شبكة مخبرين','وحدة تنصّت','تحليل صور الأقمار','اختراق القيادة','جهاز استخبارات كامل'] }
  ];
  var RND_MAX = 5;

  /* التحالفات (دول ذكاء اصطناعي، لا لاعبين) */
  var BLOCS = [
    { id:'west', name:'حلف الأطلسي',      short:'الأطلسي',
      members:['USA','GBR','FRA','DEU','ITA','ESP','POL','CAN','TUR','NLD','BEL','NOR','DNK','PRT','GRC','CZE','HUN','ROU','BGR','SVK','SVN','ALB','MNE','LUX','ISL','EST','LVA','LTU','HRV'] },
    { id:'arab', name:'مجلس الشرق',       short:'الشرق',
      members:['SAU','ARE','KWT','QAT','BHR','OMN','JOR','EGY','MAR','DZA','TUN','LBY','SDN','YEM','IRQ','SYR','LBN','PSX'] },
    { id:'asia', name:'تحالف آسيا',       short:'آسيا',
      members:['CHN','RUS','IND','PAK','IRN','PRK','VNM','LAO','KHM','MMR','BLR','KAZ','UZB','TJK','TKM','KGZ','MNG'] },
    { id:'latam',name:'تحالف أمريكا اللاتينية', short:'لاتينيا',
      members:['BRA','ARG','MEX','CHL','COL','PER','VEN','ECU','BOL','PRY','URY','CUB','NIC','HND','GTM','SLV','CRI','PAN','DOM','HTI','JAM'] }
  ];
  function blocOf(id){ for(var i=0;i<BLOCS.length;i++){ if(BLOCS[i].members.indexOf(id)>=0) return BLOCS[i]; } return null; }
  function blocById(id){ for(var i=0;i<BLOCS.length;i++) if(BLOCS[i].id===id) return BLOCS[i]; return null; }
  function ensureMeta(s){ if(!s) return s;
    if(!s.research) s.research = {nuc:0, space:0, cyber:0, adv:0, intel:0};
    if(!s.upl) s.upl = {};
    if(!s.train) s.train = [];
    if(s.tqNew==null) s.tqNew = 0;
    if(!s.alliance) s.alliance = { bloc:null, rel:{} };
    if(!s.alliance.rel) s.alliance.rel = {};
    for(var i=0;i<BLOCS.length;i++) if(typeof s.alliance.rel[BLOCS[i].id]!=='number') s.alliance.rel[BLOCS[i].id]=20;
    if(!s.spies) s.spies = {};
    if(!s.rel) s.rel = {};
    if(!s.pacts) s.pacts = {};
    if(!s.sanctions) s.sanctions = {};
    if(!s.sabotage) s.sabotage = {};
    if(!s.ai) s.ai = { grow:1, cd:0, cycles:0 };
    if(!s.stats) s.stats = { battles:0, won:0, lost:0, taken:0, landLost:0 };
    if(!s.fort) s.fort = {};
    if(!s.miles) s.miles = [];
    if(!('threat' in s)) s.threat = null;
    if(!('mile' in s)) s.mile = null;
    if(!('aiHeld' in s)) s.aiHeld = null;
    if(typeof s.allyCd!=='number') s.allyCd = 0;
    if(typeof s.allyHelp!=='number') s.allyHelp = 0;
    return s;
  }
  function relation(s,iso){ ensureMeta(s); if(typeof s.rel[iso]!=='number') s.rel[iso]=30; return s.rel[iso]; }
  function isPacted(s,iso){ ensureMeta(s); return !!s.pacts[iso]; }
  function rndLevel(s,id){ ensureMeta(s); return s.research[id]||0; }
  function rndCost(s,id){
    for(var i=0;i<RND.length;i++){ var r=RND[i]; if(r.id!==id) continue;
      var lv=rndLevel(s,id), f=Math.pow(r.grow,lv), o={};
      for(var k in r.base) o[k]=Math.round(r.base[k]*f);
      return o;
    }
    return null;
  }
  function alliesOf(s){ ensureMeta(s); var b=s.alliance.bloc?blocById(s.alliance.bloc):null; return b? b.members.slice() : []; }
  function isAlly(s,iso){ return alliesOf(s).indexOf(iso)>=0; }

  /* معايير التوازن — قابلة للتغيير من الهارنيس (OCC_TUNE) وبتحمل نفس القيم في اللعبة */
  var TUNE = (function(){
    var t = (root && root.OCC_TUNE) || {};
    return {
      gBase:   (typeof t.gBase==='number')   ? t.gBase   : 80,
      gPow:    (typeof t.gPow==='number')    ? t.gPow    : 2.2,
      provK:   (typeof t.provK==='number')   ? t.provK   : 0.18,
      provCap: (typeof t.provCap==='number') ? t.provCap : 6,
      aiTruce: (typeof t.aiTruce==='number') ? t.aiTruce : 18,
      /* 0.9.43: مفاتيح ضبط للتجارب (المحاكاة بتغيّرها قبل تحميل المحرك) — القيم الافتراضية هي السلوك الحالي */
      costBase:(typeof t.costBase==='number') ? t.costBase : 210,
      costExp: (typeof t.costExp==='number')  ? t.costExp  : 3,
      costCap: (typeof t.costCap==='number')  ? t.costCap  : 12,
      qMax:    (typeof t.qMax==='number')     ? t.qMax     : 4,
      rushPerSec:(typeof t.rushPerSec==='number') ? t.rushPerSec : 6,
      trainSpd:(typeof t.trainSpd==='number') ? t.trainSpd : 1,
      capGate: (typeof t.capGate==='number')  ? t.capGate  : 400,
      capLo:   (typeof t.capLo==='number')    ? t.capLo    : 0.95,
      capHi:   (typeof t.capHi==='number')    ? t.capHi    : 0.95,
      capSoft: (typeof t.capSoft==='number')  ? t.capSoft  : 0.8
    };
  })();

  function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function rngOf(s){ if(!s._r) s._r = mulberry32(s.rng||12345); return s._r; }
  function pick(s,a,b){ return a + rngOf(s)()*(b-a); }

  function worldPower(){ var t=0; for(var k in C) t+=C[k].power; return t; }
  var WP = null;

  /* ===== مستويات الصعوبة (قرار main 18/12): الصعوبة قرار اللاعب، مش مضاعف مخفي =====
     easy: خسائر أخف والعدو أهدأ · med: التوازن المضبوط · hard: خسائر أثقل والعدو أشرس */
  var DIFF={
    /* gar: مضاعف حامية العدو — عشان اختيار الصعوبة يبان من أول معركة مش من اليوم العاشر */
    /* aiCd: مضاعف فترة دورات العدو — أصغر = دورات أسرع (ضغط أعلى) */
    easy:{ loss:0.80, ai:0.72, gar:0.85, aiCd:1.35, name:'سهل' },
    med: { loss:1.00, ai:1.00, gar:1.00, aiCd:1.00, name:'متوسط' },
    hard:{ loss:1.00, ai:1.70, gar:1.12, aiCd:0.72, name:'صعب' }
  };
  function diffOf(s){ return DIFF[(s&&s.diff)||'med']||DIFF.med; }
  /* قرار main 18/12: جيش البداية مش رقم ثابت — بيتشتق من قوة الدولة نفسها (12% من C[iso].power).
     قبل كده كل اللاعبين كانوا بيبدأوا بـ146 قوة هجوم، وأضعف جار في العالم حاميته 277 —
     يعني مفيش فتحة واحدة على أي حدود. الخليط الأساسي (18/4/3/4/2) = 146 قوة بالظبط، فبنعدّله بنسبة الهدف. */
  var BASE_MIX={ inf:18, armor:4, art:3, aa:4, apc:2 }, BASE_ATK=146, START_SHARE=0.12;
  function startArmy(iso){
    var pw=((C[iso]||{}).power)||1200;
    var tgt=Math.max(60, Math.round(pw*START_SHARE));
    var k=tgt/BASE_ATK, out={inf:0,armor:0,art:0,aa:0,apc:0,air:0,navy:0,sub:0};
    for(var id in BASE_MIX) out[id]=Math.max(1, Math.round(BASE_MIX[id]*k));
    return out;
  }
  function newState(iso, docId, now, diff){
    var c = C[iso];
    var s = {
      v:1, iso:iso, doc:docId, diff:(DIFF[diff]?diff:'med'), rng: (Date.now()^(iso.charCodeAt(0)*7919))>>>0,
      t0: now||Date.now(), last: now||Date.now(),
      res:{ gold: 5200, oil: 1900, steel: 2600, uranium: 0 },
      bld:{ def:1, eco:1, int:1, ind:1, bar:1, fac:0, airf:0, yard:0, acad:0, lab:0, ref:1 },
      army:startArmy(iso),
      owned:[iso], battles:[], won:0, lost:0, generals:0, log:[], research:{nuc:0,space:0,cyber:0,adv:0}, alliance:{bloc:null, rel:{}}, spies:{},
      daily:{lastDay:0, streak:0, best:0}, up:{spd:0,q:0,atk:0,def:0},
      threat:null, fort:{}, miles:[], mile:null, aiHeld:null
    };
    /* بداية الحملة: 4 ولايات (بلدك + أصغر 3 جيران) ومهلة حماية 3 دقايق قبل أول هجوم */
    var _adj=(c.adj||[]).slice(), _cand=[];
    for(var _i=0;_i<_adj.length;_i++){ var _cc=C[_adj[_i]]; if(_cc&&_cc.power) _cand.push(_cc); }
    _cand.sort(function(x,y){ return x.power-y.power; });
    for(var _j=0;_j<Math.min(3,_cand.length);_j++){ if(s.owned.indexOf(_cand[_j].id)<0) s.owned.push(_cand[_j].id); }
    s.grace = (now||Date.now()) + Math.round(180000/PACE);
    s.res.gold += Math.round(c.pop/400000);
    s.res.oil  += Math.round(c.pop/1600000);
    s.res.steel+= Math.round(c.pop/2600000);
    return s;
  }

  function bldLevel(s,id){ return s.bld[id]||0; }
  function docOf(s){ for(var i=0;i<DOC.length;i++) if(DOC[i].id===s.doc) return DOC[i]; return DOC[0]; }
  function docMul(s,k){ var d=docOf(s).mul||{}; return d[k]||1; }

  function bldCost(s,id){
    var b=null; for(var i=0;i<BLD.length;i++) if(BLD[i].id===id) b=BLD[i];
    if(!b) return null;
    var lv=bldLevel(s,id), f=Math.pow(b.grow, lv);
    var o={}; for(var k in b.base) o[k]=Math.round(b.base[k]*f);
    return o;
  }
  function canPay(s,cost){ for(var k in cost) if((s.res[k]||0) < cost[k]) return false; return true; }
  function pay(s,cost){ for(var k in cost) s.res[k]-=cost[k]; }

  /* ===== ساعة اللعبة: مصدر الوقت الوحيد =====
     اليوم الواحد = DAY_SEC ثانية حقيقية. كل نظام بيعد بالأيام (الإنتاج، البناء،
     البحث، الأحداث، الجرايد، الحصار) لازم يقرأ من هنا مش من 86400000. */
  var DAY_SEC = 9;   /* قرار محمد 18/12: يوم اللعبة = 9 ثواني حقيقية (الشهر 270 ثانية، السنة 54 دقيقة) */
  var PACE = 1;   /* 1 = الإيقاع الحالي · 4 = اقتصاد أسرع 4 مرات */
  function dayOf(s, now){ now = now||Date.now(); return Math.floor(Math.max(0, now - (s.t0||now)) / (DAY_SEC*1000)); }
  function daysLeft(sec){ return sec / DAY_SEC; }
  function prodPerSec(s){
    var c=C[s.iso], eco=bldLevel(s,'eco'), ind=bldLevel(s,'ind'), ref=bldLevel(s,'ref'), lab=bldLevel(s,'lab');
    var popF = Math.min(2.2, 0.5 + Math.log10(Math.max(c.pop,1e5))/8);
    var gold = (0.9 + eco*0.45 + c.pop/1.2e8) * popF * docMul(s,'goldMul');
    var oil  = (0.55 + ind*0.28 + ref*0.22) * popF * docMul(s,'oilMul');
    var steel= (0.50 + ind*0.25 + ref*0.20) * popF * docMul(s,'steelMul');
    var ur   = lab>0 ? (0.06 + lab*0.05) : 0;
    var rm = 1 + rndLevel(s,'space')*0.06;
    var am = s.alliance && s.alliance.bloc ? 1.15 : 1;
    /* ===== دخل الأرض: كل ولاية بتفتحها بتضيف مصنع (قرار main 18/12) =====
       قبل كده الدخل كان بنايات العاصمة بس، فالأرض مابتضيفش دخل، والخسائر بتغلى 2% لكل ولاية
       → اللاعب بيمشي على تريد ميل ثابت ويقف عند 55–60. دلوقتي الإنتاج بيتضاعف بأُس 1.2. */
    var terr = Math.pow(1 + 0.05*((s.owned&&s.owned.length)||0), 1.2);
    return { gold:gold*rm*am*terr*PACE, oil:oil*rm*am*terr*PACE, steel:steel*rm*am*terr*PACE, uranium:ur*rm*terr*PACE };
  }

  /* تفصيل دخل الذهب (بند 7 من تقرير الأبحاث): «منين جالك الفلوس» */
  function incomeBreakdown(s){
    var c=C[s.iso], eco=bldLevel(s,'eco');
    var popF = Math.min(2.2, 0.5 + Math.log10(Math.max(c.pop,1e5))/8);
    var gold = (0.9 + eco*0.45 + c.pop/1.2e8) * popF * docMul(s,'goldMul');
    var rm = 1 + rndLevel(s,'space')*0.06;
    var am = (s.alliance && s.alliance.bloc) ? 1.15 : 1;
    var terr = Math.pow(1 + 0.05*((s.owned&&s.owned.length)||0), 1.2);
    var base = gold*PACE, afterRes = base*rm, afterAl = afterRes*am, total = afterAl*terr;
    var D = DAY_SEC;
    return { daySec:D, owned:(s.owned||[]).length,
      base:base*D, research:afterRes*D, alliance:afterAl*D, total:total*D,
      researchPct:Math.round((rm-1)*100), alliancePct:Math.round((am-1)*100), terrMul:terr };
  }

  /* مساعدات الحلفاء — مرة كل يوم لعبة (بند 10 من التقرير: أزرار جماعية) */
  function aidAmount(s){
    var al=alliesOf(s).length, rel=0, n=0;
    for(var b2 in (s.alliance.rel||{})){ rel+=(s.alliance.rel[b2]||0); n++; }
    var avg=n?rel/n:0;
    return {gold:Math.round(150 + 25*al + 20*avg), allies:al, avgRel:Math.round(avg)};
  }

  /* ---------- طابور التدريب ----------
     تجنيد فوري بالسعر الكامل، أو تدريب بخصم 38% ووقت انتظار.
     الثكنات (bar) بتقصّر الوقت 6% لكل مستوى، بحد أقصى 3 دفعات في الطابور. */
  var TRAIN_MAXQ = 3;   /* القيمة الافتراضية — TUNE.qMax بيغلبها لما المحاكاة تجرّب */
  var TRAIN_SEC = {inf:3, armor:9, air:14, navy:16, aa:7, art:8, apc:6, sub:18};
  var TRAIN_DISC = 0.62;
  function trainSec(s,u,n){
    var base=TRAIN_SEC[u.id]||8;
    var sp=1 + bldLevel(s,'bar')*0.06;
    return Math.max(4/PACE, Math.round(n*base/sp/PACE/((TUNE.trainSpd||1)*(upTrainDiv(s)||1))));
  }
  /* قرار main 18/12: سعر الوحدة بيكبر مع حجم جيشك — كل مضاعفة تكلّف أغلى من اللي قبلها.
     1× عند 300 قوة، 2× عند 600، 4× عند 1200. الثابت 300 هو مفتاح الضبط. */
  var COST_ATK_BASE = 210;   /* مقيس 18/12: عند 210 اللاعب بيطلع من 274 لـ484 بعد أول كسب (أول وحدة 56 ذهب) */
  var COST_MUL_CAP = 12;   /* سقف: من غير سقف، جيش 1,600 قوة بيخلّي الوحدة 480× سعرها فالتجنيد يقفل خالص */
  /* 0.9.43: القيم بقت من TUNE عشان المحاكاة تقدر تجرّب بدائل من غير ما تعدّل الكود */
  function costMul(s){ var r=(atkPower(s)||0)/TUNE.costBase; return Math.min(TUNE.costCap, Math.max(1, Math.pow(r, TUNE.costExp))); }
  function trainCost(s,u,n){
    var cost={};
    for(var k in u.cost){
      var m=1;
      if(u.id==='armor') m*=docMul(s,'armorCost');
      if(u.id==='air')   m*=docMul(s,'airCost');
      if(u.id==='navy')  m*=docMul(s,'navyCost');
      /* المورد اللي الوحدة مابتستخدمهوش يفضل صفر. max(1) كان بيخلّي كل وحدة
         تكلّف 1 يورانيوم (والبداية يورانيوم = 0) فمكانش ينفع تجنّد أي حاجة. */
      var _v=u.cost[k]*m*n*TRAIN_DISC*costMul(s);
      if(u.cost[k]>0) cost[k]=Math.max(1, Math.round(_v));
      else if(Math.round(_v)>0) cost[k]=Math.round(_v);
    }
    return cost;
  }
  function fmtDur(sec){ sec=Math.max(0,Math.round(sec)); var m=Math.floor(sec/60), q=sec%60; return m+':'+(q<10?'0':'')+q; }
  /* 0.9.50: تسريع التجنيد بالذهب — مصرف للذهب المتراكم. السعر = 2.5 ذهب لكل ثانية متبقية (بحد أدنى 40). */
  var RUSH_MIN = 40;
  function rushCost(s, idx, now){
    var t=(s&&s.train)||[], tb=t[idx]; if(!tb) return null;
    now=now||Date.now();
    var end=tb.t0+tb.dur*1000, left=Math.max(0,(end-now)/1000);
    var _rps=(TUNE.rushPerSec!=null)?TUNE.rushPerSec:6;   /* 0.9.52: 6 ذهب/ثانية — التسريع رفاهية مش الطريقة الأساسية */
    return {gold:Math.max(RUSH_MIN, Math.round(left*_rps)), left:Math.round(left), n:tb.n, id:tb.id};
  }

  function trainLeft(s, now){
    var out=[]; if(!s.train) return out;
    for(var i=0;i<s.train.length;i++){
      var t=s.train[i], end=t.t0+t.dur*1000, left=Math.max(0,(end-now)/1000);
      out.push({id:t.id, n:t.n, left:left, dur:t.dur, pct:Math.max(0,Math.min(100, 100*(1-left/Math.max(1,t.dur))))});
    }
    return out;
  }
  function tick(s, now){
    now = now||Date.now();
    var dt = Math.max(0, Math.min(3600, (now - s.last)/1000));
    s.last = now;
    if(dt<=0) return s;
    /* يوم اللعبة = وقت اللعب الفعلي مش ساعة الحيط: 3 ثواني لعب = يوم.
       بنحدّد الزيادة بـ2 ثانية في النبضة عشان لو اللعبة كانت في الخلفية
       اليوم مايقفزش آلاف الأيام. */
    s.playSec = (s.playSec||0) + Math.min(dt, 2);
    /* مقاومة: الولاية اللي سايبها من غير قوة كافية بترجع لأهلها */
    if(!s.over && s.owned && s.owned.length>1 && (now - (s.lastUnrest||0)) > 5000){
      s.lastUnrest = now;
      var _dp = defPower(s);
      for(var _u=s.owned.length-1; _u>=0; _u--){
        var _iso=s.owned[_u]; if(_iso===s.iso) continue;
        /* الإمبراطوريات الصغيرة مابتعملش مقاومة — العقوبة بتبدأ لما تتوسّع */
        var _need = (200 + ((C[_iso]||{power:500}).power)*0.18) * Math.min(1, s.owned.length/5);
        var _ur = s.unrest||(s.unrest={});
        var _cur = _ur[_iso]||0;
        _cur += (_dp < _need ? 0.12 : -0.25);
        if(_cur<0) _cur=0;
        /* قرار main 18/12 (v0.9): أول 10 دقايق حملة مفيش مقاومة — اللاعب الجديد بيقرأ ويجرّب */
        var _grace = ((now - (s.t0||now)) < 600000);
        /* تحذير ظاهر قبل ما المقاومة تقوم (مش مفاجأة) */
        if(!_grace && _cur>=0.85 && (!s.unrestWarn || s.unrestWarn.iso!==_iso || (now-(s.unrestWarn.t||0))>90000)){
          s.unrestWarn={iso:_iso,t:now};
        }
        /* مقاومة واحدة كل دقيقتين ونص بالكتير — الفوضى كانت بتاكل الإمبراطورية */
        if(!_grace && _cur>=1.3 && (now-(s.lastRevolt||0))>180000){
          s.lastRevolt=now;
          _ur[_iso]=0;
          s.owned.splice(_u,1); s.stats.landLost++;
          s.log.push({t:now,k:'revolt',m:'قامت مقاومة في '+((C[_iso]||{}).name||_iso)+' ورجعت لأهلها'});
        } else _ur[_iso]=_cur;
      }
      if(!s.owned.length) s.owned=[s.iso];
    }
    s.dayIdx = Math.floor(s.playSec / DAY_SEC);
    var p = prodPerSec(s);
    for(var k in p) s.res[k] = Math.min(99999999, (s.res[k]||0) + p[k]*dt);
    /* صيانة الإمبراطورية: كل وحدة وكل ولاية بياكلوا ذهب — الـsnowball بيتباطأ */
    var _un=0, _uk; for(_uk in s.army) _un += s.army[_uk]||0;
    var _maint = (0.0009*_un + 0.02*s.owned.length) * dt;
    if(_maint>0) s.res.gold = Math.max(0, (s.res.gold||0) - _maint);
    if(s.sanctions) for(var sk in s.sanctions) if(s.sanctions[sk]>0) s.sanctions[sk]=Math.max(0,s.sanctions[sk]-dt);
    if(s.sabotage) for(var sb in s.sabotage) if(s.sabotage[sb]>0) s.sabotage[sb]=Math.max(0,s.sabotage[sb]-dt);
    if(s.allyCd>0) s.allyCd = Math.max(0, s.allyCd-dt);
    if(s.train && s.train.length){
      for(var ti=s.train.length-1; ti>=0; ti--){
        var tb=s.train[ti];
        if(now >= tb.t0 + tb.dur*1000){
          s.army[tb.id]=(s.army[tb.id]||0)+tb.n;
          var tu2=U(tb.id);
          s.tqNew=(s.tqNew||0)+tb.n;
          s.tqDone=(s.tqDone||0)+1;
          s.log.push({t:now,k:'train',m:'وصلت '+tb.n+' '+(tu2?tu2.name:tb.id)+' من التدريب — الجيش بقى '+((s.army[tb.id]||0))});
          s.train.splice(ti,1);
        }
      }
    }
    ensureMeta(s);
    if(!s.over){
      if(s.grace && now < s.grace){ s.ai.cd = 0; }
      else { s.ai.cd += dt; var _ev = (s.owned.length>=40? 45 : AI_EVERY) * ((diffOf(s).aiCd)||1); if(s.ai.cd >= _ev){ s.ai.cd = 0; aiTurn(s, now); } }
      resolveThreat(s, now);
      checkMiles(s, now);
      checkEnd(s, now);
    }
    return s;
  }

  function unitPower(s){
    var t=0, dm=docMul(s,'defense');
    for(var i=0;i<UNITS.length;i++){ var u=UNITS[i]; t += (s.army[u.id]||0) * (u.atk*0.6 + u.def*0.4); }
    return Math.round(t * (1 + bldLevel(s,'def')*0.03));
  }
  function U(id){ for(var i=0;i<UNITS.length;i++) if(UNITS[i].id===id) return UNITS[i]; return null; }
  var UPL_MAX = 9;                /* تسع ترقيات فوق الأساس */
  function U(id){ for(var i=0;i<UNITS.length;i++) if(UNITS[i].id===id) return UNITS[i]; return null; }
  function uplLevel(s,id){ var v=(s&&s.upl&&s.upl[id])||0; return Math.max(0, Math.min(UPL_MAX, v)); }
  function uplMul(s,id){ return 1 + uplLevel(s,id)*0.08; }        /* +8% هجوم ودفاع لكل مستوى */
  function uplCost(s,id){
    var u=U(id); if(!u) return null;
    var f=Math.pow(1.85, uplLevel(s,id)), o={};
    for(var k in u.cost){ if(u.cost[k]>0) o[k]=Math.round(u.cost[k]*3.2*f); }
    return o;
  }

  function atkPower(s, iso){
    var t=0;
    for(var i=0;i<UNITS.length;i++){
      var u=UNITS[i], n=s.army[u.id]||0, m=1;
      if(u.id==='armor') m*=docMul(s,'armorAtk');
      if(u.id==='air')   m*=docMul(s,'airAtk');
      if(u.id==='aa')    m*=docMul(s,'aaAtk');
      t += n*u.atk*uplMul(s,u.id)*m;
    }
    if(iso && s.fronts && s.fronts[iso]){ for(var fid in s.fronts[iso]){ var fu=U(fid); if(fu) t += (s.fronts[iso][fid]||0)*fu.atk; } }
    t *= (1 + rndLevel(s,'nuc')*0.08 + rndLevel(s,'adv')*0.04);
    return Math.round(t * (1 + bldLevel(s,'def')*0.03) * upMulAtk(s));
  }
  function defPower(s){
    var t=0;
    for(var i=0;i<UNITS.length;i++){ var u=UNITS[i]; t += (s.army[u.id]||0)*u.def*uplMul(s,u.id); }
    t *= (1 + rndLevel(s,'adv')*0.06);
    t *= (1 + bldLevel(s,'def')*0.03);      /* وزارة الدفاع ترفع الدفاع زي ما ترفع الهجوم */
    return Math.round(t * upMulDef(s) * docMul(s,'defense'));
  }
  /* نصيب المكافآت في الدفاع، للعرض على الشاشة */
  function defBonus(s){
    var base=0; for(var i=0;i<UNITS.length;i++){ var u=UNITS[i]; base += (s.army[u.id]||0)*u.def*uplMul(s,u.id); }
    if(!base) return 0;
    return Math.round((defPower(s)/base-1)*100);
  }
  function controlPct(s){
    if(!WP){ WP = worldPower(); }
    var t=0; for(var i=0;i<s.owned.length;i++) t += (C[s.owned[i]]||{power:0}).power;
    return Math.round(t/WP*10000)/100;
  }
  /* كل دولة في العالم قابلة للهجوم — مش الجيران بس */
  function targets(s){
    var arr=[], al=alliesOf(s);
    for(var k in C) if(s.owned.indexOf(k)<0 && al.indexOf(k)<0 && !(s.pacts&&s.pacts[k])) arr.push(k);
    arr.sort(function(x,y){ return C[x].power-C[y].power; });
    return arr;
  }
  /* الجيران المفتوحون على الحدود (للتلوين على الخريطة بس) */
  function borders(s){
    var out={}, i, j;
    for(i=0;i<s.owned.length;i++){
      var a=(C[s.owned[i]]||{}).adj||[];
      for(j=0;j<a.length;j++) if(s.owned.indexOf(a[j])<0 && C[a[j]]) out[a[j]]=1;
    }
    return Object.keys(out);
  }
  /* الحامية بتكبر مع قوة الدولة أكتر من الخطية: الضعيفة سهلة والقوية حيطة حقيقية */
  function garrison(s, iso){
    var c=C[iso], n = s.owned.length;
    /* مضاعف الولايات مسقوف عند 1.8 — كان مفتوح فكانت الحاميات بتكبر أسرع من جيش اللاعب */
    /* تكلفة احتلال متزايدة (قرار main 17/12): الحامية تكبر مع عدد ولاياتك لحد سقف 4.5
       فالساعة الأولى سهلة وبعدها كل ولاية بتكلّف أكتر — العالم كله بياخد 6–8 ساعات */
    var provMul = Math.min(TUNE.provCap, 1 + TUNE.provK*(n-1));
    /* 54 بدل 60: أقرب جار ضعيف بقى قابل للهجوم بجيش البداية (~70%) بدل 21% */
    var g = TUNE.gBase * Math.pow(Math.max(1, c.power)/1000, TUNE.gPow) * provMul * ((diffOf(s).gar)||1);
    /* دفاع العدو بينمو معاك: كل دورة للعدو بتزيد تسليح الحاميات (سقف 2×) */
    if(s && s.ai) g *= Math.min(1.25, 1 + 0.004 * (s.ai.cycles||0));
    if(s && s.sanctions && (s.sanctions[iso]||0)>0) g *= 0.65;
    if(s && s.sabotage && (s.sabotage[iso]||0)>0) g *= 0.72;
    /* سقف مربوط بقوة هجوم اللاعب: الحامية متعديش 1.6 منها، والسقف يشتغل بس
       لما الجيش يكبر (اكتر من 600) عشان بداية اللعبة تفضل زي ما هي. */
    /* السقف ده لولايات العدو اللي انت بتهاجمها بس — عشان مفيش ولاية مستحيلة.
       ولاياتك انت مابتاخدش السقف: دفاعك هو دفاعك الحقيقي، فلو سبت جبهة من غير تحصين بتقع.
       (قبل كده السقف كان بيتطبق على ولاياتك كمان، فكان مستحيل تخسر ولاية → نسبة فوز 100%) */
    if(s && s.owned && s.owned.length && s.owned.indexOf(iso)<0){
      var _A=atkPower(s, iso);
      if(TUNE.capSoft>0){
        /* 0.9.45 (مقاس بالمحاكي): السقف القديم كان بيشتغل بس لما A>400 — يعني عند 399 كل
           الحدود 0% وعند 401 كلها 71%: كلّيف حاد اللاعب بيترنّح حواليه طول الجلسة.
           النسخة الناعمة بتخلّي السقف أوسع تدريجيًا تحت الـ400 بدل ما يختفي. */
        var _r=Math.max(0, (TUNE.capGate-_A)/Math.max(1,TUNE.capGate));
        var _mul=0.95 + TUNE.capSoft*_r*_r;
        var _capS=Math.round(_A*_mul);
        if(g>_capS) g=_capS;
      } else if(_A>TUNE.capGate){
        /* سقف الحامية = نسبة من قوة هجومك. الافتراضي 0.95 لكل الولايات (السلوك القديم)،
           والمحاكاة بتجرّب نسب مختلفة للضعيف والقوي عشان نلاقي منحنى فيه قرار مش 0/71%. */
        var _hp=((C[s.iso]||{}).power)||1200;
        var _rel=Math.max(0,Math.min(1,((c.power)||1000)/Math.max(1,_hp)));
        var cap=Math.round(_A*(TUNE.capLo+(TUNE.capHi-TUNE.capLo)*_rel));
        if(g>cap) g=cap;
      }
    }
    return Math.round(g);
  }

  /* تركيبة حامية الدولة من بيانات قواتها الحقيقية (أفراد/دبابات/طائرات/سفن).
     الأوزان: كل 100 فرد = سرية، الدبابة = 1، الطيارة = 2، السفينة = 4.
     القوات نفسها مقدّرة من عدد السكان (مش أرقام رسمية) فكل الناتج «تقديري». */
  var ARM_W = { inf:1/100, armor:1, air:2, navy:4 };
  var ARM_F = { inf:'tr', armor:'tk', air:'pl', navy:'sh' };
  function defUnits(iso, def){
    var c=C[iso]||{}, f=c.f||{}, w={}, tot=0, k, i, byId={}, out=[];
    for(k in ARM_W){ w[k]=Math.max(0, +(f[ARM_F[k]]||0)) * ARM_W[k]; tot+=w[k]; }
    if(!(tot>0)) return [];
    for(i=0;i<UNITS.length;i++) byId[UNITS[i].id]=UNITS[i];
    for(k in w){
      if(!(w[k]>0)) continue;
      var share=w[k]/tot, atk=(byId[k]||{}).atk||1, n=Math.round(def*share/atk);
      if(n>0) out.push({k:k, n:n, share:share});
    }
    out.sort(function(a,b){ return b.share-a.share; });
    return out;
  }

  /* توقّع الهجوم بنفس معادلات المعركة بالظبط — عشان رقم التأكيد يساوي رقم النتيجة */
  /* نسبة خسارتك بتابع فرصة النجاح: نصر مضمون 5–12% · متساوي ~22% · خسارة 45–95% */
  function lossFrac(p){
    /* خسائر أثقل 25%: كل هجوم له تمن حقيقي (قرار main 17/12: «خسائرك صفر» مرفوض) */
    return lossFracRaw(p) * 0.85;
  }
  function lossFracRaw(p){
    if(p>=0.75) return 0.12 - (p-0.75)/0.25*0.07;
    if(p>=0.35) return 0.12 + (0.75-p)/0.40*0.16;
    if(p>=0.10) return 0.28 + (0.35-p)/0.25*0.17;
    return 0.45 + (0.10-p)/0.10*0.50;
  }
  function lossFactor(s,p){
    var f = lossFrac(p) * docMul(s,'losses') * (1-bldLevel(s,'int')*0.02) * (1-rndLevel(s,'cyber')*0.04);
    /* كل ما إمبراطوريتك تكبر، الهجوم بيكلّف أكتر (خطوط إمداد أطول) */
    /* خطوط الإمداد بتغلي، بس أهدى من 2% عشان الدخل الجديد يغلبها (كان 2% = تريد ميل) */
    f *= (1 + 0.004 * ((s.owned&&s.owned.length)||1));
    f *= diffOf(s).loss;
    return Math.max(0.02, Math.min(0.95, f));
  }

  /* ===== المحافظات: كل دولة عاصمة + مدن (بيانات occ_cities) ===== */
  var PROV_F = 0.45;              /* تكلفة المحافظة غير العاصمة نسبةً لحامية الدولة */
  function provList(iso){
    var e=(typeof window!=='undefined'&&window.OCC_CITIES&&window.OCC_CITIES[iso])||{};
    var a=[];
    if(e.p) a.push({x:e.p[0],y:e.p[1],n:e.n||((C[iso]||{}).name||iso),cap:true});
    var cs=e.c||[];
    for(var i=0;i<cs.length;i++){ if(!cs[i][2]) continue; a.push({x:cs[i][0],y:cs[i][1],n:cs[i][2],cap:false}); }
    if(!a.length) a.push({x:0,y:0,n:((C[iso]||{}).name||iso),cap:true});
    return a.slice(0,4);
  }
  function provTotal(iso){ return provList(iso).length; }
  function provHeld(s, iso){ if(!s.prov) s.prov={}; return s.prov[iso]||0; }
  function provNext(s, iso){ var L=provList(iso), k=provHeld(s,iso); return L[Math.min(k,L.length-1)]; }
  function provDefense(s, iso){ return Math.max(1, Math.round(garrison(s,iso) * (provHeld(s,iso)===0? 1 : PROV_F))); }

  function attackOdds(s, iso){
    var A=atkPower(s,iso), D=provDefense(s,iso);
    if(s.allyHelp) A=Math.round(A*1.3);
    var ratio=D/Math.max(1,A);
    /* منحنى ناعم: قوة متساوية = 50%، وأي تفوق حقيقي بيبان في الرقم بدل ما يكون 100/0 على طول */
    var p = 1/(1+Math.pow(Math.max(0.001,ratio),3));
    if(p<0.005) p=0; if(p>0.995) p=1;
    /* النسبة الحقيقية: المعركة win = A*roll > D وroll بين 0.88 و1.12.
       يعني P(فوز) = (1.12 - D/A)/0.24 مقصوصة بين 0 و1 — ده الرقم اللي بيتعرض. */
    var pTrue = (1.12 - ratio) / 0.24;
    if(!(pTrue>0)) pTrue=0; if(pTrue>1) pTrue=1;
    var lossF=lossFactor(s,p);
    var total=0, lost=0, i, u, c;
    for(i=0;i<UNITS.length;i++){ u=UNITS[i]; c=s.army[u.id]||0; if(!c) continue;
      total+=c; lost+=Math.min(c, Math.floor(c*lossF*(u.id==='inf'?1.15:0.85))); }
    if(lost>total) lost=total;
    var base=0, bu, bc;
    for(i=0;i<UNITS.length;i++){ bu=UNITS[i]; bc=s.army[bu.id]||0; if(bc) base+=bc*bu.atk*uplMul(s,bu.id); }
    var bonus = base>0 ? Math.round((A/base-1)*100) : 0;
    return {A:A, D:D, ratio:ratio, p:p, pTrue:pTrue, lossF:lossF, army:total, expLoss:lost, base:base, bonus:bonus, defUnits:defUnits(iso,D), defBase:defPower(s), defBonus:defBonus(s)};
  }

  var FORT_MS = 90000;            /* مدة التحصين */
  function fortifyCost(s, iso){ var c=C[iso]||{power:1000}; return Math.round(260 + c.power*0.42); }
  function isFortified(s, iso){ var u=(s.fort&&s.fort[iso])||0; return u > (s.last||0); }
  function fortLeft(s, iso){ var u=(s.fort&&s.fort[iso])||0; return Math.max(0, Math.round((u-(s.last||0))/1000)); }

  var AI_EVERY = Math.round(70/PACE);              /* ثانية بين كل دورة هجوم للعدو */
  function enemyStrength(s, iso){
    /* قوة المهاجم = جزء من قوة دولته الحقيقية + جزء نسبي من دفاعك، وبتكبر مع الوقت */
    var cp = (C[iso]||{power:1000}).power;
    /* بيقوى مع كل دورة: أول ربع ساعة صدّ مضمون، وبعدها بيبدأ ياخد أرض فعلًا */
    /* قرار 18/12: اللاعب اللي اتلزق في ولاية واحدة (العاصمة) لازم يتكسر —
       قبل كده سقف القوة كان 0.6×دفاعه ×1.25 فكان مستحيل الذكاء ياخد العاصمة (دفاع 223 مقابل جيش 31) */
    var _cornered = ((s.owned||[]).length <= 1);
    var _k = _cornered ? Math.min(1.45, 0.30 + 0.050 * s.ai.cycles) : Math.min(0.60, 0.18 + 0.030 * s.ai.cycles);
    var _g = _cornered ? Math.min(1.9, 1 + 0.060 * s.ai.cycles) : Math.min(1.25, 1 + 0.030 * s.ai.cycles);
    return (cp * 0.005 + defPower(s) * _k) * _g;
  }
  function provinceDefense(s, iso){
    var total = 0, i;
    for(i=0;i<s.owned.length;i++) total += (C[s.owned[i]]||{power:1}).power;
    if(!total) return 1;
    var share = (C[iso]||{power:1}).power / total;
    var home = (iso === s.iso) ? 1.35 : 1;                           /* العاصمة دايماً أقوى */
    var size = 1 + 0.04*Math.min(15, Math.max(0, s.owned.length-1)); /* دفاع الإمبراطورية بيكبر لحد 1.6× وبعدها بيبقى عندها وشوش كتير */
    var f = isFortified(s, iso) ? 1.75 : 1;                          /* تحصين اللاعب */
    return Math.round(defPower(s) * (0.75 + 0.25*share) * 0.95 * home * f * size);
  }
  function aiTurn(s, now){
    ensureMeta(s);
    if(!s.owned.length) return;
    var al = alliesOf(s), pool = [], k;
    for(k in C){
      if(s.owned.indexOf(k)>=0) continue;
      if(al.indexOf(k)>=0) continue;
      if(s.pacts && s.pacts[k]) continue;
      if(C[k].power < 300) continue;
      pool.push(k);
    }
    if(!pool.length) return;
    pool.sort(function(a,b){ return C[b].power - C[a].power; });
    /* هدنة أول ساعة: العدو بيجرّب ويكبر بس مابياخدش ولايات قبل 60 دقيقة (قرار main 17/12) */
    if(s.ai.cycles < TUNE.aiTruce){ s.ai.grow = Math.min(3.2, s.ai.grow + 0.05); s.ai.cycles++; return; }
    var attackers = controlPct(s) >= 32 ? 2 : 1;   /* اللي بقى قوي بيتجمعوا عليه */
    if(s.owned.length >= 8) attackers = Math.min(3, attackers+1);
    s.ai.grow = Math.min(3.2, s.ai.grow + 0.05);
    s.ai.cycles++;
    s.threats = s.threats || [];
    /* عدد الجبهات المتزامنة: تدرّج هادي بدل قفزة عند رقم معيّن (كانت 3 جبهات مرة واحدة عند 50) */
    var _own = s.owned.length;
    var _maxF = _own>=80 ? 3 : (_own>=30 ? 2 : 1);
    var _active = 0; for(var _ti=0;_ti<s.threats.length;_ti++) if(s.threats[_ti]) _active++;
    if(_active >= _maxF) { checkEnd(s, now); return; }   /* الجبهات المتاحة مشغولة */
    var atkIso = pool[Math.floor(pick(s,0,Math.min(pool.length, 6)))];
    if(!atkIso) { checkEnd(s, now); return; }
    /* أضعف جبهة بالنسبة لقوته هو: أكبر فرق بين قوته ودفاعك */
    var _es0 = enemyStrength(s, atkIso);
    var weak = null, weakD = 1e9, bestGap = -1e9, i;
    for(i=0;i<s.owned.length;i++){
      var _iso2 = s.owned[i];
      if(s.threats.some(function(t){ return t && t.iso===_iso2; })) continue;
      var d2 = provinceDefense(s, _iso2);
      var gap = _es0 - d2;
      if(gap > bestGap){ bestGap = gap; weakD = d2; weak = _iso2; }
    }
    if(!weak) { checkEnd(s, now); return; }
    var es = enemyStrength(s, atkIso) * pick(s, 0.85, 1.18);
    /* لما تسيطر على 35% من العالم بيبقى في تحالف ضدك: الضربات أقوى وأسرع */
    var _cp = controlPct(s);
    /* تصعيد سلس بدل حيطة: القوة بتزيد مع كل ولاية بتاخدها، من غير قفزة عند رقم معيّن.
       (كان: عند 60 ولاية ×2.85 مرة واحدة — وده كان بيخلّي الاحتفاظ بالـ60 مستحيل،
        وشرط النصر محتاج تفضل ماسك 60 لمدة WIN_HOLD_DAYS، فاللعبة كانت بتقف عند 59–60 للأبد) */
    es *= 1 + 2.9 * Math.min(1, Math.max(0, (_own - 40) / 45)) * diffOf(s).ai;
    var _warn = (_cp>=35? 11000 : WARN_MS);
    var _th = { iso:weak, by:atkIso, t:now, until:now+_warn, es:Math.round(es), def:weakD };
    s.threats.push(_th);
    s.threat = s.threats.filter(function(x){ return !!x; })[0] || null;
    s.log.push({t:now,k:'warn',m:'تحذير — '+((C[atkIso]||{}).name||atkIso)+' بتجمع قواتها على '+((C[weak]||{}).name||weak)});
    checkEnd(s, now);
  }
  var WARN_MS = 22000;            /* مهلة التحذير قبل ما الضربة تنزل */
  function resolveThreat(s, now){
    if(!s.threats || !s.threats.length){ s.threat=null; return; }
    for(var _k=0; _k<s.threats.length; _k++){
      var th=s.threats[_k]; if(!th) continue;
      if(now >= th.until){ s.threats[_k]=null; resolveOne(s, th, now); }
    }
    s.threats = s.threats.filter(function(x){ return !!x; });
    s.threat = s.threats[0] || null;
  }
  function resolveOne(s, th, now){
    if(s.owned.indexOf(th.iso) < 0){ checkEnd(s, now); return; }
    var d = provinceDefense(s, th.iso);
    var nWeak=(C[th.iso]||{}).name||th.iso, nBy=(C[th.by]||{}).name||th.by;
    if(th.es > d){
      s.owned.splice(s.owned.indexOf(th.iso),1);
      s.stats.landLost++; s.stats.battles++; s.stats.lost++;   /* هجوم العدو اللي واخد ولاية = معركة خسرتها */

      s.lastHit = { iso:th.iso, by:th.by, t:now, es:th.es, def:d, day:(s.dayIdx||0) };
      s.aiHits = [{iso:th.iso, by:th.by}];
      s.log.push({t:now,k:'lost',m:'فقدت '+nWeak+' — هجوم من '+nBy+' بقوة '+th.es+' وحاميتك كانت '+d});
    } else {
      s.stats.battles++; s.stats.won++;   /* صدّيت هجوم = معركة كسبتها */
      var bonus = Math.round(180 + ((C[th.iso]||{power:400}).power)*0.18);
      s.res.gold += bonus;
      s.aiHeld = { iso:th.iso, by:th.by, t:now, gold:bonus };
      s.log.push({t:now,k:'held',m:'صدّيت هجوم '+nBy+' على '+nWeak+' — مكافأة '+bonus+' ذهب'});
    }
    checkEnd(s, now);
  }

  /* أهداف الحملة — كل هدف بيدّي مكافأة، عشان اللعب يستمر بعد أول احتلال */
  var MILES = [
    { n:3,  gold:2500,  oil:600,  steel:800,  t:'3 دول' },
    { n:6,  gold:5000,  oil:1200, steel:1600, t:'6 دول' },
    { n:10, gold:9000,  oil:2000, steel:2600, t:'10 دول' },
    { n:15, gold:14000, oil:3000, steel:4000, t:'15 دولة' },
    { n:20, gold:20000, oil:4500, steel:6000, t:'20 دولة' }
  ];
  function checkMiles(s, now){
    ensureMeta(s);
    for(var i=0;i<MILES.length;i++){
      var m = MILES[i];
      if(s.owned.length >= m.n && s.miles.indexOf(m.n) < 0){
        s.miles.push(m.n);
        s.res.gold += m.gold; s.res.oil += m.oil; s.res.steel += m.steel;
        s.mile = { n:m.n, gold:m.gold, oil:m.oil, steel:m.steel, t:now };
        s.log.push({t:now,k:'mile',m:'هدف '+m.t+' — مكافأة '+m.gold+' ذهب'});
      }
    }
    return s.mile;
  }

  /* ===== شرط النصر (قرار main 18/12): سيطرة على 75% من المحافظات، والاحتفاظ 5 أيام مش 30 =====
     قبل كده كان 60 دولة = 17.6% من الـ340 محافظة، والعدّاد بيقف وانت مامعاكش خُمس الخريطة. */
  var WIN_SHARE = 75, WIN_COUNT = 60, WIN_HOLD_DAYS = 30;
  /* يوم اللعبة 9 ثواني حقيقية → 60 يوم ≈ 9 دقايق حقيقية: مدة معقولة يقدر اللاعب يلحق نفسه فيها */
  var SIEGE_DAYS = 60, SIEGE_WARN_DAYS = 20;
  var TOTAL_PROV = (function(){ var n=0; for(var k in C){ if(C[k]&&C[k].power) n+=provList(k).length; } return n||175; })();
  function provHeldAll(s){
    var n=0,i;
    for(i=0;i<(s.owned||[]).length;i++) n+=provTotal(s.owned[i]);
    if(s.prov) for(var iso in s.prov){ if((s.owned||[]).indexOf(iso)>=0) continue; n+=Math.min(provHeld(s,iso), provTotal(iso)); }
    return n;
  }
  var ATK_CD = 0;   /* قرار main 18/12: اتشالت التهدئة الزمنية — اللعبة مش بتشتغل بزمن حقيقي */   /* قرار main 17/12: 60 ولاية من 175 بدل 25 */
  function checkEnd(s, now){
    if(s.over) return s.over;
    if(!s.owned.length){
      s.over = { win:false, t:now||Date.now(), reason:'فقدت كل أراضيك', pct:controlPct(s), owned:0, stats:s.stats };
      s.log.push({t:s.over.t,k:'end',m:'انتهت الحملة — فقدت آخر ولاية'});
      return s.over;
    }
    /* قرار main 18/12: اللاعب اللي فضل على العاصمة بس 7 أيام = خسارة صريحة.
       قبل كده كان بيقعد 7 ساعات على ولاية واحدة واللعبة مش بتنتهي (خسارة مستحيلة). */
    if((s.owned||[]).length<=1){
      if(s.siegeStart==null) s.siegeStart=(s.dayIdx||0);
      s.siegeDays=Math.max(0,(s.dayIdx||0)-s.siegeStart);
      if(s.siegeDays>=SIEGE_DAYS){
        s.over={win:false,t:now||Date.now(),reason:'سقطت عاصمتك بعد حصار طويل',pct:controlPct(s),owned:s.owned.length,stats:s.stats,capital:true,siege:true};
        s.log.push({t:s.over.t,k:'end',m:'انتهت الحملة — العاصمة سقطت بعد حصار'});
        return s.over;
      }
    } else { s.siegeStart=null; s.siegeDays=0; }
    /* سقوط العاصمة مش نهاية — الحكومة تنتقل لأقوى ولاية متبقية وتخسر جزء من الموارد */
    if(s.owned.indexOf(s.iso)<0){
      var best=s.owned[0], bp=-1, bi;
      for(bi=0;bi<s.owned.length;bi++){ var pw=(C[s.owned[bi]]||{power:0}).power; if(pw>bp){ bp=pw; best=s.owned[bi]; } }
      var oldIso=s.iso; s.iso=best; try{ s.cname=(C[best]||{}).name||best; }catch(e){}
      s.res.gold=Math.round((s.res.gold||0)*0.7);
      s.res.oil=Math.round((s.res.oil||0)*0.7);
      s.res.steel=Math.round((s.res.steel||0)*0.7);
      s.capMoves=(s.capMoves||0)+1;
      s.capMove={from:oldIso, to:best, t:now||Date.now()};
      /* قاعدة main 18/12: على «صعب» سقوط العاصمة تاني = نهاية الحملة. على سهل/متوسط بتنقل بس. */
      if(s.diff==='hard' && s.capMoves>=2){
        s.over={win:false,t:now||Date.now(),reason:'انهارت الحملة — العاصمة سقطت للمرة التانية',pct:controlPct(s),owned:s.owned.length,stats:s.stats,capital:true};
        s.log.push({t:s.over.t,k:'end',m:'انهارت الحملة — سقطت العاصمة تاني'});
        return s.over;
      }
      s.log.push({t:now||Date.now(),k:'capital',m:'سقطت العاصمة — نقلت الحكومة إلى '+((C[best]||{}).name||best)+(s.diff==='hard'?' · لو سقطت تاني الحملة تنتهي':'')});
    }
    var pct = controlPct(s);
    /* الشرط (عدد ولايات أو نسبة سيطرة) لازم يتفضل قايم WIN_HOLD_DAYS يوم لعبة */
    /* العدّاد بيتصفّر لو نزلت 5 ولايات تحت الهدف، مش لو خسرت ولاية واحدة (كان بيصفّر مع كل ضربة) */
    var _held = provHeldAll(s);
    var _dom = (_held >= Math.round(TOTAL_PROV * WIN_SHARE / 100));
    if(_dom && !s.winHoldStart){ s.winHoldStart = s.dayIdx||0; }
    if(s.winHoldStart && _held < Math.round(TOTAL_PROV * WIN_SHARE / 100) - 12){ s.winHoldStart = null; }
    if(!_dom && s.winHoldStart){ s.winHoldStart = 0; }
    var _heldDays = s.winHoldStart ? ((s.dayIdx||0) - s.winHoldStart) : 0;
    if(!s.wonOnce && _dom && _heldDays >= WIN_HOLD_DAYS){
      var rsn = 'سيطرت على '+_held+' محافظة من '+TOTAL_PROV+' وحافظت عليها '+(WIN_HOLD_DAYS)+' يوم';
      s.over = { win:true, t:now||Date.now(), reason:rsn, pct:pct, owned:s.owned.length, stats:s.stats };
      s.wonOnce = 1;   /* بعد «كمّل» الانتصار مايتكررش — الحملة تكمل لحد العالم */
      s.log.push({t:s.over.t,k:'end',m:'انتصار — '+s.over.reason});
      return s.over;
    }
    return null;
  }

  /* ===== المكافأة اليومية والسلسلة =====
     اليوم التقويمي الحقيقي بتوقيت الجهاز (مش يوم اللعبة): منتصف الليل المحلي = يوم جديد. */
  var DAILY_GOLD = [300, 500, 800, 1200, 1700, 2300, 3000];
  /* ===== مهام اليوم (قرار main 22/12): ٣ مهام قصيرة كل يوم تقويمي بمكافأة ذهب =====
     القياس على عدّادات موجودة أصلًا (معارك/ولايات/وحدات/مباني) مش عدّادات جديدة. */
  var TASKS=[
    {id:'atk',  n:'اهجم على جولة',        d:'نفّذ هجوم واحد على أي جبهة',      g:400, k:'battles', need:1},
    {id:'take', n:'افتح ولاية',           d:'احتلال ولاية واحدة',              g:700, k:'taken',   need:1},
    {id:'rec',  n:'جنّد ٥٠ وحدة',          d:'زوّد جيشك ٥٠ وحدة',               g:500, k:'units',   need:50},
    {id:'bld',  n:'طوّر مبنيين',           d:'اعمل تطويرين في القاعدة',          g:450, k:'blds',    need:2},
    {id:'day',  n:'كمّل يوم لعبة',         d:'سيب اللعبة تتحرك لحد ما اليوم يعدّي', g:300, k:'days',  need:1}
  ];
  function taskNums(s){
    var units=0; for(var k in (s.army||{})) units+=s.army[k]||0;
    for(var f in (s.fronts||{})) for(var u in (s.fronts[f]||{})) units+=s.fronts[f][u]||0;
    var blds=0; for(var b in (s.bld||{})) blds+=(s.bld[b]||0);
    return {battles:(s.stats&&s.stats.battles)||0, taken:(s.stats&&s.stats.taken)||0, units:units, blds:blds, days:(s.dayIdx||0)};
  }
  function ensureTasks(s, now){
    if(!s) return s;
    var today=calDayNum(now);
    if(!s.tasks || s.tasks.d!==today){
      /* اختيار ٣ مهام ثابتة لليوم (بتتغير كل يوم) */
      var pool=TASKS.slice(), pick3=[], seed=today;
      for(var i=0;i<3 && pool.length;i++){ seed=(seed*1103515245+12345)&0x7fffffff; var idx=seed%pool.length; pick3.push(pool[idx].id); pool.splice(idx,1); }
      s.tasks={d:today, base:taskNums(s), ids:pick3, got:{}};
    }
    return s;
  }
  function taskList(s, now){
    ensureTasks(s, now);
    var cur=taskNums(s), out=[];
    for(var i=0;i<s.tasks.ids.length;i++){
      var id=s.tasks.ids[i], t=null;
      for(var j=0;j<TASKS.length;j++) if(TASKS[j].id===id) t=TASKS[j];
      if(!t) continue;
      var prog=Math.max(0,(cur[t.k]||0)-(s.tasks.base[t.k]||0));
      out.push({id:t.id,n:t.n,d:t.d,g:t.g,need:t.need,prog:Math.min(t.need,prog),done:prog>=t.need,claimed:!!(s.tasks.got&&s.tasks.got[t.id])});
    }
    return out;
  }
  function calDayNum(now){
    var d = new Date(now || Date.now());
    d.setHours(0, 0, 0, 0);
    return Math.round(d.getTime() / 86400000);
  }
  function dailyInfo(s, now){
    var d = s.daily || { lastDay:0, streak:0, best:0 };
    var today = calDayNum(now);
    var next = (d.lastDay === today - 1) ? (d.streak + 1) : 1;
    var idx = (next - 1) % 7;
    return {
      available: d.lastDay !== today,
      streak: d.streak, best: d.best || 0, nextStreak: next,
      dayIndex: idx, gold: DAILY_GOLD[idx], weekBonus: idx === 6, today: today
    };
  }

  /* ===== الإنجازات =====
     كل إنجاز مرة واحدة، مكافأة ذهب، و«٧ أيام متتالية» بيدّي حماية سلسلة.
     كل الشروط بتتحسب من الحفظ — مفيش عدّاد منفصل يضيع. */
  var ACH = [
    {id:'first_land', n:'أول احتلال',      d:'احتلال دولة تانية',                 g:500,  f:function(s){ return (s.owned||[]).length>=2; }},
    {id:'five_land',  n:'خمس ولايات',      d:'٥ ولايات تحت علمك',                 g:1000, f:function(s){ return (s.owned||[]).length>=5; }},
    {id:'ten_land',   n:'عشر ولايات',      d:'١٠ ولايات تحت علمك',                g:2500, f:function(s){ return (s.owned||[]).length>=10; }},
    {id:'first_rnd',  n:'أول بحث',         d:'أكمل مستوى بحث واحد',               g:400,  f:function(s){ for(var k in s.research){ if(s.research[k]>0) return true; } return false; }},
    {id:'rnd_master', n:'عالم',            d:'أكمل مسار بحث كامل',                g:2000, f:function(s){ for(var k in s.research){ if(s.research[k]>=RND_MAX) return true; } return false; }},
    {id:'b10',        n:'محارب',           d:'١٠ معارك',                          g:800,  f:function(s){ return ((s.stats&&s.stats.battles)||0)>=10; }},
    {id:'w5',         n:'منتصر',           d:'٥ انتصارات',                        g:1200, f:function(s){ return ((s.stats&&s.stats.won)||0)>=5; }},
    {id:'rich',       n:'خزنة مليانة',     d:'١٠٠ ألف ذهب في الخزنة',             g:1500, f:function(s){ return (s.res.gold||0)>=100000; }},
    {id:'builder',    n:'بنّاء',           d:'كل القطاعات المستوى ٣ أو أعلى',     g:3000, f:function(s){ for(var i=0;i<BLD.length;i++){ if(bldLevel(s,BLD[i].id)<3) return false; } return true; }},
    {id:'week',       n:'سبعة أيام',       d:'٧ أيام متتالية في المكافأة اليومية', g:2000, f:function(s){ return ((s.daily&&s.daily.best)||0)>=7; }},
    {id:'ally',       n:'حليف',            d:'معاهدة أو انضمام لحلف',             g:900,  f:function(s){ if(s.alliance&&s.alliance.bloc) return true; for(var k in (s.pacts||{})){ if(s.pacts[k]) return true; } return false; }},
    {id:'ctrl5',      n:'قوة عالمية',      d:'سيطرة ٥٪ من العالم',                g:2500, f:function(s){ return (controlPct(s)||0)>=5; }}
  ];
  function achOne(s,id){ for(var i=0;i<ACH.length;i++) if(ACH[i].id===id) return ACH[i]; return null; }
  function achList(s){
    var out=[];
    for(var i=0;i<ACH.length;i++){
      var a=ACH[i], un=false;
      try{ un=!!a.f(s); }catch(e){ un=false; }
      out.push({id:a.id,n:a.n,d:a.d,g:a.g,unlocked:un,claimed:!!((s.ach||{})[a.id]),protect:a.id==='week'});
    }
    return out;
  }
  function achClaimable(s){
    var l=achList(s),n=0; for(var i=0;i<l.length;i++) if(l[i].unlocked&&!l[i].claimed) n++;
    return n;
  }

  function reduce(s, cmd, now){
    now = now||Date.now();
    tick(s, now);
    var ev = { ok:false, msg:'' };
    if(!cmd || !cmd.type) return { state:s, ev:ev };

    if(cmd.type==='TASK_CLAIM'){
      ensureTasks(s, now);
      var tl=taskList(s, now), tt=null;
      for(var ti=0;ti<tl.length;ti++) if(tl[ti].id===cmd.id) tt=tl[ti];
      if(!tt){ ev.msg='مهمة غير معروفة'; return {state:s,ev:ev}; }
      if(tt.claimed){ ev.msg='استلمت المهمة دي خلاص'; return {state:s,ev:ev}; }
      if(!tt.done){ ev.msg='لسه ما خلصتش: '+tt.prog+' من '+tt.need; return {state:s,ev:ev}; }
      s.tasks.got=s.tasks.got||{}; s.tasks.got[tt.id]=1;
      s.res.gold=(s.res.gold||0)+tt.g;
      ev.ok=true; ev.msg='استلمت '+tt.g+' ذهب على مهمة «'+tt.n+'»';
      s.log.push({t:now,k:'task',m:ev.msg});
      return {state:s,ev:ev};
    }
    if(cmd.type==='ACH_CLAIM'){
      var a=achOne(s, cmd.id);
      if(!a){ ev.msg='إنجاز غير معروف'; return {state:s,ev:ev}; }
      if(!s.ach) s.ach={};
      if(s.ach[a.id]){ ev.msg='استلمت مكافأة «'+a.n+'» خلاص'; return {state:s,ev:ev}; }
      var unlocked=false; try{ unlocked=!!a.f(s); }catch(e){}
      if(!unlocked){ ev.msg='«'+a.n+'» لسه ما اتحققش'; return {state:s,ev:ev}; }
      s.ach[a.id]=now;
      s.res.gold += a.g;
      var ex='';
      if(a.id==='week'){ s.daily=s.daily||{}; s.daily.protect=(s.daily.protect||0)+1; ex=' + حماية سلسلة'; }
      ev.ok=true; ev.gold=a.g; ev.msg='إنجاز «'+a.n+'» — '+a.g+' ذهب'+ex;
      s.log.push({t:now,k:'ach',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='DAILY_CLAIM'){
      var di = dailyInfo(s, now);
      if(!di.available){ ev.msg='استلمت مكافأة النهاردة — تعالى بكرة'; ev.streak=di.streak; return {state:s,ev:ev}; }
      var dd = s.daily || (s.daily = {lastDay:0,streak:0,best:0});
      /* حماية السلسلة: لو فات يوم واحد بس ومعاك حماية، السلسلة بتكمل وتتحرق حماية */
      if(dd.protect>0 && dd.lastDay>0 && dd.lastDay < di.today-1){
        dd.protect--; dd.streak = dd.streak + 1;
        s.res.gold += di.gold;
        var _x='';
        if(((dd.streak-1)%7)===6){ var _u=U('inf'); if(_u){ s.army.inf=(s.army.inf||0)+1; _x=' + وحدة مشاة مجانية'; } }
        dd.lastDay = di.today;
        if(dd.streak > (dd.best||0)) dd.best = dd.streak;
        ev.ok=true; ev.gold=di.gold; ev.streak=dd.streak; ev.protected=true;
        ev.msg='حماية السلسلة اشتغلت — السلسلة '+dd.streak+' يوم · +'+di.gold+' ذهب'+_x;
        s.log.push({t:now,k:'daily',m:ev.msg});
        return {state:s,ev:ev};
      }
      dd.lastDay = di.today; dd.streak = di.nextStreak;
      if(dd.streak > (dd.best||0)) dd.best = dd.streak;
      s.res.gold += di.gold;
      var extra = '';
      if(di.weekBonus){
        var free = U('inf'); if(free){ s.army.inf = (s.army.inf||0) + 1; extra = ' + وحدة مشاة مجانية'; }
      }
      ev.ok = true; ev.gold = di.gold; ev.streak = dd.streak; ev.day = di.dayIndex + 1; ev.weekBonus = di.weekBonus;
      ev.msg = 'مكافأة اليوم '+ev.day+' — '+di.gold+' ذهب'+extra+' · السلسلة '+dd.streak+' يوم';
      s.log.push({t:now, k:'daily', m:ev.msg});
      return {state:s, ev:ev};
    }

    if(cmd.type==='BUILD'){
      var b=null; for(var i=0;i<BLD.length;i++) if(BLD[i].id===cmd.id) b=BLD[i];
      if(!b){ ev.msg='قطاع غير معروف'; return {state:s,ev:ev}; }
      var lv=bldLevel(s,b.id);
      if(lv>=b.max){ ev.msg='وصل الحد الأقصى'; return {state:s,ev:ev}; }
      var cost=bldCost(s,b.id);
      if(!canPay(s,cost)){ ev.msg='الموارد لا تكفي'; ev.cost=cost; return {state:s,ev:ev}; }
      pay(s,cost); s.bld[b.id]=lv+1;
      if(b.id==='acad' && (lv+1)%3===0) s.generals++;
      ev.ok=true; ev.msg='تم تطوير '+b.name+' إلى المستوى '+(lv+1);
      s.log.push({t:now,k:'build',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='TRAIN_RUSH'){
      s.train=s.train||[];
      var ri=(cmd.idx==null)?0:cmd.idx, rb=s.train[ri];
      if(!rb){ ev.msg='مفيش دفعة في المكان ده'; return {state:s,ev:ev}; }
      var rc=rushCost(s,ri,now);
      if(!rc){ ev.msg='مفيش دفعة'; return {state:s,ev:ev}; }
      if((s.res.gold||0)<rc.gold){ ev.msg='محتاج '+rc.gold+' ذهب للتسريع'; ev.cost={gold:rc.gold}; return {state:s,ev:ev}; }
      s.res.gold-=rc.gold;
      s.army[rb.id]=(s.army[rb.id]||0)+rb.n;
      s.tqDone=(s.tqDone||0)+1;
      s.log.push({t:now,k:'train',m:'تسريع: '+rb.n+' وصلوا فورًا مقابل '+rc.gold+' ذهب'});
      s.train.splice(ri,1);
      ev.ok=true; ev.msg='الدفعة خلصت — '+rb.n+' وحدة على الجيش ('+rc.gold+' ذهب)';
      return {state:s,ev:ev};
    }
    if(cmd.type==='TRAIN'){
      var tu=U(cmd.branch);
      if(!tu){ ev.msg='وحدة غير معروفة'; return {state:s,ev:ev}; }
      if(tu.id==='armor' && bldLevel(s,'fac')<1){ ev.msg='ابني مصنع المدرعات أولاً'; return {state:s,ev:ev}; }
      if(tu.id==='air'   && bldLevel(s,'airf')<1){ ev.msg='ابني مصنع الطائرات أولاً'; return {state:s,ev:ev}; }
      if(tu.id==='navy'  && bldLevel(s,'yard')<1){ ev.msg='ابني حوض السفن أولاً'; return {state:s,ev:ev}; }
      s.train = s.train || [];
      if(s.train.length >= ((TUNE.qMax||TRAIN_MAXQ)+upQAdd(s))){ ev.msg='الطابور مليان — استنى دفعة تخلص'; return {state:s,ev:ev}; }
      var tn=Math.max(5, Math.min(200, Math.round(cmd.n||20)));
      var tcost=trainCost(s,tu,tn);
      if(!canPay(s,tcost)){
        var miss=[], NM={gold:'ذهب',steel:'حديد',oil:'نفط',uranium:'يورانيوم'};
        for(var mk in tcost){ var have=Math.floor(s.res[mk]||0); if(have<tcost[mk]) miss.push(NM[mk]+' '+(tcost[mk]-have)); }
        ev.msg='الموارد مش كفاية للتدريب — ناقص: '+miss.join(' · '); ev.cost=tcost; return {state:s,ev:ev};
      }
      pay(s,tcost);
      var tsec=trainSec(s,tu,tn);
      s.train.push({id:tu.id, n:tn, t0:now, dur:tsec});
      ev.ok=true; ev.msg='دخل الطابور: '+tn+' '+tu.name+' في '+fmtDur(tsec)+' (خصم 38%)';
      s.log.push({t:now,k:'train',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='RECRUIT'){
      var u=null; for(var j=0;j<UNITS.length;j++) if(UNITS[j].id===cmd.branch) u=UNITS[j];
      if(!u){ ev.msg='وحدة غير معروفة'; return {state:s,ev:ev}; }
      if(u.id==='armor' && bldLevel(s,'fac')<1){ ev.msg='ابني مصنع المدرعات أولاً'; return {state:s,ev:ev}; }
      if(u.id==='air'   && bldLevel(s,'airf')<1){ ev.msg='ابني مصنع الطائرات أولاً'; return {state:s,ev:ev}; }
      if(u.id==='navy'  && bldLevel(s,'yard')<1){ ev.msg='ابني حوض السفن أولاً'; return {state:s,ev:ev}; }
      var n=Math.max(1, Math.min(200, cmd.n||1)), cost={};
      var _cm=costMul(s);
      for(var k in u.cost){ var m=1; if(u.id==='armor') m*=docMul(s,'armorCost'); if(u.id==='air') m*=docMul(s,'airCost'); if(u.id==='navy') m*=docMul(s,'navyCost'); cost[k]=Math.round(u.cost[k]*m*n*_cm); }
      if(!canPay(s,cost)){ ev.msg='الموارد لا تكفي'; ev.cost=cost; return {state:s,ev:ev}; }
      pay(s,cost); s.army[u.id]=(s.army[u.id]||0)+n;
      ev.ok=true; ev.msg='تم تجنيد '+n+' '+u.name;
      s.log.push({t:now,k:'recruit',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='UPGRADE'){
      var uu=U(cmd.branch);
      if(!uu){ ev.msg='وحدة غير معروفة'; return {state:s,ev:ev}; }
      var ulv=uplLevel(s,uu.id);
      if(ulv>=UPL_MAX){ ev.msg='وصلت أقصى ترقية'; return {state:s,ev:ev}; }
      var ucost=uplCost(s,uu.id);
      if(!canPay(s,ucost)){ ev.msg='الموارد لا تكفي'; ev.cost=ucost; return {state:s,ev:ev}; }
      s.upl=s.upl||{}; pay(s,ucost); s.upl[uu.id]=ulv+1;
      ev.ok=true; ev.msg='ترقية '+uu.name+' للمستوى '+(ulv+2);
      s.log.push({t:now,k:'upgrade',m:ev.msg});
      return {state:s,ev:ev};
    }
    if(cmd.type==='DEPLOY'){
      var di=cmd.iso, du=cmd.unit; s.fronts=s.fronts||{};
      if(!C[di]||s.owned.indexOf(di)>=0){ ev.msg='جبهة غير صالحة'; return {state:s,ev:ev}; }
      if(!(s.army[du]>0)){ ev.msg='لا توجد وحدات من هذا النوع'; return {state:s,ev:ev}; }
      /* نشر دفعة واحدة (قرار main 22/12): كان ب ينشر وحدة واحدة كل ضغطة — ٨٥٠ ضغطة لجيش ٨٥٠ */
      var _dn=Math.max(1, Math.min(Math.round(cmd.n||1)||1, s.army[du]||0));
      s.army[du]-=_dn; s.fronts[di]=s.fronts[di]||{}; s.fronts[di][du]=(s.fronts[di][du]||0)+_dn;
      var dun=U(du); ev.ok=true; ev.n=_dn; ev.msg='تم نشر '+_dn+' '+(dun?dun.name:du)+' على جبهة '+C[di].name;
      s.log.push({t:now,k:'deploy',m:ev.msg}); return {state:s,ev:ev};
    }
    if(cmd.type==='RECALL'){
      var ri2=cmd.iso; s.fronts=s.fronts||{}; var rf=s.fronts[ri2]||{}, rn=0;
      for(var ru in rf){ s.army[ru]=(s.army[ru]||0)+rf[ru]; rn+=rf[ru]; }
      delete s.fronts[ri2];
      ev.ok=rn>0; ev.msg= rn>0 ? ('تم استرجاع '+rn+' وحدة من جبهة '+(C[ri2]?C[ri2].name:ri2)) : 'لا توجد وحدات منشورة هناك';
      return {state:s,ev:ev};
    }
    if(cmd.type==='ATTACK'){
      var iso=cmd.iso; if(!C[iso]){ ev.msg='دولة غير معروفة'; return {state:s,ev:ev}; }
      /* قرار main 18/12 (v0.9): التحالفات بتتغيّر بسلوكك — ضربت عضو في تحالف؟
         علاقتك بالتحالف كله تنقص، والتحالف بيتحرّك ضدك. */
      (function(){
        ensureMeta(s);
        var _bb=blocOf(iso); if(!_bb) return;
        var _was=(s.alliance.rel[_bb.id]||0);
        s.alliance.rel[_bb.id]=Math.max(0,_was-4);
        s.allianceMove={bloc:_bb.id,from:_was,to:s.alliance.rel[_bb.id],t:now};
        if(_was>=40 && s.alliance.rel[_bb.id]<40) s.log.push({t:now,k:'alliance',m:'علاقتك بـ'+_bb.name+' نزلت تحت 40 — مش هتقدر تنضم له'});
      })();
      if(s.owned.indexOf(iso)>=0){ ev.msg='محتلّة بالفعل'; return {state:s,ev:ev}; }
      /* الهجوم على دول على حدود أراضيك بس — مفيش نطّ من قارة لقارة */
      var _nb=borders(s);
      if(_nb.indexOf(iso)<0){
        if(!_nb.length){ ev.msg='مفيش ولا دولة على حدودك — مفيش حد تهاجمه دلوقتي'; }
        else {
          var _nm=[]; for(var _i=0;_i<Math.min(3,_nb.length);_i++) _nm.push((C[_nb[_i]]||{}).name||_nb[_i]);
          ev.msg='مش على حدودك — اللي على حدودك: '+_nm.join(' · ');
        }
        ev.notBorder=true; ev.borders=_nb.slice();
        return {state:s,ev:ev};
      }
      ensureMeta(s); s.rel[iso]=Math.max(0, relation(s,iso)-30); s.stats.battles++;
      var A=atkPower(s,iso), D=provDefense(s,iso);
      var _pt=provTotal(iso), _ph=provHeld(s,iso), _pv=provNext(s,iso);
      ev.prov={held:_ph,total:_pt,name:_pv.n};
      if(s.allyHelp){ A=Math.round(A*1.3); s.allyHelp=0; }
      var roll = pick(s, 0.88, 1.12);
      var win = A*roll > D;
      var ratio = D/Math.max(1,A);
      var pwin = 1/(1+Math.pow(Math.max(0.001,ratio),3));
      if(pwin<0.005) pwin=0; if(pwin>0.995) pwin=1;
      var lossF = lossFactor(s, pwin);
      /* لقطة الجيش قبل الخسائر — كل الشاشات بتقرأ من هنا */
      var army0={}, total0=0, m3;
      for(m3=0;m3<UNITS.length;m3++){ var u3=UNITS[m3]; army0[u3.id]=s.army[u3.id]||0; total0+=army0[u3.id]; }
      var losses={}, totalLost=0;
      for(var m2=0;m2<UNITS.length;m2++){ var uu=UNITS[m2], cnt=s.army[uu.id]||0; if(!cnt) continue;
        var l=Math.min(cnt, Math.floor(cnt*lossF*(uu.id==='inf'?1.15:0.85))); losses[uu.id]=l; totalLost+=l; }
      if(totalLost>total0) totalLost=total0;
      for(var kk in losses) s.army[kk]=Math.max(0,(s.army[kk]||0)-losses[kk]);
      if(win && s.fronts && s.fronts[iso]){ for(var fu2 in s.fronts[iso]){ s.army[fu2]=(s.army[fu2]||0)+s.fronts[iso][fu2]; } delete s.fronts[iso]; }
      s.nextAtk = now;
      ev.atk=A; ev.def=D; ev.losses=losses; ev.win=win; ev.iso=iso; ev.roll=roll;
      ev.army0=army0; ev.total0=total0; ev.totalLost=totalLost;
      /* الجولات الثلاث — نفس أرقام المعركة، ومجموع خسائر الجولات = إجمالي الخسائر بالظبط */
      var armOf=function(id){ return id==='air'?'air':(id==='armor'?'armor':'inf'); };
      var ap={air:0,armor:0,inf:0}, totA=0, mi, mu, mn;
      for(mi=0;mi<UNITS.length;mi++){ mu=UNITS[mi]; mn=army0[mu.id]||0; if(!mn) continue;
        ap[armOf(mu.id)] += mn*mu.atk; totA += mn*mu.atk; }
      if(totA<=0) totA=1;
      var alArm={air:0,armor:0,inf:0}, lk;
      for(lk in losses) alArm[armOf(lk)] += losses[lk];
      var du0=defUnits(iso,D), dShare={air:0,armor:0,inf:0}, dlArm={air:0,armor:0,inf:0}, defLost=0, di;
      if(du0.length){
        for(di=0;di<du0.length;di++){ var db=armOf(du0[di].k); dShare[db]+=du0[di].share; }
        var dlF=win?0.62:0.22;
        for(di=0;di<du0.length;di++){ var db2=armOf(du0[di].k), dn=Math.round(du0[di].n*dlF); dlArm[db2]+=dn; defLost+=dn; }
      } else { dShare={air:0.34,armor:0.36,inf:0.30}; }
      var armOrder=[{k:'air',t:'الضربة الجوية'},{k:'armor',t:'قتال المدرعات'},{k:'inf',t:'التحام المشاة'}];
      ev.rounds=[];
      for(var ri=0;ri<armOrder.length;ri++){
        var ak=armOrder[ri].k;
        var aw=Math.round(A*(ap[ak]/totA)*roll), dw=Math.round(D*(dShare[ak]||0));
        ev.rounds.push({k:ak,t:armOrder[ri].t,aw:aw,dw:dw,al:alArm[ak],dl:dlArm[ak],win:aw>=dw});
      }
      ev.defUnits=du0; ev.defLost=defLost;
      if(win){
        var c=C[iso], pl=docMul(s,'plunder');
        var g=Math.round(600 + c.power*1.4), o=Math.round(220 + c.power*0.5), st=Math.round(300 + c.power*0.7);
        g=Math.round(g*pl); o=Math.round(o*pl); st=Math.round(st*pl);
        s.res.gold+=g; s.res.oil+=o; s.res.steel+=st;
        s.won++; s.stats.won++; s.stats.taken++;
        ev.ok=true; ev.plunder={gold:g, oil:o, steel:st};
        var _nh=_ph+1;
        if(!s.prov) s.prov={};
        if(_nh>=_pt){
          delete s.prov[iso];
          s.owned.push(iso);
          ev.prov={held:_pt,total:_pt,name:_pv.n}; ev.tookProvince=false;
          ev.msg='تم احتلال '+c.name+' كاملة'; ev.control=controlPct(s);
        } else {
          s.prov[iso]=_nh;
          ev.prov={held:_nh,total:_pt,name:_pv.n}; ev.tookProvince=true;
          ev.msg='خدت «'+_pv.n+'» — فاضل '+(_pt-_nh)+' من '+_pt+' في '+c.name; ev.control=controlPct(s);
        }
        s.log.push({t:now,k:'win',m:ev.msg});
        checkMiles(s, now);
      } else {
        s.lost++; s.stats.lost++;   /* كان بيزوّد s.lost بس، فشاشة النهاية كانت بتقول «معارك خسرتها صفر» */
        ev.msg='فشل الهجوم على '+C[iso].name+' - خسائر '+totalLost+' وحدة';
        s.log.push({t:now,k:'lose',m:ev.msg});
      }
      s.battles.push({t:now, iso:iso, win:win, atk:A, def:D, losses:totalLost});
      checkEnd(s, now);
      return {state:s,ev:ev};
    }

    if(cmd.type==='RESEARCH'){
      ensureMeta(s);
      var rr=null; for(var ri=0;ri<RND.length;ri++) if(RND[ri].id===cmd.id) rr=RND[ri];
      if(!rr){ ev.msg='مسار غير معروف'; return {state:s,ev:ev}; }
      var rlv=rndLevel(s,rr.id);
      if(rlv>=RND_MAX){ ev.msg='وصل الحد الأقصى'; return {state:s,ev:ev}; }
      if(bldLevel(s,'lab')<1){ ev.msg='ابني مختبرات البحث أولاً'; return {state:s,ev:ev}; }
      var rc=rndCost(s,rr.id);
      if(!canPay(s,rc)){ ev.msg='الموارد لا تكفي'; ev.cost=rc; return {state:s,ev:ev}; }
      pay(s,rc); s.research[rr.id]=rlv+1;
      ev.ok=true; ev.msg='تم البحث: '+rr.name+' المستوى '+(rlv+1);
      s.log.push({t:now,k:'research',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='GIFT_ALLIANCE'){
      ensureMeta(s);
      var bb=blocById(cmd.bloc); if(!bb){ ev.msg='تحالف غير معروف'; return {state:s,ev:ev}; }
      if((s.res.gold||0)<800){ ev.msg='الذهب لا يكفي (800)'; return {state:s,ev:ev}; }
      s.res.gold-=800;
      s.alliance.rel[bb.id]=Math.min(100,(s.alliance.rel[bb.id]||0)+10);
      ev.ok=true; ev.msg='دعم لمجلس '+bb.short+' - العلاقة '+s.alliance.rel[bb.id];
      return {state:s,ev:ev};
    }

    if(cmd.type==='AID_CLAIM'){
      ensureMeta(s);
      var _d=s.dayIdx||0;
      if(s.aidDay===_d){ ev.msg='استلمت مساعدات النهاردة — تعالى بكرة'; return {state:s,ev:ev}; }
      var _a=aidAmount(s);
      s.res.gold=(s.res.gold||0)+_a.gold; s.aidDay=_d;
      ev.ok=true; ev.msg='مساعدات الحلفاء: +'+_a.gold+' ذهب ('+_a.allies+' حليف · متوسط العلاقة '+_a.avgRel+'%)';
      return {state:s,ev:ev};
    }

    /* قرار 18/12 (تقرير الأبحاث، بند 10): دعم كل التحالفات بضغطة واحدة بدل 8 ضغطات */
    if(cmd.type==='GIFT_ALL'){
      ensureMeta(s);
      var _ids=[], _i;
      for(_i=0;_i<BLOCS.length;_i++){ if((s.alliance.rel[BLOCS[_i].id]||0)<100) _ids.push(BLOCS[_i].id); }
      if(!_ids.length){ ev.msg='كل التحالفات علاقتها 100% خلاص'; return {state:s,ev:ev}; }
      var _aff=Math.floor((s.res.gold||0)/800);
      if(!_aff){ ev.msg='الذهب لا يكفي (800 لكل تحالف)'; return {state:s,ev:ev}; }
      var _n=Math.min(_aff,_ids.length);
      for(_i=0;_i<_n;_i++){ s.alliance.rel[_ids[_i]]=Math.min(100,(s.alliance.rel[_ids[_i]]||0)+10); }
      s.res.gold-=800*_n;
      ev.ok=true; ev.msg='دعم لـ '+_n+' تحالف — كل واحد +10 علاقة';
      return {state:s,ev:ev};
    }

    if(cmd.type==='JOIN_ALLIANCE'){
      ensureMeta(s);
      var jb=blocById(cmd.bloc); if(!jb){ ev.msg='تحالف غير معروف'; return {state:s,ev:ev}; }
      if(s.alliance.bloc===jb.id){ ev.msg='أنت عضو بالفعل'; return {state:s,ev:ev}; }
      if(s.alliance.bloc){ ev.msg='انسحب من تحالفك الحالي أولاً'; return {state:s,ev:ev}; }
      if((s.alliance.rel[jb.id]||0)<40){ ev.msg='العلاقة أقل من 40 - قدّم دعماً أولاً'; return {state:s,ev:ev}; }
      if((s.res.gold||0)<3000){ ev.msg='الذهب لا يكفي (3000)'; return {state:s,ev:ev}; }
      s.res.gold-=3000; s.alliance.bloc=jb.id;
      ev.ok=true; ev.msg='انضممت إلى '+jb.name+' - إنتاج +15% ودولها حلفاء';
      s.log.push({t:now,k:'alliance',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='LEAVE_ALLIANCE'){
      ensureMeta(s);
      if(!s.alliance.bloc){ ev.msg='أنت لست في تحالف'; return {state:s,ev:ev}; }
      var lb=blocById(s.alliance.bloc);
      s.alliance.rel[lb.id]=Math.max(0,(s.alliance.rel[lb.id]||0)-15);
      s.alliance.bloc=null;
      ev.ok=true; ev.msg='انسحبت من '+lb.name;
      return {state:s,ev:ev};
    }

    if(cmd.type==='SPY'){
      ensureMeta(s);
      var mode = cmd.mode || 'reveal';
      if(!C[cmd.iso]){ ev.msg='دولة غير معروفة'; return {state:s,ev:ev}; }
      if(s.owned.indexOf(cmd.iso)>=0){ ev.msg='دولتك بالفعل'; return {state:s,ev:ev}; }
      var scost = mode==='steal' ? 900 : (mode==='sabotage' ? 1400 : Math.round(250 + (s.spies[cmd.iso]?120:0)));
      if((s.res.gold||0)<scost){ ev.msg='الذهب لا يكفي ('+scost+')'; ev.cost={gold:scost}; return {state:s,ev:ev}; }
      var acc = Math.min(100, 45 + bldLevel(s,'int')*9 + rndLevel(s,'cyber')*4 + rndLevel(s,'intel')*5);
      var okRoll = pick(s,0,100) <= acc;
      if(!okRoll && mode!=='reveal'){
        s.res.gold-=Math.round(scost*0.35);
        s.rel[cmd.iso]=Math.max(0, relation(s,cmd.iso)-8);
        ev.msg='العملية انكشفت — خسرت '+Math.round(scost*0.35)+' ذهب والعلاقة اتأثرت';
        s.log.push({t:now,k:'spyfail',m:ev.msg}); return {state:s,ev:ev};
      }
      s.res.gold-=scost;
      if(mode==='reveal'){
        var g0 = garrison(s,cmd.iso);
        var err = Math.round(g0*(100-acc)/100*pick(s,0.4,1.0));
        s.spies[cmd.iso] = { acc:acc, g:g0, err:err, t:now };
        ev.ok=true; ev.msg='استطلاع: الحامية '+g0+' ±'+err+' (دقة '+acc+'%)';
        ev.spy=s.spies[cmd.iso];
        s.log.push({t:now,k:'spy',m:'استطلاع على '+C[cmd.iso].name});
        return {state:s,ev:ev};
      }
      if(mode==='steal'){
        var scale = (C[cmd.iso].power||500)/1200;
        var loot = { gold:Math.round(600*scale*pick(s,0.9,1.3)), oil:Math.round(220*scale*pick(s,0.8,1.2)), steel:Math.round(260*scale*pick(s,0.8,1.2)) };
        for(var lk in loot) s.res[lk]=(s.res[lk]||0)+loot[lk];
        ev.ok=true; ev.loot=loot;
        ev.msg='سرقة ناجحة: '+loot.gold+' ذهب · '+loot.oil+' نفط · '+loot.steel+' حديد';
        s.log.push({t:now,k:'steal',m:'سرقة موارد من '+C[cmd.iso].name});
        return {state:s,ev:ev};
      }
      /* sabotage */
      s.sabotage[cmd.iso] = 150;
      var gb2 = garrison(s,cmd.iso);
      ev.ok=true; ev.msg='تخريب ناجح: حامية '+C[cmd.iso].name+' اتضعفت لمدة 150 ثانية (بقت '+gb2+')';
      s.log.push({t:now,k:'sabotage',m:'تخريب جيش '+C[cmd.iso].name});
      return {state:s,ev:ev};
    }

    if(cmd.type==='PACT'){
      ensureMeta(s);
      if(!C[cmd.iso]){ ev.msg='دولة غير معروفة'; return {state:s,ev:ev}; }
      if(s.owned.indexOf(cmd.iso)>=0){ ev.msg='دولتك بالفعل'; return {state:s,ev:ev}; }
      if(s.pacts[cmd.iso]){ ev.msg='المعاهدة قائمة بالفعل'; return {state:s,ev:ev}; }
      var rel=relation(s,cmd.iso);
      if(rel<55){ ev.msg='العلاقة '+rel+' — لازم توصل 55 للتفاوض'; ev.rel=rel; return {state:s,ev:ev}; }
      var pc=1200;
      if((s.res.gold||0)<pc){ ev.msg='الذهب لا يكفي ('+pc+')'; ev.cost={gold:pc}; return {state:s,ev:ev}; }
      s.res.gold-=pc; s.pacts[cmd.iso]=1;
      s.rel[cmd.iso]=Math.min(100,rel+25);
      ev.ok=true; ev.msg='معاهدة مع '+C[cmd.iso].name+' — خرجت من قائمة الأهداف';
      ev.rel=s.rel[cmd.iso];
      s.log.push({t:now,k:'pact',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='SANCTION'){
      ensureMeta(s);
      if(!C[cmd.iso]){ ev.msg='دولة غير معروفة'; return {state:s,ev:ev}; }
      if(s.owned.indexOf(cmd.iso)>=0){ ev.msg='دولتك بالفعل'; return {state:s,ev:ev}; }
      if(s.pacts[cmd.iso]){ ev.msg='عندك معاهدة معاها — الغيها الأول'; return {state:s,ev:ev}; }
      var xc=800;
      if((s.res.gold||0)<xc){ ev.msg='الذهب لا يكفي ('+xc+')'; ev.cost={gold:xc}; return {state:s,ev:ev}; }
      var gb=garrison(s,cmd.iso);
      s.res.gold-=xc; s.sanctions[cmd.iso]=180;
      s.rel[cmd.iso]=Math.max(0, relation(s,cmd.iso)-20);
      var ga=garrison(s,cmd.iso);
      ev.ok=true; ev.msg='عقوبات على '+C[cmd.iso].name+': الحامية '+gb+' ← '+ga;
      ev.sanction={before:gb, after:ga, secs:180}; ev.rel=s.rel[cmd.iso];
      s.log.push({t:now,k:'sanc',m:ev.msg});
      return {state:s,ev:ev};
    }

    if(cmd.type==='GIFT_COUNTRY'){
      ensureMeta(s);
      if(!C[cmd.iso]){ ev.msg='دولة غير معروفة'; return {state:s,ev:ev}; }
      var gc=600;
      if((s.res.gold||0)<gc){ ev.msg='الذهب لا يكفي ('+gc+')'; ev.cost={gold:gc}; return {state:s,ev:ev}; }
      s.res.gold-=gc; s.rel[cmd.iso]=Math.min(100, relation(s,cmd.iso)+15);
      ev.ok=true; ev.msg='هدية لـ'+C[cmd.iso].name+' — العلاقة '+s.rel[cmd.iso]; ev.rel=s.rel[cmd.iso];
      return {state:s,ev:ev};
    }
    if(cmd.type==='CALL_ALLY'){
      ensureMeta(s);
      if(!s.alliance.bloc){ ev.msg='مش في تحالف — انضم الأول'; return {state:s,ev:ev}; }
      if(s.allyCd>0){ ev.msg='الحلفاء مش جاهزين — باقي '+Math.ceil(s.allyCd)+' ثانية'; ev.cd=Math.ceil(s.allyCd); return {state:s,ev:ev}; }
      s.allyCd = 180; s.allyHelp = 1;
      ev.ok=true; ev.msg='الحلفاء دخلوا معاك — الهجوم الجاي +30%';
      s.log.push({t:now,k:'ally',m:'استدعاء الحلفاء للقتال'});
      return {state:s,ev:ev};
    }
    if(cmd.type==='FORTIFY'){
      ensureMeta(s);
      var fiso = cmd.iso;
      if(s.owned.indexOf(fiso) < 0){ ev.msg='مش من أراضيك'; return {state:s,ev:ev}; }
      if(isFortified(s, fiso)){ ev.msg='محصّن بالفعل — باقي '+fortLeft(s,fiso)+' ثانية'; return {state:s,ev:ev}; }
      var fcost = { gold: fortifyCost(s, fiso) };
      if(!canPay(s, fcost)){ ev.msg='الذهب لا يكفي للتحصين'; ev.cost=fcost; return {state:s,ev:ev}; }
      pay(s, fcost); s.fort[fiso] = now + FORT_MS;
      ev.ok=true; ev.msg='حصّنت '+((C[fiso]||{}).name||fiso)+' — الدفاع +75% لمدة 90 ثانية'; ev.cost=fcost;
      s.log.push({t:now,k:'fort',m:ev.msg});
      return {state:s,ev:ev};
    }
    ev.msg='أمر غير معروف';
    return {state:s,ev:ev};
  }

  /* ===== ترقية الحفظ القديم =====
     حفظ v0.1.2 ممكن يوصل وفيه owned فاضية أو over (شاشة نهاية). بدل ما نرمي اللاعب
     على شاشة الخسارة، بنمسح حالة النهاية، وبنرجّعله 4 ولايات حوالين بلده، وبنحفظ
     موارده زي ما هي، وبنيديه مهلة حماية جديدة. */

  /* 0.9.51: ترقيات دائمة — مصرف دائم للذهب بأرقام واضحة على الشاشة.
     كل مستوى: سعر = base × 1.85^المستوى، والسقف 5 مستويات. */
  var UPS=[
    {id:'atk', name:'قوة الهجوم', per:0.03, max:5, base:{gold:600,steel:120}, fmt:'+3% هجوم'},
    {id:'def', name:'قوة الدفاع', per:0.03, max:5, base:{gold:600,steel:120}, fmt:'+3% دفاع'},
    {id:'spd', name:'سرعة التجنيد', per:0.10, max:5, base:{gold:800}, fmt:'-9% وقت تجنيد'},
    {id:'q',   name:'سعة الطابور', per:1,   max:2, base:{gold:2500,steel:300}, fmt:'+1 دفعة في الطابور'}
  ];
  function upLv(s,id){ return ((s&&s.up&&s.up[id])||0); }
  function upDef(id){ for(var i=0;i<UPS.length;i++) if(UPS[i].id===id) return UPS[i]; return null; }
  function upCost(s,id){
    var u=upDef(id); if(!u) return null;
    var lv=upLv(s,id); if(lv>=u.max) return null;
    var f=Math.pow(1.85,lv), o={};
    for(var k in u.base) o[k]=Math.round(u.base[k]*f);
    return o;
  }
  function upBuy(s,id,now){
    var u=upDef(id); if(!u) return {state:s,ev:{ok:false,msg:'ترقية غير معروفة'}};
    var c=upCost(s,id);
    if(!c) return {state:s,ev:{ok:false,msg:'وصلت أقصى مستوى'}};
    if(!canPay(s,c)) return {state:s,ev:{ok:false,msg:'الموارد مش كافية',cost:c}};
    pay(s,c); s.up=s.up||{}; s.up[id]=upLv(s,id)+1;
    return {state:s,ev:{ok:true,msg:u.name+' بقى مستوى '+(s.up[id])+' — '+u.fmt}};
  }
  function upMulAtk(s){ return 1+0.03*upLv(s,'atk'); }
  function upMulDef(s){ return 1+0.03*upLv(s,'def'); }
  function upTrainDiv(s){ return 1+0.10*upLv(s,'spd'); }
  function upQAdd(s){ return upLv(s,'q'); }

  function migrate(s){
    var changed=false, notes=[];
    if(!s || typeof s!=='object') return {state:s, changed:false, notes:[]};
    if(!s.res){ s.res={gold:2600,oil:900,steel:1200,uranium:0}; changed=true; }
    if(!s.bld){ s.bld={ def:1, eco:1, int:1, ind:1, bar:1, fac:0, airf:0, yard:0, acad:0, lab:0, ref:1 }; changed=true; }
    if(!s.army){ s.army={ inf:18, armor:4, art:3, aa:4, apc:2, air:0, navy:0, sub:0 }; changed=true; }
    if(!s.stats){ s.stats={ battles:0, won:0, lost:0, taken:0, landLost:0 }; changed=true; }
    if(!s.daily||typeof s.daily!=='object'){ s.daily={lastDay:0,streak:0,best:0}; changed=true; }
    if(!s.up||typeof s.up!=='object'){ s.up={spd:0,q:0,atk:0,def:0}; changed=true; }
    if(!s.ach||typeof s.ach!=='object'){ s.ach={}; changed=true; }
    if(s.daily && typeof s.daily.protect!=='number') s.daily.protect=0;
    if(!s.research){ s.research={nuc:0,space:0,cyber:0,adv:0}; changed=true; }
    if(!s.battles) s.battles=[];
    /* مصفوفات/كائنات بيكتب فيها المحرك كل تِك — سيف قديم من غيرها بيرمي في checkMiles */
    if(!Array.isArray(s.log)){ s.log=[]; changed=true; }
    if(!Array.isArray(s.miles)){ s.miles=[]; changed=true; }
    if(!s.fort||typeof s.fort!=='object'){ s.fort={}; changed=true; }
    if(!s.spies||typeof s.spies!=='object'){ s.spies={}; changed=true; }
    if(!s.pacts||typeof s.pacts!=='object'){ s.pacts={}; changed=true; }
    if(typeof s.won!=='number') s.won=0;
    if(typeof s.lost!=='number') s.lost=0;
    var c = C[s.iso] || null;
    if(!s.owned || !s.owned.length){
      var own=[];
      if(c){
        own.push(s.iso);
        var cand=[];
        for(var i=0;i<(c.adj||[]).length;i++){ var cc=C[c.adj[i]]; if(cc&&cc.power) cand.push(cc); }
        cand.sort(function(x,y){ return x.power-y.power; });
        for(var j=0;j<Math.min(3,cand.length);j++) own.push(cand[j].id);
      }
      if(!own.length){ var keys=Object.keys(C); own=[keys[0]]; }
      s.owned=own; changed=true;
      notes.push('استعدنا '+own.length+' ولايات');
    }
    if(s.over){ s.over=null; changed=true; notes.push('اتلغت شاشة نهاية الحملة'); }
    if(!s.grace || s.grace < Date.now()){ s.grace = Date.now()+Math.round(180000/PACE); changed=true; }
    if(s.ai && typeof s.ai.cd!=='number') s.ai.cd=0;
    if(changed){ s.migV=(s.migV||0)+1; }
    return {state:s, changed:changed, notes:notes};
  }

  root.OCC = {
    UNITS:UNITS, RES:RES, BLD:BLD, DOC:DOC,
    newState:newState, tick:tick, reduce:reduce, dailyInfo:dailyInfo, calDayNum:calDayNum, DAILY_GOLD:DAILY_GOLD,
    TASKS:TASKS, taskList:taskList, ensureTasks:ensureTasks,
    ACH:ACH, achList:achList, achClaimable:achClaimable,
    atkPower:atkPower, U:U, defPower:defPower, unitPower:unitPower, controlPct:controlPct,
    PACE:PACE, DAY_SEC:DAY_SEC, dayOf:dayOf, daysLeft:daysLeft, prodPerSec:prodPerSec, bldCost:bldCost, bldLevel:bldLevel, targets:targets,
    migrate:migrate, garrison:garrison, defUnits:defUnits, attackOdds:attackOdds, lossFrac:lossFrac, lossFactor:lossFactor, uplLevel:uplLevel, uplMul:uplMul, uplCost:uplCost, UPL_MAX:UPL_MAX, trainSec:trainSec, trainCost:trainCost, trainLeft:trainLeft, fmtDur:fmtDur, UPS:UPS, upLv:upLv, upCost:upCost, upBuy:upBuy, upDef:upDef, get TRAIN_MAXQ(){ return (TUNE.qMax||TRAIN_MAXQ); }, TRAIN_DISC:TRAIN_DISC, costMul:costMul, COST_ATK_BASE:COST_ATK_BASE, defBonus:defBonus, borders:borders, docOf:docOf, canPay:canPay, rushCost:rushCost, RUSH_MIN:RUSH_MIN,
    relation:relation, isPacted:isPacted,
    RND:RND, RND_MAX:RND_MAX, BLOCS:BLOCS, rndLevel:rndLevel, rndCost:rndCost,
    blocOf:blocOf, blocById:blocById, alliesOf:alliesOf, isAlly:isAlly, ensureMeta:ensureMeta,
    checkEnd:checkEnd, enemyStrength:enemyStrength, provinceDefense:provinceDefense,
    fortifyCost:fortifyCost, isFortified:isFortified, fortLeft:fortLeft, resolveThreat:resolveThreat, checkMiles:checkMiles, provList:provList, provTotal:provTotal, provHeld:provHeld, provNext:provNext, provDefense:provDefense, PROV_F:PROV_F, MILES:MILES, DIFF:DIFF, diffOf:diffOf, WIN_SHARE:WIN_SHARE, WIN_COUNT:WIN_COUNT, WIN_HOLD_DAYS:WIN_HOLD_DAYS, SIEGE_DAYS:SIEGE_DAYS, SIEGE_WARN_DAYS:SIEGE_WARN_DAYS, DAY_SEC:DAY_SEC, incomeBreakdown:incomeBreakdown, aidAmount:aidAmount, TOTAL_PROV:TOTAL_PROV, provHeldAll:provHeldAll, ATK_CD:ATK_CD, AI_EVERY:AI_EVERY
  };
})(window);
