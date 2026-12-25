# index.html with every module announced up front, so that the browser loads them side by side.
import glob
js = sorted(p[5:] for p in glob.glob('dist/js/**/*.js', recursive=True) if not p.endswith('/app.js'))
s = open('web/index.html').read().replace('<!--moduly-->', '')
s = s.replace('<link rel="stylesheet" href="fonts.css">', ''.join(f'<link rel="modulepreload" href="{p}">\n' for p in ['js/app.js', *js]) + '<link rel="stylesheet" href="fonts.css">')
open('dist/index.html', 'w').write(s)
