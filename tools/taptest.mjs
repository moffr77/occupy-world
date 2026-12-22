#!/usr/bin/env node
/**
 * حارس اللمس — يتشغّل قبل أي بيلد.
 *
 * بيفشل (exit 1) لو:
 *   ١) فيه زرار/عنصر قابل للضغط ظاهر على الشاشة ومفيش له handler  (onclick أو مستمع مسجّل)
 *   ٢) أي شاشة ما فتحتش: خطأ JS، أو أي ملف رجع 4xx/5xx، أو صورة مكسورة، أو العنصر الجذري مش موجود
 *
 * الاستخدام:
 *   node tools/taptest.mjs --root assets
 *   node tools/taptest.mjs --root assets --chrome /usr/bin/google-chrome --screens index.html,base.html
 *
 * محتاج puppeteer-core + متصفح كروم على الجهاز (مفيش تنزيل Chromium).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};

const ROOT = path.resolve(arg('root', 'assets'));
const CHROME = arg('chrome', process.env.CHROME_PATH || '/usr/bin/google-chrome');
const PORT = Number(arg('port', '8099'));
const VW = Number(arg('w', '360'));
const VH = Number(arg('h', '780'));
const SCREENS = arg(
  'screens',
  'index.html,base.html,world.html,campaign.html,research.html,settings.html,alliance.html,battle.html'
).split(',').map((s) => s.trim()).filter(Boolean);

// عناصر لازم تكون موجودة في كل شاشة عشان نعتبرها «فتحت»
const ROOT_SEL = {
  'index.html': '#cta, #newBtn',
  'base.html': '#bld .bc',
  'world.html': 'svg, canvas',
  'campaign.html': '[onclick^="pick("]',
  'research.html': 'button[onclick^="doR("]',
  'settings.html': 'button[onclick^="saveNow("]',
  'alliance.html': '#aidBtn',
  'battle.html': '#atkUnits .us, #defUnits .us',
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg',
};

function serve() {
  const srv = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    let f = path.join(ROOT, url === '/' ? '/index.html' : url);
    if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    fs.stat(f, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
  });
  return new Promise((ok) => srv.listen(PORT, '127.0.0.1', () => ok(srv)));
}

// يعدّ العناصر الظاهرة القابلة للضغط، ويعرف هل لها handler
const ENUM = `(() => {
  const sel = 'button,[onclick],.btn,[role=button],a[href]';
  const out = [];
  // مركز العنصر جوه منطقة قصّ أب/جد؟ (سكرول) → مش مغطّي، هو بس بره الجزء الظاهر
  const clippedByAncestor = (el, x, y) => {
    let p = el.parentElement;
    while (p && p !== document.documentElement) {
      const cs = getComputedStyle(p);
      if (/hidden|auto|scroll/.test(cs.overflowY + cs.overflowX)) {
        const pr = p.getBoundingClientRect();
        if (x < pr.left - 0.5 || x > pr.right + 0.5 || y < pr.top - 0.5 || y > pr.bottom + 0.5) return true;
      }
      p = p.parentElement;
    }
    return false;
  };
  document.querySelectorAll(sel).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.08) return;
    const has = !!(el.onclick || el.__h || el.closest('[onclick]') || el.getAttribute('href'));
    const txt = (el.textContent || '').trim().slice(0, 30) || ('#' + (el.id || el.tagName));
    // زرار مغطّي: مركزه بيرجّع عنصر تاني
    let cov = null;
    const cx = Math.round(Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1));
    const cy = Math.round(Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1));
    if (r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && !clippedByAncestor(el, cx, cy)) {
      const top = document.elementFromPoint(cx, cy);
      if (top && top !== el && !el.contains(top) && !top.contains(el)) {
        cov = ((top.textContent || '').trim().slice(0, 22) || ('#' + (top.id || top.tagName)));
      }
    }
    out.push({ txt, has, cov });
  });
  return out;
})()`;

async function main() {
  if (!fs.existsSync(ROOT)) {
    console.error(`taptest: مش لاقي المجلد ${ROOT}`);
    process.exit(1);
  }
  let puppeteer;
  try {
    puppeteer = (await import('puppeteer-core')).default;
  } catch {
    console.error('taptest: محتاج puppeteer-core (npm i --no-save puppeteer-core)');
    process.exit(1);
  }

  const srv = await serve();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const problems = [];
  let totalButtons = 0;

  // بذرة حملة — من غيرها الشاشات بترجّع لاختيار الدولة (سلوك سليم، بس مش هنقيس عليه)
  let SEED = null;
  let SEED_BATTLE = null;
  {
    const seedPage = await browser.newPage();
    try {
      await seedPage.goto(`http://127.0.0.1:${PORT}/campaign.html`, { waitUntil: 'networkidle2', timeout: 30000 });
      const seeds = await seedPage.evaluate(() => {
        const s = OCC.newState('EGY', null, Date.now(), 'easy');
        s.res = { gold: 60000, oil: 20000, steel: 20000, uranium: 5000 };
        s.bld = { def: 1, eco: 3, int: 6, ind: 1, bar: 2, fac: 1, airf: 1, yard: 1, acad: 1, lab: 2, ref: 1 };
        s.grace = 0;
        let battle = null;
        try {
          const r = OCC.reduce(JSON.parse(JSON.stringify(s)), { type: 'ATTACK', iso: 'LBY' }, Date.now());
          if (r && r.ev && r.ev.rounds) battle = JSON.stringify({ iso: 'LBY', ev: r.ev });
        } catch {}
        return { save: JSON.stringify(s), battle };
      });
      SEED = seeds.save;
      SEED_BATTLE = seeds.battle;
    } catch (e) {
      console.error('taptest: مش قادر أجهّز بذرة الحملة — ' + String(e.message || e).slice(0, 100));
    }
    await seedPage.close();
  }

  for (const screen of SCREENS) {
    const page = await browser.newPage();
    const pageErrors = [];
    const httpBad = [];
    page.on('pageerror', (e) => pageErrors.push(String(e.message || e).slice(0, 120)));
    page.on('response', (r) => { if (r.status() >= 400) httpBad.push(r.status() + ' ' + r.url().replace(`http://127.0.0.1:${PORT}/`, '')); });

    if (SEED) await page.evaluateOnNewDocument((v) => { try { localStorage.setItem('occ.save', v); } catch {} }, SEED);
    if (SEED_BATTLE) await page.evaluateOnNewDocument((v) => { try { localStorage.setItem('occ.battle', v); } catch {} }, SEED_BATTLE);

    // نسجّل أي مستمع ضغط قبل ما سكربتات الصفحة تشتغل
    await page.evaluateOnNewDocument(() => {
      const add = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (t, f, o) {
        try { if (this && this.nodeType === 1 && /^(click|pointerdown|touchstart|mousedown)$/.test(t)) this.__h = 1; } catch {}
        return add.call(this, t, f, o);
      };
    });

    let buttons = [];
    try {
      await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1, isMobile: VW < 600, hasTouch: VW < 600 });
      if (screen === 'battle.html') {
        // المعركة مش بتتفتح لوحدها — بنعمل هجوم حقيقي من الخريطة وبعدها الشاشة بتفتح
        await page.goto(`http://127.0.0.1:${PORT}/world.html`, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise((r) => setTimeout(r, 1800));
        const spot = await page.evaluate(() => {
          const p = [...document.querySelectorAll('path[data-id]')].filter((e) => e.classList.contains('enemy'))[0];
          if (!p) return null;
          const r = p.getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
        });
        if (!spot) throw new Error('مفيش دولة عدو على الخريطة');
        await page.mouse.click(spot.x, spot.y);
        await new Promise((r) => setTimeout(r, 800));
        for (const rx of [/هجوم/, /هاجم/]) {
          await page.evaluate((src) => {
            const re = new RegExp(src);
            for (const el of document.querySelectorAll('button,[onclick],.btn,[role=button]')) {
              const r = el.getBoundingClientRect();
              if (r.width < 6 || r.height < 6) continue;
              const cs = getComputedStyle(el);
              if (cs.visibility === 'hidden' || +cs.opacity < 0.1) continue;
              if (re.test((el.textContent || '').trim())) { el.click(); return; }
            }
          }, rx.source);
          await new Promise((r) => setTimeout(r, 900));
        }
        await new Promise((r) => setTimeout(r, 1800));
      } else {
        await page.goto(`http://127.0.0.1:${PORT}/${screen}`, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise((r) => setTimeout(r, 900));
      }
      buttons = await page.evaluate(ENUM);
      const rootSel = ROOT_SEL[screen];
      const opened = rootSel
        ? await page.evaluate((s) => !!document.querySelector(s), rootSel)
        : await page.evaluate(() => document.body.children.length > 0);
      const broken = await page.evaluate(() =>
        Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src')));
      if (!opened) problems.push(`${screen}: الشاشة ما فتحتش (مفيش ${rootSel || 'محتوى'})`);
      if (broken.length) problems.push(`${screen}: صور مكسورة → ${broken.slice(0, 5).join(', ')}`);
      totalButtons += buttons.length;
      const dead = buttons.filter((b) => !b.has);
      dead.forEach((b) => problems.push(`${screen}: زرار ظاهر بلا handler → «${b.txt}»`));
      const cov = buttons.filter((b) => b.cov);
      cov.forEach((b) => problems.push(`${screen}: زرار مغطّي (مش بيتلمس) → «${b.txt}» تحت «${b.cov}»`));
    } catch (e) {
      problems.push(`${screen}: فشل التحميل → ${String(e.message || e).slice(0, 120)}`);
    }
    if (pageErrors.length) problems.push(`${screen}: خطأ JS → ${pageErrors.slice(0, 3).join(' | ')}`);
    if (httpBad.length) problems.push(`${screen}: ملفات راجعة بخطأ → ${[...new Set(httpBad)].slice(0, 5).join(', ')}`);
    await page.close();
  }

  await browser.close();
  srv.close();

  console.log(`taptest: ${SCREENS.length} شاشة · ${totalButtons} زرار ظاهر · ${problems.length} مشكلة`);
  if (problems.length) {
    problems.forEach((p) => console.error('  ✗ ' + p));
    console.error('taptest: FAILED');
    process.exit(1);
  }
  console.log('taptest: OK — كل شاشة فتحت وكل زرار ظاهر له handler');
}

main().catch((e) => { console.error('taptest: ' + (e && e.message)); process.exit(1); });
