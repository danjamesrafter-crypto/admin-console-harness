// Stubbed-SDK live-mode test (no real Flywheel): node test/live.js
const { chromium } = require('playwright'); const path = require('path');
const stub = `
window.__calls = [];
const DB = JSON.parse(sessionStorage.getItem('stubdb') || 'null') || { groups: [{ _id: 'dantest', label: "Dan's Test", tags: ['recist-run'], permissions: [{ _id: 'dan@example.com', access: 'admin' }] }],
  users: [{ _id: 'dan@example.com', email: 'dan@example.com', firstname: 'Dan', lastname: 'R', roles: ['site_admin'] }, { _id: 'ana.lee@site.example', email: 'ana.lee@site.example' }], projects: [{ _id: 'p1', label: 'Sandbox', group: 'dantest' }] };
window.Flywheel = { initExtension: async () => ({
  user: { id: 'dan@example.com', firstname: 'Dan', lastname: 'R', roles: ['site_admin'] },
  container: { _id: 'p1', container_type: 'project' },
  updateViewport: (v) => window.__calls.push(['viewport', v]),
  apiRequest: async (m, p, params, body) => {
    window.__calls.push([m, p, body]); setTimeout(() => sessionStorage.setItem('stubdb', JSON.stringify(DB)), 0);
    if (m === 'POST' && p === '/api/groups') { DB.groups.push({ ...body, tags: [], permissions: [] }); return { _id: body._id }; }
    if (m === 'POST' && p === '/api/users') { DB.users.push(body); return { _id: body._id }; }
    let x = p.match(/^\\/api\\/groups\\/([^/]+)\\/(permissions|tags)$/);
    if (m === 'POST' && x) { const g = DB.groups.find((g) => g._id === x[1]); if (x[2] === 'tags') g.tags.push(body.value); else g.permissions.push(body); return {}; }
    if (m === 'POST' && p === '/api/projects') { DB.projects.push({ _id: 'p2', ...body }); return { _id: 'p2' }; }
    if (m === 'POST') return { _id: 'ok' };
    if (p === '/api/config') return { features: { reader_tasks: true, bulk_import: false } };
    if (p === '/api/groups') return DB.groups;
    if (p === '/api/users') return DB.users;
    if (p === '/api/roles') return [];
    if (p === '/api/projects') return DB.projects;
    if (p === '/api/gears') return [{ _id: 'g1', gear: { name: 'file-metadata-importer', version: '2.4.1' } }, { _id: 'g2', gear: { name: 'dicom-qc', version: '0.6.2' } }];
    throw new Error('404 ' + p);
  } }) };`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://cdn.flywheel.io/**', (r) => r.fulfill({ contentType: 'text/javascript', body: stub }));
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
  await p.goto('file://' + path.resolve('app.html') + '?live#/start'); await p.waitForSelector('text=Live on this site', { timeout: 10000 });
  await p.addStyleTag({ content: '[class*=snackbar]{display:none!important}' });
  const calls = () => p.evaluate(() => window.__calls);
  const dlg = (n) => p.locator('[role=dialog]').getByRole('button', { name: n }).last().click();
  let c = await calls();
  const vp = c.find((x) => x[0] === 'viewport'); ok(vp && vp[1].width === '100vw' && !('height' in vp[1]), 'updateViewport({width:100vw}) without height');
  ok(await p.locator('text=Live · northgate').count() > 0, 'Live tag shown');
  await p.screenshot({ path: '/tmp/ac/live-start.png' });
  await p.getByText('Multi-Site Clinical Trial').first().click(); await p.locator('.ac-pill', { hasText: 'CT' }).first().click(); await p.getByRole('button', { name: 'Save And Continue', exact: true }).click();
  await p.evaluate(() => location.hash = '/people'); await p.waitForTimeout(300); await p.getByRole('button', { name: 'Invite People', exact: true }).first().click(); await p.waitForTimeout(300);
  // new group
  await p.locator('[role=dialog]').getByText('New Group', { exact: false }).first().click().catch(() => {});
  await p.locator('[role=dialog] input[name=gname]').fill('AC Live Test').catch(() => {});
  await dlg('Next'); await p.locator('textarea').fill('ana.lee@site.example, bo.chan@site.example'); await dlg('Next'); await p.locator('[role=dialog]').getByText('Data Manager', { exact: true }).first().click(); await dlg('Next');
  await p.locator('[role=dialog]').getByRole('button', { name: /Send 2 Invites/ }).click(); await p.waitForTimeout(800);
  c = await calls();
  ok(c.some((x) => x[0] === 'POST' && x[1] === '/api/groups'), 'POST /api/groups (create group): ' + JSON.stringify(c.find((x) => x[1] === '/api/groups' && x[0] === 'POST')?.[2]));
  ok(!c.some((x) => x[0] === 'POST' && x[1] === '/api/users'), 'never calls POST /api/users (blocked by host)');
  await p.evaluate(() => location.hash = '/people'); await p.waitForTimeout(300); ok(await p.locator('text=Need A Flywheel Account First').count() > 0 && await p.locator('text=bo.chan@site.example').count() > 0, 'unknown email listed to add in Admin › Users');
  ok(c.filter((x) => x[0] === 'POST' && /permissions$/.test(x[1])).length >= 1, 'group permissions added: ' + JSON.stringify(c.filter((x) => /permissions$/.test(x[1])).map((x) => x[2])));
  // gears + tags
  await p.evaluate(() => location.hash = '/gears'); await p.waitForTimeout(300);
  await p.getByRole('button', { name: /Install More|Install Starter Gears/ }).first().click(); await p.waitForTimeout(300);
  for (let i = 0; i < 4; i++) await dlg('Next'); await p.waitForTimeout(4500); await dlg('Done'); await p.waitForTimeout(800);
  c = await calls();
  const tagPosts = c.filter((x) => x[0] === 'POST' && /\/tags$/.test(x[1]));
  ok(tagPosts.length > 3, `group tags posted: ${tagPosts.length} to ${[...new Set(tagPosts.map((x) => x[1]))]}`);
  await p.screenshot({ path: '/tmp/ac/live-gears.png' });
  // skip the rest, then test project
  for (const k of ['deid', 'scanners', 'apps', 'usage', 'ingest']) await p.evaluate((k) => {}, k);
  await p.evaluate(() => location.hash = '/start'); await p.waitForTimeout(300);
  const skips = p.getByRole('button', { name: 'Skip For Now', exact: true });
  for (let i = 0; i < 6 && await skips.count(); i++) { await skips.first().click(); await p.waitForTimeout(200); }
  const ring = await p.locator('.ac-ring-v').innerText().catch(() => '?');
  console.log('ring', ring.replace(/\s/g, ''));
  await p.reload(); await p.waitForSelector('text=Live on this site', { timeout: 10000 });
  const r2 = (await p.locator('.ac-ring-v').innerText().catch(() => '?')).replace(/\s/g, ''); ok(r2 === ring.replace(/\s/g, ''), 'progress kept after reload ' + r2);
  await p.screenshot({ path: '/tmp/ac/live-end.png' });
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close();
})();
