// Demo data for the Admin Console prototype. Shapes follow flywheel-sdk 23.x models where one exists
// (User, Role, Group, Project, Gear, Application); everything marked PROPOSED has no API today.

export const ME = { _id: 'dan@site.example', firstname: 'Dan', lastname: 'Admin', roles: ['site_admin'] };
export const SITE = { name: 'Northgate Imaging', host: 'northgate.flywheel.io' };

// The seven setup areas from the persona workflow map (W03, W05, W06, W04, W07, W41, W40), in the
// recommended order. Owners are the personas that own them in the map.
export const STEPS = [
  { k: 'people', w: 'W03', phase: 0, icon: 'user-group', title: 'Create A Group, Invite People And Assign Roles', short: 'People And Access', owner: 'admin', mins: 10,
    why: 'Make your first group (a team, sponsor or department), then invite people into it. Access templates set site, group and project roles in one go.' },
  { k: 'ingest', w: 'W05, W15–W19', phase: 0, icon: 'cloud-upload', title: 'Choose How Data Gets In', short: 'Data In', owner: 'admin', mins: 5,
    why: 'Pick every way data will arrive. We switch on what each one needs: a bucket connection, scanner routing, guided site upload or CLI keys.' },
  { k: 'deid', w: 'W06', phase: 1, icon: 'protective-mask', title: 'Author And Enable A De-ID Profile', short: 'De-ID Profiles', owner: 'compliance', mins: 15,
    why: 'Do this before any data arrives. Studies imported before a profile exists are stored with patient details.' },
  { k: 'scanners', w: 'W04', phase: 2, icon: 'scanner', title: 'Connect Scanners And PACS', short: 'Scanners And PACS', owner: 'pacs', mins: 10, needs: 'deid',
    why: 'Authorize each device, route it to a study and send a test study, so you know it works before the first patient.' },
  { k: 'gears', w: 'W07', phase: 3, icon: 'settings-gear', title: 'Choose What Runs Automatically (Gears)', short: 'Gears', owner: 'engineer', mins: 5,
    why: 'Gears are small apps that do one job on your data each time it arrives: make it searchable, preview it, check its quality. Pick the ones you need and who can run them.' },
  { k: 'apps', w: 'W41', phase: 3, icon: 'grid-layout-9-square', title: 'Register Extension Apps', short: 'Apps', owner: 'admin', mins: 5,
    why: 'Turn on the role apps (reader workspace, study builder, subject view) and choose which roles see each one.' },
  { k: 'usage', w: 'W40', phase: 4, icon: 'chart-trend-square', title: 'Track Usage', short: 'Usage', owner: 'admin', mins: 2,
    why: 'Pick who gets the monthly storage, compute and user report. The numbers fill in as data arrives.' },
];
// How data gets in (multi-select). 'turns on' names what the choice adds to setup.
export const INGEST = [
  { k: 'dragdrop', icon: 'upload', title: 'Drag And Drop In The Browser', desc: 'Researchers and data managers drop files or folders onto a project.', adds: 'Nothing to set up. On for everyone with upload rights.' },
  { k: 'guided', icon: 'checklist', title: 'Guided Site Upload', desc: 'Site staff upload a case step by step, de-identified on their own computer first.', adds: 'Turns on Site Upload. Study admins pick the allowed visits and forms in Trial Builder.' },
  { k: 'cloud', icon: 'cloud-storage-checkmark', title: 'Bulk Import From Cloud Storage', desc: 'Whole studies from S3, Google Cloud, Azure or Amazon HealthImaging.', adds: 'Adds a step to connect and test your bucket.' },
  { k: 'scanner', icon: 'scanner', title: 'Direct From Scanner Or PACS', desc: 'Studies sent automatically over DICOM as they are acquired.', adds: 'Adds the Scanners And PACS step and a one-time Flywheel Support request.' },
  { k: 'cli', icon: 'code-block-embed', title: 'Command Line Or Scripts', desc: 'Data engineers import with the Flywheel CLI or Python SDK.', adds: 'Lets data engineers create API keys, and sets up a shared import rule set.' },
];
export const PHASES = ['Foundation', 'Protect Data Before It Arrives', 'Bring Data In', 'Put It To Work', 'Keep Watch'];

