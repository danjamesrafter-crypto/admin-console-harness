// Ask Fermi: a scripted mock of the future LLM setup guide (Fermi v2). Nothing here is AI-generated.
// Every change is a Proposed card the user approves; approving runs the same patch as the guided UI.
import { SITE, STEPS, TEMPLATES, ACCESS, INGEST, MODALITIES, TAS, DEID_TEMPLATES, GEAR_CATALOG, APP_CATALOG, FEATURES, ME } from './data.js';
const { useState, useEffect, useRef } = React;
const V = window.FlywheelVisionDesignSystem_6c883d;
const { Button, Tag, Typography, TextArea, Icon, Table, AlertPanel } = V;

const pickTpl = (t) => { t = t.toLowerCase(); return /trial|sponsor|multi/.test(t) ? 'trial' : /\bai\b|model|machine|train/.test(t) ? 'ai' : /lab|pi\b|unit|department/.test(t) ? 'lab' : /research|study|grant|paper/.test(t) ? 'research' : null; };
const MOD_WORDS = { CT: /\bct\b/, MR: /\bmri?\b/, PT: /\bpet\b/, US: /ultrasound|\bus\b/, CR: /x-?ray/, MG: /mammo/, OCT: /\boct\b/, FUN: /fundus/, WSI: /patholog|slide|wsi/ };
const TA_WORDS = { onc: /onco|cancer|tumou?r/, neuro: /neuro|brain/, ophtha: /ophth|retina|eye/, cardio: /cardi|heart/ };
const ROLE_WORDS = [['studyadmin', /study admin|study-admin|pi\b/], ['compliance', /complian|qa\b|quality/], ['reader', /reader|radiolog|grader/], ['engineer', /engineer|developer|scientist/], ['admin', /site admin|\badmin\b/], ['dm', /data manager|\bdm\b|coordinator/]];
const parsePeople = (txt, def) => txt.split(/\n|;/).map((l) => { const e = (l.match(/[\w.+-]+@[\w.-]+\.\w+/) || [])[0]; if (!e) return null; const r = ROLE_WORDS.find(([, re]) => re.test(l.toLowerCase())); return { e, r: r ? r[0] : def }; }).filter(Boolean);
const roleT = (k) => ACCESS.find((a) => a.k === k)?.title;

function Sources({ calls }) {
  const [open, setOpen] = useState(false);
  if (!calls?.length) return null;
  return <div className="fm-src"><button onClick={() => setOpen(!open)}><Icon name={open ? 'chevron-down' : 'chevron-forward'} size="small" color="slate" decorative />Read {calls.length} source{calls.length > 1 ? 's' : ''}</button>
    {open && <ul>{calls.map((c) => <li key={c}><code>{c}</code></li>)}</ul>}</div>;
}
function Proposal({ p, onApprove, onEdit, state }) {
  return <div className={'fm-prop ' + (state || '')}>
    <div className="fm-prop-h"><Icon name="star-ai-artificial-intelligence" color="secondary" size="small" decorative /><b>{p.title}</b><Tag title={state === 'done' ? 'Applied' : 'Proposed'} color={state === 'done' ? 'green' : 'secondary'} /></div>
    {p.body}
    {state !== 'done' && <div className="fm-row">
      <Button size="small" startIcon="done-check" onClick={onApprove}>{p.approve || 'Approve'}</Button>
      {p.edit && <Button size="small" variant="ghost" color="slate" onClick={onEdit}>Edit In Guided Setup</Button>}
    </div>}
  </div>;
}

