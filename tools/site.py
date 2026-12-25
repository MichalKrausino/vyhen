# The stand-alone page in site/: one bundled script, a manifest, icons and a service worker. Needs dist/ to be built.
import glob, hashlib, json, os, re, shutil, subprocess
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
out = 'site'; os.makedirs(out, exist_ok=True)
for p in glob.glob(out + '/*'):
    if os.path.isdir(p): shutil.rmtree(p)
    else: os.remove(p)
tmp = out + '/_'; os.makedirs(tmp)
subprocess.run(['/opt/esb/node_modules/.bin/esbuild', 'dist/js/app.js', '--bundle', '--minify', '--format=esm', '--target=safari16,chrome110', '--legal-comments=none', '--log-level=warning', f'--outfile={tmp}/hra.js'], check=True)
css = open('dist/fonts.css').read() + '\n' + open('dist/style.css').read(); open(tmp + '/hra.css', 'w').write(css)
v = hashlib.sha256(open(tmp + '/hra.js', 'rb').read() + css.encode()).hexdigest()[:10]
os.rename(tmp, f'{out}/{v}')
shutil.copytree('web/ikony', out + '/ikony')
open(out + '/index.html', 'w').write(open('web/site.html').read().replace('%B%', v))
json.dump({'id': './', 'name': 'Výheň', 'short_name': 'Výheň', 'description': 'Strategie v reálném čase s obřími bitvami.', 'lang': 'cs', 'dir': 'ltr', 'display': 'standalone', 'orientation': 'any', 'background_color': '#120f0d', 'theme_color': '#120f0d', 'categories': ['games'],
  'icons': [{'src': 'ikony/ikona-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'ikony/ikona-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'ikony/ikona-maska.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, open(out + '/manifest.webmanifest', 'w'), ensure_ascii=False, indent=1)
files = ['./', 'manifest.webmanifest', f'{v}/hra.js', f'{v}/hra.css'] + sorted('ikony/' + os.path.basename(p) for p in glob.glob('web/ikony/*.png'))
open(out + '/sw.js', 'w').write(open('web/sw.js').read().replace('%V%', v).replace('%FILES%', json.dumps(files)))
open(out + '/.nojekyll', 'w').write('')
print(v, *(f'{os.path.getsize(p)//1024} kB {p[5:]}' for p in sorted(glob.glob(out + '/*/hra.*'))))