export const OWNERS = {
  admin: { title: 'Site Admin', icon: 'user-key', color: 'primary' },
  compliance: { title: 'Compliance / QA', icon: 'shield-protect', color: 'green' },
  pacs: { title: 'Scanner / PACS', icon: 'scanner', color: 'orange' },
  engineer: { title: 'Data Engineer', icon: 'code-block-embed', color: 'secondary' },
};

// Use cases (the first question on a new site). Each one tailors every step: suggested group shape,
// de-ID template, gears, apps, default access, which steps are usually skipped, and a tip per step.
export const TEMPLATES = [
  { k: 'research', title: 'Research Study', icon: 'test-lab-flask', desc: 'One study or protocol with a few investigators. Collect, curate and analyse imaging for a paper or grant.',
    group: 'Brain Aging Study', shape: 'One group for the study, one project per cohort or arm.', deid: 'basic', access: 'dm',
    gears: ['fmi', 'classifier', 'thumbs', 'dcm2niix'], apps: ['home', 'subject'], skip: [], ingest: ['dragdrop', 'scanner'],
    tips: { people: 'Invite investigators as Data Managers; add analysts later as Data Engineers.', ingest: 'Usually drag and drop, plus your research scanner.', deid: 'Basic profile; IRB usually requires dates removed.', scanners: 'Connect your research scanner so scans land in the study automatically.', gears: 'Classify, preview and convert to NIfTI for analysis.', apps: 'Subject View for timelines; Home for everyone.', usage: 'Useful for grant reporting.' } },
  { k: 'lab', title: 'PI, Lab Or Business Unit', icon: 'user-group', desc: 'A team running many studies over years, with shared data, people and pipelines.',
    group: 'Nair Lab', shape: 'One group per lab or unit, one project per study. Roles set once at group level.', deid: 'basic', access: 'dm',
    gears: ['fmi', 'classifier', 'thumbs', 'dcm2niix', 'totalseg'], apps: ['home', 'subject', 'gearsapp'], skip: [], ingest: ['dragdrop', 'scanner', 'cli'],
    tips: { people: 'Add lab members once at group level; every new study project inherits them.', ingest: 'Scanners for new studies, the CLI for the lab archive.', deid: 'One group profile covers every study the lab starts.', scanners: 'Connect the scanners the lab books regularly.', gears: 'Standard rules go into every new study project automatically.', apps: 'Gear Discovery helps the lab share pipelines.', usage: 'Monthly report by project for chargeback.' } },
  { k: 'trial', title: 'Multi-Site Clinical Trial', icon: 'checklist-tasks-chechmark-square', desc: 'Sites upload, readers grade blind, adjudicators resolve, the sponsor gets locked data.',
    group: 'NGT-101 Lung Phase II', shape: 'One group per trial or sponsor, one project per site. Readers get no group role.', deid: 'shift', access: 'reader',
    gears: ['fmi', 'classifier', 'thumbs', 'dicomqc'], apps: ['home', 'reader', 'trial', 'taskadmin', 'subject'], skip: [], ingest: ['guided', 'dragdrop'],
    tips: { people: 'Start with the study admin and Compliance; readers and site staff are invited from Trial Builder.', ingest: 'Sites use Guided Site Upload; scanners only if you are also an imaging site.', deid: 'Shifted dates keep visit intervals for response criteria; Compliance signs it.', scanners: 'Only if you are also an imaging site.', gears: 'DICOM QC catches protocol deviations before reads are assigned.', apps: 'Readers land in the Reader Workspace and never see Core.', usage: 'Per-trial usage for sponsor invoicing.' } },
  { k: 'ai', title: 'AI Development', icon: 'star-ai-artificial-intelligence', desc: 'Curate large datasets, label them, and train, validate and test models.',
    group: 'Lung Nodule AI', shape: 'One group per model program; projects for curation, training, validation and test.', deid: 'basic', access: 'engineer',
    gears: ['fmi', 'classifier', 'thumbs', 'dcm2niix', 'totalseg'], apps: ['home', 'subject', 'gearsapp'], skip: [], ingest: ['cloud', 'cli'],
    tips: { people: 'Data engineers need API keys; annotators can join as Readers.', ingest: 'Datasets usually arrive in bulk from a bucket or by script, not from live scanners.', deid: 'Basic profile; check data-use agreements for dates and device fields.', scanners: 'Rare for AI datasets.', gears: 'TotalSegmentator and conversion gears produce training inputs.', apps: 'Gear Discovery to find and share model gears.', usage: 'Watch GPU compute hours.' } },
];

