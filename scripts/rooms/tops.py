# tops.py <found.json> <aims.json> [how many] [prefix]: the strongest places of a search as views for aim.js, each looked at closely from where it was found
import json, math, sys, collections
d = json.load(open(sys.argv[1])); many = int(sys.argv[3]) if len(sys.argv) > 3 else 16; name = sys.argv[4] if len(sys.argv) > 4 else ''
G = collections.OrderedDict()
for c in d['list']:
    u, y, v = c['at']; key = (round(y * 2) / 2, round(v * 2) / 2)
    g = G.setdefault(key, {'n': 0, 'best': None}); g['n'] += c['n']
    if not g['best'] or c['best'] > g['best']['best']: g['best'] = c
out = {}
for i, ((y, v), g) in enumerate(sorted(G.items(), key=lambda q: -q[1]['n'])[:many]):
    b = g['best']; l, *eye = b['eye']; far = math.dist(eye, b['at'])
    out[f'{name}{i:02d} y{y:g} v{v:g}'] = {'level': l, 'eye': eye, 'at': b['at'], 'fov': max(8, min(70, math.degrees(2 * math.atan(0.6 / far))))}
json.dump(out, open(sys.argv[2], 'w')); print(len(out), 'views')
