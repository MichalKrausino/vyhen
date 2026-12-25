# Which built files differ from the last published state? Usage: changed.py [--mark]
import hashlib, json, glob, os, sys
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
now = {p[5:]: hashlib.sha256(open(p, 'rb').read()).hexdigest() for p in glob.glob('dist/**/*', recursive=True) if os.path.isfile(p)}
f = '.published.json'
old = json.load(open(f)) if os.path.exists(f) else {}
if '--mark' in sys.argv: json.dump(now, open(f, 'w')); print('marked', len(now))
else:
    print(json.dumps([{'as': k, 'path': os.path.abspath('dist/' + k)} for k in sorted(now) if old.get(k) != now[k]]))
    print('removed:', [k for k in old if k not in now])