// Access templates (PROPOSED): one pick sets site, group and project roles together. Roles are the site's own.
export const ACCESS = [
  { k: 'admin', hover: ['Runs the whole site: people, data sources, de-ID, gears and apps.', 'Lands in this Admin Console.', 'Keep this to one or two people.'], title: 'Site Admin', desc: 'Everything, including this console.', site: 'Site Admin', group: 'admin', project: 'admin (inherited)' },
  { k: 'studyadmin', hover: ['Sets up and runs studies: projects, protocols, reader assignments and progress.', 'Lands in Trial Builder and Task Admin.', 'Can manage everything inside their group, nothing site-wide.'], title: 'Study Admin', desc: 'Sets up and runs studies in one group.', site: 'User', group: 'admin', project: 'admin, every project in the group' },
  { k: 'dm', hover: ['Gets data in clean: imports, QC, fixing labels and metadata, exports.', 'Lands in Project Status and Subject View.', 'Can edit data in their projects; cannot change site settings.'], title: 'Data Manager', desc: 'Imports, QC and curation on chosen projects.', site: 'User', group: 'read-only', project: 'read-write' },
  { k: 'reader', hover: ['Grades images for a study without seeing who the patient is or how others read them.', 'Lands straight in the Reader Workspace and only sees reads assigned to them.', 'Cannot browse, download or change data.'], title: 'Reader (Blinded)', desc: 'Sees only assigned reads in the reader workspace.', site: 'User', group: 'none', project: 'Blinded Reader' },
  { k: 'compliance', hover: ['Keeps the record trustworthy: signs de-ID profiles, reviews audit trails, locks data.', 'Sees everything in their group, read-only.', 'Cannot edit or delete data.'], title: 'Compliance / QA', desc: 'Audit trail, locking, de-ID sign-off. No data edits.', site: 'User', group: 'read-only', project: 'read-only + audit reports' },
  { k: 'engineer', hover: ['Connects systems: API keys, scripts, buckets, gears and bulk imports.', 'Works mostly from the CLI, SDK and Gear Discovery.', 'Can read and write data across the site, but not manage people.'], title: 'Data Engineer', desc: 'API keys, gears, storage and imports.', site: 'Developer', group: 'read-write', project: 'read-write' },
];

export const GROUPS = [
  { _id: 'onc-trials', label: 'Oncology Trials', projects: ['NGT-101 Lung Phase II', 'NGT-204 Breast Phase III'] },
  { _id: 'neuro-research', label: 'Neuro Research', projects: ['Aging Brain Cohort', 'MS Lesion Atlas'] },
];

export const STORAGE_PROVIDERS = [
  { k: 's3', title: 'Amazon S3', desc: 'Bucket and prefix, IAM role or keys' },
  { k: 'gcs', title: 'Google Cloud Storage', desc: 'Bucket and prefix, service account' },
  { k: 'azure', title: 'Azure Blob Storage', desc: 'Container, SAS or managed identity' },
  { k: 'ahi', title: 'Amazon HealthImaging', desc: 'Data store ID (import only)' },
  { k: 'fs', title: 'File System', desc: 'A path mounted on the site (on-prem)' },
];

export const DEID_TEMPLATES = [
  { k: 'basic', title: 'DICOM Basic Profile', desc: 'PS3.15 Annex E basic confidentiality: removes names, IDs, dates and free text.' },
  { k: 'shift', title: 'Basic + Shifted Dates', desc: 'As Basic, but shifts dates by a per-subject offset so visit intervals survive. Common for trials.' },
  { k: 'ophtha', title: 'Ophthalmology', desc: 'As Shifted Dates, and keeps laterality, device model and scan protocol that grading needs.' },
  { k: 'yaml', title: 'Upload An Existing YAML Profile', desc: 'Bring a profile you already use. It opens in the editor below for review.' },
];

