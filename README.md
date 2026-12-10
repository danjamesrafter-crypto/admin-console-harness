# Admin Console (harness)

Flywheel extension app for setting up a site: people and roles, ways data gets in, de-ID, scanners and PACS,
gears and workflow tags, apps and usage, ending in a test project. **Contains no data.**

- `index.html`: stable loader (the Flywheel registration points here with `?v=stable`; it fetches `app.html`).
- `app.html`: the built app (single self-contained page).
- `src/`: source (React 18 + Flywheel Vision Design System bundle in `vendor/`).
- `admin-console.txt`: launcher file to attach to a project.

## Modes
- Inside Flywheel (launched from a project): **Live**. Reads groups, people, roles, projects, installed gears, group tags and
  `/api/config` through the Extension SDK as the signed-in user. Real writes: create group, group permissions
  for people who already have an account, group tags, test project. "Apply Setup" installs missing picked gears from the
  Exchange (one File Curator job running `installer/gd_gear_installer.py`, site admins only), adds an acquisition-scoped
  rule per picked gear, switches the rules on, and records the setup in the project's info (`admin_console_setup`).
  The extension host blocks POST /api/users and PUT /api/site/settings. Simulated (kept in the browser): de-ID
  profiles, ways in and buckets, scanners, apps, usage report, support ticket.
- `?demo` or opened outside Flywheel: demo with a fictional site (`?state=new|partial|done`).

## Build and test
```
npm ci
./build.sh            # writes app.html; --release refuses uncommitted source
npm test              # stubbed-SDK live test + full demo click-through (Playwright)
```
Release: commit source, `./build.sh --release`, commit `app.html`, push `main`. Pages serves it in about a minute.
