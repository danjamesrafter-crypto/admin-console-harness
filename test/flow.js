// Click through a brand-new site end to end and check every step turns Done with no page errors.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + path.resolve('index.html') + '#/start'); await p.waitForTimeout(500);
  const btn = (n) => p.getByRole('button', { name: n, exact: true }).first().click();
  const dlg = (n) => p.locator('[role=dialog]').getByRole('button', { name: n }).last().click();
  await p.getByText('Multi-Site Clinical Trial').first().click(); await p.locator('.ac-pill', { hasText: 'CT' }).first().click(); await p.locator('.ac-pill', { hasText: 'Oncology' }).click(); await btn('Save And Continue');
  // people
  await p.getByRole('button', { name: /Start With People/ }).click(); await dlg('Next'); await p.locator('textarea').fill('ana@site.example'); await dlg('Next'); await dlg('Next'); await dlg('Create Group And Send 1 Invite');
  // storage
  await p.evaluate(() => location.hash = '/ingest'); await p.waitForTimeout(200); await btn('Choose Ways In'); await p.locator('[role=dialog] .ac-gear', { hasText: 'Bulk Import' }).click(); await dlg('Next'); await dlg('Save And Connect Bucket'); await p.waitForTimeout(300); for (let i = 0; i < 3; i++) await dlg('Next'); await p.waitForTimeout(3300); await dlg('Save Storage');
  // de-id
  await p.locator('a,button').filter({ hasText: 'De-ID Profiles' }).first().click().catch(() => {}); await p.evaluate(() => location.hash = '/deid'); await p.waitForTimeout(200);
  await btn('New De-ID Profile'); for (let i = 0; i < 5; i++) await dlg('Next');
  await p.locator('[role=dialog] [role=radiogroup][aria-label="Meaning of signature"] >> text=Approved').click(); await dlg('Use Demo Code'); await dlg('Sign And Apply');
  // scanners
  // gears
  await p.evaluate(() => location.hash = '/gears'); await p.waitForTimeout(200); await btn('Install Starter Gears'); await dlg('Next'); await dlg('Next'); await dlg('Next'); await dlg('Next'); await p.waitForTimeout(4000); await dlg('Done');
  // apps
  await p.evaluate(() => location.hash = '/apps'); await p.waitForTimeout(200); await btn('Turn On Apps'); await dlg('Next'); await dlg('Turn On 5 Apps');
  // usage
  await p.evaluate(() => location.hash = '/usage'); await p.waitForTimeout(200); await btn('Set Up Monthly Report'); await dlg('Save');
  await p.evaluate(() => location.hash = '/start'); await p.waitForTimeout(400);
  const h1 = await p.locator('.ac-h1').innerText(); const ring = await p.locator('.ac-ring-v').innerText();
  await p.screenshot({ path: '/tmp/ac/flow-end.png' });
  // end of setup: ticket (not now) -> test project -> Core preview
  await dlg('Not Now'); await p.waitForTimeout(300);
  await dlg('Create Test Project'); await p.waitForTimeout(4500);
  await p.screenshot({ path: '/tmp/ac/tp-created.png' });
  await dlg('Open It In Flywheel'); await p.waitForTimeout(5000);
  await p.screenshot({ path: '/tmp/ac/core.png' }); console.log('hash', await p.evaluate(() => location.hash));
  const core = await p.locator('.ac-core-h').first().innerText();
  if (!/Test Project/.test(core)) { console.log('core page missing', core); process.exit(1); }
  console.log({ h1, ring, errs }); if (!/set up\./.test(h1) || errs.length) process.exit(1);
  await b.close();
})();