export const DEID_FIELDS = [
  { tag: '(0010,0010)', name: 'PatientName', sample: 'DOE^JANE', basic: 'replace', value: 'NGT-101-0042' },
  { tag: '(0010,0020)', name: 'PatientID', sample: 'MRN 00482913', basic: 'replace', value: 'NGT-101-0042' },
  { tag: '(0010,0030)', name: 'PatientBirthDate', sample: '19580314', basic: 'remove' },
  { tag: '(0010,0040)', name: 'PatientSex', sample: 'F', basic: 'keep' },
  { tag: '(0008,0020)', name: 'StudyDate', sample: '20261103', basic: 'remove', shift: 'shift' },
  { tag: '(0008,0080)', name: 'InstitutionName', sample: 'Northgate General Hospital', basic: 'remove' },
  { tag: '(0008,0090)', name: 'ReferringPhysicianName', sample: 'SMITH^ALAN^DR', basic: 'remove' },
  { tag: '(0008,0050)', name: 'AccessionNumber', sample: 'A20261103-117', basic: 'hash' },
  { tag: '(0020,0060)', name: 'Laterality', sample: 'R', basic: 'remove', ophtha: 'keep' },
  { tag: '(0008,1090)', name: 'ManufacturerModelName', sample: 'SPECTRALIS', basic: 'remove', ophtha: 'keep' },
  { tag: '(0008,103E)', name: 'SeriesDescription', sample: 'CT CHEST W CONTRAST', basic: 'keep' },
];
export const DEID_ACTIONS = [['keep', 'Keep'], ['remove', 'Remove'], ['replace', 'Replace With Subject Code'], ['hash', 'Hash'], ['shift', 'Shift Date']];

// The data question: what the site will hold. Answers add gears (and change the de-ID start) with a reason.
export const MODALITIES = [
  { k: 'CT', title: 'CT', gears: ['dicomqc', 'totalseg'] }, { k: 'MR', title: 'MR', gears: ['dicomqc', 'mriqc', 'dcm2niix'] },
  { k: 'PT', title: 'PET', gears: ['dicomqc'] }, { k: 'CR', title: 'X-Ray', gears: [] }, { k: 'US', title: 'Ultrasound', gears: [], burned: true },
  { k: 'MG', title: 'Mammography', gears: ['dicomqc'] }, { k: 'OCT', title: 'OCT', gears: ['octseg'], deid: 'ophtha' },
  { k: 'FUN', title: 'Fundus Photo', gears: [], deid: 'ophtha' }, { k: 'WSI', title: 'Pathology Slides', gears: ['histoqc'] },
];
export const FILETYPES = [
  { k: 'dicom', title: 'DICOM' }, { k: 'nifti', title: 'NIfTI', gears: ['dcm2niix'] }, { k: 'svs', title: 'SVS / TIFF Slides', gears: ['histoqc'] },
  { k: 'vendor', title: 'Vendor Raw (e.g. .e2e, .fda)', gears: ['octseg'] }, { k: 'tab', title: 'CSV / Clinical Tables' },
];
export const TAS = [
  { k: 'onc', title: 'Oncology', gears: ['totalseg', 'radiomics'] }, { k: 'neuro', title: 'Neurology', gears: ['mriqc', 'dcm2niix'] },
  { k: 'ophtha', title: 'Ophthalmology', gears: ['octseg'], deid: 'ophtha' }, { k: 'cardio', title: 'Cardiology', gears: ['totalseg'] },
  { k: 'msk', title: 'Musculoskeletal', gears: [] }, { k: 'resp', title: 'Respiratory', gears: ['totalseg'] }, { k: 'other', title: 'Other', gears: [] },
];