export function FermiView({ site, setSite, finish, toast, go, openWizard, helpers }) {
  const { stepStatus, suggestGears, suggestDeid, offNeeded, ruleList, burnedDefault, suggestTags } = helpers;
  const [msgs, setMsgs] = useState([]);
  const [stage, setStage] = useState(null);
  const [text, setText] = useState('');
  const [sel, setSel] = useState([]);
  const [applied, setApplied] = useState({});
  const end = useRef(null);
  const tpl = TEMPLATES.find((t) => t.k === site.template);
  const say = (m) => setMsgs((x) => [...x, m]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [msgs.length]);

  // Stages, in order. ask() returns the question; answer() handles a reply and returns what Fermi says back.
  const S = {
    usecase: { skip: (s) => !!s.template, ask: () => ({ text: `Hi ${ME.firstname || 'Dan'}, I'm Fermi. I'll set up ${SITE.name} with you, one question at a time, and I'll show you every change before I make it. First: what will this site be used for?`, chips: TEMPLATES.map((t) => t.title), sources: ['GET /api/config', 'GET /api/groups', 'GET /api/users/self'] }),
      answer: (a) => { const k = TEMPLATES.find((t) => t.title === a)?.k || pickTpl(a); if (!k) return { retry: 'I didn\'t catch that. Is it a research study, a lab or unit, a multi-site trial or an AI project?' };
        const t = TEMPLATES.find((x) => x.k === k); setSite((s) => ({ ...s, template: k, skipped: { ...s.skipped, ...Object.fromEntries(t.skip.map((x) => [x, true])) } }));
        return { text: `Got it: ${t.title}. ${t.shape}` }; } },
    data: { skip: (s) => !!s.data, multi: true, ask: () => ({ text: 'What kind of data will you work with? Tell me in your own words (for example "CT and PET for oncology"), or pick below.', chips: [...MODALITIES.map((m) => m.title), ...TAS.map((t) => t.title)] }),
      answer: (a, chips) => { const l = a.toLowerCase(); const mods = MODALITIES.filter((m) => chips.includes(m.title) || MOD_WORDS[m.k]?.test(l)).map((m) => m.k); const tas = TAS.filter((t) => chips.includes(t.title) || TA_WORDS[t.k]?.test(l)).map((t) => t.k);
        if (!mods.length && !tas.length) return { retry: 'I couldn\'t pick out a modality or area. Try "MR and ultrasound, neurology".' };
        setSite((s) => ({ ...s, data: { mods, files: ['dicom'], tas } })); const names = [...MODALITIES.filter((m) => mods.includes(m.k)).map((m) => m.title), ...TAS.filter((t) => tas.includes(t.k)).map((t) => t.title)];
        return { text: `Understood: ${names.join(', ')}. I'll use that to suggest the de-ID profile and gears.` }; } },
    plan: { skip: () => false, ask: (s) => ({ text: 'Here\'s the plan. Seven areas, in an order that protects patient data before any arrives.', proposal: { title: 'Your Setup Plan', approve: 'Let\'s Go', body: <ol className="fm-ol">{STEPS.map((st) => <li key={st.k}><b>{st.short}</b>{stepStatus(s, st.k) === 'skipped' ? ' (not needed, skipped)' : stepStatus(s, st.k) === 'done' ? ' (done)' : ` · about ${st.mins} min`}</li>)}</ol> } }), approve: () => ({ text: 'Great. Let\'s start with people.' }) },
    people: { step: 'people', ask: (s) => ({ text: `Who should I invite to ${tpl?.group || 'your first group'}? One person per line: their email and what they do. I'll pick the closest role.`, input: true, placeholder: 'priya.n@site.example, compliance\nmarco.r@site.example, study admin', chips: ['Use Example People', 'Skip For Now: Just Create The Group'], sources: ['GET /api/groups', 'GET /api/roles'] }),
      answer: (a) => { if (/^Skip/.test(a)) { const g = tpl?.group || 'My Group'; const gid = g.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          return { text: 'No problem. I\'ll just create the group, and you can invite people later.', proposal: { title: `Create Group ${g}`, approve: 'Approve', edit: 'people', body: <Typography variant="p4">Every person, study and project sits in a group. You'll be its admin.</Typography>,
            apply: () => finish('people', (s) => ({ groups: s.groups.length ? s.groups : [{ _id: gid, label: g, projects: [] }], peopleLater: true }), `Group ${g} created`) } }; }
        if (a === 'Use Example People') a = 'priya.n@site.example compliance\nmarco.r@site.example study admin\nana.s@site.example reader\nlee.w@site.example data engineer';
        const ppl = parsePeople(a, tpl?.access || 'dm'); if (!ppl.length) return { retry: 'I need at least one email address.' };
        const g = tpl?.group || 'My Group'; const gid = g.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return { text: `Here's what I'll do. ${site.groups.length ? '' : `I'll create the group first, since every person and project sits in one.`}`, proposal: { title: `${site.groups.length ? '' : `Create Group ${g} And `}Invite ${ppl.length} ${ppl.length === 1 ? 'Person' : 'People'}`, approve: 'Approve And Send Invites', edit: 'people',
          body: <Table rowKey="e" dense rows={ppl} columns={[{ key: 'e', header: 'Email' }, { key: 'r', header: 'Role', render: (x) => roleT(x.r) }, { key: 'w', header: 'What They Can Do', render: (x) => ACCESS.find((y) => y.k === x.r)?.desc }]} />,
          apply: () => finish('people', (s) => ({ users: [...s.users, ...ppl.map((x) => ({ _id: x.e, status: 'invited', access: x.r, scope: x.r === 'admin' || x.r === 'engineer' ? 'Site' : g, source: 'Template' }))], groups: s.groups.length ? s.groups : [{ _id: gid, label: g, projects: [] }] }), `${ppl.length} invites sent`) } }; } },
    ingest: { step: 'ingest', multi: true, ask: () => ({ text: 'How will data get into Flywheel? Pick all that apply. I\'ve pre-selected the usual ones for your use case.', chips: INGEST.map((m) => m.title), pre: (tpl?.ingest || ['dragdrop']).map((k) => INGEST.find((m) => m.k === k).title), sources: ['GET /api/config (features)'] }),
      answer: (a, chips) => { const pick = INGEST.filter((m) => chips.includes(m.title) || a.toLowerCase().includes(m.k)).map((m) => m.k); if (!pick.length) return { retry: 'Pick at least one way in.' };
        const off = FEATURES.filter((f) => pick.includes(f.for) && !site.features[f.k]);
        return { text: off.length ? `${off.map((f) => f.title).join(' and ')} ${off.length > 1 ? 'are' : 'is'} off on this site. I'll keep ${off.length > 1 ? 'them' : 'it'} selected and add ${off.length > 1 ? 'them' : 'it'} to your next-steps ticket for Flywheel Support.` : 'Everything you picked is already on for this site.',
          proposal: { title: 'Save Ways In', approve: 'Approve', edit: 'ingest', body: <ul className="fm-ul">{INGEST.filter((m) => pick.includes(m.k)).map((m) => <li key={m.k}><b>{m.title}</b>: {m.adds}</li>)}{pick.includes('cloud') && <li>Bucket: I'll leave this for later, so you can start with test files from your laptop.</li>}</ul>,
            apply: () => finish('ingest', (s) => ({ ingest: pick, storageLater: pick.includes('cloud') && !s.storages.length ? true : s.storageLater, skipped: { ...s.skipped, scanners: !pick.includes('scanner') && !s.devices.length } }), `${pick.length} ways in saved`) } }; } },
    burned: { skip: (s) => stepStatus(s, 'deid') === 'done', ask: (s) => ({ text: `Next, de-identification. One question first: will any images have patient details burned into the picture itself, like ultrasound screens or screenshots?${(s.data?.mods || []).includes('US') ? ' You mentioned ultrasound, so I expect yes.' : ''}`, chips: ['Yes', 'Not Sure', 'No'] }),
      answer: (a) => { const v = /yes/i.test(a) ? 'yes' : /no\b/i.test(a) ? 'no' : 'unsure'; setSite((s) => ({ ...s, fermiBurned: v })); return { text: v === 'no' ? 'Okay, no extra checks needed.' : 'Then I\'ll suggest gears that find that text, ask a person to confirm it, and black it out. You\'ll see them when we get to gears.' }; } },
    deid: { step: 'deid', ask: (s) => { const t = DEID_TEMPLATES.find((d) => d.k === suggestDeid(s)); const g = s.groups[0]?.label || 'Site';
        return { text: `I suggest starting from ${t.title}. It needs a signature: as Site Admin you can sign, or I can hand it to Compliance.`, sources: ['GET /api/site/deid-profiles (verify)'], proposal: { title: `De-ID Profile: ${g} ${t.title}`, approve: 'Approve And Sign', edit: 'deid',
          body: <ul className="fm-ul"><li>Patient name and ID: removed or replaced with the subject code</li><li>Dates: {t.k === 'shift' || t.k === 'ophtha' ? 'shifted per subject, so visit intervals stay right' : 'removed'}</li><li>Applies to: every project in {g}</li>{s.fermiBurned !== 'no' && <li>Burned-in text: handled by gears (next)</li>}<li>Signed by: you, with MFA</li></ul>,
          apply: () => finish('deid', (x) => ({ profiles: [{ _id: 'pf', label: `${g} ${t.title}`, template: t.k, version: 1, scope: ['Group · ' + g], signed: { by: ME._id, at: '2026-12-10' }, fields: 11, block: true, burned: x.fermiBurned || burnedDefault(x) }, ...x.profiles.filter((p) => p.signed)] }), 'De-ID profile signed and applied') } }; } },
    scanners: { step: 'scanners', ask: () => ({ text: 'Connecting a scanner needs its AE title, address and port, which your PACS team has. Should I hand this step to them, or skip it for now?', chips: ['Assign To PACS Team', 'Skip For Now'] }),
      answer: (a) => { if (/assign/i.test(a)) { setSite((s) => ({ ...s, assigned: { ...s.assigned, scanners: 'pacs.team@site.example' } })); return { text: 'Done. They\'ll get a setup page with only that step.' }; } setSite((s) => ({ ...s, skipped: { ...s.skipped, scanners: true }, scannersLater: true })); return { text: 'Skipped. DICOM receive stays in your support ticket.' }; } },
    gears: { step: 'gears', ask: (s) => { const why = suggestGears(s); const gs = GEAR_CATALOG.filter((g) => why[g.k]); const rules = ruleList(gs); const tags = suggestTags(s, gs).map((t) => t.tag);
        return { text: 'Gears are small apps that work on your data automatically, each doing one job. Based on your answers, I\'d install these and add rules so they run when new data arrives.', sources: ['GET exchange.json (Gear Exchange)', 'GET /api/gears'], proposal: { title: `Install ${gs.length} Gears, ${rules.length} Rules And ${tags.length} Tags`, approve: 'Approve And Install', edit: 'gears',
          body: <><ul className="fm-ul">{gs.map((g) => <li key={g.k}><b>{g.label}</b>: {g.desc} <span className="fm-why">({why[g.k].join(', ')})</span></li>)}</ul><Typography variant="p4" color="muted">Workflow tags for the group, so gears and rules can hand work along: {tags.join(', ')}.</Typography><Typography variant="p4" color="muted">Who can run them: Admins And Data Managers.</Typography></>,
          apply: () => finish('gears', () => ({ gears: gs.map((g) => ({ k: g.k, who: 'Admins And Data Managers', rules: true })), tags }), `${gs.length} gears installed, ${tags.length} tags added`) } }; } },
    apps: { step: 'apps', ask: () => { const as = APP_CATALOG.filter((a) => (tpl?.apps || ['home']).includes(a.k));
        return { text: 'Last bit of setup: which apps people land in. Each role gets the app that fits their job.', proposal: { title: `Turn On ${as.length} Apps`, approve: 'Approve', edit: 'apps', body: <ul className="fm-ul">{as.map((a) => <li key={a.k}><b>{a.name}</b> for {a.roles.join(', ')}</li>)}</ul>,
          apply: () => finish('apps', () => ({ apps: as.map((a) => ({ k: a.k, roles: a.roles })) }), `${as.length} apps turned on`) } }; } },
    usage: { step: 'usage', ask: () => ({ text: 'Want a monthly usage report (storage, compute, active users)?', proposal: { title: 'Monthly Usage Report', approve: 'Approve', edit: 'usage', body: <Typography variant="p4">Sent to {ME._id} on the 1st of each month, by group and project.</Typography>,
      apply: () => finish('usage', () => ({ report: { to: [ME._id], every: 'Monthly' } }), 'Monthly usage report set up') } }) },
    ticket: { skip: (s) => !!s.ticket, ask: (s) => { const off = offNeeded(s);
      return { text: off.length ? `Your site is set up. ${off.length} feature${off.length > 1 ? 's need' : ' needs'} turning on by Flywheel Support. I've drafted one ticket.` : 'Your site is set up, and nothing needs turning on. I\'ll still send Support a short note so they know you\'re live.', proposal: { title: 'Next Steps For Flywheel Support', approve: 'Approve And Send',
        body: <ul className="fm-ul">{off.map((f) => <li key={f.k}><b>{f.title}</b>: {f.what}</li>)}<li>Contacts: {ME._id}</li></ul>,
        apply: () => { setSite((x) => ({ ...x, ticket: { id: 'FWS-48377', at: 'today', items: off.map((f) => f.k) }, support: { ...x.support, ...Object.fromEntries(off.map((f) => [f.k, 'requested'])) } })); toast('Ticket FWS-48377 sent to Flywheel Support'); } } }; } },
    test: { skip: (s) => !!s.testProject, ask: (s) => ({ text: 'Want to see it all working? I\'ll create a test project and load a synthetic sample, then take you to it.', proposal: { title: `Create Test Project In ${s.groups[0]?.label || 'Your Group'}`, approve: 'Create And Open',
      body: <ul className="fm-ul"><li>De-ID profile and gear rules applied</li><li>Group members get access</li><li>Synthetic sample: 1 subject, 1 CT (no real patient data)</li></ul>,
      apply: () => { setSite((x) => ({ ...x, testProject: { id: '6759c1e2a4f0b3', label: 'Test Project', group: x.groups[0]?.label || 'Your Group', sample: true, at: 'today' } })); setTimeout(() => go('core'), 400); } } }) },
  };
  const ORDER = ['usecase', 'data', 'plan', 'people', 'ingest', 'burned', 'deid', 'scanners', 'gears', 'apps', 'usage', 'ticket', 'test'];
  const shouldSkip = (k, s) => { const st = S[k]; if (st.skip) return st.skip(s); if (st.step) return ['done', 'skipped', 'assigned'].includes(stepStatus(s, st.step)); return false; };
  const askStage = (k, s) => { const q = S[k].ask(s); setStage(k); setSel(q.pre || []); setText('');
    say({ from: 'fermi', text: q.text, sources: q.sources, chips: q.chips, multi: S[k].multi, input: q.input, placeholder: q.placeholder, proposal: q.proposal, stage: k, id: Math.random() }); };
  const advance = (from, s) => { const i = from ? ORDER.indexOf(from) + 1 : 0; const nxt = ORDER.slice(i).find((k) => !shouldSkip(k, s));
    if (nxt) setTimeout(() => askStage(nxt, s), 500); else say({ from: 'fermi', text: 'All done. Your site is set up.' }); };
  // re-run with the latest site after state changes
  const siteRef = useRef(site); siteRef.current = site;
  useEffect(() => { advance(null, site); }, []);

  const reply = (a, chips = []) => {
    const k = stage; if (!k || !S[k].answer) return;
    say({ from: 'me', text: a || chips.join(', ') });
    const r = S[k].answer(a || '', chips);
    if (r.retry) { setTimeout(() => say({ from: 'fermi', text: r.retry }), 300); return; }
    setStage(null);
    setTimeout(() => { say({ from: 'fermi', text: r.text, proposal: r.proposal, stage: k, id: Math.random() }); if (!r.proposal) advance(k, siteRef.current); }, 400);
  };
  const approve = (m) => { m.proposal.apply?.(); setApplied((x) => ({ ...x, [m.id]: true })); const ack = S[m.stage].approve?.(); if (ack) say({ from: 'fermi', text: ack.text }); setStage(null); setTimeout(() => advance(m.stage, siteRef.current), 300); };
  const last = msgs[msgs.length - 1];
  const waiting = last && last.from === 'fermi' && stage && !last.proposal;
  return <div className="fm">
    <div className="fm-chat">
      {msgs.map((m, i) => <div key={i} className={'fm-msg ' + m.from}>
        {m.from === 'fermi' && <span className="fm-av"><Icon name="star-ai-artificial-intelligence" color="contrast" size="small" decorative /></span>}
        <div className="fm-b">
          <div className="fm-t">{m.text}</div>
          <Sources calls={m.sources} />
          {m.proposal && <Proposal p={m.proposal} state={applied[m.id] ? 'done' : ''} onApprove={() => approve(m)} onEdit={() => openWizard(m.proposal.edit)} />}
        </div>
      </div>)}
      <div ref={end} />
    </div>
    <div className="fm-input">
      {waiting && last.chips && <div className="fm-chips">{last.chips.map((c) => <button key={c} className={'ac-pill' + (sel.includes(c) ? ' on' : '')} onClick={() => last.multi ? setSel(sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c]) : reply(c)}>{c}</button>)}</div>}
      <div className="fm-row">
        <TextArea name="fermi" rows={last?.input ? 3 : 1} fullWidth placeholder={waiting ? (last.placeholder || 'Type your answer, or pick above') : 'Approve the card above to continue'} value={text} onChange={(e) => setText(e?.target ? e.target.value : e)} disabled={!waiting} />
        <Button startIcon="arrow-forward" disabled={!waiting || (!text.trim() && !sel.length)} onClick={() => reply(text.trim(), sel)}>Send</Button>
      </div>
      <Typography variant="p4" color="light">Fermi preview · scripted, not connected to an AI model. It proposes every change and makes it only when you approve.</Typography>
    </div>
  </div>;
}
