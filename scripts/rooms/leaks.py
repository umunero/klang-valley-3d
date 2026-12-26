import json,sys,collections
for f in sys.argv[1:]:
    d=json.load(open(f)); print(f.split('/')[-1],{k:v for k,v in d.items() if k!='list'})
    G=collections.OrderedDict()
    for c in d['list']:
        if __import__('os').environ.get('SEEN') and c['seen']=='nothing': continue
        u,y,v=c['at']; key=(round(y*2)/2,round(v*2)/2)
        g=G.setdefault(key,{'n':0,'us':[],'best':None})
        g['n']+=c['n']; g['us'].append(u)
        if not g['best'] or c['best']>g['best']['best']: g['best']=c
    for (y,v),g in sorted(G.items(),key=lambda q:-q[1]['n'])[:int(__import__('os').environ.get('TOP','40'))]:
        b=g['best']; us=sorted(g['us'])
        print(f"y {y:5.1f} v {v:6.1f} n {g['n']:7d} cells {len(us):3d} u {us[0]:.0f}..{us[-1]:.0f} | best {b['best']} at {b['at']} from {b['eye']} side {b['side']} seen {b['seen']}")