// Gear jobs, in plain words, so people who don't know the term "gear" can still choose.
export const GEAR_JOBS = [
  { k: 'organize', title: 'Organize', icon: 'folder-checked' },
  { k: 'privacy', title: 'Protect Patient Privacy', icon: 'protective-mask' },
  { k: 'qc', title: 'Check Quality', icon: 'done-check' },
  { k: 'convert', title: 'Convert Formats', icon: 'conversion-exchange' },
  { k: 'analyze', title: 'Measure And Analyze', icon: 'chart-trend-square' },
];
// Versions from the Gear Exchange snapshot of 2026-12-09 where the gear is listed there.
export const GEAR_CATALOG = [
  { k: 'fmi', job: 'organize', name: 'file-metadata-importer', label: 'File Metadata Importer', version: '2.4.1', desc: 'Makes scans searchable by reading the details stored inside each file (scanner, date, series).', starter: true , rule: { all: [['file.type', 'dicom']], auto_update: true } },
  { k: 'classifier', job: 'organize', name: 'file-classifier', label: 'File Classifier', version: '1.9.0', desc: 'Labels each scan by type and body part, so people can filter "CT chest" without opening files.', starter: true , rule: { all: [['file.tags', 'file-metadata-importer']], auto_update: true } },
  { k: 'thumbs', job: 'organize', name: 'session-thumbnails', label: 'Session Thumbnails', version: '0.2.0', desc: 'Makes small preview pictures so the apps can show what\'s in a visit at a glance.', starter: true , rule: { all: [['file.type', 'dicom'], ['file.tags', 'file-classifier']], any: [['file.modality', 'CT'], ['file.modality', 'MR'], ['file.modality', 'PT']] } },
  { k: 'piidetect', job: 'privacy', name: 'image-pii-detector', label: 'Image PII Detector', version: '0.1.10', desc: 'Finds patient details burned into the picture itself, like names on an ultrasound screen, and sends them to a person to confirm.' , rule: { all: [['file.tags', 'file-classifier']], any: [['file.modality', 'US'], ['file.modality', 'SC'], ['file.modality', 'XC']] } },
  { k: 'piiredact', job: 'privacy', name: 'image-pii-redactor', label: 'Image PII Redactor', version: '0.2.4', desc: 'Blacks out the burned-in text once a reviewer has confirmed it.' , rule: { all: [['file.tags', 'phi-confirmed']] } },
  { k: 'dicomeditor', job: 'privacy', name: 'dicom-editor', label: 'DICOM Editor', version: '0.2.2', desc: 'Masks fixed areas of the screen, like an ultrasound header bar, on every image from that device.' , ruleNote: 'needs the masking region for each device set first, so no rule yet' },
  { k: 'dicomqc', job: 'qc', name: 'dicom-qc', label: 'DICOM QC', version: '0.6.2', desc: 'Catches problems early: missing slices, wrong spacing, scans that don\'t match the study protocol.', starter: true , rule: { all: [['file.type', 'dicom'], ['file.tags', 'file-classifier']] } },
  { k: 'mriqc', job: 'qc', name: 'mriqc', label: 'MRIQC', version: '24.0.2', desc: 'Scores the image quality of brain MR scans.' , rule: { all: [['file.type', 'nifti'], ['file.modality', 'MR']] } },
  { k: 'histoqc', job: 'qc', name: 'histoqc', label: 'HistoQC', version: '2.1.0', desc: 'Checks pathology slide images for blur, folds and pen marks.' , ruleNote: 'launched on demand from Slide Review' },
  { k: 'dcm2niix', job: 'convert', name: 'dcm2niix', label: 'dcm2niix', version: '2.1.3', desc: 'Converts scans to NIfTI, the format most research and AI tools expect.' , rule: { all: [['file.type', 'dicom'], ['file.tags', 'file-classifier']] } },
  { k: 'radiomics', job: 'analyze', name: 'pyradiomics', label: 'PyRadiomics', version: '3.1.0', desc: 'Measures shape and texture inside an outlined region, such as a tumour.' , ruleNote: 'needs an image and a mask together, which a rule cannot pass' },
  { k: 'octseg', job: 'analyze', name: 'oct-retina-seg', label: 'OCT Retina Segmentation', version: '0.3.0', desc: 'Outlines retinal layers and fluid on OCT scans.' , ruleNote: 'needs OCT stacks prepared first' },
  { k: 'totalseg', job: 'analyze', name: 'total-segmentator', label: 'TotalSegmentator', version: '2.4.0', desc: 'Outlines 117 organs and structures on CT automatically. Needs a GPU.' , rule: { all: [['file.type', 'dicom'], ['file.modality', 'CT'], ['file.tags', 'file-classifier']] } },
];


