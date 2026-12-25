# Fingerprints of the simulation and of the whole build, so that two players can tell whether their games match.
import glob, hashlib, os
os.chdir(os.path.join(os.path.dirname(__file__), '..', 'dist', 'js'))
def mark(ps):
    m = hashlib.sha256()
    for p in sorted(ps): m.update(p.encode()); m.update(open(p, 'rb').read())
    return m.hexdigest()[:10]
own = 'core/build.js'
every = [p for p in glob.glob('**/*.js', recursive=True) if p != own]
sim = mark([p for p in every if p.startswith(('sim/', 'core/')) or p in ('net/codec.js', 'net/lockstep.js')])
allv = hashlib.sha256((mark(every) + hashlib.sha256(open('../../web/style.css', 'rb').read()).hexdigest()).encode()).hexdigest()[:10]
open(own, 'w').write(f"// Written by tools/stamp.py.\nexport const SIM = '{sim}';\nexport const BUILD = '{allv}';\n")
print(allv)
