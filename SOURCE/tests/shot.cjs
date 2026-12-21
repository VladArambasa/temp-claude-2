// Headless browser harness for playtesting.
// Usage: node tests/shot.cjs '<json plan>'   or   node tests/shot.cjs @plan.json
// plan: {url, w, h, timeout, verbose, init, steps:[{eval, key, down, up, click, wait, frames, until, max, shot, text}]}
const fs = require('fs');
// Playwright drives the game in a headless Chromium:
//   npm i -D playwright && npx playwright install chromium
// (or point PLAYWRIGHT_PATH at an existing installation of the playwright package)
let chromium;
for (const m of ['playwright', process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/playwright']) {
  if (!m) continue;
  try { ({ chromium } = require(m)); break; } catch (_) { /* try the next one */ }
}
if (!chromium) {
  console.error('Playwright is not installed. Run:  npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

(async () => {
  const arg = process.argv[2] || '{}';
  const plan = JSON.parse(arg.startsWith('@') ? fs.readFileSync(arg.slice(1), 'utf8') : arg);
  const url = plan.url || 'http://127.0.0.1:8080/index.html';
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage({ viewport: { width: plan.w || 1280, height: plan.h || 720 } });
  const errors = [];
  page.on('console', (m) => {
    const t = m.text();
    if ((m.type() === 'error' || m.type() === 'warning') && !t.startsWith('Failed to load resource')) errors.push(`[${m.type()}] ${t}`);
    if (plan.verbose) console.log(`console.${m.type()}: ${t}`);
  });
  page.on('response', (r) => { if (r.status() >= 400 && !/__alive|\/api\//.test(r.url())) errors.push(`[http ${r.status()}] ${r.url()}`); });
  page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message + '\n' + (e.stack || '')));
  const t0 = Date.now();
  // {"init": "<script>"}: runs in the page before the game's own scripts (e.g. to turn on a log)
  if (plan.init) await page.addInitScript(plan.init);
  await page.goto(url);
  try {
    await page.waitForFunction(() => window.__woz && window.__woz.ready, null, { timeout: plan.timeout || 120000 });
  } catch (e) {
    console.log('NOT READY. boot msg:', await page.evaluate(() => document.getElementById('boot-msg')?.textContent));
    for (const er of errors.slice(0, 20)) console.log(er);
    await browser.close();
    process.exit(2);
  }
  console.log(`ready in ${Date.now() - t0} ms`);
  for (const s of plan.steps || []) {
    try {
      if (s.eval) {
        const r = await page.evaluate(s.eval);
        if (r !== undefined && r !== null) console.log('eval:', typeof r === 'string' ? r : JSON.stringify(r));
      }
      if (s.key) await page.keyboard.press(s.key);
      if (s.down) await page.keyboard.down(s.down);
      if (s.up) await page.keyboard.up(s.up);
      if (s.click) await page.mouse.click(s.click[0], s.click[1]);
      if (s.wait) await page.waitForTimeout(s.wait);
      if (s.frames) await page.evaluate((n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), s.frames);
      // {"until": "<expression>", "max": frames}: run frames until the expression is true
      if (s.until) {
        const n = await page.evaluate(([src, max]) => new Promise((r) => {
          const test = new Function(`return (${src});`);
          let k = 0;
          const f = () => { let ok = false; try { ok = !!test(); } catch (e) { ok = false; } if (ok || ++k >= max) r(ok ? k : -k); else requestAnimationFrame(f); };
          requestAnimationFrame(f);
        }), [s.until, s.max || 600]);
        console.log('until:', n >= 0 ? `true after ${n} frames` : `NOT reached after ${-n} frames`, '·', s.until.slice(0, 80));
      }
      if (s.text) console.log('text:', await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => e.innerText).join(' | '), s.text));
      if (s.shot) { await page.screenshot({ path: s.shot, timeout: plan.shotTimeout || 120000 }); console.log('shot:', s.shot); }
    } catch (e) { console.log('STEP FAILED:', JSON.stringify(s).slice(0, 120), e.message); }
  }
  if (errors.length) { console.log('--- console errors/warnings ---'); for (const e of errors.slice(0, 40)) console.log(e); }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