export const APP_CATALOG = [
  { k: 'home', layout: 'list', video: 'See your work, studies and alerts the moment you sign in.', name: 'Flywheel Home', desc: 'Role-aware front door: my work, my studies, my alerts.', roles: ['Everyone'], icon: 'home-modern-option-lines' },
  { k: 'reader', layout: 'viewer', video: 'Open a read, measure, fill the form and sign, without seeing who the patient is.', name: 'Reader Workspace', desc: 'Task queue plus viewer for blinded readers and adjudicators.', roles: ['Reader (Blinded)'], icon: 'radiology-scan' },
  { k: 'trial', layout: 'wizard', video: 'Create a study in five steps: sites, visits, forms, reads and rules.', name: 'Trial Builder', desc: 'Study set-up wizard: project, templates, protocol, rules.', roles: ['Study Admin'], icon: 'checklist' },
  { k: 'taskadmin', layout: 'table', video: 'Assign reads to readers, balance the load and chase what\'s late.', name: 'Task Admin Console', desc: 'Assign, staff, track and report reads.', roles: ['Study Admin'], icon: 'tasklist-to-do-checkmark' },
  { k: 'subject', layout: 'timeline', video: 'Every visit for a subject on one timeline, with images and results.', name: 'Subject View', desc: 'Timeline, images and results per subject.', roles: ['Data Manager', 'Study Admin'], icon: 'user-document' },
  { k: 'gearsapp', layout: 'table', video: 'See what\'s installed, what runs most and what\'s new in the Exchange.', name: 'Gear Discovery', desc: 'Installed gears, usage, Exchange and suggestions.', roles: ['Site Admin', 'Data Engineer'], icon: 'settings-gear-square' },
];

export const SUPPORT = [
  { k: 'dimse', step: 'scanners', title: 'Turn On DICOM Receive (C-STORE)', desc: 'Needed once before any scanner or PACS can send.', days: '1–2 business days' },
  { k: 'sso', step: 'people', title: 'Single Sign-On (SAML or OIDC)', desc: 'Optional. Lets people sign in with your hospital account.', days: '3–5 business days' },
];

// Site features that Flywheel turns on per site. The app checks each one on load (live: GET /api/config
// features, flag names (verify)), shows the choice anyway when it's off, and collects everything off into
// one next-steps ticket to Flywheel Support at the end of setup.
export const FEATURES = [
  { k: 'siteupload', title: 'Site Upload', flag: 'site_upload', for: 'guided', what: 'Trial sites upload cases step by step at /upload/, de-identified on their own computer first.', days: 'about 1 business day' },
  { k: 'bulkimport', title: 'Bulk Import', flag: 'bulk_import', for: 'cloud', what: 'Imports whole studies from your connected bucket.', days: 'about 1 business day' },
  { k: 'dimse', title: 'DICOM Receive (C-STORE)', flag: 'dicom_receive', for: 'scanner', what: 'Scanners and PACS send studies straight into a project.', days: '1–2 business days' },
  { k: 'readerws', title: 'Reader Workspace', flag: 'reader_tasks', forApp: 'reader', what: 'Blinded reads in the V3 viewer with reader task protocols.', days: 'about 1 business day' },
  { k: 'sso', title: 'Single Sign-On (SAML or OIDC)', flag: 'sso', optional: true, what: 'Optional. People sign in with your hospital account.', days: '3–5 business days' },
];

