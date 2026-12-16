import { FermiView } from './fermi.jsx';
import { connect, makeApi, loadLive, createGroup, addPerson, NotOnSite, addGroupTags, createTestProject, applySetup, writeProjectSetup, probeWrites, DIAG, note, errText } from './live.js';
import { ME, SITE, STEPS, PHASES, OWNERS, TEMPLATES, ACCESS, INGEST, MODALITIES, FILETYPES, TAS, STORAGE_PROVIDERS, DEID_TEMPLATES, DEID_FIELDS, DEID_ACTIONS, GEAR_CATALOG, GEAR_JOBS, APP_CATALOG, FEATURES, USAGE, TAG_SUGGESTIONS, makeState } from './data.js';

const V = window.FlywheelVisionDesignSystem_6c883d;
const { Navbar, NavbarHeader, NavbarItem, NavbarDivider, NavbarSpacer, IconButton, Button, Tag, Typography, TextInput, TextArea, Select, SelectItem, Table, PanelLayout, AlertPanel, Dialog, Tooltip, Switch, Checkbox, ContextLayout, Snackbar, SnackbarContainer, ProgressBar, ProgressSpinner, Icon, Avatar, ContainedRadio, ContainedRadioGroup, DropdownMenu, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } = V;
const { useState, useEffect, useMemo, useRef } = React;
// Live mode: set at boot when the app runs inside Flywheel. LIVE = { ext, api, user, data, host }.
let LIVE = null;
const siteOrigin = () => { try { const a = location.ancestorOrigins; if (a && a.length) return a[a.length - 1]; } catch (e) {} try { return new URL(document.referrer).origin; } catch (e) {} return 'https://' + SITE.host; };
// Setup answers that Flywheel has no API for yet (use case, data, ways in, skipped/assigned steps, simulated steps)
// are kept per site in this browser, so the page remembers where you were. Live data always comes from the API.
const PROGRESS_KEYS = ['gearPicks', 'pendingPeople', 'template', 'data', 'ingest', 'skipped', 'assigned', 'storages', 'profiles', 'devices', 'apps', 'report', 'ticket', 'ticketLater', 'testProject', 'peopleLater', 'storageLater', 'scannersLater', 'fermiBurned', 'support', 'setupGroup', 'gearPrefs'];
const progressKey = () => 'admin-console-progress:' + (LIVE?.host || 'demo');
const loadProgress = () => { try { return JSON.parse(localStorage.getItem(progressKey()) || '{}'); } catch (e) { return {}; } };
const saveProgress = (s) => { try { localStorage.setItem(progressKey(), JSON.stringify(Object.fromEntries(PROGRESS_KEYS.map((k) => [k, s[k]])))); } catch (e) {} };
function liveState(d, prog = loadProgress()) {
  const base = makeState('new');
  const gearPrefs = prog.gearPrefs || {};
  return { ...base, ...prog, groups: d.groups, users: d.users, tags: d.tags, features: { ...base.features, ...Object.fromEntries(Object.entries(d.features).filter(([, v]) => v != null)) },
    gears: [...d.gears, ...(prog.gearPicks || Object.keys(prog.gearPrefs || {})).filter((k) => !d.gears.some((g) => g.k === k)).map((k) => ({ k, who: 'Admins And Data Managers', rules: true, pending: true }))].map((g) => ({ ...g, ...(gearPrefs[g.k] || {}) })), skipped: prog.skipped || {}, assigned: prog.assigned || {}, support: prog.support || {}, live: true };
}

const APP = { name: 'Admin Console', version: __VERSION__, built: __BUILT__, commit: __COMMIT__ };
const MAP_URL = 'https://claude.ai/artifact/8YHya8i4PijhYDTTPwRKfR';
const mono = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 };
const byK = (k) => STEPS.find((s) => s.k === k);
const userName = (u) => (u.firstname ? `${u.firstname} ${u.lastname || ''}`.trim() : u._id);
const MARK = '<svg width="18" height="25" aria-hidden="true" focusable="false" viewBox="0 0.96 32.99 46.56" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ac-mk-g" x1="-7.4693" y1="57.9118" x2="30.0091" y2="-3.85681" gradientUnits="userSpaceOnUse"><stop stop-color="#093AF6"/><stop offset="0.5" stop-color="#1B68FA"/><stop offset="0.92" stop-color="#B080FC"/></linearGradient></defs><path fill="url(#ac-mk-g)" d="M32.9225 1.91002C32.8498 1.72615 32.7415 1.55848 32.6038 1.41666C32.4661 1.27483 32.3017 1.16166 32.12 1.08365C31.9384 1.00564 31.7431 0.96434 31.5454 0.96213C31.3477 0.95992 31.1516 0.996841 30.9682 1.07077L0.94715 13.12C0.668216 13.2303 0.428831 13.4219 0.259971 13.6699C0.0911111 13.9178 0.000547914 14.2107 5.80593e-09 14.5107L5.80592e-09 23.7424C-1.68405e-05 23.9315 0.0366271 24.1188 0.107903 24.2939C0.257207 24.6632 0.546314 24.9586 0.912307 25.1157C1.2783 25.2729 1.69156 25.2792 2.06215 25.1332L32.0353 13.1439C32.3142 13.0335 32.5536 12.842 32.7224 12.594C32.8913 12.3461 32.9819 12.0532 32.9824 11.7532V2.46152C32.999 2.27553 32.9786 2.08809 32.9225 1.91002ZM26.772 18.599L0.94715 28.8618C0.668216 28.9722 0.428831 29.1638 0.259971 29.4117C0.0911111 29.6597 0.000547914 29.9526 5.80592e-09 30.2526V42.3257C0.00152663 42.6192 0.0885133 42.9059 0.25033 43.1508C0.412147 43.3956 0.641785 43.588 0.911182 43.7045L9.59139 47.3972C9.77652 47.4783 9.97676 47.5192 10.1789 47.5171C10.3767 47.5187 10.5728 47.4811 10.7561 47.4065C10.9393 47.3319 11.1059 47.2217 11.2463 47.0824C11.3868 46.9431 11.4982 46.7773 11.5743 46.5947C11.6504 46.4121 11.6895 46.2163 11.6895 46.0184V37.9856C11.6901 37.6857 11.7806 37.3927 11.9495 37.1448C12.1183 36.8968 12.3577 36.7053 12.6367 36.5949L27.863 30.6003C28.139 30.4827 28.3735 30.2851 28.5359 30.0329C28.6983 29.7806 28.7814 29.4855 28.7742 29.1855V20.0018C28.7742 19.8088 28.7376 19.6176 28.6663 19.4383C28.5194 19.0814 28.2404 18.7949 27.8875 18.6386C27.5346 18.4823 27.135 18.4681 26.772 18.599Z"/></svg>';

// ---------- setup status, derived from site state (never stored) ----------
function stepStatus(s, k) {
  if (s.skipped[k]) return 'skipped';
  const done = {
    people: s.groups.length > 0 && (s.users.length > 1 || !!s.peopleLater),
    ingest: !!s.ingest && (!s.ingest.includes('cloud') || s.storages.some((x) => x.test === 'ok') || !!s.storageLater),
    deid: s.profiles.some((p) => p.signed && p.scope.length),
    scanners: s.devices.some((d) => d.test === 'ok'),
    gears: s.gears.length > 0,
    apps: s.apps.length > 0,
    usage: !!s.report,
  }[k];
  if (done) return 'done';
  if (k === 'deid' && s.profiles.length) return 'waiting';
  if (k === 'ingest' && s.ingest) return 'waiting';
  if (s.assigned[k]) return 'assigned';
  if (k === 'scanners' && !s.features.dimse && s.support.dimse === 'requested') return 'waiting';
  return 'todo';
}
// Site feature checks: which features the current choices need, and whether each is on.
function featureNeed(s, f) {
  if (f.optional) return 'Optional';
  if (f.for) return (s.ingest?.includes(f.for) || (f.for === 'scanner' && s.scannersLater)) && !(f.for === 'scanner' && s.skipped.scanners && !s.scannersLater) ? `For ${INGEST.find((m) => m.k === f.for).title}` : null;
  if (f.forApp) return s.apps.some((a) => a.k === f.forApp) || (!s.apps.length && (ucOf(s)?.apps || []).includes(f.forApp)) ? `For the ${APP_CATALOG.find((a) => a.k === f.forApp).name} app` : null;
  return null;
}
const featureState = (s, f) => s.features[f.k] ? 'on' : s.support[f.k] === 'requested' ? 'requested' : 'off';
const offNeeded = (s) => FEATURES.filter((f) => !f.optional && featureNeed(s, f) && featureState(s, f) === 'off');
const featureFor = (k) => FEATURES.find((f) => f.for === k || f.forApp === k);
function OffTag({ site, k }) {
  const f = featureFor(k); if (!f) return null;
  const st = featureState(site, f);
  return st === 'on' ? null : st === 'requested' ? <Tag title={`${f.title}: Requested`} color="orange" icon="clock-history" /> : <Tag title="Off On This Site" color="orange" icon="warning" />;
}

function SiteFeaturesCard({ site, setSite, toast, openTicket, all }) {
  const [checked, setChecked] = useState('just now');
  const rows = FEATURES.filter((f) => featureNeed(site, f));
  const off = offNeeded(site);
  return <Card title="Site Features" sub={<>Checked {checked} · <span style={mono}>GET /api/config</span> {LIVE ? '(live; flag names to confirm)' : '(demo)'}</>} actions={<Button size="small" variant="ghost" color="slate" startIcon="refresh" onClick={() => { setChecked('just now'); toast(`Checked ${rows.length} features: ${off.length ? off.length + ' off' : 'all on'}`); }}>Re-Check</Button>}>
    <div className="ac-col" style={{ gap: 12 }}>
      {rows.map((f) => { const st = featureState(site, f); return (
        <div key={f.k} className="ac-sup">
          <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 13 }}>{f.title}</b><Typography variant="p4" color="muted">{f.optional ? '' : `${featureNeed(site, f)}. `}{st === 'off' && !f.optional ? `Off on this site; Flywheel Support turns it on, usually ${f.days}.` : f.what}</Typography></div>
          {st === 'on' ? <Tag title="On" color="green" icon="done-check" /> : st === 'requested' ? <Tag title={`In ${site.ticket?.id || 'Ticket'}`} color="orange" icon="clock-history" /> : <Tag title={f.optional ? 'Off' : 'Needs Turning On'} color={f.optional ? 'slate' : 'orange'} />}
        </div>); })}
      {!site.ticket && <div className="ac-tip" style={{ marginTop: 0 }}><Icon name="information-circle" color="slate" size="small" decorative /><span>{off.length ? `Keep going: everything else works now. At the end you send Flywheel Support one next-steps ticket to turn ${off.length === 1 ? 'this' : 'these'} on.` : 'Everything your choices need is on.'}</span></div>}
      {!site.ticket && <div className="ac-row"><Button size="small" variant={all ? 'solid' : 'outlined'} startIcon="email" onClick={openTicket}>{all ? 'Review And Send Ticket' : 'Send Ticket Early'}</Button></div>}
      {site.ticket && <div className="ac-sup"><Icon name="email" color="primary" size="small" decorative /><div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>Ticket {site.ticket.id} {site.ticket.status === 'Done' ? 'closed' : 'sent'}</b><Typography variant="p4" color="muted">{site.ticket.status === 'Done' ? `Flywheel Support turned on ${site.ticket.items.length} features.` : `Sent ${site.ticket.at}. Support usually replies within 1 business day.`}</Typography></div></div>}
    </div>
  </Card>;
}

function TicketDialog({ site, onClose, send }) {
  const off = offNeeded(site);
  const [sso, setSso] = useState(false);
  const [note, setNote] = useState('');
  const open = STEPS.filter((s) => !['done', 'skipped'].includes(stepStatus(site, s.k)));
  const items = [...off, ...(sso ? [FEATURES.find((f) => f.k === 'sso')] : [])];
  const contacts = [ME._id, ...Object.values(site.assigned)].filter((v, i, a) => v && a.indexOf(v) === i);
  const uc = ucOf(site);
  const subject = `${SITE.name}: next steps after setup${items.length ? ` (turn on ${items.map((f) => f.title.replace(/ \(.*\)/, '')).join(', ')})` : ''}`;
  return <Dialog open title="Next Steps For Flywheel Support" icon="email" width="large" onClose={onClose}
    actions={<><Button variant="ghost" color="slate" onClick={onClose}>Not Now</Button><Button startIcon="email" onClick={() => send(items)}>Send To Flywheel Support</Button></>}>
    <div className="ac-col">
      <Typography variant="p4" color="muted">One ticket with everything Support needs to finish your site. Review it, add a note, and send.</Typography>
      <div className="ac-ticket">
        <div className="ac-tk-h"><span>To</span><b>Flywheel Support</b></div>
        <div className="ac-tk-h"><span>Subject</span><b>{subject}</b></div>
        <div className="ac-tk-h"><span>Site</span><b>{SITE.host}{uc ? ` · ${uc.title}` : ''}{site.data && dataSummary(site.data) ? ` · ${dataSummary(site.data)}` : ''}</b></div>
      </div>
      <Typography variant="h5">Please Turn On</Typography>
      {items.length ? <Table rowKey="k" dense rows={items} columns={[{ key: 'title', header: 'Feature' }, { key: 'why', header: 'Why We Need It', render: (f) => featureNeed(site, f) }, { key: 'flag', header: 'Site Check', render: (f) => <span style={mono}>{f.flag}: off</span> }, { key: 'days', header: 'Usually' }]} />
        : <Typography variant="p4" color="muted">Nothing to turn on: every feature your choices need is already on.</Typography>}
      <Checkbox title="Also ask about single sign-on (SAML or OIDC)" checked={sso} onChange={setSso} />
      {open.length > 0 && <><Typography variant="h5">Still Open On Our Side</Typography>
        <ul className="ac-ul">{open.map((st) => <li key={st.k}><b>{st.short}</b>{site.assigned[st.k] ? `: assigned to ${site.assigned[st.k]}` : ': not started'}</li>)}</ul></>}
      <Typography variant="h5">Contacts</Typography>
      <Typography variant="p4" color="muted">{contacts.join(', ')}</Typography>
      <Field label="Note For Support (Optional)"><TextArea name="note" rows={2} fullWidth placeholder="e.g. first scans arrive 15 January" value={note} onChange={(e) => setNote(e?.target ? e.target.value : e)} /></Field>
      <div className="ac-tip" style={{ marginTop: 0 }}><Icon name="information-circle" color="slate" size="small" decorative /><span>Demo: nothing is sent. The live app would file this through Flywheel's support portal (route to confirm with Support).</span></div>
    </div>
  </Dialog>;
}

function stepSummary(s, k, mine) {
  const st = stepStatus(s, k);
  if (mine && st === 'assigned') return `Dan assigned this to you. ${byK(k).why}`;
  if (st === 'skipped' && k === 'scanners' && s.scannersLater) return `Skipped for now. Add devices ${s.features.dimse ? 'any time' : 'once Flywheel Support turns on DICOM receive (it\'s in your next-steps ticket)'}.`;
  if (st === 'skipped' && k === 'scanners' && s.ingest && !s.ingest.includes('scanner')) return 'Not needed: you didn\'t choose Direct From Scanner Or PACS. Change that under Data In to add it.';
  if (st === 'skipped') return (ucOf(s)?.skip || []).includes(k) ? `Usually not needed for ${/^[AEIOU]/.test(ucOf(s).title) ? 'an' : 'a'} ${ucOf(s).title.replace('AI', '§').toLowerCase().replace('§', 'AI')} site, so it starts skipped. Set it up any time.` : 'Skipped for now. You can come back any time.';
  if (st === 'assigned') return `Assigned to ${s.assigned[k]}. They get their own setup page when they sign in.`;
  if (k === 'people' && st === 'done' && s.users.length <= 1) return `Group ${s.groups.map((g) => g.label).join(', ')} created. No one invited yet: add people any time from People And Access.`;
  if (k === 'people' && st === 'done') { const inv = s.users.filter((u) => u.status === 'invited').length; return `${s.groups.length} group${s.groups.length > 1 ? 's' : ''} (${s.groups.map((g) => g.label).join(', ')}), ${s.users.length - 1} people added${inv ? `, ${inv} still to accept` : ''}.`; }
  if (k === 'ingest' && s.ingest) { const names = INGEST.filter((m) => s.ingest.includes(m.k)).map((m) => m.title.replace(' In The Browser', '').replace(' Or Scripts', '')).join(', '); return st === 'done' ? `${names}.${s.storages.length ? ` Bucket connected: ${s.storages.map((x) => x.label).join(', ')}.` : s.storageLater ? ' Bucket: later. Testing with local files first.' : ''}` : `${names}. Bulk import chosen: connect your bucket to finish.`; }
  if (k === 'deid' && st === 'done') return `${s.profiles.filter((p) => p.signed).length} profile signed and applied: ${s.profiles[0].label} v${s.profiles[0].version}.`;
  if (k === 'deid' && st === 'waiting') return `Draft "${s.profiles[0].label}" is waiting for Compliance sign-off.`;
  if (k === 'scanners' && st === 'done') return `${s.devices.length} devices sending, each tested end to end.`;
  if (k === 'scanners' && st === 'waiting') return 'DICOM receive requested from Flywheel Support. You can add devices now; they connect once it is on.';
  if (k === 'gears' && st === 'done') return `${s.gears.length} gears installed with standard rules for new projects${(s.tags || []).length ? `, ${s.tags.length} workflow tags` : ''}.`;
  if (k === 'apps' && st === 'done') return `${s.apps.length} apps on, each shown only to the roles you chose.`;
  if (k === 'usage' && st === 'done') return `${s.report.every} report to ${s.report.to.length} people.`;
  return null;
}
const STATUS_TAG = {
  done: <Tag title="Done" color="green" icon="done-check" />,
  waiting: <Tag title="Waiting" color="orange" icon="clock-history" />,
  assigned: <Tag title="Assigned" color="secondary" icon="user-checked" />,
  skipped: <Tag title="Skipped" color="slate" />,
  todo: null,
};

