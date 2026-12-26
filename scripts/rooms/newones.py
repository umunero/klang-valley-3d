# newones.py <old.json> <new.json> [n]: what a search finds now and did not find before (places more than 0.7 m from any old one)
import json, sys, math, collections
old, new = [json.load(open(f))['list'] for f in sys.argv[1:3]]; n = int(sys.argv[3]) if len(sys.argv) > 3 else 25
grid = collections.defaultdict(list)
for c in old: grid[tuple(round(x) for x in c['at'])].append(c['at'])
def near(p):
    b = [round(x) for x in p]
    return any(math.dist(p, q) < 0.7 for i in (-1,0,1) for j in (-1,0,1) for k in (-1,0,1) for q in grid.get((b[0]+i,b[1]+j,b[2]+k),[]))
G = collections.OrderedDict()
for c in new:
    if near(c['at']): continue
    u, y, v = c['at']; key = (round(u), round(y), round(v)); g = G.setdefault(key, {'n': 0, 'best': None}); g['n'] += c['n']
    if not g['best'] or c['best'] > g['best']['best']: g['best'] = c
print(sys.argv[2].split('/')[-1], len(new), 'cells,', len(G), 'new places')
for key, g in sorted(G.items(), key=lambda q: -q[1]['n'])[:n]:
    b = g['best']; print(f"  n {g['n']:6d} best {b['best']:4d} at {b['at']} from {b['eye']} side {b.get('side')} seen {b['seen']}")