// Three demo states: a brand-new site, a site part-way through setup, and a finished site.
export function makeState(kind) {
  const s = {
    template: null, users: [{ ...ME, status: 'active', access: 'admin', scope: 'Site', source: 'You' }],
    data: null, ingest: null, groups: [], storages: [], profiles: [], devices: [], gears: [], tags: [], apps: [], report: null,
    skipped: {}, assigned: {}, support: {}, events: [], ticket: null,
    features: { siteupload: false, bulkimport: true, dimse: false, readerws: false, sso: false },
  };
  if (kind === 'new') return s;
  s.template = 'trial';
  s.groups = GROUPS.map((g) => ({ ...g }));
  s.data = { mods: ['CT', 'PT'], files: ['dicom'], tas: ['onc'] };
  s.users.push(
    { _id: 'priya.n@site.example', firstname: 'Priya', lastname: 'Nair', status: 'active', access: 'compliance', scope: 'Oncology Trials', source: 'Template' },
    { _id: 'marco.r@site.example', firstname: 'Marco', lastname: 'Ruiz', status: 'invited', access: 'studyadmin', scope: 'Oncology Trials', source: 'Template' },
    { _id: 'lee.w@site.example', firstname: 'Lee', lastname: 'Wong', status: 'invited', access: 'engineer', scope: 'Site', source: 'Template' },
  );
  s.ingest = ['guided', 'dragdrop', 'cloud'];
  s.storages.push({ _id: 'st1', label: 'Trial Imports (S3)', provider: 's3', bucket: 's3://northgate-trial-imports/incoming', import: true, export: false, malware: true, visibility: 'Group · Oncology Trials', test: 'ok' });
  s.assigned = { deid: 'priya.n@site.example', scanners: 'pacs.team@site.example' };
  if (kind === 'partial') return s;
  s.ingest = ['guided', 'dragdrop', 'cloud', 'scanner'];
  s.profiles.push({ _id: 'p1', label: 'Oncology Trials Shifted Dates', template: 'shift', version: 2, scope: ['Group · Oncology Trials'], signed: { by: 'priya.n@site.example', at: '2026-12-08' }, fields: 11 });
  s.devices.push({ _id: 'd1', label: 'CT Scanner 2 (Siemens Force)', aet: 'NGCT02', host: '10.20.4.17', port: 104, project: 'NGT-101 Lung Phase II', test: 'ok', last: '12 min ago', studies: 214 },
    { _id: 'd2', label: 'Hospital PACS (Sectra)', aet: 'NGPACS', host: '10.20.1.5', port: 11112, project: 'NGT-204 Breast Phase III', test: 'ok', last: '3 days ago', studies: 1290, stale: true });
  s.gears = ['fmi', 'classifier', 'thumbs', 'dicomqc'].map((k) => ({ k, who: 'Admins And Data Managers', rules: true }));
  s.tags = ['qc-passed', 'qc-failed', 'unclassified', 'hold', 'test-data', 'exclude'];
  s.apps = ['home', 'reader', 'trial', 'taskadmin', 'subject'].map((k) => ({ k, roles: APP_CATALOG.find((a) => a.k === k).roles }));
  s.report = { to: ['dan@site.example', 'finance@site.example'], every: 'Monthly' };
  s.features = { siteupload: true, bulkimport: true, dimse: true, readerws: true, sso: false };
  s.ticket = { id: 'FWS-48213', at: '2026-12-08', items: ['siteupload', 'dimse', 'readerws'], status: 'Done' };
  s.users.forEach((u) => { u.status = 'active'; });
  return s;
}

export const USAGE = {
  months: [['Jul', 1.1, 120, 9], ['Aug', 1.6, 210, 11], ['Sep', 2.4, 380, 14], ['Oct', 3.1, 460, 18], ['Nov', 3.9, 610, 21], ['Dec', 4.3, 220, 22]],
  projects: [['NGT-101 Lung Phase II', 2.2, 540, 412], ['NGT-204 Breast Phase III', 1.4, 310, 268], ['Aging Brain Cohort', 0.5, 140, 96], ['MS Lesion Atlas', 0.2, 10, 31]],
};

