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
export const errText = (e) => String(e?.message || e?.detail || e?.reason || e);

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
  const gears = GEAR_CATALOG.filter((c) => byName[c.name]).map((c) => ({ k: c.k, who: 'Set in Core', rules: false, live: byName[c.name] }));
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

// Test project: project in the group, tagged test-data, plus a rule for each picked gear that is installed.
// Rule conditions are the simplest safe ones (file type), not the full standard chain (verify per gear).
const RULE_WHEN = { fmi: ['file.type', 'dicom'], classifier: ['file.type', 'dicom'], thumbs: ['file.type', 'dicom'], dicomqc: ['file.type', 'dicom'], dcm2niix: ['file.type', 'dicom'], totalseg: ['file.type', 'nifti'] };
export async function createTestProject(api, { group, label, gears }) {
  const r = await api('POST', '/api/projects', undefined, { group, label, description: 'Created by Admin Console setup. Synthetic or test data only. Safe to delete.' });
  const pid = r?._id || r;
  await soft(api('POST', `/api/projects/${pid}/tags`, undefined, { value: 'test-data' }), 'tag test project', null);
  const made = [];
  for (const g of gears) {
    const when = RULE_WHEN[g.k]; if (!g.live || !when) continue;
    try {
      await api('POST', `/api/projects/${pid}/rules`, undefined, { name: `${GEAR_CATALOG.find((c) => c.k === g.k).label} (Admin Console)`, gear_id: g.live._id,
        all: [{ type: when[0], value: when[1], regex: false }], any: [], not: [], disabled: false, auto_update: false });
      made.push(g.k);
    } catch (e) { note(`rule for ${g.k}: ${errText(e)}`); }
  }
  note(`test project ${pid} in ${group}: ${made.length} rules`);
  return { _id: pid, rules: made };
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
