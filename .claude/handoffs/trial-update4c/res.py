import json,sys
d=json.load(open(sys.argv[1]))
for k,v in d.items():
    r=v
    s=json.dumps(v)
    def walk(o,p=''):
        if isinstance(o,dict):
            for a,b in o.items(): walk(b,p+'/'+a)
        elif isinstance(o,str) and o.startswith('["'):
            print('##',k,p)
            try: print('\n'.join(json.loads(o)))
            except Exception: print(o[:3000])
    walk(v)
