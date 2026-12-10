import base64, sys
v = sys.argv[1]
r = lambda p: open(p, encoding='utf-8').read()
def safe(s): return s.replace('</script', '<\\/script').replace('</style', '<\\/style').replace('<!--', '\\x3C!--')
tokens = ''.join(r(f'vendor/vision/{f}.css') for f in ['colors', 'spacing', 'effects', 'typography', 'base'])
woff = base64.b64encode(open('vendor/vision/icons.woff', 'rb').read()).decode()
icons = "@font-face{font-family:'Flywheel-Vision-Icons';src:url(data:font/woff;base64,%s) format('woff');font-weight:normal;font-style:normal;font-display:block}" % woff
html = f'''<!DOCTYPE html>
<html lang="en" class="vision-dark" data-mode="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin Console {v} (prototype)</title>
<meta name="claude:search" content="Clickable prototype of a Flywheel Admin Console in dark mode, with a guided first-run setup page for a new imaging site: invite people and assign roles, register external storage, author and sign a de-identification profile, connect scanners and PACS, install gears, register apps and track usage. Also called a site setup wizard, onboarding checklist or admin dashboard.">
<style>{safe(r('vendor/vision/fonts.css'))}{safe(tokens)}{safe(icons)}{safe(r('vendor/vision/bundle.css'))}{safe(r('src/app.css'))}</style>
</head><body><div id="root"></div>
<script>{safe(r('node_modules/react/umd/react.production.min.js'))}</script>
<script>{safe(r('node_modules/react-dom/umd/react-dom.production.min.js'))}</script>
<script>{safe(r('vendor/vision/bundle.js'))}</script>
<script>{safe(r('out/app.js'))}</script>
</body></html>'''
open('index.html', 'w', encoding='utf-8').write(html)
print('index.html', len(html))