// Tags. A tag is a short label on a project, session, acquisition or file. Tags live on the group
// (Groups > <group> > Tags), so every project in it shares one list. Gears can add them when they finish,
// gear rules can match on them, and apps and reader tasks filter on them. Rule-on-tag triggering and
// which gears write which tags are to confirm per gear (verify).
// src: 'gear' = suggested because that gear is picked; 'uc' = because of the use case; 'basic' = good on any site.
export const TAG_SUGGESTIONS = [
  { tag: 'qc-passed', src: 'gear', gear: 'dicomqc', on: 'File', set: 'Added by DICOM QC', does: 'Only passed scans go on to reads, conversion and analysis.' },
  { tag: 'qc-failed', src: 'gear', gear: 'dicomqc', on: 'File', set: 'Added by DICOM QC', does: 'Holds the scan back and puts it in the data manager\'s queue in Project Status.' },
  { tag: 'unclassified', src: 'gear', gear: 'classifier', on: 'File', set: 'Added by a rule when File Classifier can\'t label a scan', does: 'Flags scans a person needs to label, so later rules don\'t skip them silently.' },
  { tag: 'mriqc-low', src: 'gear', gear: 'mriqc', on: 'File', set: 'Added by a rule on a low MRIQC score', does: 'Asks the site for a repeat scan before the visit window closes.' },
  { tag: 'histoqc-flagged', src: 'gear', gear: 'histoqc', on: 'File', set: 'Added by HistoQC', does: 'Slides with blur, folds or pen marks wait for a pathologist to look.' },
  { tag: 'phi-suspected', src: 'gear', gear: 'piidetect', on: 'File', set: 'Added by Image PII Detector', does: 'Blocks export and reads, and creates the review task to confirm the text.' },
  { tag: 'phi-confirmed', src: 'gear', gear: 'piiredact', on: 'File', set: 'Added when the reviewer confirms', does: 'Starts Image PII Redactor on that file.' },
  { tag: 'phi-redacted', src: 'gear', gear: 'piiredact', on: 'File', set: 'Added by Image PII Redactor', does: 'Releases the image for reads and export.' },
  { tag: 'header-masked', src: 'gear', gear: 'dicomeditor', on: 'File', set: 'Added by DICOM Editor', does: 'Shows the device\'s header bar was masked, for the audit trail.' },
  { tag: 'nifti-ready', src: 'gear', gear: 'dcm2niix', on: 'Acquisition', set: 'Added by a rule when dcm2niix finishes', does: 'Research and AI tools pick up only acquisitions that have a NIfTI copy.' },
  { tag: 'segmented', src: 'gear', gear: 'totalseg', on: 'Acquisition', set: 'Added by a rule when TotalSegmentator finishes', does: 'Starts PyRadiomics, and lets reviewers find scans with outlines.' },
  { tag: 'oct-segmented', src: 'gear', gear: 'octseg', on: 'Acquisition', set: 'Added by a rule when OCT Retina Segmentation finishes', does: 'Lets graders open scans with layers already outlined.' },
  { tag: 'ready-for-read', src: 'uc', uc: ['trial'], on: 'Session', set: 'Added by a data manager, or by a rule once QC passes', does: 'Creates reader tasks for the visit in the Reader Workspace.' },
  { tag: 'read-complete', src: 'uc', uc: ['trial'], on: 'Session', set: 'Added when the read is signed', does: 'Counts the visit as done in Task Admin and the study dashboard.' },
  { tag: 'ai-train', src: 'uc', uc: ['ai'], on: 'Session', set: 'Added by a data engineer or a split script', does: 'Puts the case in the training set. Exports and Data Views filter on it.' },
  { tag: 'ai-test', src: 'uc', uc: ['ai'], on: 'Session', set: 'Added by a data engineer or a split script', does: 'Keeps held-out cases apart, so test data never leaks into training.' },
  { tag: 'curated', src: 'uc', uc: ['research', 'lab'], on: 'Session', set: 'Added by a data manager after checking', does: 'Marks visits that are clean and ready for analysis.' },
  { tag: 'hold', src: 'basic', on: 'Any', set: 'Added by anyone with write access', does: 'Pauses automation: rules skip anything tagged hold until it\'s removed.' },
  { tag: 'test-data', src: 'basic', on: 'Any', set: 'Added to your test project and synthetic uploads', does: 'Keeps test uploads out of real results, reports and exports.' },
  { tag: 'exclude', src: 'basic', on: 'Any', set: 'Added by a data manager', does: 'Leaves the item out of exports, Data Views and analysis, without deleting it.' },
  { tag: 'rerun', src: 'basic', on: 'File', set: 'Added by a data manager', does: 'Runs the gear rules again on that file, for example after a fix.' },
];
