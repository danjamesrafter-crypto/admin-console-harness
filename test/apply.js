// Stubbed-SDK test of "Apply Setup To Test Project": installs missing gears via File Curator, adds + enables rules.
const { chromium } = require('playwright'); const path = require('path');
const REJECT = !!process.env.REJECT_PARENT;
const stub = `
const REJECT = ${REJECT};
window.__calls = [];
const G = [{ _id: 'g1', gear: { name: 'file-metadata-importer', version: '1.5.4' } }, { _id: 'gfc', gear: { name: 'file-curator', version: '1.0.7' } }];
const RULES = [{ _id: 'r0', name: 'File Metadata Importer', gear_id: 'g1', disabled: true, role_id: 'ro1' }];
let jobPolls = 0;
window.Flywheel = { initExtension: async () => ({
  user: { id: 'dan@example.com', firstname: 'Dan', lastname: 'R', roles: ['site_admin'] }, container: { _id: 'p0', container_type: 'project' },
  updateViewport: () => {},
  uploadFile: (c, f, o) => { window.__calls.push(['upload', c._id, o.filename]); return { subscribe: (h) => { setTimeout(() => { h.next && h.next({ type: 'response' }); h.complete && h.complete(); }, 5); return { unsubscribe() {} }; } }; },
  addJob: async (j) => { window.__calls.push(['addJob', j]); G.push({ _id: 'g2', gear: { name: 'file-classifier', version: '0.10.1' } }, { _id: 'g3', gear: { name: 'total-segmentator', version: '0.2.2_2.18.0' } }); return 'job1'; },
  apiRequest: async (m, p, params, body) => {
    window.__calls.push([m, p, body]);
    if (p === '/api/config') return { features: {} };
    if (p === '/api/groups') return [{ _id: 'dantest', label: "Dan's Test", tags: [], permissions: [] }];
    if (p === '/api/users') return [{ _id: 'dan@example.com', roles: ['site_admin'] }, { _id: 'x@y.z' }];
    if (p === '/api/roles') return [];
    if (p === '/api/projects') return [{ _id: 'tp1', label: 'Test Project', group: 'dantest' }];
    if (p === '/api/gears') return G;
    if (p === '/api/jobs/job1') return { state: ++jobPolls > 1 ? 'complete' : 'running' };
    if (p === '/api/projects/tp1/rules' && m === 'GET') return RULES;
    if (p === '/api/projects/tp1/rules' && m === 'POST' && REJECT && body.all.some((x) => x.type === 'file.parent_ref.type')) { const e = new Error('Http failure response for rules: 422 OK'); e.status = 422; throw e; }
    if (p === '/api/projects/tp1/rules' && m === 'POST') { const r = { _id: 'r' + (RULES.length + 1), ...body, disabled: true }; RULES.push(r); return { _id: r._id }; }
    if (p.startsWith('/api/projects/tp1/rules/') && m === 'PUT') { RULES.find((r) => r._id === p.split('/').pop()).disabled = body.disabled; return {}; }
    if (p === '/api/projects/tp1' && m === 'GET') return { files: [{ name: (window.__calls.find((c) => c[0] === 'upload' && /install-\\\\d+\\\\.json$/.test(c[2])) || [])[2], info: { gear_discovery_install: { ok: true, results: [{ name: 'file-classifier', status: 'installed' }, { name: 'total-segmentator', status: 'installed' }] } } }] };
    if (m === 'POST') return {};
    throw new Error('404 ' + p);
  } }) };`;
const EX = JSON.stringify([['file-classifier', '0.10.1'], ['total-segmentator', '0.2.2_2.18.0'], ['dicom-qc', '0.5.5']].map(([n, v]) => [{ name: n, version: v, latest: true, 'exchange-path': 'manifests/flywheel/' + n + '.json' }]));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); p.setDefaultTimeout(8000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://cdn.flywheel.io/**', (r) => r.fulfill({ contentType: 'text/javascript', body: stub }));
  await p.route('https://gitlab.com/**', (r) => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: EX }));
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
  await p.goto('file://' + path.resolve('app.html') + '?live#/start');
  await p.evaluate(() => localStorage.setItem('admin-console-progress:northgate.flywheel.io', JSON.stringify({ template: 'trial', data: { mods: ['CT'], files: ['dicom'], tas: ['onc'] }, testProject: { id: 'tp1', label: 'Test Project', group: "Dan's Test", gid: 'dantest' }, gearPicks: ['fmi', 'classifier', 'totalseg', 'dicomqc', 'radiomics'] })));
  await p.reload(); await p.waitForTimeout(3000); console.log(errs, (await p.locator('body').innerText()).slice(0, 300)); await p.waitForSelector('text=Live on this site', { timeout: 10000 });
  await p.addStyleTag({ content: '[class*=snackbar]{display:none!important}' });
  await p.getByRole('button', { name: 'Apply Setup To Test Project' }).click();
  await p.waitForSelector('text=Rules added:', { timeout: 30000 });
  await p.screenshot({ path: '/tmp/ac/apply.png' });
  const c = await p.evaluate(() => window.__calls);
  const aj = c.find((x) => x[0] === 'addJob');
  ok(aj && aj[1].gear_id === 'gfc' && aj[1].inputs.curator.id === 'tp1', 'File Curator install job on the test project');
  const req = c.filter((x) => x[0] === 'upload').map((x) => x[2]); ok(req.includes('admin-console-gear-installer.py'), 'installer uploaded: ' + req.join(', '));
  const posts = c.filter((x) => x[0] === 'POST' && x[1] === '/api/projects/tp1/rules').map((x) => x[2]).filter((r) => !REJECT || r.all[0].type !== 'file.parent_ref.type');
  ok(posts.length === 2, 'rules POSTed for installed picks (classifier, totalseg): ' + posts.map((r) => r.name).join(', '));
  ok(posts.every((r) => (REJECT ? r.all[0].type !== 'file.parent_ref.type' : r.all[0].type === 'file.parent_ref.type') && !('disabled' in r) && !('config' in r) && r.role_id === 'ro1'), REJECT ? 'refused acquisition condition: fell back to the next rule shape' : 'rules acquisition-scoped, no disabled/config field in POST');
  const puts = c.filter((x) => x[0] === 'PUT' && /rules\//.test(x[1]));
  ok(puts.some((x) => x[1].endsWith('/r0')), 'existing disabled importer rule switched on');
  ok(puts.length >= 3, 'new rules switched on (' + puts.length + ' PUTs)');
  ok(c.some((x) => x[0] === 'POST' && x[1] === '/api/projects/tp1/info' && x[2].set.admin_console_setup), 'setup recorded in project info');
  const txt = await p.locator('[role=dialog]').innerText(); ok(/PyRadiomics \(not in the Gear Exchange/.test(txt) && /Installed:.*File Classifier/.test(txt), 'install and skip reasons reported');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close();
})();
