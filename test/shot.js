const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: +(process.env.DSF||1) });
  p.setDefaultTimeout(5000); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const url = 'file://' + path.resolve('index.html');
  const out = process.argv[2] || '/tmp/ac';
  const shots = JSON.parse(process.argv[3] || '[]');
  for (const [name, q, hash, steps] of shots) {
    await p.goto('about:blank'); await p.goto(url + (q || '') + '#/' + (hash || 'start')); await p.waitForTimeout(600);
    for (const s of steps || []) { if (s.click) await p.getByText(s.click, { exact: !!s.exact }).first().click(); if (s.role) await p.getByRole(s.role[0], { name: s.role[1] }).first().click(); if (s.wait) await p.waitForTimeout(s.wait); if (s.fill) await p.locator(s.fill[0]).first().fill(s.fill[1]); }
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${name}.png`, fullPage: false });
  }
  console.log('errors:', errs.slice(0, 10));
  await b.close();
})();
