#!/usr/bin/env python3
"""Build the installable web app (PWA) from src/ into docs/ (served by GitHub Pages).
   Edit files in src/, then run:  python3 build.py
   - src/js/app/*.js are joined in name order into one block-scoped script (js/app.js)
   - src/css/*.css are joined into css/app.css"""
import glob, os, re, shutil, time, json, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(ROOT, 'src'), os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else 'docs')
SUPA = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js'
build = time.strftime('%Y%m%d%H%M%S')
if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT + '/js'); os.makedirs(OUT + '/css')
mods = sorted(glob.glob(SRC + '/js/app/*.js'))
app = '/* Asalat Orders — built ' + build + ' from src/js/app (' + str(len(mods)) + ' modules). Do not edit: edit src/ and run build.py */\n{\n' + ''.join(open(m, encoding='utf-8').read() for m in mods) + '}\n'
open(OUT + '/js/app.js', 'w', encoding='utf-8').write(app)
css = sorted(glob.glob(SRC + '/css/*.css'))
open(OUT + '/css/app.css', 'w', encoding='utf-8').write('\n'.join(open(c, encoding='utf-8').read() for c in css))
for f in ['config.js', 'backend.js', 'access.js', 'update.js']: shutil.copy(SRC + '/js/' + f, OUT + '/js/' + f)
shutil.copytree(SRC + '/icons', OUT + '/icons')
shutil.copytree(SRC + '/t', OUT + '/t')   # the client's tracking page (public, no app)
shutil.copy(SRC + '/manifest.webmanifest', OUT)
open(OUT + '/sw.js', 'w').write(open(SRC + '/sw.js').read().replace('__BUILD__', build))
h = open(SRC + '/index.template.html', encoding='utf-8').read()
head = ('<meta name="theme-color" content="#0A4040">\n<link rel="manifest" href="manifest.webmanifest">\n'
        '<link rel="icon" href="icons/favicon-32.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="أصالة">\n'
        f'<link rel="stylesheet" href="css/app.css?v={build}">\n')
h = re.sub(r'<!--CSS\d-->\n?', '', h)
h = h.replace('<title>تسجيل طلبية</title>', '<title>أصالة مكناس — الطلبيات</title>\n' + head)
h = h.replace('initial-scale=1">', 'initial-scale=1, viewport-fit=cover">')
h = h.replace('<!--APPJS-->', f'<script src="{SUPA}"></script>\n<script src="js/config.js?v={build}"></script>\n<script src="js/backend.js?v={build}"></script>\n'
              f'<script src="js/access.js?v={build}"></script>\n<script src="js/app.js?v={build}"></script>\n'
              f'<script>window.ASALAT_BUILD="{build}"</script>\n<script src="js/update.js?v={build}"></script>\n'
              "<script>if('serviceWorker' in navigator&&isSecureContext)addEventListener('load',()=>navigator.serviceWorker.register('sw.js'))</script>")
open(OUT + '/index.html', 'w', encoding='utf-8').write(h)
open(OUT + '/.nojekyll', 'w').write('')
open(OUT + '/version.json', 'w').write(json.dumps({'build': build}))
print('built', OUT, build, len(mods), 'modules')
