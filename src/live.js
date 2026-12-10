// Live adapter: reads and writes Flywheel through the Extension SDK (ext.apiRequest), as the signed-in user.
// Every call is logged for the Diagnostics section of the Info panel. No token is ever touched.
// Endpoint shapes marked (verify) were not yet confirmed on a 23.x site when this was written.

import { GEAR_CATALOG } from './data.js';

export const SDK_URL = 'https://cdn.flywheel.io/sdk/extension/flywheel-extension-0.14.9.min.js';
export const DIAG = { calls: [], notes: [], user: null, probes: [] };
export const note = (s) => { DIAG.notes.push(`${new Date().toISOString().slice(11, 19)} ${s}`); };

window.FW_CHROME = {
  fullWidth: true, hideHostClose: false,
  initOptions(o) { if (this.hideHostClose) o.hideCloseButton = true; return o; },
  apply(ext) {
    const d = document.documentElement; d.classList.add('fw-embedded');
    if (this.hideHostClose) d.classList.add('fw-own-close');
    if (this.fullWidth && ext && typeof ext.updateViewport === 'function') try { ext.updateViewport({ width: '100vw' }); } catch (e) {}
  },
};

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
}
const timeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${what} timed out after ${ms / 1000}s`)), ms))]);
export const errText = (e) => {
  const b = e?.error; const inner = b && (b.message || b.detail || (typeof b === 'string' ? b : JSON.stringify(b)));
  return String(inner ? `${e?.status ? e.status + ' ' : ''}${inner}`.slice(0, 400) : e?.message || e?.detail || e?.reason || e);
};

export async function connect() {
  if (!window.Flywheel) await loadScript(SDK_URL);
  const ext = await timeout(window.Flywheel.initExtension(window.FW_CHROME.initOptions({
    scope: 'ReadWrite', validateOrigin: (o) => /^https:\/\/[a-z0-9.-]+\.flywheel\.io$/.test(o),
  })), 8000, 'Connecting to Flywheel');
  window.FW_CHROME.apply(ext);
  DIAG.user = ext.user;
  note(`connected as ${ext.user?.id || ext.user?.email || 'unknown'}; launched from ${ext.container?.container_type || '?'} ${ext.container?._id || ''}`);
  return ext;
}

// At most 4 requests in flight, 30 s timeout each (the SDK has none), identical GETs shared.
export function makeApi(ext) {
  const inflight = new Map(); let active = 0; const queue = [];
  const slot = () => new Promise((r) => { if (active < 4) { active++; r(); } else queue.push(r); });
  const release = () => { active--; const n = queue.shift(); if (n) { active++; n(); } };
  return async function call(method, path, params, body) {
    const key = method === 'GET' ? path + JSON.stringify(params || {}) : null;
    if (key && inflight.has(key)) return inflight.get(key);
    const run = (async () => {
      await slot();
      const t0 = performance.now(); const rec = { method, path, status: '…', ms: 0 };
      DIAG.calls.push(rec);
      try {
        const r = await timeout(ext.apiRequest(method, path, params, body), 30000, `${method} ${path}`);
        rec.status = 'OK'; rec.ms = Math.round(performance.now() - t0);
        return r;
      } catch (e) { rec.status = 'ERR'; rec.ms = Math.round(performance.now() - t0); rec.error = errText(e); throw e; }
      finally { release(); if (key) inflight.delete(key); }
    })();
    if (key) inflight.set(key, run);
    return run;
  };
}

const rows = (r) => (Array.isArray(r) ? r : r?.results || r?.data || []);
const soft = (p, what, dflt) => p.catch((e) => { note(`${what}: ${errText(e)}`); return dflt; });

export function isSiteAdmin(user) {
  if (!user) return false;
  if (user.root === true || user.is_site_admin === true) return true;
  const roles = user.roles || [];
  return roles.some((r) => /site_admin|admin/i.test(typeof r === 'string' ? r : r?.name || r?.id || ''));
}

// Group permission entries come as {_id|id, access} on older sites and {_id|id, role_ids} on newer ones (verify).
export function permStyle(groups) {
  for (const g of groups) for (const p of g.permissions || []) { if (p.access) return 'access'; if (p.role_ids) return 'roles'; }
  return 'access';
}

// Reads everything the setup page needs and returns it in the same shape as the demo state.
export async function loadLive(api, me) {
  const [cfg, groupsRaw, usersRaw, rolesRaw, projectsRaw, gearsRaw] = await Promise.all([
    soft(api('GET', '/api/config'), 'config', {}),
    api('GET', '/api/groups'),
    soft(api('GET', '/api/users'), 'users (needs site admin)', []),
    soft(api('GET', '/api/roles'), 'roles', []),
    soft(api('GET', '/api/projects', { exhaustive: true }), 'projects', []),
    soft(api('GET', '/api/gears'), 'gears', []),
  ]);
  const groups = rows(groupsRaw).map((g) => ({ _id: g._id, label: g.label || g._id, tags: g.tags || [], permissions: g.permissions || [],
    projects: rows(projectsRaw).filter((p) => p.group === g._id).map((p) => p.label) }));
  const users = rows(usersRaw).map((u) => ({ _id: u._id || u.email, firstname: u.firstname || '', lastname: u.lastname || '', email: u.email,
    status: u.disabled ? 'disabled' : 'active', access: isSiteAdmin(u) ? 'admin' : 'dm', scope: isSiteAdmin(u) ? 'Site' : 'Group', source: 'This Site' }));
  if (!users.length && me) users.push({ _id: me.id || me.email, firstname: me.firstname || '', lastname: me.lastname || '', status: 'active', access: 'admin', scope: 'Site', source: 'You' });
  const installed = rows(gearsRaw).map((g) => ({ _id: g._id, name: g.gear?.name, version: g.gear?.version, category: g.category }));
  const byName = {}; for (const g of installed) if (g.name && !byName[g.name]) byName[g.name] = g;
  const gears = GEAR_CATALOG.filter((c) => byName[c.name]).map((c) => ({ k: c.k, who: 'Set in Core', rules: true, live: byName[c.name] }));
  const features = readFeatures(cfg);
  note(`loaded ${groups.length} groups, ${users.length} users, ${rows(projectsRaw).length} projects, ${installed.length} gear docs (${gears.length} match the catalog)`);
  return { groups, users, gears, installed, roles: rows(rolesRaw), features, tags: [...new Set(groups.flatMap((g) => g.tags))], permStyle: permStyle(groups), config: cfg };
}

// GET /api/config feature flags. The key names are not documented; we look for likely names and say "unknown"
// otherwise (verify on r6nvg8 from the Diagnostics sample).
function readFeatures(cfg) {
  const f = cfg?.features || {};
  const keys = Object.keys(f);
  note(`config features: ${keys.join(', ') || '(none returned)'}`);
  const look = (re) => { const k = keys.find((x) => re.test(x)); return k == null ? null : !!f[k]; };
  return {
    siteupload: look(/upload|contributor/i), bulkimport: look(/bulk|import/i), dimse: look(/dimse|dicom.?(receive|web|scp)|c.?store/i),
    readerws: look(/reader|task/i), sso: cfg?.auth ? Object.keys(cfg.auth).some((k) => /saml|oidc|sso/i.test(k)) : look(/sso|saml/i),
  };
}

// ---------- writes ----------
const ACCESS_TO_GROUP = { admin: 'admin', studyadmin: 'admin', dm: 'rw', engineer: 'rw', compliance: 'ro', reader: null };

export async function createGroup(api, { _id, label }) {
  await api('POST', '/api/groups', undefined, { _id, label });
  note(`created group ${_id}`);
}

// Adds a person who already has a site account to the group. The extension host blocks POST /api/users
// (probed on r6nvg8, 2026-12-10), so new accounts are made in Core › Admin › Users; we report those back.
// Readers get no group access: they get project roles later.
export class NotOnSite extends Error {}
export async function addPerson(api, { email, access, group, permStyle: style, roles, users }) {
  const known = (users || []).some((u) => [u._id, u.email].map((x) => String(x || '').toLowerCase()).includes(email.toLowerCase()));
  if (!known) throw new NotOnSite(email);
  const ga = ACCESS_TO_GROUP[access];
  if (!group || !ga) return 'no-group-access';
  if (style === 'roles') {
    const want = { admin: /admin/i, rw: /read.?write|editor/i, ro: /read.?only|viewer/i }[ga];
    const role = (roles || []).find((r) => want.test(r.label || r.name || ''));
    await api('POST', `/api/groups/${group}/permissions`, undefined, { _id: email, role_ids: role ? [role._id] : [] });
  } else await api('POST', `/api/groups/${group}/permissions`, undefined, { _id: email, access: ga });
  return 'added';
}

export async function addGroupTags(api, group, tags, existing = []) {
  const out = [];
  for (const t of tags) {
    if (existing.includes(t)) continue;
    await api('POST', `/api/groups/${group}/tags`, undefined, { value: t }); out.push(t);
  }
  return out;
}

// Test project: a project in the group, tagged test-data. Gears and rules are added by applySetup.
export async function createTestProject(api, { group, label }) {
  const r = await api('POST', '/api/projects', undefined, { group, label, description: 'Created by Admin Console setup. Synthetic or test data only. Safe to delete.' });
  const pid = r?._id || r;
  await soft(api('POST', `/api/projects/${pid}/tags`, undefined, { value: 'test-data' }), 'tag test project', null);
  note(`test project ${pid} in ${group}`);
  return { _id: pid };
}

// Write-access probe: invalid bodies, so the server rejects without changing anything. "BLOCKED by host" means
// the Flywheel extension host refused the call before it reached the API.
export async function probeWrites(ext) {
  const probes = [
    ['POST', '/api/groups', {}], ['POST', '/api/users', {}], ['POST', '/api/groups/zz-ac-probe/permissions', {}],
    ['POST', '/api/groups/zz-ac-probe/tags', {}], ['POST', '/api/projects', {}], ['POST', '/api/projects/000000000000000000000000/rules', {}],
    ['PUT', '/api/site/settings', { __ac_probe_invalid__: true }],
  ];
  DIAG.probes = [];
  for (const [m, p, b] of probes) {
    let res;
    try { await timeout(ext.apiRequest(m, p, undefined, b), 15000, p); res = 'allowed (accepted?)'; }
    catch (e) { const msg = errText(e); res = /not allowed/i.test(msg) ? 'BLOCKED by host' : `allowed (server: ${msg.slice(0, 70)})`; }
    DIAG.probes.push(`${m} ${p} → ${res}`); note(`probe ${m} ${p} → ${res}`);
  }
  return DIAG.probes;
}

// ---------- applying the setup to a project: install missing gears, gear rules, project info ----------
export const EXCHANGE_URL = 'https://gitlab.com/api/v4/projects/flywheel-io%2Fscientific-solutions%2Fgears%2Fgear-exchange/repository/files/exchange.json/raw?ref=gh-pages-json';
export async function fetchExchange() {
  const rec = { method: 'GET', path: 'gitlab.com …/gear-exchange exchange.json', status: '…', ms: 0 }; DIAG.calls.push(rec); const t0 = performance.now();
  try {
    const r = await timeout(fetch(EXCHANGE_URL), 20000, 'Gear Exchange catalog');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json(); rec.status = 'OK'; rec.ms = Math.round(performance.now() - t0);
    const out = {};
    for (const g of d) { const v = g.filter((x) => x.latest)[0] || g[0]; out[v.name] = { name: v.name, version: v.version, exchange_path: v['exchange-path'], category: v.custom?.['gear-builder']?.category }; }
    return out;
  } catch (e) { rec.status = 'ERR'; rec.error = errText(e); throw e; }
}

import INSTALLER_PY from '../installer/gd_gear_installer.py';
export const INSTALLER_NAME = 'admin-console-gear-installer.py';
function upload(ext, pid, name, text, type) {
  return new Promise((res, rej) => {
    const o = ext.uploadFile({ container_type: 'project', _id: pid }, new File([text], name, { type }), { filename: name });
    note(`upload ${name} → project ${pid}`);
    const sub = o.subscribe({ next: (e) => { if (e && e.type === 'response') res(e); }, error: rej, complete: () => res() });
    setTimeout(() => { try { sub.unsubscribe(); } catch (e) {} rej(new Error(`Upload of ${name} timed out`)); }, 60000);
  });
}
const vnum = (v) => String(v).split(/[._-]/).map((x) => parseInt(x, 10) || 0);
const newest = (docs) => [...docs].sort((a, b) => { const x = vnum(a.version), y = vnum(b.version); for (let i = 0; i < 5; i++) if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0); return 0; })[0];

// One File Curator job installs every missing Exchange gear (the host blocks POST /api/gears; see installer/).
export async function installGears(ext, api, { pid, gears, installed, by, onStatus = () => {} }) {
  const curator = newest(installed.filter((g) => g.name === 'file-curator'));
  if (!curator) throw new Error('File Curator is not installed on this site, so gears cannot be installed from the app. Install them from Gear Exchange.');
  const req = `admin-console-install-${Date.now()}.json`;
  await upload(ext, pid, INSTALLER_NAME, INSTALLER_PY, 'text/x-python');
  await upload(ext, pid, req, JSON.stringify({ requested_by: by, requested_at: new Date().toISOString(), install: gears.map((g) => ({ name: g.name, version: g.version, exchange_path: g.exchange_path, category: g.category || undefined })) }, null, 2), 'application/json');
  onStatus(`Starting File Curator ${curator.version} to install ${gears.length} gear${gears.length === 1 ? '' : 's'}...`);
  const jobId = await ext.addJob({ gear_id: curator._id, config: {}, tags: ['admin-console-install'],
    inputs: { curator: { type: 'project', id: pid, name: INSTALLER_NAME }, 'file-input': { type: 'project', id: pid, name: req } } });
  note(`install job ${jobId}: ${gears.map((g) => g.name).join(', ')}`);
  const t0 = Date.now(); let job;
  for (;;) {
    await new Promise((r) => setTimeout(r, 4000));
    job = await api('GET', `/api/jobs/${jobId}`);
    onStatus(`Installing gears: job ${job.state} (${Math.round((Date.now() - t0) / 1000)} s)`);
    if (['complete', 'failed', 'cancelled'].includes(job.state)) break;
    if (Date.now() - t0 > 15 * 60000) throw new Error(`Install job ${jobId} is still ${job.state} after 15 minutes. Check Jobs Log.`);
  }
  let result = null;
  try { result = ((await api('GET', `/api/projects/${pid}`)).files || []).find((f) => f.name === req)?.info?.gear_discovery_install || null; } catch (e) {}
  if (job.state !== 'complete') throw new Error(`Gear install job ${jobId} ${job.state}. See Jobs Log.`);
  return { jobId, results: result?.results || [] };
}

// The rule for one catalog gear, matching the site standard (acquisition files only, medium priority).
// Core's rule schema varies by release, so try the full rule first, then narrower-schema variants that
// never widen what triggers it more than dropping the acquisition-only and modality conditions.
function ruleFor(c, doc, variant = 0, roleId) {
  const k = (t) => ({ type: t[0], value: t[1], regex: !!t[2] });
  const all = c.rule.all.map(k); const any = (c.rule.any || []).map(k);
  const base = { name: `${c.label} (Admin Console)`, gear_id: doc._id, not: [], auto_update: !!c.rule.auto_update, priority: 'medium', fixed_inputs: [], ...(roleId ? { role_id: roleId } : {}) };
  if (variant === 0) return { ...base, all: [k(['file.parent_ref.type', 'acquisition']), ...all], any };
  if (variant === 1) return { ...base, all, any };
  return { ...base, all: [...all, ...(any.length === 1 ? any : [])], any: [] };
}
export const RULE_VARIANTS = ['acquisition files only', 'any container', 'modality as a single condition'];
export const errDetail = (e) => { try { return JSON.stringify(e, Object.getOwnPropertyNames(e || {}).filter((k) => k !== 'stack')).slice(0, 500); } catch (x) { return String(e); } };

async function postRule(api, pid, c, doc, roleId) {
  let last;
  for (let v = 0; v < RULE_VARIANTS.length; v++) {
    const body = ruleFor(c, doc, v, roleId);
    try { const r = await api('POST', `/api/projects/${pid}/rules`, undefined, body); if (v) note(`rule ${c.label}: saved as "${RULE_VARIANTS[v]}" after variant ${v - 1} was refused`); return { id: r?._id || r, variant: v }; }
    catch (e) { last = e; note(`rule ${c.label} variant ${v} refused: ${errText(e)} · detail ${errDetail(e)} · sent ${JSON.stringify(body)}`); if (!/422|400/.test(errText(e) + errDetail(e))) break; }
  }
  throw last;
}

// Idempotent: installs missing Exchange gears, then makes sure each picked gear has an enabled rule in the project.
export async function applySetup(ext, api, { pid, picks, catalog, installed, by, onStep = () => {} }) {
  const report = { installed: [], rules: [], enabled: [], skipped: [] };
  const byName = (n) => newest(installed.filter((g) => g.name === n));
  const chosen = catalog.filter((c) => picks.includes(c.k));
  let missing = chosen.filter((c) => !byName(c.name));
  if (missing.length) {
    onStep('install', 'running');
    const ex = await fetchExchange().catch(() => ({}));
    const canInstall = missing.filter((c) => ex[c.name]);
    missing.filter((c) => !ex[c.name]).forEach((c) => report.skipped.push([c.label, 'not in the Gear Exchange, so it has to be installed by hand']));
    if (canInstall.length) {
      const r = await installGears(ext, api, { pid, gears: canInstall.map((c) => ex[c.name]), installed, by, onStatus: (m) => onStep('install', 'running', m) });
      r.results.filter((x) => x.status === 'failed').forEach((x) => note(`install ${x.name || ''} failed: ${x.error || ''}`));
      const fresh = rows(await api('GET', '/api/gears')).map((g) => ({ _id: g._id, name: g.gear?.name, version: g.gear?.version }));
      installed.splice(0, installed.length, ...fresh);
      canInstall.forEach((c) => { if (byName(c.name)) report.installed.push(c.label); else report.skipped.push([c.label, 'install did not finish (see Jobs Log)']); });
    }
    onStep('install', 'done');
  }
  onStep('rules', 'running');
  const have = rows(await api('GET', `/api/projects/${pid}/rules`));
  // Core needs the role a rule's jobs run as (site standard: read-only). Copy it from an existing rule, else look it up.
  let roleId = have.find((r) => r.role_id)?.role_id;
  if (!roleId) roleId = rows(await api('GET', '/api/roles').catch(() => [])).find((r) => /read.?only/i.test(r.label || r.name || ''))?._id;
  note(`rules: ${have.length} existing (keys ${Object.keys(have[0] || {}).join(',')}), run-as role ${roleId || 'none found'}`);
  for (const c of chosen) {
    const doc = byName(c.name); if (!doc) continue;
    if (!c.rule) { report.skipped.push([c.label, c.ruleNote || 'runs on demand, no rule']); continue; }
    const ex = have.find((r) => r.gear_id === doc._id || r.name === `${c.label} (Admin Console)` || installed.find((g) => g._id === r.gear_id)?.name === c.name);
    try {
      let id = ex?._id;
      if (!ex) { const r = await postRule(api, pid, c, doc, roleId); id = r.id; report.rules.push(c.label); if (r.variant) report.widened = [...(report.widened || []), [c.label, RULE_VARIANTS[r.variant]]]; }
      if (!ex || ex.disabled) { await api('PUT', `/api/projects/${pid}/rules/${id}`, undefined, { disabled: false }); report.enabled.push(c.label); }
    } catch (e) {
      report.skipped.push([c.label, 'rule failed: ' + errText(e).slice(0, 160)]);
      note(`rule ${c.label} failed: ${errText(e)}`);
      if (!report.sample && have[0]) { report.sample = true; note('existing rule shape: ' + JSON.stringify(have[0]).slice(0, 600)); }
    }
  }
  onStep('rules', 'done');
  note(`apply setup to ${pid}: installed ${report.installed.length}, rules ${report.rules.length}, enabled ${report.enabled.length}, skipped ${report.skipped.length}`);
  return report;
}

export async function writeProjectSetup(api, pid, summary) {
  await api('POST', `/api/projects/${pid}/info`, undefined, { set: { admin_console_setup: summary } }).catch((e) => note('project info: ' + errText(e)));
}
