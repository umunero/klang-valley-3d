# nearones.py <new folder> <old prefix> u0 u1 y0 y1 v0 v1: places a search found in a box, and whether the old search had them too
import json, sys, math, os
d, old, *b = sys.argv[1:]; b = [float(x) for x in b]
for tool in ('leaks', 'gaps'):
    for q in ('platform0', 'platform1', 'rides', 'ways', 'hall'):
        f = f'{d}/{tool}-{q}.json'
        if not os.path.exists(f): print(tool, q, 'not ready'); continue
        new = json.load(open(f))['list']; o = f'{old}-{tool}-{q}.json'; before = [c['at'] for c in json.load(open(o))['list']] if os.path.exists(o) else []
        inside = [c for c in new if all(b[2*i] <= c['at'][i] <= b[2*i+1] for i in range(3))]
        print(tool, q, len(new), 'cells,', len(inside), 'here')
        for c in sorted(inside, key=lambda c: -c['n'])[:14]:
            print('  ', 'old' if any(math.dist(c['at'], p) < 0.7 for p in before) else 'NEW', 'n', c['n'], 'best', c['best'], 'at', c['at'], 'from', c['eye'], 'side', c.get('side'), 'seen', c['seen'])
