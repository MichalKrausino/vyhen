# Sums up tools/kolo.sh: how each race and each direction did, over one or more rounds. python3 tools/kolo.py c3 [c4…]
import re, sys
N = ['Huť', 'Roj', 'Krystaly', 'Rez']; race, path, pair = {n: [0, 0] for n in N}, {}, {}
for s in sys.argv[1:]:
    for q in ('10', '20', '21', '30', '31', '32'):
        try: l = open(f'/tmp/kolo_{s}_{q}.txt', encoding='utf-8').read().split('\n')
        except OSError: continue
        m = re.match(r'(\S+) (\d+) : (\d+) (\S+),', l[0])
        if not m: continue
        a, x, y, b = m[1], int(m[2]), int(m[3]), m[4]; race[a][0] += x; race[a][1] += y; race[b][0] += y; race[b][1] += x
        p = pair.setdefault(f'{a} × {b}', [0, 0]); p[0] += x; p[1] += y
        for n, u, v in re.findall(r'(\S+) (\d+):(\d+)', l[1]): d = path.setdefault(n, [0, 0]); d[0] += int(u); d[1] += int(v)
def show(t, w=16):
    for n, (a, b) in sorted(t.items(), key=lambda q: -q[1][0] / max(1, sum(q[1]))): print(f'{n:{w}s} {a:3d}:{b:<3d} {100 * a / max(1, a + b):.0f} %')
show(race); print(); show(pair, 20); print(); show(path)