function useHashRoute() {
  const get = () => location.hash.replace(/^#\/?/, '') || 'start';
  const [r, setR] = useState(get());
  useEffect(() => { const f = () => setR(get()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return [r, (x) => { location.hash = '/' + x; }];
}

// ---------- building blocks ----------
function Card({ title, sub, actions, children, pad = true, className = '' }) {
  return (
    <div className={'ac-card ' + className}>
      {title && <div className="ac-card-h"><div><Typography variant="h4">{title}</Typography>{sub && <Typography variant="p4" color="muted">{sub}</Typography>}</div><div className="ac-row">{actions}</div></div>}
      <div className={pad ? 'ac-card-b' : ''}>{children}</div>
    </div>
  );
}
function OwnerTag({ k }) { const o = OWNERS[k]; return <Tag title={o.title} color={o.color} icon={o.icon} />; }
function Stat({ label, value, sub, icon }) {
  return <div className="ac-stat"><div className="ac-row" style={{ justifyContent: 'space-between' }}><Typography variant="h5" color="muted">{label}</Typography><Icon name={icon} color="primary" size="small" decorative /></div><div className="ac-stat-v">{value}</div><Typography variant="p4" color="muted">{sub}</Typography></div>;
}
function Field({ label, hint, children }) {
  return <label className="ac-field"><span className="ac-field-l">{label}</span>{children}{hint && <span className="ac-field-h">{hint}</span>}</label>;
}
function Checks({ items, onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => { if (n < items.length) { const t = setTimeout(() => setN(n + 1), 700); return () => clearTimeout(t); } onDone && onDone(); }, [n]);
  return (
    <div className="ac-checks">
      {items.map((it, i) => (
        <div key={i} className="ac-check">
          {i < n ? <Icon name="done-check" color="green" size="small" decorative /> : i === n ? <ProgressSpinner size="small" /> : <Icon name="circle" color="slate" size="small" decorative />}
          <span style={{ color: i <= n ? 'var(--typography-base)' : 'var(--typography-light)' }}>{it}</span>
        </div>
      ))}
    </div>
  );
}

// ---------- generic wizard dialog ----------
function Wizard({ title, icon, steps, finishLabel = 'Finish', onClose, onFinish, skip }) {
  const [i, setI] = useState(0);
  const st = steps[i];
  const last = i === steps.length - 1;
  return (
    <Dialog open title={title} icon={icon} width="large" onClose={onClose}
      actions={<>
        {(st.skip || skip) && <Button variant="outlined" color="slate" onClick={(st.skip || skip).onClick}>{(st.skip || skip).label}</Button>}
        <Button variant="ghost" color="slate" onClick={onClose}>Cancel</Button>
        {i > 0 && <Button variant="outlined" color="slate" onClick={() => setI(i - 1)}>Back</Button>}
        <Button disabled={st.valid === false} onClick={() => (last ? onFinish() : setI(i + 1))}>{last ? finishLabel : st.next || 'Next'}</Button>
      </>}>
      <div className="ac-wiz">
        <ol className="ac-wiz-steps">
          {steps.map((x, j) => (
            <li key={j} className={j === i ? 'on' : j < i ? 'past' : ''}>
              <span className="ac-wiz-n">{j < i ? <Icon name="done-check" size="small" color="contrast" decorative /> : j + 1}</span><span>{x.t}</span>
            </li>
          ))}
        </ol>
        <div className="ac-wiz-body">{st.body}</div>
      </div>
    </Dialog>
  );
}

// ---------- wizards for the seven areas ----------
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
const ucOf = (site) => TEMPLATES.find((t) => t.k === site.template);
// Gears suggested by the use case and the data answers, each with the reasons it was suggested.
function suggestGears(site) {
  const why = {};
  const add = (k, r) => { (why[k] = why[k] || []).push(r); };
  ['fmi', 'classifier', 'thumbs'].forEach((k) => add(k, 'Every site'));
  (ucOf(site)?.gears || []).forEach((k) => add(k, ucOf(site).title));
  const d = site.data || {};
  MODALITIES.filter((m) => (d.mods || []).includes(m.k)).forEach((m) => m.gears.forEach((k) => add(k, m.title)));
  FILETYPES.filter((m) => (d.files || []).includes(m.k)).forEach((m) => (m.gears || []).forEach((k) => add(k, m.title)));
  TAS.filter((m) => (d.tas || []).includes(m.k)).forEach((m) => m.gears.forEach((k) => add(k, m.title)));
  if (burnedIn(site)) ['piidetect', 'piiredact', 'dicomeditor'].forEach((k) => add(k, 'Burned-in patient details (your de-ID answer)'));
  Object.keys(why).forEach((k) => { why[k] = [...new Set(why[k])]; });
  return why;
}
const BURNED = [['yes', 'Yes', 'Some images will have patient details in the picture.'], ['unsure', 'Not Sure', 'We\'ll suggest the checks anyway; they only act when they find text.'], ['no', 'No', 'Only scans whose details are stored inside the file, like CT and MR.']];
const burnedDefault = (site) => MODALITIES.some((m) => m.burned && (site.data?.mods || []).includes(m.k)) ? 'yes' : 'unsure';
const burnedIn = (site) => site.profiles.some((p) => p.burned === 'yes' || p.burned === 'unsure');
function suggestDeid(site) {
  const d = site.data || {};
  if ([...MODALITIES, ...TAS].some((m) => m.deid === 'ophtha' && ((d.mods || []).includes(m.k) || (d.tas || []).includes(m.k)))) return 'ophtha';
  return ucOf(site)?.deid || 'basic';
}
function PeopleWizard({ site, onClose, done }) {
  const groups = site.groups;
  const [gmode, setGmode] = useState(groups.length ? groups[0]._id : 'new');
  const [gname, setGname] = useState(ucOf(site)?.group || '');
  const [gid, setGid] = useState(slug(ucOf(site)?.group || ''));
  const [gidTouched, setGidTouched] = useState(false);
  const [emails, setEmails] = useState('');
  const [access, setAccess] = useState(null); // no default role, whatever the use case
  const [roles, setRoles] = useState({});
  const list = [...new Set(emails.split(/[\s,;]+/).filter((e) => /.+@.+\..+/.test(e)))];
  const roleOf = (e) => roles[e] || access;
  const used = ACCESS.filter((x) => list.some((e) => roleOf(e) === x.k));
  const mixed = used.length > 1;
  const pickAll = (k) => { setAccess(k); setRoles({}); };
  const a = ACCESS.find((x) => x.k === access);
  const isNew = gmode === 'new';
  const g = isNew ? { _id: gid, label: gname, projects: [], isNew: true } : groups.find((x) => x._id === gmode);
  const isSiteWide = (k) => k === 'admin' || k === 'engineer';
  const siteWide = !!a && isSiteWide(a.k);
  const gidOk = /^[a-z0-9][a-z0-9-_]{1,31}$/.test(gid) && !groups.some((x) => x._id === gid);
  const projOf = (r) => isSiteWide(r.k) ? r.project : g.projects.length ? `${r.project.replace(', every project in the group', '')} on ${g.projects.join(', ')}, and new projects` : `${r.project.replace(', every project in the group', '')} on every project created in ${g.label || 'the group'}`;
  return <Wizard title="Invite People" icon="add-user" onClose={onClose} finishLabel={`${isNew ? 'Create Group And ' : ''}Send ${list.length || ''} Invite${list.length === 1 ? '' : 's'}`}
    onFinish={() => done(list.map((e) => ({ _id: e, status: 'invited', access: roleOf(e), scope: isSiteWide(roleOf(e)) ? 'Site' : g.label, source: 'Template' })), isNew ? { _id: gid, label: gname, projects: [] } : null, g?._id)}
    steps={[
      { t: 'Group', valid: !isNew || (gname.trim().length > 1 && gidOk), body: <div className="ac-col">
        <Typography variant="h4">{groups.length ? 'Which group are they joining?' : 'First, create a group'}</Typography>
        <Typography variant="p4" color="muted">Every person, study and project in Flywheel sits in a group. Most sites make one per team, sponsor or department{groups.length ? '' : ', and start with one'}.</Typography>
        <ContainedRadioGroup name="gmode" value={gmode} onChange={setGmode} className="ac-radio-grid">
          {groups.map((x) => <ContainedRadio key={x._id} value={x._id} title={x.label} description={`${x.projects.length} projects · ${site.users.filter((u) => u.scope === x.label).length} people`} />)}
          <ContainedRadio value="new" title="New Group" description="Name it after the team or sponsor that owns the work." />
        </ContainedRadioGroup>
        {isNew && <div className="ac-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <Field label="Group Name"><TextInput name="gname" value={gname} placeholder="Oncology Trials" width={300} onChange={(v) => { setGname(v); if (!gidTouched) setGid(slug(v)); }} /></Field>
          <Field label="Group ID" hint={gidOk || !gid ? 'Lowercase letters, digits and -. Used in paths and the CLI; it cannot be changed later.' : 'Use 2 to 32 lowercase letters, digits or -, not already taken.'}><TextInput name="gid" value={gid} error={!!gid && !gidOk} width={240} onChange={(v) => { setGidTouched(true); setGid(String(v).toLowerCase()); }} /></Field>
        </div>}
        {ucOf(site) && <AlertPanel severity="info" title={`Suggested for ${ucOf(site).title}`} description={ucOf(site).shape} />}
        {isNew && <Typography variant="p4" color="muted">Projects come later: study admins create them in Trial Builder. Roles you give here apply to every project the group gets.</Typography>}
      </div> },
      { t: 'Who', valid: list.length > 0, skip: { label: isNew ? 'Just Create The Group' : 'Skip Inviting For Now', onClick: () => done([], isNew ? { _id: gid, label: gname, projects: [] } : null, g?._id) }, body: <div className="ac-col">
        <Typography variant="h4">Who are you inviting to {g.label || 'the group'}?</Typography>
        <Field label="Email Addresses" hint="Paste several at once, separated by commas or new lines. You can give each person a different role on the next step.">
          <TextArea name="emails" rows={4} fullWidth placeholder="priya.n@site.example, marco.r@site.example" value={emails} onChange={(e) => setEmails(e?.target ? e.target.value : e)} />
          {site.live && (() => { const isNew = (e) => !site.users.some((u) => [u._id, u.email].map((x) => String(x || '').toLowerCase()).includes(e.toLowerCase())); const nn = list.filter(isNew);
            return <Typography variant="p4" color="muted">{list.length - nn.length} already on this site and can be added now.{nn.length ? ` ${nn.length} need a Flywheel account first (${nn.join(', ')}). This app can't create accounts, so they go on a to-add list in People And Access.` : ''}</Typography>; })()}
        </Field>
        {list.length > 0 && <div className="ac-row" style={{ flexWrap: 'wrap' }}>{list.map((e) => <Tag key={e} title={e} color="slate" icon="email" />)}</div>}
        <div className="ac-tip" style={{ marginTop: 0 }}><Icon name="information-circle" color="slate" size="small" decorative /><span>Just exploring? Use <b>{isNew ? 'Just Create The Group' : 'Skip Inviting For Now'}</b> below. You can invite people any time from People And Access.</span></div>
        <AlertPanel severity="info" title="Signing in with your hospital account?" description="Single sign-on (SAML or OIDC) is set up once by Flywheel Support. You can invite people now and switch them over later." />
      </div> },
      { t: 'Access', valid: list.length > 0 && list.every((e) => roleOf(e)), body: <div className="ac-col">
        <Typography variant="h4">What should they be able to do?</Typography>
        <Typography variant="p4" color="muted">Nothing is picked for you. Pick a role for everyone, then change anyone who needs something different. Each role sets the site, group and project roles together, so nobody ends up with a group role that grants nothing.</Typography>
        <div className="ac-row" style={{ justifyContent: 'space-between' }}><b className="ac-sub">{mixed ? 'Default Role (most people)' : `Role For ${list.length > 1 ? `All ${list.length} People` : 'This Person'}`}</b>{mixed && a && <Button variant="ghost" size="small" onClick={() => setRoles({})}>Reset Everyone To {a.title}</Button>}</div>
        <div role="radiogroup" aria-label="Access" className="ac-radio-grid">
          {ACCESS.map((x) => (
            <div key={x.k} className="ac-hov">
              <ContainedRadio group="access" value={x.k} title={x.title} description={x.desc} checked={access === x.k} onClick={() => pickAll(x.k)} />
              <Icon name="information-circle" color="slate" size="small" className="ac-hov-i" decorative />
              <div className="ac-hovcard" role="tooltip"><b>{x.title}</b><ul>{x.hover.map((h) => <li key={h}>{h}</li>)}</ul></div>
            </div>
          ))}
        </div>
        {list.length > 1 && <>
          <div className="ac-row" style={{ justifyContent: 'space-between', marginTop: 8 }}><b className="ac-sub">Per Person</b><Typography variant="p4" color="muted">{used.map((x) => `${list.filter((e) => roleOf(e) === x.k).length} ${x.title}`).join(' · ')}</Typography></div>
          <div className="ac-perperson">{list.map((e) => (
            <div key={e} className={'ac-pp' + (access && roles[e] && roles[e] !== access ? ' changed' : '')}>
              <Icon name="email" color="slate" size="small" decorative /><span className="ac-pp-e">{e}</span>
              {access && roles[e] && roles[e] !== access && <Tag title="Changed" color="primary" />}
              <Select name={'role-' + e} aria-label={'Role for ' + e} size="compact" width={210} value={roleOf(e) || ''} placeholder="Choose A Role" onChange={(v) => setRoles({ ...roles, [e]: v })}>{ACCESS.map((x) => <SelectItem key={x.k} value={x.k}>{x.title}</SelectItem>)}</Select>
            </div>))}</div>
        </>}
        {!list.every((e) => roleOf(e)) && <Typography variant="p4" color="muted">Pick a role{list.length > 1 ? ' for everyone, or one per person,' : ''} to continue.</Typography>}
        <div className="ac-tip"><Icon name="information-circle" color="slate" size="small" decorative /><span>Hover a role for what it's for. These cover most sites on day one. Finer control (custom roles, per-project permissions, staffing pools) is in People And Access once you're set up.</span></div>
      </div> },
      { t: 'Review', body: <div className="ac-col">
        <Typography variant="h4">This is what will happen</Typography>
        {isNew && <AlertPanel severity="info" title={`New group: ${gname} (${gid})`} description="Created first, with you as its admin. You can rename it later; the ID stays." />}
        {used.map((r) => { const who = list.filter((e) => roleOf(e) === r.k); const sw = isSiteWide(r.k); return <div key={r.k} className="ac-col" style={{ gap: 6 }}>
          <div className="ac-row"><Tag title={r.title} color="secondary" /><Typography variant="p4" color="muted">{who.length} {who.length === 1 ? 'person' : 'people'}: {who.join(', ')}</Typography></div>
          <Table rowKey="level" dense rows={[
            { level: 'Site', role: r.site, where: SITE.name },
            { level: 'Group', role: r.group, where: sw ? 'All groups' : g.label },
            { level: 'Project', role: projOf(r), where: sw ? 'All projects' : g.projects.length ? 'Existing and future projects' : 'Future projects (projects template)' },
          ]} columns={[{ key: 'level', header: 'Level' }, { key: 'role', header: 'Role' }, { key: 'where', header: 'Where' }]} />
        </div>; })}
        {used.some((r) => r.k === 'reader') && <AlertPanel severity="success" title="Readers are blinded" description="Readers get no group role and see only reads assigned to them, in the Reader Workspace. If someone already holds read-write on these projects you'll be asked which role wins." />}
        <Typography variant="p4" color="muted">They get an email from Flywheel. Access starts when they accept. You can change or remove it any time from People And Access, and every change is logged.</Typography>
      </div> },
    ]} />;
}

function IngestWizard({ site, onClose, done }) {
  const [pick, setPick] = useState(site.ingest || ucOf(site)?.ingest || ['dragdrop']);
  const chosen = INGEST.filter((m) => pick.includes(m.k));
  const tog = (k) => setPick(pick.includes(k) ? pick.filter((x) => x !== k) : [...pick, k]);
  return <Wizard title="How Will Data Get In?" icon="cloud-upload" onClose={onClose} finishLabel={pick.includes('cloud') && !site.storages.length ? 'Save And Connect Bucket' : 'Save'}
    onFinish={() => done(pick)}
    steps={[
      { t: 'Choose', valid: pick.length > 0, body: <div className="ac-col"><Typography variant="h4">How will data get into Flywheel?</Typography>
        <Typography variant="p4" color="muted">Pick all that apply.{ucOf(site) ? ` Pre-selected for ${ucOf(site).title}.` : ''} You can add more later.</Typography>
        <div className="ac-gearlist">{INGEST.map((m) => (
          <div key={m.k} className={'ac-gear' + (pick.includes(m.k) ? ' on' : '')} onClick={() => tog(m.k)}>
            <Checkbox aria-label={m.title} checked={pick.includes(m.k)} onChange={() => {}} />
            <Icon name={m.icon} color="primary" decorative />
            <div style={{ flex: 1, minWidth: 0 }}><b>{m.title}</b><Typography variant="p4" color="muted">{m.desc}</Typography></div>
            <OffTag site={site} k={m.k} />
          </div>))}</div></div> },
      { t: 'What We Set Up', body: <div className="ac-col"><Typography variant="h4">Here's what each choice adds</Typography>
        <Table rowKey="k" dense rows={chosen} columns={[{ key: 'title', header: 'Way In', render: (m) => <div className="ac-row"><Icon name={m.icon} color="primary" size="small" decorative /><b>{m.title}</b></div> }, { key: 'adds', header: 'What Happens' },
          { key: 'deid', header: 'De-Identified', render: (m) => m.k === 'dragdrop' ? <Tag title="Folders yes, attachments no" color="orange" /> : <Tag title="Yes" color="green" icon="done-check" /> }]} />
        {FEATURES.filter((f) => pick.includes(f.for) && featureState(site, f) === 'off').map((f) => <AlertPanel key={f.k} severity="warning" title={`${f.title} is off on this site`} description={`Keep ${INGEST.find((m) => m.k === f.for).title} selected. We add it to your next-steps ticket to Flywheel Support at the end (usually ${f.days}); everything else works now.`} />)}
        {!pick.includes('scanner') && <Typography variant="p4" color="muted">Scanners And PACS will be marked not needed. You can add it later.</Typography>}
        {pick.includes('cloud') && !site.storages.length && <AlertPanel severity="info" title="Next: connect your bucket" description={pick.length > 1 ? "Saving opens the bucket setup. Not ready? Skip it there and test with files from your laptop first; connect the bucket later from Data In." : "Saving opens the bucket setup. It is tested before it's saved."} />}</div> },
    ]} />;
}

function StorageWizard({ site, onClose, done, onSkip }) {
  const others = (site.ingest || []).filter((k) => k !== 'cloud');
  const grp = site.groups[0]?.label || 'Your first group';
  const proj = site.groups.flatMap((g) => g.projects)[0];
  const [p, setP] = useState('s3');
  const [label, setLabel] = useState('Trial Imports');
  const [bucket, setBucket] = useState('s3://northgate-trial-imports/incoming');
  const [imp, setImp] = useState(true); const [exp, setExp] = useState(false); const [mal, setMal] = useState(true);
  const [vis, setVis] = useState('group');
  const [tested, setTested] = useState(false);
  const prov = STORAGE_PROVIDERS.find((x) => x.k === p);
  return <Wizard title="Connect Cloud Storage" icon="cloud-storage-checkmark" onClose={onClose} finishLabel="Save Storage" skip={others.length ? { label: 'Skip For Now', onClick: onSkip } : null}
    onFinish={() => done({ _id: 'st' + Date.now(), label: `${label} (${prov.title.replace('Amazon ', '').replace('Google Cloud Storage', 'GCS')})`, provider: p, bucket, import: imp, export: exp, malware: mal, visibility: vis === 'site' ? 'Site' : vis === 'group' ? 'Group · ' + grp : 'Project · ' + proj, test: 'ok' })}
    steps={[
      { t: 'Provider', body: <div className="ac-col"><Typography variant="h4">Where does the data live?</Typography>
        {others.length > 0 && !site.storages.length && <AlertPanel severity="info" title="Not ready to connect a bucket? Skip for now." description={`You also chose ${INGEST.filter((m) => others.includes(m.k)).map((m) => m.title).join(' and ')}, so you can start with files on your laptop (for example, synthetic test data) and connect the bucket later from Data In.`} />}
        <ContainedRadioGroup name="prov" value={p} onChange={setP} className="ac-radio-grid">{STORAGE_PROVIDERS.map((x) => <ContainedRadio key={x.k} value={x.k} title={x.title} description={x.desc} />)}</ContainedRadioGroup></div> },
      { t: 'Location', valid: !!bucket && !!label, body: <div className="ac-col"><Typography variant="h4">{prov.title} details</Typography>
        <Field label="Name"><TextInput name="label" value={label} onChange={setLabel} width={360} /></Field>
        <Field label="Bucket And Prefix"><TextInput name="bucket" value={bucket} onChange={setBucket} fullWidth /></Field>
        <Field label="Credentials" hint="Use the role your site already trusts, or paste keys. Keys are stored encrypted and never shown again."><Select name="cred" defaultValue="role" width={360}><SelectItem value="role">Site's preconfigured IAM role</SelectItem><SelectItem value="keys">Access key and secret</SelectItem></Select></Field></div> },
      { t: 'Use', body: <div className="ac-col"><Typography variant="h4">What will this storage be used for?</Typography>
        <Switch title="Import data from it" checked={imp} onChange={setImp} />
        <Switch title="Deliver exports to it" checked={exp} onChange={setExp} />
        <Switch title="Scan imported files for malware" checked={mal} onChange={setMal} />
        <Field label="Who Can Use It"><ContainedRadioGroup name="vis" value={vis} onChange={setVis} className="ac-radio-grid">
          <ContainedRadio value="site" title="Whole Site" description="Any project can import or export." />
          <ContainedRadio value="group" title="One Group" description={`${grp} only.`} />
          {proj && <ContainedRadio value="project" title="One Project" description={`${proj} only.`} />}
        </ContainedRadioGroup></Field>
        <AlertPanel severity="warning" title="Can't be changed later" description="Who can use it and the bucket are fixed once saved. To change them you register a new storage." /></div> },
      { t: 'Test', valid: tested, next: 'Save', body: <div className="ac-col"><Typography variant="h4">Testing the connection</Typography>
        <Checks items={[`Reach ${bucket.split('/')[2] || bucket}`, 'List objects under the prefix (1,284 found)', imp ? 'Read a sample object' : 'Skip read check', exp ? 'Write and delete a test object' : 'Skip write check (export off)']} onDone={() => setTested(true)} />
        {tested && <AlertPanel severity="success" title="Connection works" description="Save to make it available for Bulk Import." />}</div> },
    ]} />;
}

function DeidWizard({ site, viewAs, onClose, done }) {
  const [tpl, setTpl] = useState(suggestDeid(site));
  const base = tpl === 'yaml' ? 'basic' : tpl;
  const init = () => Object.fromEntries(DEID_FIELDS.map((f) => [f.name, (base === 'ophtha' && (f.ophtha || f.shift)) || (base === 'shift' && f.shift) || f.basic]));
  const [acts, setActs] = useState(init);
  useEffect(() => setActs(init()), [tpl]);
  const g0 = site.groups[0]?.label;
  const [label, setLabel] = useState(`${g0 || 'Site'} ${DEID_TEMPLATES.find((d) => d.k === suggestDeid(site)).title.replace('DICOM ', '').replace('Basic + ', '')}`);
  const [scope, setScope] = useState(g0 ? { ['Group · ' + g0]: true } : { 'Site · every project': true });
  const [block, setBlock] = useState(true);
  const [reason, setReason] = useState('');
  const [otp, setOtp] = useState('');
  const [burned, setBurned] = useState(burnedDefault(site));
  const canSign = viewAs === 'compliance' || viewAs === 'admin';
  const shown = (f) => ({ keep: f.sample, remove: '(removed)', replace: f.value || 'NGT-101-0042', hash: '9f2c1a…e81', shift: /^\d{8}$/.test(f.sample) ? '20270325 (+142 days, per subject)' : '(shifted)' }[acts[f.name]]);
  return <Wizard title="New De-ID Profile" icon="protective-mask" onClose={onClose} finishLabel={viewAs === 'admin' ? 'Sign And Apply' : 'Sign And Apply'}
    onFinish={() => done({ _id: 'p' + Date.now(), label, template: tpl, version: 1, scope: Object.keys(scope).filter((k) => scope[k]), signed: { by: viewAs === 'compliance' ? 'priya.n@site.example' : ME._id, at: '2026-12-10' }, fields: DEID_FIELDS.length, block, burned })}
    steps={[
      { t: 'Start From', body: <div className="ac-col"><Typography variant="h4">Start from a proven profile</Typography>
        <Typography variant="p4" color="muted">No YAML needed. Pick the closest starting point; you can change any field next.</Typography>
        {site.data && <Typography variant="p4" color="light">Suggested from your answers: {DEID_TEMPLATES.find((d) => d.k === suggestDeid(site)).title}.</Typography>}
        <ContainedRadioGroup name="tpl" value={tpl} onChange={setTpl} className="ac-radio-grid">{DEID_TEMPLATES.map((x) => <ContainedRadio key={x.k} value={x.k} title={x.title} description={x.desc} />)}</ContainedRadioGroup>
        <Field label="Profile Name"><TextInput name="label" value={label} onChange={setLabel} width={360} /></Field></div> },
      { t: 'Burned-In Text', body: <div className="ac-col"><Typography variant="h4">Will any images have patient details burned into the picture?</Typography>
        <Typography variant="p4" color="muted">Some images carry names, dates or IDs as part of the picture itself, not in the details stored inside the file. A de-ID profile cleans the stored details only, so this text needs extra checks.</Typography>
        <div className="ac-burn">{[['Ultrasound', 'Name and date on the screen'], ['Screenshots And Secondary Captures', 'Reports and measurements saved as images'], ['Scanned Paper', 'Consent forms, requisitions'], ['Older X-Ray And Video', 'Labels printed onto the film or frame']].map(([t, d]) => <div key={t}><b>{t}</b><span>{d}</span></div>)}</div>
        {site.data?.mods?.includes('US') && <Typography variant="p4" color="light">You said this site has Ultrasound, so we picked Yes.</Typography>}
        <div role="radiogroup" aria-label="Burned-in text" className="ac-radio-grid" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>
          {BURNED.map(([k, t, d]) => <ContainedRadio key={k} group="burned" value={k} title={t} description={d} checked={burned === k} onClick={() => setBurned(k)} />)}
        </div>
        {burned !== 'no' && <AlertPanel severity="info" title="We'll suggest gears for this in the Gears step" description="A set that works together: find burned-in text, send it to a person to confirm, then black it out. Ultrasound header bars can be masked on every image automatically." />}
      </div> },
      { t: 'Fields', body: <div className="ac-col"><Typography variant="h4">What happens to each field</Typography>
        <Table rowKey="name" dense rows={DEID_FIELDS} columns={[
          { key: 'tag', header: 'Tag', render: (f) => <span style={mono}>{f.tag}</span> },
          { key: 'name', header: 'Field' },
          { key: 'act', header: 'Action', render: (f) => <Select name={'a' + f.name} size="compact" width={230} value={acts[f.name]} onChange={(v) => setActs({ ...acts, [f.name]: v })}>{DEID_ACTIONS.map(([v, t]) => <SelectItem key={v} value={v}>{t}</SelectItem>)}</Select> },
        ]} />
        <Typography variant="p4" color="muted">Plus 340 more tags handled by the profile's defaults (private tags removed, UIDs regenerated). Edit As YAML is available for experts.</Typography></div> },
      { t: 'Preview', body: <div className="ac-col"><Typography variant="h4">Preview on a sample file</Typography>
        <Typography variant="p4" color="muted">Synthetic CT header. Nothing is uploaded.</Typography>
        <Table rowKey="name" dense rows={DEID_FIELDS} columns={[
          { key: 'name', header: 'Field' },
          { key: 'sample', header: 'Before', render: (f) => <span style={{ ...mono, color: acts[f.name] === 'keep' ? 'var(--typography-base)' : 'var(--red-base, #e5484d)' }}>{f.sample}</span> },
          { key: 'after', header: 'After', render: (f) => <span style={{ ...mono, color: acts[f.name] === 'keep' ? 'var(--typography-base)' : 'var(--green-base, #30a46c)' }}>{shown(f)}</span> },
        ]} /></div> },
      { t: 'Apply To', valid: Object.values(scope).some(Boolean), body: <div className="ac-col"><Typography variant="h4">Where should it apply?</Typography>
        <div className="ac-col" style={{ gap: 8 }}>{['Site · every project', ...site.groups.map((g) => 'Group · ' + g.label)].map((x) => <Checkbox key={x} title={x} checked={!!scope[x]} onChange={(v) => setScope({ ...scope, [x]: typeof v === 'boolean' ? v : !scope[x] })} />)}</div>
        <div className="ac-grid2">
          <Card title="Covered"><ul className="ac-ul ok"><li>Drag and drop folders and Bulk Import</li><li>Scanners and PACS (DICOM Router)</li><li>Site Upload (Case Uploader)</li><li>CLI import with rule sets</li></ul></Card>
          <Card title="Not covered today"><ul className="ac-ul no"><li>Attachments and ad hoc uploads</li><li>fw upload (legacy CLI)</li><li>Moving sessions in from another project</li></ul></Card>
        </div>
        <Switch title="Block uncovered upload paths in these projects (proposed)" checked={block} onChange={setBlock} /></div> },
      { t: 'Sign', valid: canSign && !!reason && /^\d{6}$/.test(otp.replace(/\s/g, '')), body: <div className="ac-col"><Typography variant="h4">Sign to apply</Typography>
        {viewAs === 'admin' && <AlertPanel severity="info" title="Compliance usually signs this" description="You can sign as Site Admin, or close this and use Assign on the setup page to send it to Compliance / QA." />}
        <Typography variant="h5">1. What does your signature mean?</Typography>
        <div role="radiogroup" aria-label="Meaning of signature" className="ac-radio-grid" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>
          {SIGN_MEANINGS.map(([k, t, d]) => <ContainedRadio key={k} group="reason" value={k} title={t} description={d} checked={reason === k} onClick={() => setReason(k)} />)}
        </div>
        <Typography variant="h5">2. Confirm it's you</Typography>
        <div className="ac-row" style={{ alignItems: 'flex-end' }}>
          <Field label="Verification Code" hint="Six digits from your authenticator app (MFA)."><TextInput name="otp" placeholder="123 456" width={180} value={otp} onChange={(v) => setOtp(String(v).replace(/[^\d ]/g, '').slice(0, 7))} /></Field>
          <Button size="small" variant="ghost" color="slate" onClick={() => setOtp('482 915')}>Use Demo Code</Button>
        </div>
        <div className={'ac-sigprev' + (reason ? ' on' : '')}>
          <Icon name="check-mark-certificate" color={reason ? 'green' : 'slate'} decorative />
          <div><b>{reason ? `${SIGN_MEANINGS.find((m) => m[0] === reason)[1]} by ${viewAs === 'compliance' ? 'Priya Nair (Compliance / QA)' : 'Dan Admin (Site Admin)'}` : 'Pick what your signature means'}</b>
            <span>{label} · v1 · applies to {Object.keys(scope).filter((k) => scope[k]).join(', ') || 'nothing yet'} · 2026-12-10, recorded in the audit trail</span></div>
        </div>
        <Typography variant="p4" color="muted">Later edits create version 2 and need a new signature.</Typography></div> },
    ]} />;
}

const SIGN_MEANINGS = [['approve', 'Approved', 'I approve this profile for use on new data.'], ['review', 'Reviewed', 'I checked the fields and the preview. Someone else approves.'], ['author', 'Authored', 'I wrote this profile. It still needs an approver.']];
function ScannerWizard({ site, onClose, done, onSkip }) {
  const prof = site.profiles.find((p) => p.signed);
  const [label, setLabel] = useState('CT Scanner 2 (Siemens Force)');
  const [aet, setAet] = useState('NGCT02'); const [host, setHost] = useState('10.20.4.17'); const [port, setPort] = useState('104');
  const projs = site.groups.flatMap((g) => g.projects.length ? g.projects : [`${g.label} · Scanner Intake (new project)`]);
  const [proj, setProj] = useState(projs[0] || 'Scanner Intake (new project)');
  const [tested, setTested] = useState(false);
  const aetOk = /^[A-Z0-9_]{1,16}$/.test(aet);
  return <Wizard title="Add A Scanner Or PACS" icon="scanner" onClose={onClose} finishLabel="Finish" skip={{ label: 'Skip For Now', onClick: onSkip }}
    onFinish={() => done({ _id: 'd' + Date.now(), label, aet, host, port: +port, project: proj, test: 'ok', last: 'just now', studies: 1 })}
    steps={[
      { t: 'Device', valid: aetOk && !!host, body: <div className="ac-col"><Typography variant="h4">Which device is sending?</Typography>
        {!site.features.dimse && <AlertPanel severity="warning" title="DICOM receive is off on this site" description="Flywheel Support turns it on once per site; it goes in your next-steps ticket. Add the device now (it connects when receive is on), or Skip For Now and come back once it's on." />}
        <Field label="Name"><TextInput name="label" value={label} onChange={setLabel} width={360} /></Field>
        <div className="ac-row" style={{ alignItems: 'flex-start' }}>
          <Field label="AE Title" hint={aetOk ? 'Up to 16 capital letters, digits or _' : 'Use up to 16 capital letters, digits or _'}><TextInput name="aet" value={aet} error={!aetOk} onChange={(v) => setAet(String(v).toUpperCase())} width={160} /></Field>
          <Field label="Host Or IP"><TextInput name="host" value={host} onChange={setHost} width={180} /></Field>
          <Field label="Port"><TextInput name="port" value={port} onChange={setPort} width={90} /></Field>
        </div></div> },
      { t: 'Certificate', body: <div className="ac-col"><Typography variant="h4">Exchange certificates</Typography>
        <Typography variant="p4" color="muted">Give the scanner team Flywheel's certificate, and add the device's own if it uses TLS.</Typography>
        <div className="ac-row"><Button variant="outlined" startIcon="download">Download Flywheel Certificate</Button><Button variant="outlined" color="slate" startIcon="copy-item">Copy Flywheel AE Title, Host And Port</Button></div>
        <div className="ac-drop"><Icon name="upload" color="slate" decorative /><span>Drop the device certificate here (optional)</span></div></div> },
      { t: 'Route', body: <div className="ac-col"><Typography variant="h4">Where should its studies go?</Typography>
        <Field label="Study (Project)"><Select name="proj" value={proj} onChange={setProj} width={360}>{(projs.length ? projs : ['Scanner Intake (new project)']).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</Select></Field>
        {prof ? <AlertPanel severity="success" title={`De-ID: ${prof.label} v${prof.version}`} description={`Signed by ${prof.signed.by}. Every study from ${aet} is de-identified before it is stored.`} />
          : <AlertPanel severity="error" title="No de-ID profile applies to this study" description="Studies from this device would be stored with patient details. Finish the de-ID step first, or route to a test project only." />}</div> },
      { t: 'Test', valid: tested, body: <div className="ac-col"><Typography variant="h4">Send a test study</Typography>
        <Typography variant="p4" color="muted">Ask the scanner team to send one phantom or test study to Flywheel. We'll watch for it.</Typography>
        <Checks items={['Verification (C-ECHO) from ' + aet + ' answered', 'Test study received: 1 study, 3 series, 412 images', prof ? 'De-identified with ' + prof.label : 'Not de-identified (no profile)', 'Filed under ' + proj]} onDone={() => setTested(true)} />
        {tested && <AlertPanel severity={prof ? 'success' : 'warning'} title={prof ? 'Device works end to end' : 'Device works, but data is not de-identified'} description="You'll get an alert if it stops sending for more than 2 days." />}</div> },
    ]} />;
}

// The standard rule chain, in plain words, for the gears that were picked.
function ruleList(chosen) {
  const has = (k) => chosen.some((g) => g.k === k);
  const r = [];
  if (has('fmi')) r.push(['Any new file arrives', 'File Metadata Importer reads its details']);
  if (has('classifier')) r.push(['Details are read', 'File Classifier labels the scan type']);
  if (has('thumbs')) r.push(['A CT, MR or PET scan is labelled', 'Session Thumbnails makes previews']);
  if (has('dicomqc')) r.push(['A CT, MR or PET scan is labelled', 'DICOM QC checks it']);
  if (has('piidetect')) r.push(['An ultrasound or screen capture is labelled', 'Image PII Detector looks for burned-in text']);
  if (has('dicomeditor')) r.push(['An ultrasound from a known device arrives', 'DICOM Editor masks the header bar']);
  if (has('piiredact')) r.push(['A reviewer confirms burned-in text', 'Image PII Redactor blacks it out']);
  return r;
}
// Tags suggested for the picked gears and the use case, plus a few basics every site benefits from.
function suggestTags(site, chosen) {
  const has = (k) => chosen.some((g) => g.k === k);
  return TAG_SUGGESTIONS.filter((t) => t.src === 'basic' || (t.src === 'gear' && has(t.gear)) || (t.src === 'uc' && t.uc.includes(site.template)));
}
const tagWhy = (t) => t.src === 'gear' ? 'For ' + GEAR_CATALOG.find((g) => g.k === t.gear)?.label : t.src === 'uc' ? 'For ' + (TEMPLATES.find((x) => t.uc.includes(x.k))?.title || 'your use case') : 'Good on any site';
const TAG_RE = /^[a-z0-9][a-z0-9._-]{1,39}$/;

function TagsStep({ site, chosen, pick, setPick, own, setOwn }) {
  const [why, setWhy] = useState(!(site.tags || []).length);
  const [draft, setDraft] = useState('');
  const sugg = suggestTags(site, chosen);
  const groups = [['gear', 'From the gears you picked', 'settings-gear'], ['uc', 'For your kind of work', 'checklist'], ["basic", "Good basics", "label-tag"]];
  const grp = site.groups[0]?.label || 'your group';
  const clean = draft.trim().toLowerCase().replace(/\s+/g, '-');
  const exists = sugg.some((t) => t.tag === clean) || own.includes(clean) || (site.tags || []).includes(clean);
  const add = () => { if (!TAG_RE.test(clean) || exists) return; setOwn([...own, clean]); setDraft(''); };
  const n = sugg.filter((t) => pick[t.tag]).length + own.length;
  return <div className="ac-col">
    <div className="ac-whatgear"><Icon name="label-tag" color="primary" decorative /><div style={{ flex: 1 }}><div className="ac-row" style={{ justifyContent: 'space-between' }}><b>Why tags matter</b><Button size="small" variant="ghost" color="slate" onClick={() => setWhy(!why)}>{why ? 'Hide' : 'Show'}</Button></div>
      {why && <><Typography variant="p4" color="muted">A tag is a short label on a project, visit or file. In Flywheel tags are the switches that move work along: a gear adds one when it finishes, a rule starts the next step when one appears, and apps, exports and reader tasks filter on them.</Typography>
      <div className="ac-tagflow"><span className="ac-tagchip">qc-failed</span><Icon name="arrow-forward" color="slate" size="small" decorative /><span>rule skips reads and conversion</span><Icon name="arrow-forward" color="slate" size="small" decorative /><span>data manager sees it in their queue</span></div></>}</div></div>
    <div className="ac-row" style={{ justifyContent: 'space-between' }}><Typography variant="h4">Suggested tags</Typography><Typography variant="p4" color="light">{n} will be added to {grp}</Typography></div>
    {groups.map(([src, title, icon]) => { const ts = sugg.filter((t) => t.src === src); return ts.length ? <div key={src} className="ac-col" style={{ gap: 6 }}>
      <div className="ac-row"><Icon name={icon} color="slate" size="small" decorative /><b className="ac-sub">{title}</b><Typography variant="p4" color="light">{ts.filter((t) => pick[t.tag]).length} of {ts.length} picked</Typography></div>
      <div className="ac-gearlist">{ts.map((t) => <div key={t.tag} className={'ac-gear ac-tagrow' + (pick[t.tag] ? ' on' : '')} onClick={() => setPick({ ...pick, [t.tag]: !pick[t.tag] })}>
        <Checkbox aria-label={t.tag} checked={!!pick[t.tag]} onChange={() => {}} />
        <div style={{ flex: 1, minWidth: 0 }}><div className="ac-row"><span className="ac-tagchip">{t.tag}</span><Typography variant="p4" color="light">on {t.on}</Typography>{src !== 'basic' && <Tag title={tagWhy(t)} color="primary" />}</div>
          <Typography variant="p4" color="muted"><b>What it does:</b> {t.does}</Typography><Typography variant="p4" color="light">{t.set}</Typography></div>
      </div>)}</div></div> : null; })}
    <div className="ac-col" style={{ gap: 6 }}><b className="ac-sub">Add your own</b>
      <div className="ac-row" onKeyDown={(e) => { if (e.key === 'Enter') add(); }}><TextInput name="newtag" value={draft} onChange={setDraft} placeholder="e.g. baseline-complete" width={260} /><Button variant="outlined" startIcon="add-new-create" disabled={!TAG_RE.test(clean) || exists} onClick={add}>Add</Button></div>
      {draft && !TAG_RE.test(clean) && <Typography variant="p4" color="light">Use lower case letters, numbers and dashes, 2 to 40 characters.</Typography>}
      {draft && TAG_RE.test(clean) && exists && <Typography variant="p4" color="light">That tag is already on the list.</Typography>}
      {own.length > 0 && <div className="ac-row" style={{ flexWrap: 'wrap' }}>{own.map((t) => <span key={t} className="ac-tagchip own">{t}<button aria-label={'Remove ' + t} onClick={() => setOwn(own.filter((x) => x !== t))}>×</button></span>)}</div>}</div>
    <Typography variant="p4" color="muted">Tags are saved on the group ({grp} › Tags), so every project in it shares the same list. Renaming or deleting one later changes it everywhere. Which gears write which tags is set by each gear's rule; the ones above are our suggested defaults.</Typography>
  </div>;
}
// ---------- pipeline preview: what happens to one scan as the rules run ----------
const PIPE = {
  arrive: { t: 'Scan Arrives', who: 'De-ID profile', what: 'A CT arrives. Your de-ID profile already cleaned the patient details on the way in.', adds: [['Patient Name', '(removed by de-ID profile)'], ['Study Date', '2027-03-25 (shifted)'], ['Modality', 'CT']] },
  fmi: { t: 'Read Details', what: 'Reads the details stored inside the file, so people can search and filter on them.', adds: [['Series', 'CHEST W CONTRAST'], ['Slice Thickness', '1.25 mm'], ['Slices', '312']] },
  classifier: { t: 'Label It', what: 'Works out what the scan is. Later rules use this label to decide what runs next.', adds: [['Scan Type', 'Structural · Axial'], ['Body Part', 'Chest']] },
  thumbs: { t: 'Make Preview', par: true, what: 'Makes a small preview picture so the apps can show it at a glance.', adds: [['Preview', 'thumbs.jpg added']], img: 'thumbs' },
  dicomqc: { t: 'Check Quality', par: true, what: 'Checks for missing slices, uneven spacing and protocol mismatches, and tags the result.', adds: [['QC', 'Passed: 312 of 312 slices, even spacing'], ['Tag', 'qc-passed']], img: 'qc' },
  mriqc: { t: 'Score MR Quality', par: true, what: 'MR scans only: scores image quality. Skipped for this CT.', adds: [['MRIQC', 'Skipped (not MR)']] },
  dcm2niix: { t: 'Convert', par: true, what: 'Saves a copy in NIfTI, the format most research and AI tools expect. The original stays.', adds: [['New File', 'scan.nii.gz']] },
  totalseg: { t: 'Outline Organs', par: true, what: 'Outlines organs and structures automatically. Needs a GPU.', adds: [['New File', 'segmentation.nii.gz (117 structures)']], img: 'seg' },
  radiomics: { t: 'Measure', what: 'Measures shape and texture inside the outlines.', adds: [['New File', 'radiomics.csv']], img: 'seg' },
};
const PIPE_US = {
  arrive: { t: 'Ultrasound Arrives', who: 'De-ID profile', what: 'The stored details are cleaned, but the name and date are still printed on the picture.', adds: [['Modality', 'US'], ['Patient Name', '(removed by de-ID profile)'], ['Burned-In Text', 'Not checked yet']], img: 'us' },
  dicomeditor: { t: 'Mask Header Bar', what: 'Blacks out the strip where this device always prints the name.', adds: [['Header Bar', 'Masked (fixed area for this device)']], img: 'us-mask' },
  piidetect: { t: 'Find Text', what: 'Looks for any other text in the picture and creates a review task.', adds: [['Burned-In Text', '1 possible area found'], ['Review Task', 'Created']], img: 'us-find' },
  review: { t: 'Person Confirms', who: 'Reviewer', what: 'A person checks the flagged area in the viewer and confirms it.', adds: [['Reviewer', 'Confirmed 1 area']], img: 'us-find' },
  piiredact: { t: 'Black It Out', what: 'Blacks out the confirmed text and saves a new version. The original is kept as a prior version.', adds: [['Burned-In Text', 'Redacted'], ['File', 'New version saved']], img: 'us-done' },
};
function PipeImage({ kind }) {
  const us = kind.startsWith('us');
  return <svg viewBox="0 0 200 150" className="ac-pipe-img" aria-hidden="true">
    <rect width="200" height="150" fill="#000" />
    {!us && <><ellipse cx="100" cy="78" rx="70" ry="52" fill="#3a3f4a" /><ellipse cx="100" cy="78" rx="62" ry="45" fill="#1d2027" />
      <ellipse cx="74" cy="74" rx="20" ry="27" fill="#23262e" /><ellipse cx="126" cy="74" rx="20" ry="27" fill="#23262e" /><circle cx="100" cy="64" r="8" fill="#7b808c" />
      {kind === 'seg' && <><ellipse cx="74" cy="74" rx="20" ry="27" fill="rgba(27,104,250,.45)" /><ellipse cx="126" cy="74" rx="20" ry="27" fill="rgba(176,128,252,.45)" /><circle cx="100" cy="64" r="8" fill="rgba(245,184,61,.6)" /></>}
      {kind === 'thumbs' && <g>{[0, 1, 2, 3].map((i) => <rect key={i} x={8 + i * 30} y="122" width="26" height="20" rx="2" fill="#2b3040" stroke="#1b68fa" />)}</g>}
      {kind === 'qc' && <g><rect x="140" y="8" width="54" height="16" rx="3" fill="#1f6f43" /><text x="167" y="20" fontSize="9" fill="#fff" textAnchor="middle">QC PASS</text></g>}</>}
    {us && <><path d="M100 30 L40 130 Q100 150 160 130 Z" fill="#2c2f36" /><path d="M100 50 L60 120 Q100 135 140 120 Z" fill="#41454f" />
      <rect x="0" y="0" width="200" height="16" fill={kind === 'us' ? '#111' : '#000'} />
      {kind === 'us' && <text x="6" y="11" fontSize="8" fill="#ddd">SMITH^JOHN  MRN 0042317</text>}
      {kind === 'us-mask' || kind === 'us-find' || kind === 'us-done' ? <rect x="0" y="0" width="200" height="16" fill="#000" stroke="#333" /> : null}
      {kind !== 'us-done' && <text x="140" y="144" fontSize="8" fill="#ddd">03/04/1961</text>}
      {kind === 'us-find' && <rect x="136" y="135" width="58" height="12" fill="none" stroke="#f5b83d" strokeWidth="1.5" strokeDasharray="3 2" />}
      {kind === 'us-done' && <rect x="136" y="135" width="58" height="12" fill="#000" stroke="#333" />}</>}
  </svg>;
}
function PipelinePreview({ chosen, site }) {
  const has = (k) => chosen.some((g) => g.k === k);
  const lanes = [{ k: 'main', t: `${(site.data?.mods || ['CT']).filter((m) => m !== 'US').slice(0, 3).join(', ') || 'CT'} Scans`, defs: PIPE, order: ['arrive', 'fmi', 'classifier', 'thumbs', 'dicomqc', 'mriqc', 'dcm2niix', 'totalseg', 'radiomics'] }];
  if (has('piidetect') || has('dicomeditor')) lanes.push({ k: 'us', t: 'Ultrasound And Screen Captures', defs: PIPE_US, order: ['arrive', 'dicomeditor', 'piidetect', 'review', 'piiredact'] });
  const [lane, setLane] = useState('main');
  const L = lanes.find((x) => x.k === lane) || lanes[0];
  const steps = L.order.filter((k) => k === 'arrive' || k === 'review' ? (k !== 'review' || has('piiredact')) : has(k));
  const [i0, setI] = useState(0);
  const i = Math.min(i0, steps.length - 1);
  const [play, setPlay] = useState(false);
  useEffect(() => { if (!play) return; const t = setInterval(() => setI((x) => { if (x >= steps.length - 1) { setPlay(false); return x; } return x + 1; }), 1400); return () => clearInterval(t); }, [play, steps.length]);
  const cur = L.defs[steps[i]];
  const rows = steps.slice(0, i + 1).flatMap((k, j) => L.defs[k].adds.map(([a, b]) => ({ a, b, n: j === i })));
  const merged = Object.values(rows.reduce((m, r) => { delete m[r.a]; m[r.a] = r; return m; }, {})).reverse();
  const pipeRef = useRef(null);
  useEffect(() => { const el = pipeRef.current?.querySelector('.cur'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [i, lane]);
  const img = steps.slice(0, i + 1).map((k) => L.defs[k].img).filter(Boolean).pop() || (lane === 'us' ? 'us' : 'ct');
  const gear = GEAR_CATALOG.find((g) => g.k === steps[i]);
  return <div className="ac-col">
    <Typography variant="h4">Here's what happens to each new scan</Typography>
    <Typography variant="p4" color="muted">These are the rules for the gears you picked. Click a step, or press Play, to follow one scan through. Nobody has to click anything in real life: each step starts when the one before it finishes.</Typography>
    {lanes.length > 1 && <div className="ac-row">{lanes.map((x) => <button key={x.k} className={'ac-pill' + (x.k === lane ? ' on' : '')} onClick={() => { setLane(x.k); setI(0); setPlay(false); }}>{x.t}</button>)}</div>}
    <div className="ac-pipe" ref={pipeRef}>
      {steps.map((k, j) => { const d = L.defs[k]; return <React.Fragment key={k}>
        {j > 0 && <span className={'ac-pipe-arrow' + (j <= i ? ' on' : '')}><Icon name="arrow-forward" size="small" color={j <= i ? 'primary' : 'slate'} decorative /></span>}
        <button className={'ac-pipe-n' + (j === i ? ' cur' : j < i ? ' done' : '') + (d.who ? ' human' : '')} onClick={() => { setPlay(false); setI(j); }}>
          <span className="ac-pipe-k">{j + 1}</span><b>{d.t}</b><span>{d.who || GEAR_CATALOG.find((g) => g.k === k)?.label}</span>{d.par && <em>runs alongside</em>}
        </button></React.Fragment>; })}
    </div>
    <div className="ac-pipe-detail">
      <div className="ac-col" style={{ gap: 6 }}><Typography variant="h5" color="muted">The Image</Typography><PipeImage kind={img} /></div>
      <div className="ac-col" style={{ gap: 6, flex: 1, minWidth: 0 }}>
        <div className="ac-row" style={{ justifyContent: 'space-between' }}><Typography variant="h5" color="muted">Step {i + 1}: {cur.t}{gear ? ` · ${gear.label}` : ''}</Typography>
          <div className="ac-row"><Button size="small" variant="ghost" color="slate" disabled={i === 0} onClick={() => { setPlay(false); setI(i - 1); }}>Back</Button><Button size="small" variant="outlined" startIcon={play ? 'pause' : 'music-play-resume'} onClick={() => { if (i >= steps.length - 1) setI(0); setPlay(!play); }}>{play ? 'Pause' : 'Play'}</Button><Button size="small" variant="ghost" color="slate" disabled={i === steps.length - 1} onClick={() => { setPlay(false); setI(i + 1); }}>Next Step</Button></div></div>
        <Typography variant="p4">{cur.what}</Typography>
        <Typography variant="h5" color="muted">Its Details (Metadata) · newest first</Typography>
        <div className="ac-pmeta">{merged.map((r) => <div key={r.a} className={r.n ? 'new' : ''}><span>{r.a}</span><b>{r.b}</b>{r.n && <em>{i === 0 ? '' : 'new'}</em>}</div>)}</div>
      </div>
    </div>
    <Typography variant="p4" color="light">Sample scan for illustration. The same rules go into every new project{lane === 'us' ? '; the review step uses the Reader Workspace' : ''}.</Typography>
  </div>;
}

function GearsWizard({ site, onClose, done }) {
  const why = suggestGears(site);
  const pre = Object.keys(why);
  const [pick, setPick] = useState(Object.fromEntries(GEAR_CATALOG.map((g) => [g.k, pre.includes(g.k)])));
  const [who, setWho] = useState('dm');
  const [rules, setRules] = useState(true);
  const [ok, setOk] = useState(false);
  const chosen = GEAR_CATALOG.filter((g) => pick[g.k]);
  const whoT = { everyone: 'Everyone With Project Access', dm: 'Admins And Data Managers', admins: 'Site Admins Only' }[who];
  const [what, setWhat] = useState(!site.gears.length);
  const [tagPick, setTagPick] = useState(() => Object.fromEntries(TAG_SUGGESTIONS.map((t) => [t.tag, true])));
  const [ownTags, setOwnTags] = useState([]);
  const tagsOut = [...suggestTags(site, chosen).filter((t) => tagPick[t.tag]).map((t) => t.tag), ...ownTags];
  return <Wizard title="Choose What Runs Automatically" icon="settings-gear" onClose={onClose} finishLabel="Done"
    onFinish={() => done(chosen.map((g) => ({ k: g.k, who: whoT, rules })), tagsOut)}
    steps={[
      { t: 'Choose', valid: chosen.length > 0, body: <div className="ac-col">
        <div className="ac-whatgear"><Icon name="settings-gear" color="primary" decorative /><div style={{ flex: 1 }}><div className="ac-row" style={{ justifyContent: 'space-between' }}><b>What's a gear?</b><Button size="small" variant="ghost" color="slate" onClick={() => setWhat(!what)}>{what ? 'Hide' : 'Show'}</Button></div>
          {what && <><Typography variant="p4" color="muted">A gear is a small app that works on your data for you. Each one does one job, like making scans searchable, making previews, checking quality or hiding burned-in patient details. Think of them as plug-ins.</Typography>
          <Typography variant="p4" color="muted">You don't have to run them by hand: <b>rules</b> start the right gear each time new data arrives. We've ticked the ones that fit your answers; you can add more any time from the Gear Exchange.</Typography></>}</div></div>
        <Typography variant="h4">Suggested for your data</Typography>
        {GEAR_JOBS.map((j) => { const gs = GEAR_CATALOG.filter((g) => g.job === j.k && (why[g.k] || j.k !== 'privacy')); return gs.length ? <div key={j.k} className="ac-col" style={{ gap: 6 }}>
        <div className="ac-row"><Icon name={j.icon} color="slate" size="small" decorative /><b className="ac-sub">{j.title}</b><Typography variant="p4" color="light">{gs.filter((g) => pick[g.k]).length} of {gs.length} picked</Typography></div>
        <div className="ac-gearlist">{gs.map((g) => (
          <div key={g.k} className={'ac-gear' + (pick[g.k] ? ' on' : '')} onClick={() => setPick({ ...pick, [g.k]: !pick[g.k] })}>
            <Checkbox aria-label={g.label} checked={pick[g.k]} onChange={() => {}} />
            <div style={{ flex: 1, minWidth: 0 }}><div className="ac-row"><b>{g.label}</b><span style={{ ...mono, color: 'var(--typography-light)' }}>{g.version}</span>{why[g.k] && <Tag title="Suggested" color="primary" />}</div><Typography variant="p4" color="muted">{g.desc}</Typography>{why[g.k] && <Typography variant="p4" color="light">Suggested because: {why[g.k].join(', ')}</Typography>}</div>
          </div>))}</div></div> : null; })}
        {burnedIn(site) && <Typography variant="p4" color="muted">The three privacy gears work as a set: the detector finds text and creates a review task, a person confirms it, then the redactor blacks it out.</Typography>}
        <Typography variant="p4" color="muted">More gears are in the Gear Exchange (Gear Discovery app).</Typography></div> },
      { t: 'See The Pipeline', body: <PipelinePreview chosen={chosen} site={site} /> },
      { t: 'Tags', body: <TagsStep site={site} chosen={chosen} pick={tagPick} setPick={setTagPick} own={ownTags} setOwn={setOwnTags} /> },
      { t: 'Who Can Run Them', body: <div className="ac-col"><Typography variant="h4">Who can run these gears?</Typography>
        <ContainedRadioGroup name="who" value={who} onChange={setWho} className="ac-radio-grid">
          <ContainedRadio value="everyone" title="Everyone With Project Access" description="Readers never see gears either way." />
          <ContainedRadio value="dm" title="Admins And Data Managers" description="Recommended. Researchers can ask for access per gear." />
          <ContainedRadio value="admins" title="Site Admins Only" description="Gears still run automatically from rules." />
        </ContainedRadioGroup>
        <div className="ac-hov ac-hov-inline">
          <div className="ac-row"><Switch title="Add the standard gear rules to every new project" checked={rules} onChange={setRules} /><Icon name="information-circle" color="slate" size="small" decorative /></div>
          <div className="ac-hovcard" role="tooltip"><b>What are gear rules?</b><ul>
            <li>A rule says "when this kind of file arrives, run this gear". It's how gears run without anyone clicking anything.</li>
            <li>The standard set runs in order: read each file's details, label what it is, then make previews and check quality.</li>
            <li>Applies to projects created from now on. Existing projects aren't changed, and anyone with project admin rights can edit or turn off a rule later.</li>
          </ul></div>
        </div>
        {rules && <div className="ac-rules"><Typography variant="p4" color="muted">What will run in each new project:</Typography>
          <ol>{ruleList(chosen).map(([when, what]) => <li key={what}><span>{when}</span><Icon name="arrow-forward" color="slate" size="small" decorative /><b>{what}</b></li>)}</ol></div>}
        {!rules && <Typography variant="p4" color="muted">Gears won't start on their own. People with access can still run them by hand from a project.</Typography>}</div> },
      { t: 'Install', valid: ok, body: <div className="ac-col"><Typography variant="h4">Installing {chosen.length} gears</Typography>
        <Checks items={site.live ? chosen.map((g) => site.gears.some((x) => x.k === g.k && x.live) ? `${g.label}: already on this site` : `${g.label}: will be installed from the Gear Exchange with your test project`) : chosen.map((g) => `${g.label} ${g.version} installed from the Gear Exchange`).concat([`Access set: ${whoT}`], tagsOut.length ? [`${tagsOut.length} tags added to ${site.groups[0]?.label || 'your group'}`] : [])} onDone={() => setOk(true)} />
        <Typography variant="p4" color="muted">Installs run through the File Curator installer gear as you (site admins only), the same route Gear Discovery uses.</Typography></div> },
    ]} />;
}

// Hover video preview (like Redbrick's viewer tips). Rendered in a portal so the dialog's scroll
// area doesn't clip it. The preview is an animated mock until real 20-30 s clips exist.
function VideoPeek({ app, anchor }) {
  if (!app || !anchor) return null;
  const r = anchor.getBoundingClientRect();
  const w = 340, h = 250;
  const left = Math.min(window.innerWidth - w - 12, r.right - w - 8);
  const top = r.bottom + h + 8 < window.innerHeight ? r.bottom + 6 : r.top - h - 6;
  return ReactDOM.createPortal(<div className="ac-peek" style={{ left, top, width: w }} role="tooltip">
    <div className="ac-row" style={{ justifyContent: 'space-between' }}><b>{app.name}</b><span className="ac-peek-len">0:30</span></div>
    <div className={'ac-peek-v ac-lay-' + app.layout}>
      <div className="pv-top"><Icon name={app.icon} color="contrast" size="small" decorative /><span /></div>
      <div className="pv-body"><div className="pv-rail" /><div className="pv-main"><i /><i /><i /><i /></div></div>
      <span className="pv-cursor" />
      <span className="pv-play"><Icon name="music-play-resume" color="contrast" decorative /></span>
    </div>
    <Typography variant="p4" color="muted">{app.video}</Typography>
    <span className="ac-peek-note">Preview placeholder · click Watch for the full video</span>
  </div>, document.body);
}

function AppsWizard({ site, onClose, done }) {
  const pre = TEMPLATES.find((t) => t.k === site.template)?.apps || ['home'];
  const [pick, setPick] = useState(Object.fromEntries(APP_CATALOG.map((a) => [a.k, pre.includes(a.k)])));
  const chosen = APP_CATALOG.filter((a) => pick[a.k]);
  const [peek, setPeek] = useState(null);
  return <Wizard title="Turn On Apps" icon="grid-layout-9-square" onClose={onClose} finishLabel={`Turn On ${chosen.length} App${chosen.length === 1 ? '' : 's'}`}
    onFinish={() => done(chosen.map((a) => ({ k: a.k, roles: a.roles })))}
    steps={[
      { t: 'Choose Apps', valid: chosen.length > 0, body: <div className="ac-col"><Typography variant="h4">Which apps should people see?</Typography>
        <div className="ac-gearlist">{APP_CATALOG.map((a) => (
          <div key={a.k} className={'ac-gear' + (pick[a.k] ? ' on' : '')} onClick={() => setPick({ ...pick, [a.k]: !pick[a.k] })} onMouseEnter={(e) => setPeek({ a, el: e.currentTarget })} onMouseLeave={() => setPeek(null)}>
            <Checkbox aria-label={a.name} checked={pick[a.k]} onChange={() => {}} />
            <Icon name={a.icon} color="primary" decorative />
            <div style={{ flex: 1, minWidth: 0 }}><b>{a.name}</b><Typography variant="p4" color="muted">{a.desc}</Typography></div>
            <div className="ac-row" style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}><OffTag site={site} k={a.k} />{a.roles.map((r) => <Tag key={r} title={r} color="slate" />)}</div>
            <Button size="small" variant="ghost" startIcon="video-player-controls" onClick={(e) => { e.stopPropagation(); window.open(VIDEO_URL, '_blank', 'noopener'); }}>Watch</Button>
          </div>))}</div>
        <Typography variant="p4" color="muted">Hover an app for a 30-second preview of what it does.</Typography>
        <VideoPeek app={peek?.a} anchor={peek?.el} /></div> },
      { t: 'Review', body: <div className="ac-col"><Typography variant="h4">Each role lands in its own app</Typography>
        <Table rowKey="k" dense rows={chosen} columns={[{ key: 'name', header: 'App' }, { key: 'roles', header: 'Shown To', render: (a) => a.roles.join(', ') }, { key: 'where', header: 'Opens From', render: () => 'App rail and Flywheel Home' }]} />
        {pick.reader && featureState(site, featureFor('reader')) === 'off' && <AlertPanel severity="warning" title="Reader Workspace is off on this site" description="It still turns on here. Readers can sign in once Flywheel Support enables reader tasks; it goes in your next-steps ticket." />}
        <Typography variant="p4" color="muted">Apps are registered site-wide. You don't need to add launcher files to projects.</Typography></div> },
    ]} />;
}

function ReportDialog({ onClose, done }) {
  const [to, setTo] = useState('dan@site.example, finance@site.example');
  return <Dialog open title="Usage Report" icon="chart-trend-square" width="medium" onClose={onClose}
    actions={<><Button variant="ghost" color="slate" onClick={onClose}>Cancel</Button><Button onClick={() => done({ to: to.split(/[\s,;]+/).filter(Boolean), every: 'Monthly' })}>Save</Button></>}>
    <div className="ac-col">
      <Field label="Send To"><TextInput name="to" value={to} onChange={setTo} fullWidth /></Field>
      <Field label="How Often"><Select name="every" defaultValue="m" width={220}><SelectItem value="m">Monthly, on the 1st</SelectItem><SelectItem value="w">Weekly, Mondays</SelectItem></Select></Field>
      <Typography variant="p4" color="muted">Storage, compute hours, active users and sessions added, by group and project. Deleted projects are left out unless you ask for them.</Typography>
    </div>
  </Dialog>;
}

function AssignDialog({ k, onClose, done }) {
  const st = byK(k);
  const [to, setTo] = useState({ deid: 'priya.n@site.example', scanners: 'pacs.team@site.example', ingest: 'lee.w@site.example', gears: 'lee.w@site.example' }[k] || '');
  return <Dialog open title={`Assign: ${st.short}`} icon="user-checked" width="medium" onClose={onClose}
    actions={<><Button variant="ghost" color="slate" onClick={onClose}>Cancel</Button><Button disabled={!/.+@.+/.test(to)} onClick={() => done(to)}>Send</Button></>}>
    <div className="ac-col">
      <div className="ac-row"><Typography variant="p4" color="muted">Usually done by</Typography><OwnerTag k={st.owner} /></div>
      <Field label="Email" hint="If they aren't on the site yet, they get an invite with just enough access for this step."><TextInput name="to" value={to} onChange={setTo} fullWidth /></Field>
      <Field label="Note (optional)"><TextArea name="note" rows={3} fullWidth placeholder="Please set this up before we connect the scanners next week." /></Field>
      <Typography variant="p4" color="muted">When they sign in they see a setup page with just this step. You'll see their progress here.</Typography>
    </div>
  </Dialog>;
}

// ---------- the first-run page ----------
function SetupRow({ st, n, site, viewAs, open, assign, skip, mine }) {
  const status = stepStatus(site, st.k);
  const sum = stepSummary(site, st.k, mine);
  const uc = ucOf(site); const tip = uc?.tips?.[st.k] && !(uc.skip || []).includes(st.k) ? uc.tips[st.k] : null;
  const blockedBy = st.needs && stepStatus(site, st.needs) !== 'done' ? byK(st.needs) : null;
  const isNext = n === 'next';
  const readOnly = viewAs !== 'admin' && !mine;
  return (
    <div className={'ac-step' + (status === 'done' ? ' done' : '') + (isNext ? ' next' : '')}>
      <div className={'ac-step-n s-' + status}>{status === 'done' ? <Icon name="done-check" size="small" color="contrast" decorative /> : <Icon name={st.icon} size="small" color={isNext ? 'contrast' : 'slate'} decorative />}</div>
      <div className="ac-step-main">
        <div className="ac-row" style={{ flexWrap: 'wrap' }}>
          <Typography variant="h4">{st.title}</Typography>
          {STATUS_TAG[status]}
          {isNext && <Tag title="Next" color="primary" />}
          {st.optional && status === 'todo' && <Tag title="Optional" color="slate" />}
        </div>
        <Typography variant="p4" color="muted">{sum || st.why}</Typography>
        {tip && status !== 'done' && status !== 'skipped' && <div className="ac-tip"><Icon name="stars-light-sparkle" color="secondary" size="small" decorative /><span><b>{uc.title}:</b> {tip}</span></div>}
        {blockedBy && status !== 'done' && status !== 'skipped' && <div className="ac-warn"><Icon name="warning" color="orange" size="small" decorative /><span>Recommended after <b>{blockedBy.short}</b>. Without a de-ID profile, studies are stored with patient details.</span></div>}
        <div className="ac-row ac-meta"><OwnerTag k={st.owner} /><span>About {st.mins} min</span><span>·</span><span>{st.w} in the workflow map</span></div>
      </div>
      <div className="ac-step-act">
        {readOnly ? <Button size="small" variant="ghost" color="slate" onClick={() => open(st.k, true)}>View</Button> : status === 'done' ? <Button size="small" variant="outlined" color="slate" onClick={() => open(st.k, true)}>Review</Button> : (
          <>
            {status !== 'waiting' || st.k !== 'deid' ? <Button size="small" variant={isNext ? 'solid' : 'outlined'} color={blockedBy ? 'slate' : 'primary'} onClick={() => open(st.k)}>{status === 'skipped' ? 'Set Up Anyway' : status === 'assigned' || status === 'waiting' ? 'Continue' : blockedBy ? 'Start Anyway' : 'Start'}</Button>
              : <Button size="small" variant="solid" onClick={() => open(st.k, true)}>Open Draft</Button>}
            {viewAs === 'admin' && status !== 'assigned' && st.owner !== 'admin' && <Button size="small" variant="ghost" color="slate" startIcon="user-checked" onClick={() => assign(st.k)}>Assign</Button>}
            {viewAs === 'admin' && skip && (st.optional || st.k === 'scanners') && (status === 'todo' || status === 'assigned') && <Button size="small" variant="ghost" color="slate" startIcon="arrow-forward" onClick={() => skip(st.k)}>Skip For Now</Button>}
          </>
        )}
      </div>
    </div>
  );
}

const VIDEO_URL = 'https://www.youtube.com/watch?v=_xu52Gn821Y';
function HowDialog({ onClose }) {
  const flow = [['cloud-upload', 'Bring data in', 'Scanners, PACS, buckets and site uploads land in projects, de-identified on the way in.'],
    ['settings-gear', 'Curate and check', 'Gears classify, convert and QC every file automatically, by rules.'],
    ['radiology-scan', 'Read and analyse', 'Readers grade in the viewer; researchers search, build cohorts and run models.'],
    ['lock', 'Deliver', 'Lock, sign and export to sponsors, papers or model training.']];
  return <Dialog open title="How Do People Use Flywheel?" icon="video-player-controls" width="large" onClose={onClose}
    actions={<Button onClick={onClose}>Back To Setup</Button>}>
    <div className="ac-col">
      <a className="ac-video" href={VIDEO_URL} target="_blank" rel="noopener noreferrer">
        <span className="ac-video-play"><Icon name="music-play-resume" color="contrast" decorative /></span>
        <span className="ac-video-t"><b>Watch: Flywheel in a few minutes</b><span>Opens on YouTube in a new tab · placeholder video</span></span>
      </a>
      <div className="ac-flow">{flow.map(([i, t, d], n) => <div key={t} className="ac-flow-s"><div className="ac-row"><span className="ac-flow-n">{n + 1}</span><Icon name={i} color="primary" size="small" decorative /><b>{t}</b></div><Typography variant="p4" color="muted">{d}</Typography></div>)}</div>
      <Typography variant="p4" color="muted">This console sets up the first step and the guard rails around the rest. Each role then works in its own app.</Typography>
    </div>
  </Dialog>;
}

const dataSummary = (d) => [...MODALITIES.filter((m) => d.mods.includes(m.k)).map((m) => m.title), ...TAS.filter((m) => d.tas.includes(m.k)).map((m) => m.title)].join(', ');
function Pills({ items, value, onChange }) {
  return <div className="ac-pills">{items.map((it) => { const on = value.includes(it.k); return <button key={it.k} type="button" aria-pressed={on} className={'ac-pill' + (on ? ' on' : '')} onClick={() => onChange(on ? value.filter((x) => x !== it.k) : [...value, it.k])}>{on && <Icon name="done-check" size="small" color="primary" decorative />}{it.title}</button>; })}</div>;
}
function DataQuestion({ site, setSite, toast }) {
  const uc = ucOf(site);
  const [mods, setMods] = useState([]); const [files, setFiles] = useState(['dicom']); const [tas, setTas] = useState([]);
  const preview = suggestGears({ ...site, data: { mods, files, tas } });
  const extra = Object.keys(preview).filter((k) => !['fmi', 'classifier', 'thumbs'].includes(k));
  const deid = suggestDeid({ ...site, data: { mods, files, tas } });
  return (
    <Card title="Step 0 · What data will you work with?" sub={`${uc ? uc.title + ' chosen. ' : ''}Pick all that apply. This picks your gears, the de-ID starting point and the QC checks.`}>
      <div className="ac-col">
        <div className="ac-q"><Typography variant="h5" color="muted">Modalities</Typography><Pills items={MODALITIES} value={mods} onChange={setMods} /></div>
        <div className="ac-q"><Typography variant="h5" color="muted">File Types</Typography><Pills items={FILETYPES} value={files} onChange={setFiles} /></div>
        <div className="ac-q"><Typography variant="h5" color="muted">Therapeutic Areas</Typography><Pills items={TAS} value={tas} onChange={setTas} /></div>
        <div className="ac-preview">
          <Icon name="stars-light-sparkle" color="secondary" size="small" decorative />
          <span>We'll suggest <b>{Object.keys(preview).length} gears</b>{extra.length ? <> including {extra.map((k) => GEAR_CATALOG.find((g) => g.k === k)?.label).filter(Boolean).join(', ')}</> : ''}, and start de-ID from <b>{DEID_TEMPLATES.find((d) => d.k === deid).title}</b>.</span>
        </div>
        <div className="ac-row">
          <Button disabled={!mods.length && !tas.length} onClick={() => { setSite({ ...site, data: { mods, files, tas } }); toast('Suggestions updated for your data'); }}>Save And Continue</Button>
          <Button variant="ghost" color="slate" onClick={() => setSite({ ...site, data: { mods: [], files, tas: [] } })}>Not Sure Yet</Button>
          <Button variant="ghost" color="slate" onClick={() => setSite({ ...site, template: null })}>Back</Button>
        </div>
      </div>
    </Card>
  );
}

function GetStarted({ site, setSite, viewAs, open, assign, toast, go, createTP }) {
  const statuses = STEPS.map((s) => stepStatus(site, s.k));
  const doneN = statuses.filter((x) => x === 'done' || x === 'skipped').length;
  const nextIdx = statuses.findIndex((x, i) => x === 'todo' && !(STEPS[i].needs && stepStatus(site, STEPS[i].needs) !== 'done'));
  const next = nextIdx >= 0 ? STEPS[nextIdx] : STEPS[statuses.findIndex((x) => x !== 'done' && x !== 'skipped')];
  const mins = STEPS.filter((s, i) => statuses[i] !== 'done' && statuses[i] !== 'skipped').reduce((a, s) => a + s.mins, 0);
  const all = doneN === STEPS.length;
  const tpl = TEMPLATES.find((t) => t.k === site.template);
  const asked = !!site.template && !!site.data;
  const [how, setHow] = useState(false);
  const [ticket, setTicket] = useState(all && !site.ticket && !site.ticketLater);
  const wasAll = useRef(all);
  useEffect(() => { if (all && !wasAll.current && !site.ticket) setTicket(true); wasAll.current = all; }, [all]);
  const [tpOpen, setTpOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const sendTicket = (items) => { const id = 'FWS-' + (48300 + Math.floor(Math.random() * 600)); setSite({ ...site, ticket: { id, at: 'today', items: items.map((f) => f.k) }, support: { ...site.support, ...Object.fromEntries(items.map((f) => [f.k, 'requested'])) } }); setTicket(false); toast(`Ticket ${id} sent to Flywheel Support`); if (all && !site.testProject) setTpOpen(true); };
  const firstTime = statuses.every((x) => x !== 'done');

  if (viewAs !== 'admin') {
    const mine = STEPS.filter((s) => s.owner === viewAs);
    const who = { compliance: 'Priya', pacs: 'PACS team', engineer: 'Lee' }[viewAs];
    return (
      <div className="ac-page">
        <div className="ac-hero">
          <div className="ac-hero-t">
            <Typography variant="h5" color="muted">{SITE.name} · Site Setup</Typography>
            <h1 className="ac-h1">Welcome, {who}. Dan asked you to set up {mine.length === 1 ? 'one thing' : `${mine.length} things`}.</h1>
            <p className="ac-lead">You only see the steps you own. Everything else on this site is being set up by others, and you can see how they're doing below.</p>
          </div>
        </div>
        <Card title="Your Steps" pad={false}>{mine.map((st) => <SetupRow key={st.k} st={st} site={site} viewAs={viewAs} open={open} mine n={stepStatus(site, st.k) !== 'done' ? 'next' : ''} />)}</Card>
        <Card title="Everyone Else" sub="Read-only" pad={false}>{STEPS.filter((s) => s.owner !== viewAs).map((st) => <SetupRow key={st.k} st={st} site={site} viewAs={viewAs} open={open} />)}</Card>
      </div>
    );
  }

  return (
    <div className="ac-page">
      <div className="ac-hero">
        <div className="ac-hero-t">
          <Typography variant="h5" color="muted">{SITE.name} · {SITE.host}</Typography>
          <h1 className="ac-h1">{all ? 'Your site is set up.' : !asked ? 'Set up your Flywheel site.' : doneN === 0 || (tpl && doneN === tpl.skip.length) ? `Let's set up your ${tpl ? tpl.title.toLowerCase() : 'site'}.` : 'Keep going: your site is part set up.'}</h1>
          <p className="ac-lead">{all ? 'Study admins can now create studies in Trial Builder, and data that arrives is de-identified, classified and checked.' : !asked && site.template ? 'Next, tell us about the data, so we can suggest the right gears and de-ID profile.' : !asked ? 'First, tell us what the site is for. We use it to suggest how to organise groups and projects, who gets which role, and which of the seven areas you can skip.' : 'Seven areas, in an order that keeps patient data protected before any arrives. Hand any step to the person who owns it; they get a setup page with just that step.'}</p>
          <div className="ac-row" style={{ marginTop: 14, gap: 12 }}>
            {!all && asked && next && <Button startIcon={next.icon} onClick={() => open(next.k)}>{statuses.every((x) => x !== 'done') ? 'Start With ' : 'Continue: '}{next.short}</Button>}
            {all && (site.testProject ? <Button startIcon="open" onClick={() => site.live ? window.open(coreUrl(site.testProject), '_blank', 'noopener') : go('core')}>Open Test Project</Button> : <Button startIcon="folder-add" onClick={() => setTpOpen(true)}>Create Your Test Project</Button>)}
            {site.live && site.testProject && <Button variant="outlined" startIcon="settings-gear" onClick={() => setApplyOpen(true)}>Apply Setup To {site.testProject.label}</Button>}
            {all && !site.ticket && <Button variant="outlined" startIcon="email" onClick={() => setTicket(true)}>Send Next Steps To Flywheel Support</Button>}
            {all && site.ticket && <Button startIcon="speed-dashboard" variant="outlined" onClick={() => go('usage')}>Open Usage</Button>}
            <Button variant={firstTime && !asked ? 'outlined' : 'ghost'} color={firstTime && !asked ? 'primary' : 'slate'} startIcon="video-player-controls" onClick={() => setHow(true)}>How Do People Use Flywheel?</Button>
            {!all && asked && <Typography variant="p4" color="muted">About {mins} minutes of hands-on work left</Typography>}
          </div>
        </div>
        <div className="ac-ring" style={{ '--p': doneN / STEPS.length }}>
          <div className="ac-ring-i"><div className="ac-ring-v">{doneN}<span>/{STEPS.length}</span></div><Typography variant="p4" color="muted">done</Typography></div>
        </div>
      </div>

      {!tpl && !all && (
        <Card title="Step 0 · What will this site be used for?" sub="Pick the closest. It decides the suggested group structure, roles, de-ID profile, gears and apps, and which steps you can skip. Nothing is created yet.">
          <div className="ac-tpls">
            {TEMPLATES.map((t) => (
              <button key={t.k} className="ac-tpl" onClick={() => { setSite({ ...site, template: t.k, skipped: { ...site.skipped, ...Object.fromEntries(t.skip.map((k) => [k, true])) } }); toast(`Setup tailored for ${t.title}`); }}>
                <span className="ac-tpl-i"><Icon name={t.icon} color="primary" decorative /></span>
                <b>{t.title}</b><span>{t.desc}</span>
                <span className="ac-tpl-f">{t.shape}</span>
              </button>
            ))}
          </div>
          <div className="ac-row" style={{ marginTop: 12 }}><Button size="small" variant="ghost" color="slate" onClick={() => setSite({ ...site, template: 'other', skipped: site.skipped })}>Something else: I'll choose everything myself</Button></div>
        </Card>
      )}
      {how && <HowDialog onClose={() => setHow(false)} />}
      {ticket && <TicketDialog site={site} onClose={() => { setTicket(false); if (all) { setSite({ ...site, ticketLater: true }); if (!site.testProject) setTpOpen(true); } }} send={sendTicket} />}
      {applyOpen && <ApplySetupDialog site={site} onClose={() => setApplyOpen(false)} />}
      {tpOpen && <TestProjectDialog site={site} create={site.live ? createTP : undefined} onClose={() => setTpOpen(false)} done={(tp) => { setSite((s) => ({ ...s, testProject: tp })); setTpOpen(false); if (site.live) { window.open(coreUrl(tp), '_blank', 'noopener'); return; } go('core'); }} />}
      {site.template && !site.data && !all && <DataQuestion site={site} setSite={setSite} toast={toast} />}
      {tpl && !all && <div className="ac-row ac-tplbar"><Icon name={tpl.icon} color="secondary" size="small" decorative /><span>Set up for <b>{tpl.title}</b>{site.data && dataSummary(site.data) ? <> with <b>{dataSummary(site.data)}</b></> : ''}. {tpl.shape}</span><Button size="small" variant="ghost" color="slate" onClick={() => setSite({ ...site, template: null, data: null, skipped: Object.fromEntries(Object.entries(site.skipped).filter(([k]) => !tpl.skip.includes(k))) })}>Change</Button></div>}

      <div className="ac-split" style={asked || all ? undefined : { opacity: .45, pointerEvents: 'none' }} aria-hidden={!asked && !all}>
        <div className="ac-col">
          {PHASES.map((ph, pi) => {
            const steps = STEPS.filter((s) => s.phase === pi);
            return (
              <div key={ph} className="ac-phase">
                <div className="ac-phase-h"><span className="ac-phase-n">{pi + 1}</span><Typography variant="h5" color="muted">{ph}</Typography></div>
                <div className="ac-card" style={{ overflow: 'visible' }}>{steps.map((st) => <SetupRow key={st.k} st={st} n={next && st.k === next.k && !all ? 'next' : ''} site={site} viewAs={viewAs} open={open} assign={assign} skip={(k) => { setSite({ ...site, skipped: { ...site.skipped, [k]: true }, assigned: { ...site.assigned, [k]: undefined }, ...(k === 'scanners' ? { scannersLater: !!site.ingest?.includes('scanner') } : {}) }); toast(k === 'scanners' ? 'Scanners skipped for now. Set them up any time from this page.' : `${byK(k).short} skipped`); }} />)}</div>
              </div>
            );
          })}
        </div>
        <div className="ac-col">
          <SiteFeaturesCard site={site} setSite={setSite} toast={toast} all={all} openTicket={() => setTicket(true)} />
          <Card title="Who's Helping">
            <div className="ac-col" style={{ gap: 10 }}>
              {Object.keys(OWNERS).map((o) => {
                const steps = STEPS.filter((s) => s.owner === o);
                const who = o === 'admin' ? 'You' : steps.map((s) => site.assigned[s.k]).find(Boolean);
                return <div key={o} className="ac-row" style={{ justifyContent: 'space-between' }}><OwnerTag k={o} /><span className="ac-small">{who || <i style={{ color: 'var(--typography-light)' }}>Not assigned ({steps.length} step{steps.length > 1 ? 's' : ''})</i>}</span></div>;
              })}
            </div>
          </Card>
          {all && <Card title="Needs Attention" sub="Site health, checked hourly">
            <div className="ac-col" style={{ gap: 10 }}>
              {site.devices.filter((d) => d.stale).map((d) => <div key={d._id} className="ac-sup"><Icon name="warning" color="orange" size="small" decorative /><div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>{d.label} is quiet</b><Typography variant="p4" color="muted">No studies for {d.last.replace(' ago', '')}. It usually sends daily.</Typography></div><Button size="small" variant="ghost" onClick={() => go('scanners')}>Open</Button></div>)}
              {site.users.filter((u) => u.status === 'invited').length > 0 && <div className="ac-sup"><Icon name="email" color="orange" size="small" decorative /><div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>{site.users.filter((u) => u.status === 'invited').length} invites not accepted</b></div><Button size="small" variant="ghost" onClick={() => go('people')}>Open</Button></div>}
              <div className="ac-sup"><Icon name="done-check" color="green" size="small" decorative /><div style={{ flex: 1 }}><b style={{ fontSize: 13 }}>De-ID covers every way in</b><Typography variant="p4" color="muted">Uncovered upload paths are blocked in profiled projects.</Typography></div></div>
            </div>
          </Card>}
          {!all && <Card title="When You're Done">
            <ul className="ac-ul">
              <li>Study admins create studies in <b>Trial Builder</b>.</li>
              <li>Sites upload through <b>Site Upload</b>, de-identified on their computer.</li>
              <li>Readers land straight in the <b>Reader Workspace</b>.</li>
              <li>You send Flywheel Support one next-steps ticket for anything that needs turning on.</li>
              <li>We create a test project in your group and take you to it in Flywheel.</li>
              <li>This page becomes your site health overview.</li>
            </ul>
          </Card>}
        </div>
      </div>
    </div>
  );
}

// ---------- area pages: empty state + populated state ----------
function Empty({ st, needs, children, onStart }) {
  return (
    <div className="ac-empty">
      <ContextLayout width="medium" icon={st.icon} iconColor="primary" title={st.title} description={st.why}>
        <div className="ac-col" style={{ alignItems: 'center', gap: 16 }}>
          <div className="ac-row"><Button startIcon="add-new-create" onClick={onStart}>{{ people: 'Create Group And Invite', ingest: 'Choose Ways In', deid: 'New De-ID Profile', scanners: 'Add Scanner Or PACS', gears: 'Install Starter Gears', apps: 'Turn On Apps', usage: 'Set Up Monthly Report' }[st.k]}</Button></div>
          {needs && <div className="ac-needs"><Typography variant="h5" color="muted">You'll need</Typography><ul className="ac-ul">{needs.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          {children}
        </div>
      </ContextLayout>
    </div>
  );
}
function AreaHead({ st, actions, children }) {
  return <div className="ac-areah"><div><Typography variant="h3">{st.short}</Typography><Typography variant="p4" color="muted">{children}</Typography></div><div className="ac-row">{actions}</div></div>;
}

function PeoplePage({ site, start, setSite }) {
  const st = byK('people');
  if (site.users.length <= 1 && !site.groups.length) return <Empty st={st} onStart={start} needs={['A name for your first group: the team, sponsor or department that owns the work', 'Email addresses of the people to invite', 'Optional: single sign-on, requested from Flywheel Support']} />;
  return <div className="ac-page"><AreaHead st={st} actions={<Button startIcon="add-user" onClick={start}>Invite People</Button>}>Access comes from templates, so each grant shows where it came from.</AreaHead>
    {site.live && (site.pendingPeople || []).length > 0 && <Card title="Need A Flywheel Account First" sub="This app can't create accounts. Add them in Admin › Users, then invite them here again to put them in the group.">
      <div className="ac-col"><div className="ac-row" style={{ flexWrap: 'wrap' }}>{site.pendingPeople.map((e) => <Tag key={e} title={e} color="orange" />)}</div>
        <div className="ac-row"><Button size="small" startIcon="open" onClick={() => window.open(siteOrigin() + '/#/admin/users', '_blank', 'noopener')}>Open Admin › Users</Button><Button size="small" variant="ghost" color="slate" onClick={() => setSite((s) => ({ ...s, pendingPeople: [] }))}>Clear List</Button></div></div></Card>}
    <Card title="Groups" sub="Every person, study and project sits in a group" actions={<Button size="small" variant="outlined" startIcon="folder-add" onClick={start}>New Group</Button>} pad={false}><Table rowKey="_id" dense rows={site.groups} columns={[
      { key: 'label', header: 'Group' }, { key: '_id', header: 'ID', render: (g) => <span style={mono}>{g._id}</span> },
      { key: 'p', header: 'Projects', render: (g) => g.projects.length ? g.projects.join(', ') : <span style={{ color: 'var(--typography-light)' }}>None yet (created in Trial Builder)</span> },
      { key: 'n', header: 'People', align: 'right', render: (g) => site.users.filter((u) => u.scope === g.label).length },
    ]} /></Card>
    <Card title="People" pad={false}><Table rowKey="_id" rows={site.users} columns={[
      { key: 'name', header: 'Person', render: (u) => <div className="ac-row"><Avatar size="small" content="initial" initial={(u.firstname || u._id)[0].toUpperCase()} color="secondary" /><div><div>{userName(u)}</div><div style={{ ...mono, color: 'var(--typography-light)' }}>{u._id}</div></div></div> },
      { key: 'access', header: 'Access', render: (u) => ACCESS.find((a) => a.k === u.access)?.title },
      { key: 'scope', header: 'Where' },
      { key: 'source', header: 'Comes From', render: (u) => <Tag title={u.source === 'You' ? 'Site owner' : `Template · ${ACCESS.find((a) => a.k === u.access)?.title}`} color="slate" /> },
      { key: 'status', header: 'Status', render: (u) => u.status === 'invited' ? <Tag title="Invited" color="orange" icon="email" /> : <Tag title="Active" color="green" /> },
    ]} /></Card></div>;
}
function IngestPage({ site, start, connect }) {
  const st = byK('ingest');
  if (!site.ingest) return <Empty st={st} onStart={start} needs={['A rough idea of who uploads: researchers, trial sites, scanners or scripts', 'For bulk import: the bucket name and credentials', 'For scanners: the scanner or PACS team']} />;
  return <div className="ac-page"><AreaHead st={st} actions={<Button startIcon="edit" variant="outlined" color="slate" onClick={start}>Change Ways In</Button>}>Every way in is de-identified by your profile, except attachments.</AreaHead>
    <div className="ac-apps">{INGEST.map((m) => { const on = site.ingest.includes(m.k); return <div key={m.k} className="ac-appcard" style={on ? undefined : { opacity: .5 }}><div className="ac-row"><Icon name={m.icon} color={on ? 'primary' : 'slate'} decorative /><b>{m.title}</b>{on ? <Tag title="On" color="green" /> : <Tag title="Off" color="slate" />}</div><Typography variant="p4" color="muted">{m.desc}</Typography></div>; })}</div>
    {site.ingest.includes('cloud') && <Card title="Cloud Storage" sub="Tested on save and re-checked nightly" actions={<Button size="small" startIcon="add-server" onClick={connect}>Connect Bucket</Button>} pad={false}>
      {site.storages.length ? <Table rowKey="_id" rows={site.storages} columns={[
        { key: 'label', header: 'Name' }, { key: 'bucket', header: 'Location', render: (x) => <span style={mono}>{x.bucket}</span> },
        { key: 'use', header: 'Used For', render: (x) => [x.import && 'Import', x.export && 'Export'].filter(Boolean).join(' + ') },
        { key: 'visibility', header: 'Who Can Use It' }, { key: 'test', header: 'Connection', render: () => <Tag title="Tested" color="green" icon="done-check" /> },
      ]} /> : <div className="ac-card-b">{site.storageLater ? <AlertPanel severity="info" title="Bucket skipped for now" description="You're starting with files from your laptop. Connect a bucket when you're ready for bulk import." /> : <AlertPanel severity="warning" title="No bucket connected yet" description="Bulk import is on, but there is nothing to import from. Connect a bucket to finish this step." />}</div>}
    </Card>}
  </div>;
}
function DeidPage({ site, start }) {
  const st = byK('deid');
  if (!site.profiles.length) return <Empty st={st} onStart={start} needs={['Your institution\'s de-identification policy (or use a standard template)', 'Whether dates must be kept, removed or shifted', 'Someone from Compliance / QA to sign it']}>
    <AlertPanel severity="warning" title="No profile yet" description="Until a profile applies, anything imported is stored exactly as sent, patient details included." />
  </Empty>;
  return <div className="ac-page"><AreaHead st={st} actions={<Button startIcon="add-new-create" onClick={start}>New Profile</Button>}>Profiles are versioned and signed. A new version needs a new signature.</AreaHead>
    <Card pad={false}><Table rowKey="_id" rows={site.profiles} columns={[
      { key: 'label', header: 'Profile' }, { key: 'version', header: 'Version', render: (p) => 'v' + p.version },
      { key: 'template', header: 'Based On', render: (p) => DEID_TEMPLATES.find((d) => d.k === p.template)?.title },
      { key: 'scope', header: 'Applies To', render: (p) => p.scope.join(', ') },
      { key: 'signed', header: 'Signed', render: (p) => p.signed ? <Tag title={`${p.signed.by.split('@')[0]} · ${p.signed.at}`} color="green" icon="check-mark-certificate" /> : <Tag title="Waiting For Sign-Off" color="orange" /> },
    ]} /></Card>
    <Card title="Coverage" sub="Which ways in are de-identified for the projects this profile covers">
      <div className="ac-grid2"><ul className="ac-ul ok"><li>Bulk Import</li><li>Scanners and PACS</li><li>Site Upload</li><li>CLI import with rule sets</li></ul><ul className="ac-ul no"><li>Attachments (blocked by profile setting)</li><li>fw upload (blocked)</li><li>Session moves from other projects (warns)</li></ul></div>
    </Card></div>;
}
function ScannersPage({ site, start, setSite, toast }) {
  const st = byK('scanners');
  if (!site.devices.length) return <Empty st={st} onStart={start} needs={['DICOM receive turned on by Flywheel Support (one time)', 'The device\'s AE title, host and port', 'The scanner or PACS team, to send one test study']}>
    {!site.features.dimse && <div className="ac-row"><Tag title={site.support.dimse === 'requested' ? `DICOM Receive: In ${site.ticket?.id || 'Ticket'}` : 'DICOM Receive: Off On This Site'} color="orange" icon="warning" /><Typography variant="p4" color="muted">{site.support.dimse === 'requested' ? 'Flywheel Support is turning it on.' : 'It goes in your next-steps ticket to Flywheel Support.'}</Typography></div>}
  </Empty>;
  return <div className="ac-page"><AreaHead st={st} actions={<Button startIcon="add-new-create" onClick={start}>Add Device</Button>}>Each device is tested end to end. You're alerted when one goes quiet.</AreaHead>
    {site.devices.some((d) => d.stale) && <AlertPanel severity="warning" title="Hospital PACS (Sectra) hasn't sent anything for 3 days" description="It usually sends daily. Check with the PACS team, or send a test study." />}
    <Card pad={false}><Table rowKey="_id" rows={site.devices} columns={[
      { key: 'label', header: 'Device' }, { key: 'aet', header: 'AE Title', render: (d) => <span style={mono}>{d.aet}</span> },
      { key: 'host', header: 'Host', render: (d) => <span style={mono}>{d.host}:{d.port}</span> },
      { key: 'project', header: 'Sends To' }, { key: 'studies', header: 'Studies', align: 'right' },
      { key: 'last', header: 'Last Study', render: (d) => d.stale ? <Tag title={d.last} color="orange" icon="warning" /> : d.last },
    ]} /></Card></div>;
}
function GearsPage({ site, start }) {
  const st = byK('gears');
  if (!site.gears.length) return <Empty st={st} onStart={start} needs={['Nothing: the starter set is picked for you', 'Decide who may run gears by hand (rules run them automatically)']} />;
  return <div className="ac-page"><AreaHead st={st} actions={<><Button variant="outlined" color="slate" startIcon="open">Open Gear Discovery</Button><Button startIcon="download" onClick={start}>Install More</Button></>}>Installed from the Gear Exchange. Updates and usage live in Gear Discovery.</AreaHead>
    <Card pad={false}><Table rowKey="k" rows={site.gears.map((g) => ({ ...g, ...GEAR_CATALOG.find((c) => c.k === g.k) }))} columns={[
      { key: 'label', header: 'Gear', render: (g) => <div><div>{g.label}</div><div style={{ ...mono, color: 'var(--typography-light)' }}>{g.name} {g.version}</div></div> },
      { key: 'who', header: 'Who Can Run It' }, { key: 'rules', header: 'In New Projects', render: (g) => g.rules ? <Tag title="Standard Rule" color="primary" /> : '—' },
      { key: 's', header: 'Status', render: (g) => g.pending ? <Tag title="Installs With Test Project" color="orange" icon="clock-history" /> : <Tag title={g.live ? `Installed ${g.live.version}` : 'Up To Date'} color="green" icon="done-check" /> },
    ]} /></Card>
    {(site.tags || []).length > 0 && <Card title="Workflow Tags" sub={`On ${site.groups[0]?.label || 'your group'}. Gears add them, rules and apps act on them.`}><div className="ac-row" style={{ flexWrap: 'wrap' }}>{site.tags.map((t) => <span key={t} className="ac-tagchip">{t}</span>)}</div></Card>}</div>;
}
function AppsPage({ site, start }) {
  const st = byK('apps');
  if (!site.apps.length) return <Empty st={st} onStart={start} needs={['Which roles work on this site (readers, study admins, data managers)', 'Nothing to host: the apps are ready to turn on']} />;
  return <div className="ac-page"><AreaHead st={st} actions={<Button startIcon="add-new-create" onClick={start}>Turn On More</Button>}>Each role lands in its own app, from the app rail and Flywheel Home.</AreaHead>
    <div className="ac-apps">{site.apps.map((x) => { const a = APP_CATALOG.find((c) => c.k === x.k); return <div key={a.k} className="ac-appcard"><div className="ac-row"><Icon name={a.icon} color="primary" decorative /><b>{a.name}</b><Tag title="On" color="green" /></div><Typography variant="p4" color="muted">{a.desc}</Typography><div className="ac-row" style={{ flexWrap: 'wrap' }}>{x.roles.map((r) => <Tag key={r} title={r} color="slate" />)}</div></div>; })}</div></div>;
}
function UsagePage({ site, start }) {
  const st = byK('usage');
  const hasData = site.devices.length > 0;
  if (!site.report && !hasData) return <Empty st={st} onStart={start} needs={['Who should get the report (finance, operations)']}>
    <div className="ac-ghost"><div className="ac-ghost-bars">{[3, 5, 4, 7, 6, 9].map((h, i) => <i key={i} style={{ height: h * 8 }} />)}</div><Typography variant="p4" color="muted">Storage, compute and active users appear here once the first data arrives.</Typography></div>
  </Empty>;
  const max = Math.max(...USAGE.months.map((m) => m[1]));
  return <div className="ac-page"><AreaHead st={st} actions={<><Button variant="outlined" color="slate" startIcon="download">Download CSV</Button>{!site.report && <Button onClick={start}>Set Up Monthly Report</Button>}</>}>Updated hourly, including today.{site.report ? ` ${site.report.every} report goes to ${site.report.to.join(', ')}.` : ''}</AreaHead>
    <div className="ac-grid4"><Stat label="Storage" value="4.3 TB" sub="+0.4 TB this month" icon="servers-database" /><Stat label="Compute" value="220 h" sub="December so far" icon="timer-clock-style" /><Stat label="Active Users" value="22" sub="last 30 days" icon="user-group" /><Stat label="Sessions Added" value="807" sub="last 30 days" icon="radiology-scan" /></div>
    <div className="ac-grid2">
      <Card title="Storage By Month (TB)"><div className="ac-bars">{USAGE.months.map(([m, tb]) => <div key={m} className="ac-bar"><i style={{ height: `${(tb / max) * 140}px` }} /><span>{m}</span><b>{tb}</b></div>)}</div></Card>
      <Card title="By Project" pad={false}><Table rowKey="0" dense rows={USAGE.projects.map((p) => ({ 0: p[0], tb: p[1], h: p[2], s: p[3] }))} columns={[{ key: '0', header: 'Project' }, { key: 'tb', header: 'TB', align: 'right' }, { key: 'h', header: 'Compute h', align: 'right' }, { key: 's', header: 'Sessions', align: 'right' }]} /></Card>
    </div></div>;
}

// ---------- info panel ----------
function Diagnostics({ refresh }) {
  const [, force] = useState(0);
  const [busy, setBusy] = useState(false);
  const calls = DIAG.calls.slice(-40).reverse();
  return <div className="ac-sect"><Typography variant="h5" color="muted">Diagnostics</Typography>
    <div className="ac-row" style={{ flexWrap: 'wrap' }}><Button size="small" variant="outlined" color="slate" startIcon="refresh" onClick={async () => { await refresh(); force((x) => x + 1); }}>Reload Site Data</Button>
      <Button size="small" variant="outlined" color="slate" disabled={busy} onClick={async () => { setBusy(true); await probeWrites(LIVE.ext); setBusy(false); force((x) => x + 1); }}>{busy ? 'Probing...' : 'Probe Write Access'}</Button></div>
    {DIAG.probes.length > 0 && <ul className="ac-diag">{DIAG.probes.map((p) => <li key={p}>{p}</li>)}</ul>}
    <Typography variant="p4" color="light">{DIAG.calls.length} calls, {DIAG.calls.filter((c) => c.status === 'ERR').length} failed. Newest first.</Typography>
    <ul className="ac-diag">{calls.map((c, i) => <li key={i} className={c.status === 'ERR' ? 'err' : ''}>{c.method} {c.path} · {c.status} · {c.ms} ms{c.error ? ` · ${c.error.slice(0, 120)}` : ''}</li>)}</ul>
    <Typography variant="p4" color="light">Notes</Typography>
    <ul className="ac-diag">{DIAG.notes.slice(-30).reverse().map((n, i) => <li key={i}>{n}</li>)}</ul>
  </div>;
}
function InfoPanel({ onClose, kind, viewAs, refresh }) {
  const live = kind === 'live';
  return (
    <PanelLayout width="360px" border="left" header={<div className="ac-panel-h"><Typography variant="h3">Info</Typography><IconButton icon="close" size="small" color="slate" aria-label="Close panel" onClick={onClose} /></div>}>
      <div className="ac-panel-b">
        <div className="ac-sect"><Typography variant="h5" color="muted">Context</Typography>
          <div className="ac-kv"><span>Site</span><span>{live ? LIVE.host : `${SITE.name} (fictional)`}</span></div>
          {LIVE && <div className="ac-kv"><span>Signed In As</span><span>{LIVE.user?.id || LIVE.user?.email || 'unknown'}</span></div>}
          <div className="ac-kv"><span>Viewing As</span><span>{OWNERS[viewAs].title}</span></div>
          <div className="ac-kv"><span>State</span><span>{{ live: 'This site, live', new: 'Demo: new site', partial: 'Demo: part set up', done: 'Demo: set up' }[kind]}</span></div>
        </div>
        <div className="ac-sect"><Typography variant="h5" color="muted">Application</Typography>
          <div className="ac-kv"><span>App</span><span style={mono}>admin-console/{APP.version}</span></div>
          <div className="ac-kv"><span>Build</span><span style={mono}>{APP.commit} · {APP.built}</span></div>
          <div className="ac-kv"><span>Mode</span>{live ? <Tag title="Live" color="green" /> : <Tag title="Demo Data" color="orange" />}</div>
          <div className="ac-kv"><span>Tier</span><span>Research Preview</span></div>
          <div className="ac-kv"><span>Source</span><a href="https://github.com/danjamesrafter-crypto/admin-console-harness" target="_blank" rel="noopener noreferrer">admin-console-harness</a></div>
          <div className="ac-kv"><span>Based On</span><a href={MAP_URL} target="_blank" rel="noopener noreferrer">Flywheel persona workflow map</a></div>
        </div>
        <div className="ac-sect"><Typography variant="h5" color="muted">Method</Typography>
          <ul className="ac-ul">
            <li>A step is done when its result exists and was tested: a person invited, ways in chosen (and a bucket tested, if bulk import is on), a de-ID profile signed and applied, a device test study received, a gear installed, an app on, a report recipient set.</li>
            <li>Step order follows data risk: de-ID comes before scanners so nothing arrives with patient details.</li>
            <li>Time estimates are design targets from the workflow map's proposed click paths, not measurements.</li>
            <li>Writes marked "proposed" (access templates, blocking uncovered upload paths, assign-a-step) have no Flywheel API today.</li>
          </ul>
        </div>
        <div className="ac-sect"><Typography variant="h5" color="muted">Data</Typography>
          {live ? <><div className="ac-kv"><span>Live</span><span>Groups, people, roles, projects, installed gears, group tags and site config, read now through the extension SDK as you.</span></div>
            <div className="ac-kv"><span>This browser</span><span>Your setup answers and the simulated steps (de-ID, ways in, scanners, apps, usage, ticket).</span></div></>
          : <div className="ac-kv"><span>All data</span><span>Synthetic. People, devices, buckets and usage are made up.</span></div>}
        </div>
        {LIVE && <Diagnostics refresh={refresh} />}
        <div className="ac-sect"><Typography variant="h5" color="muted">Libraries</Typography>
          <div className="ac-kv"><span><a href="https://react.dev" target="_blank" rel="noopener noreferrer">React</a></span><span>{React.version} · MIT</span></div>
          <div className="ac-kv"><span>Flywheel Vision Design System</span><span>vision-react bundle · Flywheel</span></div>
          <div className="ac-kv"><span>Flywheel Extension SDK</span><span>{LIVE ? '0.14.9' : 'not loaded (demo)'}</span></div>
          <div className="ac-kv"><span>Build tool</span><span>esbuild</span></div>
        </div>
      </div>
    </PanelLayout>
  );
}

// ---------- app ----------
// ---------- end of setup: a test project, then hand off to Core ----------
const JOB_ORDER = ['fmi', 'classifier', 'thumbs', 'dicomqc', 'dcm2niix', 'totalseg', 'radiomics'];
const installedGears = (site) => GEAR_CATALOG.filter((g) => site.gears.some((x) => x.k === g.k));
const coreUrl = (tp) => `${LIVE ? siteOrigin() : 'https://' + SITE.host}/#/projects/${tp.id}/sessions`;
// Live: install missing picked gears, then make sure each has an enabled rule in the project, then record the setup.
// What the admin picked in the Gears step (1.0.x saved only gearPrefs); before any pick, the installed catalog gears.
const pickedGears = (s) => (s.gearPicks?.length ? s.gearPicks : Object.keys(s.gearPrefs || {}).length ? Object.keys(s.gearPrefs) : s.gears.filter((g) => g.live).map((g) => g.k)).filter((k) => (s.gearPrefs?.[k]?.rules) !== false);
function ApplyRun({ site, pid, onDone }) {
  const [st, setSt] = useState({ install: 'todo', rules: 'todo', info: 'todo' });
  const [msg, setMsg] = useState('');
  const [rep, setRep] = useState(null);
  const [err, setErr] = useState(null);
  const picks = pickedGears(site);
  const needInstall = picks.some((k) => !site.gears.some((g) => g.k === k && g.live));
  useEffect(() => { let off = false; (async () => {
    try {
      const r = await applySetup(LIVE.ext, LIVE.api, { pid, picks, catalog: GEAR_CATALOG, installed: [...LIVE.data.installed], by: `admin-console/${APP.version}`,
        onStep: (k, v, m) => { if (off) return; setSt((x) => ({ ...x, [k]: v })); if (m) setMsg(m); } });
      setSt((x) => ({ ...x, info: 'running' }));
      const tpl = TEMPLATES.find((t) => t.k === site.template);
      await writeProjectSetup(LIVE.api, pid, { by: `admin-console/${APP.version}`, at: new Date().toISOString(), use_case: tpl?.title || null, data: site.data || null, ways_in: site.ingest || [],
        gears: picks, group_tags: site.tags || [], deid_profile: site.profiles.find((p) => p.signed)?.label || null, deid_applied: false, apps: (site.apps || []).map((a) => a.k) });
      setSt((x) => ({ ...x, info: 'done' })); setRep(r); onDone && onDone(r);
    } catch (e) { setErr(errText(e)); }
  })(); return () => { off = true; }; }, []);
  const line = (k, t) => <div className="ac-check">{st[k] === 'done' ? <Icon name="done-check" color="green" size="small" decorative /> : st[k] === 'running' ? <ProgressSpinner size="small" /> : <Icon name="circle" color="slate" size="small" decorative />}<span>{t}</span></div>;
  return <div className="ac-col">
    <div className="ac-checks">
      {needInstall && line('install', 'Install the picked gears that aren\'t on this site yet (one File Curator job, a few minutes)')}
      {line('rules', 'Add a rule for each picked gear and switch it on')}
      {line('info', 'Record the setup on the project (Information tab)')}
    </div>
    {msg && !rep && !err && <Typography variant="p4" color="muted">{msg}</Typography>}
    {err && <AlertPanel severity="error" title="Setup didn't finish" description={err} />}
    {rep && <div className="ac-col" style={{ gap: 6 }}>
      {rep.installed.length > 0 && <Typography variant="p4"><b>Installed:</b> {rep.installed.join(', ')}</Typography>}
      <Typography variant="p4"><b>Rules added:</b> {rep.rules.join(', ') || 'none needed'}. <b>Switched on:</b> {rep.enabled.join(', ') || 'none needed'}.</Typography>
      {rep.widened?.length > 0 && <Typography variant="p4" color="muted"><b>Broader rule:</b> {rep.widened.map(([l, how]) => `${l} (${how}; this site refused the narrower rule)`).join('; ')}.</Typography>}
      {rep.skipped.length > 0 && <Typography variant="p4" color="muted"><b>Not set up:</b> {rep.skipped.map(([l, why]) => `${l} (${why})`).join('; ')}.</Typography>}
      <Typography variant="p4" color="muted">De-ID profiles, scanners and apps are still simulated in this version; the intended de-ID profile is recorded on the project.</Typography>
    </div>}
  </div>;
}
function ApplySetupDialog({ site, onClose, onDone }) {
  const [fin, setFin] = useState(false);
  return <Dialog open title={`Apply Setup To ${site.testProject.label}`} icon="settings-gear" width="medium" onClose={onClose}
    actions={<><Button variant="ghost" color="slate" onClick={onClose}>{fin ? 'Close' : 'Run In Background'}</Button>{fin && <Button startIcon="open" onClick={() => window.open(coreUrl(site.testProject), '_blank', 'noopener')}>Open It In Flywheel</Button>}</>}>
    <ApplyRun site={site} pid={site.testProject.id} onDone={() => { setFin(true); onDone && onDone(); }} />
  </Dialog>;
}
function TestProjectDialog({ site, onClose, done, create }) {
  const groups = site.groups.length ? site.groups : [{ _id: 'default', label: 'Your Group' }];
  const [gid, setGid] = useState(groups[0]._id);
  const g = groups.find((x) => x._id === gid);
  const [label, setLabel] = useState('Test Project');
  const [sample, setSample] = useState(true);
  const [phase, setPhase] = useState('form');
  const [made, setMade] = useState(null);
  const [err, setErr] = useState(null);
  const prof = site.profiles.find((p) => p.signed);
  const gears = installedGears(site);
  const rules = site.gears.some((x) => x.rules) ? ruleList(gears).length : 0;
  const people = site.users.filter((u) => u.scope === g.label).length;
  const tp = { id: '6759c1e2a4f0b3', label, group: g.label, gid: g._id, sample: LIVE ? false : sample, at: new Date().toISOString().slice(0, 10) };
  const items = [`Create ${label} in ${g.label}`, prof ? `Apply de-ID profile: ${prof.label}` : 'No de-ID profile to apply (skipped)', rules ? `Add ${rules} gear rules` : 'No gear rules (turned off)', `Give access to ${people} ${people === 1 ? 'person' : 'people'} in ${g.label}`].concat(sample ? ['Load a synthetic sample: 1 subject, 1 CT session (no real patient data)'] : []);
  return <Dialog open title="Try It Out: Your Test Project" icon="folder-add" width="medium" onClose={onClose}
    actions={phase === 'form' ? <><Button variant="ghost" color="slate" onClick={onClose}>Not Now</Button><Button startIcon="folder-add" disabled={!label.trim()} onClick={async () => {
        if (!create) return setPhase('run');
        setPhase('saving'); setErr(null);
        try { setMade(await create({ ...tp })); setPhase('apply'); } catch (e) { setErr(errText(e)); setPhase('form'); }
      }}>Create Test Project</Button></>
      : phase === 'saving' ? <Button disabled startIcon="clock-history">Creating In Flywheel...</Button>
      : <Button startIcon="open" disabled={phase !== 'ok'} onClick={() => done(made ? { ...tp, id: made._id } : tp)}>Open It In Flywheel</Button>}>
    <div className="ac-col">
      {err && <AlertPanel severity="error" title="Flywheel didn't create the project" description={err} />}
      {phase === 'form' || phase === 'saving' ? <>
        <Typography variant="p4" color="muted">Everything you just set up comes together in one project, so you can see it working before real data arrives. Delete it whenever you like.</Typography>
        <div className="ac-row" style={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <Field label="Group"><Select name="tpg" value={gid} onChange={setGid} width={240}>{groups.map((x) => <SelectItem key={x._id} value={x._id}>{x.label}</SelectItem>)}</Select></Field>
          <Field label="Project Name"><TextInput name="tpn" value={label} onChange={setLabel} width={240} /></Field>
        </div>
        <ul className="ac-ul">{items.slice(1).map((t) => <li key={t}>{t}</li>)}</ul>
        {LIVE ? <Typography variant="p4" color="muted">Live: this creates a real project in {g.label} on this site, tagged test-data, with a rule for each picked gear that's installed here. Upload a synthetic sample to it yourself to watch the rules run.</Typography>
          : <Checkbox title="Load a small synthetic sample so you can watch the rules run" checked={sample} onChange={setSample} />}
      </> : <>
        {made ? <><div className="ac-check"><Icon name="done-check" color="green" size="small" decorative /><span>Created {label} in {g.label}, tagged test-data. Access comes from the group.</span></div>
          <ApplyRun site={site} pid={made._id} onDone={() => setPhase('ok')} /></>
        : <Checks items={items} onDone={() => setPhase('ok')} />}
 {phase === 'ok' && !made && <AlertPanel severity="success" title="Test project ready" description="Next you land on the project page in Flywheel, where the sample is already being processed." />}
      </>}
    </div>
  </Dialog>;
}
function CoreProjectPage({ site, back }) {
  const tp = site.testProject;
  const [tab, setTab] = useState('sessions');
  const [tick, setTick] = useState(0);
  const jobs = JOB_ORDER.filter((k) => site.gears.some((x) => x.k === k && x.rules !== false));
  useEffect(() => { if (!tp?.sample) return; const t = setInterval(() => setTick((x) => x + 1), 1100); return () => clearInterval(t); }, [tp?.sample]);
  if (!tp) return <div className="ac-page"><AlertPanel severity="info" title="No test project yet" description="Finish setup and create one from Get Started." /><div><Button onClick={back}>Back To Get Started</Button></div></div>;
  const prof = site.profiles.find((p) => p.signed);
  const gears = installedGears(site);
  const people = site.users.filter((u) => u.scope === tp.group || u.scope === 'Site');
  const jobState = (j) => tick > j + 1 ? 'done' : tick > j ? 'running' : 'pending';
  const tabs = [['sessions', 'Sessions'], ['rules', 'Gear Rules'], ['deid', 'De-ID'], ['perms', 'Permissions'], ['info', 'Information']];
  return <div className="ac-page">
    <AlertPanel severity="info" title="Preview of the Flywheel Core project page" description={`In the live app, finishing setup takes you straight to ${coreUrl(tp)} (route to confirm with the Core team).`} />
    <div className="ac-core">
      <div className="ac-core-h">
        <div><Typography variant="p4" color="muted">Flywheel Core · {tp.group}</Typography><Typography variant="h3">{tp.label}</Typography>
          <div className="ac-row" style={{ marginTop: 6 }}><Tag title="Test Project" color="secondary" />{tp.sample && <Tag title="Synthetic Sample" color="slate" />}{prof && <Tag title={`De-ID: ${prof.label}`} color="green" icon="protective-mask" />}</div></div>
        <div className="ac-row"><Button variant="outlined" color="slate" startIcon="upload">Upload Data</Button><Button variant="ghost" color="slate" startIcon="arrow-back" onClick={back}>Back To Admin Console</Button></div>
      </div>
      <div className="ac-core-tabs">{tabs.map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab === 'sessions' && (tp.sample ? <div className="ac-col">
        <Table rowKey="s" rows={[{ s: 'SYN-001', ses: 'Baseline', acq: 'CT CHEST W CONTRAST (312 images)' }]} columns={[{ key: 's', header: 'Subject' }, { key: 'ses', header: 'Session' }, { key: 'acq', header: 'Acquisition' }]} />
        <Typography variant="h5" color="muted">Gear Jobs On This Session</Typography>
        <div className="ac-jobs">{jobs.map((k, j) => { const g = GEAR_CATALOG.find((x) => x.k === k); const st = jobState(j); return <div key={k} className={'ac-job ' + st}>
          <Icon name={st === 'done' ? 'done-check' : st === 'running' ? 'clock-history' : 'clock-history'} color={st === 'done' ? 'green' : st === 'running' ? 'orange' : 'slate'} size="small" decorative />
          <b>{g.label}</b><span>{st === 'done' ? 'Complete' : st === 'running' ? 'Running' : 'Waiting for the step before'}</span></div>; })}</div>
        <Typography variant="p4" color="muted">{jobs.every((k, j) => jobState(j) === 'done') ? 'All done. Open the session to see the labels, preview and QC result.' : 'The rules started these on their own when the sample arrived.'}</Typography>
      </div> : <div className="ac-core-empty"><Icon name="upload" color="slate" decorative /><b>Drop files here to try it out</b><Typography variant="p4" color="muted">Synthetic or test data only. Your de-ID profile and gear rules run on anything you add.</Typography></div>)}
      {tab === 'rules' && <Table rowKey="what" dense rows={ruleList(gears).map(([when, what]) => ({ when, what }))} columns={[{ key: 'when', header: 'When' }, { key: 'what', header: 'Then' }]} />}
      {tab === 'deid' && <Typography variant="p4">{prof ? `${prof.label} (v${prof.version}) applies to everything uploaded or imported here.` : 'No de-ID profile applies yet.'}</Typography>}
      {tab === 'perms' && <Table rowKey="_id" dense rows={people} columns={[{ key: '_id', header: 'Person' }, { key: 'access', header: 'Access', render: (u) => ACCESS.find((a) => a.k === u.access)?.title }, { key: 'scope', header: 'From' }]} />}
      {tab === 'info' && <Typography variant="p4">Created by Admin Console setup {tp.at}. Safe to delete: it holds only synthetic data.</Typography>}
    </div>
  </div>;
}

const AREAS = ['people', 'ingest', 'deid', 'scanners', 'gears', 'apps', 'usage'];
function App() {
  const [route, nav] = useHashRoute();
  const page = AREAS.includes(route) || route === 'core' ? route : 'start';
  const initKind = LIVE ? 'live' : (location.search.match(/state=(new|partial|done)/) || [])[1] || 'new';
  const [kind, setKind] = useState(initKind);
  const [site, setSite] = useState(() => initKind === 'live' ? liveState(LIVE.data) : makeState(initKind));
  const live = kind === 'live';
  useEffect(() => { if (live) saveProgress(site); }, [site, live]);
  const [viewAs, setViewAs] = useState('admin');
  const [wiz, setWiz] = useState(null);
  const [assignK, setAssignK] = useState(null);
  const [info, setInfo] = useState(false);
  const [sw, setSw] = useState(false);
  const [dark, setDark] = useState(false);
  const [mode, setMode] = useState((location.search.match(/mode=(fermi|ui)/) || [])[1] || 'ui');
  const [toasts, setToasts] = useState([]);
  useEffect(() => { { const c = document.documentElement.classList; c.toggle('vision-dark', dark); c.toggle('vision-light', !dark); } document.documentElement.dataset.mode = dark ? 'dark' : 'light'; }, [dark]);
  const toast = (title, severity = 'success') => { const id = Math.random(); setToasts((t) => [...t, { id, title, severity }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000); };
  const changeKind = (k) => { setKind(k); setSite(k === 'live' ? liveState(LIVE.data) : makeState(k)); };
  // Re-read the site after a live write; keep this browser's setup answers.
  const refreshLive = async () => { try { LIVE.data = await loadLive(LIVE.api, LIVE.user); setSite((s) => liveState(LIVE.data, Object.fromEntries(PROGRESS_KEYS.map((k) => [k, s[k]])))); } catch (e) { toast('Could not refresh from Flywheel: ' + errText(e), 'error'); } };
  const liveFail = (what, e) => { note(`${what} failed: ${errText(e)}`); toast(`${what} failed: ${errText(e).slice(0, 140)}`, 'error'); };
  const setupGroup = (s) => s.setupGroup || s.groups.find((g) => !['unknown', 'default'].includes(g._id))?._id || s.groups[0]?._id;
  async function livePeople(us, ng, gid) {
    setWiz(null); toast('Saving to Flywheel...', 'info');
    try {
      if (ng) await createGroup(LIVE.api, ng);
      const failed = [], notOnSite = [];
      for (const u of us) {
        try { await addPerson(LIVE.api, { email: u._id, access: u.access, group: gid, permStyle: LIVE.data.permStyle, roles: LIVE.data.roles, users: LIVE.data.users }); }
        catch (e) { if (e instanceof NotOnSite) notOnSite.push(u._id); else { failed.push(u._id); note(`add ${u._id}: ${errText(e)}`); } }
      }
      setSite((s) => ({ ...s, setupGroup: gid || s.setupGroup, peopleLater: !us.length || s.peopleLater, pendingPeople: [...new Set([...(s.pendingPeople || []), ...notOnSite])], assigned: { ...s.assigned, people: undefined }, skipped: { ...s.skipped, people: false } }));
      await refreshLive();
      const added = us.length - failed.length - notOnSite.length;
      toast(`${ng ? `Group ${ng.label} created. ` : ''}${added} added to the group.${notOnSite.length ? ` ${notOnSite.length} need an account first: see People And Access.` : ''}${failed.length ? ` ${failed.length} failed (Info › Diagnostics).` : ''}`, failed.length || notOnSite.length ? 'warning' : 'success');
    } catch (e) { liveFail(ng ? `Creating group ${ng._id}` : 'Adding people', e); }
  }
  async function liveGears(gs, tg) {
    setWiz(null);
    const missing = gs.filter((g) => !site.gears.some((x) => x.k === g.k && x.live));
    const gid = setupGroup(site);
    try {
      const added = gid ? await addGroupTags(LIVE.api, gid, tg, LIVE.data.groups.find((g) => g._id === gid)?.tags || []) : [];
      setSite((s) => ({ ...s, gearPicks: [...new Set([...(s.gearPicks || []), ...gs.map((g) => g.k)])], gearPrefs: { ...(s.gearPrefs || {}), ...Object.fromEntries(gs.map((g) => [g.k, { who: g.who, rules: g.rules }])) }, assigned: { ...s.assigned, gears: undefined }, skipped: { ...s.skipped, gears: false } }));
      await refreshLive();
      toast(`${added.length} tag${added.length === 1 ? '' : 's'} added to ${gid}.${missing.length ? ` ${missing.length} picked gear${missing.length === 1 ? ' isn\'t' : 's aren\'t'} on this site yet: they're installed when you create (or update) your test project.` : ''}`, missing.length ? 'warning' : 'success');
    } catch (e) { liveFail('Adding tags', e); }
  }
  const liveTestProject = async (tp) => createTestProject(LIVE.api, { group: tp.gid, label: tp.label });

  const open = (k, review) => { if (review && k !== 'deid') { nav(k); return; } if (review && k === 'deid' && stepStatus(site, 'deid') === 'done') { nav(k); return; } nav(k === 'usage' && site.report ? 'usage' : page === 'start' ? 'start' : k); setWiz(k); };
  const finish = (k, patch, msg) => { setSite((s) => { const p = patch(s); return { ...s, ...p, assigned: { ...s.assigned, [k]: undefined }, skipped: { ...(p.skipped || s.skipped), [k]: false } }; }); setWiz(null); toast(msg); };
  const W = {
    people: <PeopleWizard site={site} onClose={() => setWiz(null)} done={(us, ng, gid) => live ? livePeople(us, ng, gid) : finish('people', (s) => ({ users: [...s.users, ...us], groups: ng ? [...s.groups, ng] : s.groups, peopleLater: !us.length || s.peopleLater }), us.length ? `${ng ? `Group ${ng.label} created, ` : ''}${us.length} invite${us.length > 1 ? 's' : ''} sent` : `${ng ? `Group ${ng.label} created. ` : ''}Invite people any time from People And Access.`)} />,
    ingest: <IngestWizard site={site} onClose={() => setWiz(null)} done={(pick) => { const needCloud = pick.includes('cloud') && !site.storages.length; finish('ingest', (s) => ({ ingest: pick, skipped: { ...s.skipped, scanners: !pick.includes('scanner') && !s.devices.length } }), `${pick.length} way${pick.length > 1 ? 's' : ''} in saved`); if (needCloud) setTimeout(() => setWiz('storage'), 50); }} />,
    storage: <StorageWizard site={site} onClose={() => setWiz(null)} onSkip={() => finish('ingest', () => ({ storageLater: true }), 'Bucket skipped for now. Connect it any time from Data In.')} done={(x) => finish('ingest', (s) => ({ storages: [...s.storages, x] }), `${x.label} connected`)} />,
    deid: <DeidWizard site={site} viewAs={viewAs} onClose={() => setWiz(null)} done={(p) => finish('deid', (s) => ({ profiles: [p, ...s.profiles.filter((x) => x.signed)] }), `${p.label} signed and applied`)} />,
    scanners: <ScannerWizard site={site} onClose={() => setWiz(null)} onSkip={() => { setSite((s) => ({ ...s, skipped: { ...s.skipped, scanners: true }, scannersLater: true })); setWiz(null); toast('Scanners skipped for now. DICOM receive stays in your next-steps ticket.'); }} done={(d) => finish('scanners', (s) => ({ devices: [...s.devices, d] }), `${d.label} is sending`)} />,
    gears: <GearsWizard site={site} onClose={() => setWiz(null)} done={(gs, tg = []) => live ? liveGears(gs, tg) : finish('gears', (s) => ({ gears: [...s.gears.filter((g) => !gs.some((x) => x.k === g.k)), ...gs], tags: [...new Set([...(s.tags || []), ...tg])] }), `${gs.length} gears installed, ${tg.length} tags added`)} />,
    apps: <AppsWizard site={site} onClose={() => setWiz(null)} done={(as) => finish('apps', (s) => ({ apps: [...s.apps.filter((a) => !as.some((x) => x.k === a.k)), ...as] }), `${as.length} apps turned on`)} />,
    usage: <ReportDialog onClose={() => setWiz(null)} done={(r) => finish('usage', () => ({ report: r }), 'Monthly usage report set up')} />,
  };
  const start = (k) => () => setWiz(k);
  const doneN = STEPS.filter((s) => ['done', 'skipped'].includes(stepStatus(site, s.k))).length;

  let body;
  if (page === 'people') body = <PeoplePage site={site} setSite={setSite} start={start('people')} />;
  else if (page === 'ingest') body = <IngestPage site={site} start={start('ingest')} connect={start('storage')} />;
  else if (page === 'deid') body = <DeidPage site={site} start={start('deid')} />;
  else if (page === 'scanners') body = <ScannersPage site={site} setSite={setSite} toast={toast} start={start('scanners')} />;
  else if (page === 'gears') body = <GearsPage site={site} start={start('gears')} />;
  else if (page === 'apps') body = <AppsPage site={site} start={start('apps')} />;
  else if (page === 'usage') body = <UsagePage site={site} start={start('usage')} />;
  else if (page === 'core') body = <CoreProjectPage site={site} back={() => nav('start')} />;
  else if (mode === 'fermi' && viewAs === 'admin' && !live) body = <div className="ac-page fm-page">
    <div className="fm-wrap">
      <FermiView key={kind} site={site} setSite={setSite} finish={finish} toast={toast} go={nav} openWizard={(k) => { setMode('ui'); setWiz(k); }}
        helpers={{ stepStatus, suggestGears, suggestDeid, offNeeded, ruleList, burnedDefault, suggestTags }} />
      <div className="ac-col fm-side">
        <Card title="Setup Progress" sub="Same setup as the guided screens">
          <div className="ac-row" style={{ gap: 14, marginBottom: 10 }}><div className="ac-ring fm-ring" style={{ '--p': doneN / STEPS.length }}><div className="ac-ring-i"><div className="ac-ring-v">{doneN}<span>/{STEPS.length}</span></div></div></div><Typography variant="p4" color="muted">Switch to Guided Setup any time. Everything Fermi does shows up there too.</Typography></div>
          <div className="ac-col" style={{ gap: 6 }}>{STEPS.map((st) => { const x = stepStatus(site, st.k); return <div key={st.k} className="ac-row" style={{ justifyContent: 'space-between' }}><span className="ac-small">{st.short}</span>{x === 'done' ? <Tag title="Done" color="green" icon="done-check" /> : x === 'skipped' ? <Tag title="Skipped" color="slate" /> : x === 'assigned' ? <Tag title="Assigned" color="orange" /> : <Tag title="To Do" color="slate" />}</div>; })}</div>
        </Card>
        <Card title="How Fermi Works"><ul className="ac-ul"><li>Asks one question at a time, in plain language.</li><li>Shows what it read (the "sources" under each answer).</li><li>Every change is a card you approve. Nothing happens on its own.</li><li>Acts as you: it can only do what your role allows.</li></ul></Card>
      </div>
    </div>
  </div>;
  else body = <>{live && viewAs === 'admin' && <div className="ac-page" style={{ paddingBottom: 0 }}><AlertPanel severity="info" title="Live on this site" description="Real changes, as you: create groups, add people who have an account to a group, group tags, a test project and its gear rules. New accounts are made in Admin › Users (the app isn't allowed to). Still simulated in this version (kept in this browser only): de-ID profiles, ways in and buckets, scanners, gear installs, apps, the usage report and the support ticket." /></div>}<GetStarted site={site} setSite={setSite} viewAs={viewAs} open={open} assign={setAssignK} toast={toast} go={nav} createTP={liveTestProject} /></>;

  const brand = (
    <div className="ac-brand">
      <DropdownMenu open={sw} onOpenChange={setSw} trigger={
        <button type="button" className="ac-brand-btn" aria-haspopup="menu" aria-expanded={sw} aria-label="Switch app">
          <span className="ac-mark" dangerouslySetInnerHTML={{ __html: MARK }} />
          <span className="ac-brand-nm"><b>Flywheel</b><span>Admin Console</span></span>
          <Icon name={sw ? 'chevron-up' : 'chevron-down'} size="small" color="slate" decorative />
        </button>}>
        <DropdownMenuItem icon="home-modern-option-lines" title="Flywheel Home" description="Your apps and what needs attention" onClick={() => setSw(false)} />
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Apps</DropdownMenuLabel>
        <DropdownMenuItem icon="setting-gear" title="Admin Console" description="You are here" selected endContent={<Icon name="done-check" color="primary" size="small" decorative />} onClick={() => setSw(false)} />
        <DropdownMenuItem icon="folder-open" title="Flywheel Core" description="Projects, data and admin" onClick={() => setSw(false)} />
        <DropdownMenuItem icon="settings-gear-square" title="Gear Discovery" description="Gears, usage and the Exchange" onClick={() => setSw(false)} />
        <DropdownMenuItem icon="checklist" title="Trial Builder" description="Set up studies" onClick={() => setSw(false)} />
      </DropdownMenu>
    </div>
  );

  const visible = viewAs === 'admin' ? STEPS : STEPS.filter((s) => s.owner === viewAs);
  return (
    <div className="acx-shell">
      <Navbar>
        {brand}
        <NavbarItem value="start" icon="flag" title={doneN === STEPS.length ? 'Overview' : 'Get Started'} selected={page === 'start'} onClick={() => nav('start')} endContent={doneN < STEPS.length ? `${doneN}/${STEPS.length}` : undefined} />
        <NavbarDivider />
        <NavbarHeader>Site</NavbarHeader>
        {visible.map((s) => {
          const stt = stepStatus(site, s.k);
          return <NavbarItem key={s.k} value={s.k} icon={s.icon} title={s.short} selected={page === s.k} onClick={() => nav(s.k)}
            endContent={stt === 'done' ? <Icon name="done-check" color="green" size="small" decorative /> : stt === 'waiting' || stt === 'assigned' ? <Icon name="clock-history" color="orange" size="small" decorative /> : undefined} />;
        })}
        <NavbarSpacer />
        <NavbarDivider />
        <NavbarItem value="me" title={viewAs === 'admin' ? (live ? `${ME.firstname} ${ME.lastname}`.trim() || ME._id : 'Dan Admin') : { compliance: 'Priya Nair', pacs: 'PACS Team', engineer: 'Lee Wong' }[viewAs]} description={OWNERS[viewAs].title} avatar={<Avatar size="small" content="initial" initial={viewAs === 'admin' ? ((live && ME.firstname?.[0]) || 'D') : viewAs === 'compliance' ? 'P' : viewAs === 'pacs' ? 'S' : 'L'} color="secondary" />} />
      </Navbar>
      <div className="ac-main">
        <div className="ac-top">
          <div className="ac-row" style={{ minWidth: 0 }}>
            <Typography variant="h3" color="light">Admin</Typography><span style={{ color: 'var(--typography-light)' }}>/</span>
            <Typography variant="h3">{page === 'start' ? (doneN === STEPS.length ? 'Overview' : 'Get Started') : page === 'core' ? 'Test Project' : byK(page).short}</Typography>
            {live ? <Tag title={`Live · ${LIVE.host.split('.')[0]}`} color="green" icon="done-check" /> : <Tag title="Demo Data" color="orange" />}
          </div>
          <div className="ac-row">
            {page === 'start' && viewAs === 'admin' && !live && <div className="fm-toggle" role="radiogroup" aria-label="Setup mode">
              <button role="radio" aria-checked={mode === 'ui'} className={mode === 'ui' ? 'on' : ''} onClick={() => setMode('ui')}><Icon name="checklist" size="small" color={mode === 'ui' ? 'primary' : 'slate'} decorative />Guided Setup</button>
              <button role="radio" aria-checked={mode === 'fermi'} className={mode === 'fermi' ? 'on' : ''} onClick={() => setMode('fermi')}><Icon name="star-ai-artificial-intelligence" size="small" color={mode === 'fermi' ? 'secondary' : 'slate'} decorative />Ask Fermi</button>
            </div>}
            <Select name="state" size="compact" width={170} value={kind} onChange={changeKind} aria-label="Demo site state">
              {LIVE && <SelectItem value="live" icon="done-check">This Site (Live)</SelectItem>}
              <SelectItem value="new" icon="flag">New Site</SelectItem>
              <SelectItem value="partial" icon="clock-history">Part Set Up</SelectItem>
              <SelectItem value="done" icon="done-check">Set Up</SelectItem>
            </Select>
            <Select name="viewas" size="compact" width={210} value={viewAs} onChange={(v) => { setViewAs(v); nav('start'); }} aria-label="View as">
              {Object.entries(OWNERS).map(([k, o]) => <SelectItem key={k} value={k} icon={o.icon}>View As {o.title}</SelectItem>)}
            </Select>
            <Tooltip title={dark ? 'Light Mode' : 'Dark Mode'} position="bottom"><IconButton icon="moon-night-mode" color="slate" aria-label="Toggle dark mode" onClick={() => setDark(!dark)} /></Tooltip>
            <Tooltip title="Info and About" position="bottom"><IconButton icon="information-circle" color="slate" aria-label="Info" selected={info} onClick={() => setInfo(!info)} /></Tooltip>
          </div>
        </div>
        <div className="ac-body">
          <div className="ac-scroll">{body}<div className="ac-foot">admin-console/{APP.version} ({APP.commit}) · Research Preview · {live ? `Live: ${LIVE.host}` : 'Demo data, fictional site'}</div></div>
          {info && <div className="ac-side"><InfoPanel onClose={() => setInfo(false)} kind={kind} viewAs={viewAs} refresh={refreshLive} /></div>}
        </div>
      </div>
      {wiz && W[wiz]}
      {assignK && <AssignDialog k={assignK} onClose={() => setAssignK(null)} done={(to) => { setSite({ ...site, assigned: { ...site.assigned, [assignK]: to } }); setAssignK(null); toast(`Sent to ${to}`); }} />}
      <SnackbarContainer>{toasts.map((t) => <Snackbar key={t.id} severity={t.severity} title={t.title} showClose onClose={() => setToasts((x) => x.filter((y) => y.id !== t.id))} />)}</SnackbarContainer>
    </div>
  );
}

function Splash({ msg, error, onDemo }) {
  return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <ContextLayout icon={error ? 'warning' : 'setting-gear'} iconColor={error ? 'orange' : 'primary'} title={error ? 'Open Admin Console from Flywheel' : 'Admin Console'} description={error || msg}>
      {error ? <Button variant="outlined" onClick={onDemo}>See The Demo</Button> : <ProgressBar mode="indeterminate" value={0} />}
    </ContextLayout></div>;
}
async function boot() {
  document.documentElement.classList.remove('vision-dark'); document.documentElement.classList.add('vision-light');
  const root = ReactDOM.createRoot(document.getElementById('root'));
  const showDemo = () => { LIVE = null; root.render(<App />); };
  const wantLive = /\.github\.io$/.test(location.hostname) || /[?&]live\b/.test(location.search);
  if (!wantLive || /[?&]demo\b/.test(location.search)) return showDemo();
  root.render(<Splash msg="Connecting to Flywheel..." />);
  let ext;
  try { ext = await connect(); }
  catch (e) { return root.render(<Splash error={`This page is a Flywheel extension app. Launch it from a project's Launch In menu in Flywheel. (${errText(e)})`} onDemo={showDemo} />); }
  const api = makeApi(ext);
  const host = siteOrigin().replace(/^https?:\/\//, '');
  try {
    root.render(<Splash msg="Reading groups, people and gears..." />);
    const data = await loadLive(api, ext.user);
    LIVE = { ext, api, user: ext.user, data, host };
    // Show the real site and person instead of the demo's fictional ones.
    SITE.name = host.split('.')[0]; SITE.host = host;
    const u = ext.user || {};
    Object.assign(ME, { _id: u.id || u.email || ME._id, firstname: u.firstname || '', lastname: u.lastname || '' });
    root.render(<App />);
  } catch (e) { root.render(<Splash error={`Could not read this site: ${errText(e)}`} onDemo={showDemo} />); }
}
boot();
