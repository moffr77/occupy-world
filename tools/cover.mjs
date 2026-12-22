// فحص «مفيش زرار مغطّي» للطبقات اللي فوق الخريطة: بانلات «القائمة» والشيتات (سوق/تنبيهات/نشر/بريد/مهام).
// الفكرة: كل زرار ظاهر → نحسب مركزه → elementFromPoint لازم يرجّع الزرار نفسه (أو ابنه)،
// مع تخطي أي زرار بره منطقة سقصّ أب/جد (سكرول) لأنه مش «مغطّي» هو بس مستخبي.
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const ROOT = path.resolve(arg('root', 'assets'));
const PORT = Number(arg('port', '8123'));
const VW = Number(arg('w', '360'));
const VH = Number(arg('h', '800'));
const CHROME = arg('chrome', process.env.CHROME_PATH || '/usr/bin/google-chrome');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const serve = () => new Promise((ok) => {
  const srv = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    fs.stat(f, (e, st) => {
      if (e || !st.isFile()) { res.writeHead(404).end('not found'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
  });
  srv.listen(PORT, '127.0.0.1', () => ok(srv));
});

const CHECK = (sel) => {
  const host = document.querySelector(sel);
  if (!host) return [{ t: 'NO HOST', cov: sel }];
  const out = [];
  const clipped = (el, x, y) => {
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
  host.querySelectorAll('button,[onclick],.btn,[role=button],a[href]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.08) return;
    if (!(r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight)) return;
    const cx = Math.round(Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1));
    const cy = Math.round(Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1));
    if (clipped(el, cx, cy)) return;
    const top = document.elementFromPoint(cx, cy);
    if (top && top !== el && !el.contains(top) && !top.contains(el)) {
      out.push({ t: ((el.textContent || '').trim().slice(0, 16) || ('#' + (el.id || el.tagName))), cov: ((top.textContent || '').trim().slice(0, 18) || ('#' + (top.id || top.tagName))) });
    }
  });
  return out.slice(0, 6);
};

const problems = [];
const main = async () => {
  if (!fs.existsSync(ROOT)) { console.error('cover: مش لاقي المجلد ' + ROOT); process.exit(1); }
  let puppeteer; try { puppeteer = (await import('puppeteer-core')).default; } catch { console.error('cover: محتاج puppeteer-core'); process.exit(1); }
  const srv = await serve();
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => problems.push('خطأ صفحة: ' + String(e.message || e).slice(0, 90)));
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1, isMobile: VW < 600, hasTouch: VW < 600 });
  const seed = async () => {
    await page.goto(`http://127.0.0.1:${PORT}/campaign.html`, { waitUntil: 'networkidle2', timeout: 30000 });
    const s = await page.evaluate(() => {
      const st = OCC.newState('EGY', null, Date.now(), 'easy');
      st.cname = 'مصر'; st.grace = 0; st.owned = ['EGY', 'SDN', 'LBY'];
      st.army = { inf: 60, armor: 14, art: 9, aa: 10, apc: 6 };
      st.res = { gold: 60000, oil: 20000, steel: 20000, uranium: 5000 };
      st.bld = { barracks: 1, factory: 1, lab: 1 };
      return JSON.stringify(st);
    });
    await page.evaluate((v) => { localStorage.setItem('occ.save', v); localStorage.setItem('occ.fhint', '1'); localStorage.setItem('occ.ms', '4'); }, s);
    await page.goto(`http://127.0.0.1:${PORT}/world.html`, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1800));
  };
  await seed();

  const menuBtn = async () => page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /القائمة/.test(x.innerText || ''));
    if (!b) return null; const r = b.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  });
  const mb = await menuBtn();
  if (!mb) problems.push('مفيش زرار «القائمة»');
  else {
    await page.mouse.click(mb.x, mb.y); await new Promise((r) => setTimeout(r, 600));
    (await page.evaluate(CHECK, '#panel')).forEach((b) => problems.push(`القائمة: «${b.t}» مغطّي بـ«${b.cov}»`));
    const rows = await page.evaluate(() => [...document.querySelectorAll('button[data-p]')].map((e) => e.getAttribute('data-p')));
    await page.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 300));
    for (const k of rows) {
      await page.mouse.click(mb.x, mb.y); await new Promise((r) => setTimeout(r, 400));
      const tb = await page.evaluate((key) => {
        const e = [...document.querySelectorAll('button')].find((x) => x.getAttribute('data-p') === key);
        if (!e) return null; const r = e.getBoundingClientRect();
        return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
      }, k);
      if (!tb) continue;
      await page.mouse.click(tb.x, tb.y); await new Promise((r) => setTimeout(r, 650));
      (await page.evaluate(CHECK, '#panel')).forEach((b) => problems.push(`بانل ${k}: «${b.t}» مغطّي بـ«${b.cov}»`));
      await page.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 280));
    }
  }

  for (const [label, fn] of [['التنبيهات', "openSheet('notify')"], ['السوق', "openPanel('trade')"], ['نشر القوات', "openSheet('tank')"], ['البريد', "openSheet('mail')"]]) {
    // كل طبقة على صفحة نظيفة — عشان طبقة مفتوحة قبلها ما تتحسبش «تغطية»
    await page.goto(`http://127.0.0.1:${PORT}/world.html`, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1500));
    await page.evaluate((f) => { try { eval(f); } catch (e) {} }, fn);
    await new Promise((r) => setTimeout(r, 800));
    const sel = label === 'السوق' ? '#panel' : '#sheet';
    (await page.evaluate(CHECK, sel)).forEach((b) => problems.push(`${label}: «${b.t}» مغطّي بـ«${b.cov}»`));
  }
  await page.goto(`http://127.0.0.1:${PORT}/world.html`, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 1500));

  // كارت الولاية + شيت الهجوم
  const spot = await page.evaluate(() => {
    const ids = (window.OCC.borders && window.OCC.borders(S)) || [];
    const el = document.querySelector('path[data-id="' + ids[0] + '"]');
    if (!el) return null; const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  });
  if (spot) {
    await page.mouse.click(spot.x, spot.y); await new Promise((r) => setTimeout(r, 900));
    (await page.evaluate(CHECK, '#ccard')).forEach((b) => problems.push(`كارت الولاية: «${b.t}» مغطّي بـ«${b.cov}»`));
    const atk = await page.evaluate(() => {
      const b = [...document.querySelectorAll('#ccard button')].find((e) => /هجوم/.test(e.innerText || ''));
      if (!b) return null; const r = b.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    });
    if (atk) {
      await page.mouse.click(atk.x, atk.y); await new Promise((r) => setTimeout(r, 900));
      (await page.evaluate(CHECK, '#atkbox')).forEach((b) => problems.push(`شيت الهجوم: «${b.t}» مغطّي بـ«${b.cov}»`));
      await page.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 300));
    }
  }

  await browser.close(); srv.close();
  if (problems.length) { console.log('cover: ' + problems.length + ' مشكلة'); [...new Set(problems)].forEach((p) => console.log('  ✗ ' + p)); process.exit(1); }
  console.log(`cover: OK — مفيش زرار مغطّي في القائمة/الشيتات/الكروت على ${VW}×${VH}`);
};
main().catch((e) => { console.error('cover: ' + String(e.message || e)); process.exit(1); });
